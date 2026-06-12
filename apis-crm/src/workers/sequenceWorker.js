const { Worker } = require('bullmq');
const redisConnection = require('../config/redis');
const pool = require('../config/database');
const { sendDynamicEmail } = require('../utils/mailer');
const sequenceQueue = require('../queues/sequenceQueue');
const emailQueue = require('../queues/emailQueue');

/**
 * Replace dynamic tags with actual lead/contact data
 */
const replaceTags = (text, data) => {
    if (!text) return '';
    return text
        .replace(/\{\{first_name\}\}/g, data.first_name || '')
        .replace(/\{\{last_name\}\}/g, data.last_name || '')
        .replace(/\{\{company\}\}/g, data.company_name || data.company || '')
        .replace(/\{\{job_title\}\}/g, data.job_title || data.position || '')
        .replace(/\{\{website\}\}/g, data.website || '');
};

/**
 * Find the next step in the sequence with intelligent branching protection
 */
const getNextStep = async (enrollment, currentStep) => {
    const sequence_id = enrollment.sequence_id;

    // 1. Initial Step
    if (!currentStep) {
        const res = await pool.query(
            'SELECT * FROM sequence_steps WHERE sequence_id = $1 ORDER BY order_index ASC LIMIT 1',
            [sequence_id]
        );
        return res.rows[0];
    }

    // 2. Condition Branching
    if (currentStep.step_type === 'condition') {
        const logRes = await pool.query(
            'SELECT id FROM sequence_logs WHERE enrollment_id = $1 AND event_type = $2 LIMIT 1',
            [enrollment.id, 'opened']
        );
        const met = (currentStep.condition_type === 'opened' ? logRes.rows.length > 0 : logRes.rows.length === 0);
        const targetIdx = met ? currentStep.true_step_index : currentStep.false_step_index;

        if (targetIdx === null || targetIdx === undefined || targetIdx === -1) return null;

        const res = await pool.query(
            'SELECT * FROM sequence_steps WHERE sequence_id = $1 AND order_index = $2',
            [sequence_id, targetIdx]
        );
        return res.rows[0];
    }

    // 3. Jump/Manual override check
    if (currentStep.next_step_index === -1) return null;
    if (currentStep.next_step_index !== null && currentStep.next_step_index !== undefined) {
        const res = await pool.query(
            'SELECT * FROM sequence_steps WHERE sequence_id = $1 AND order_index = $2',
            [sequence_id, currentStep.next_step_index]
        );
        return res.rows[0];
    }

    // 4. Linear flow with Intelligence
    const res = await pool.query(
        'SELECT * FROM sequence_steps WHERE sequence_id = $1 AND order_index > $2 ORDER BY order_index ASC LIMIT 1',
        [sequence_id, currentStep.order_index]
    );
    const nextStep = res.rows[0];

    if (!nextStep) return null;

    // Branch Protection: STOP if next step is the start of an alternate branch
    const allBranches = await pool.query(
        'SELECT true_step_index, false_step_index FROM sequence_steps WHERE sequence_id = $1 AND step_type = $2',
        [sequence_id, 'condition']
    );

    const entryPoints = new Set();
    allBranches.rows.forEach(r => {
        if (r.true_step_index !== null) entryPoints.add(Number(r.true_step_index));
        if (r.false_step_index !== null) entryPoints.add(Number(r.false_step_index));
    });

    if (entryPoints.has(Number(nextStep.order_index))) {
        // We reached a branch entry linearly. Unless we are already IN that branch, stop.
        return null;
    }

    return nextStep;
};

const sequenceWorker = new Worker('sequenceQueue', async (job) => {
    const { enrollment_id } = job.data;

    try {
        const enrollRes = await pool.query(`
            SELECT se.*, s.smtp_config_id, s.sender_email, s.daily_send_limit, s.id as seq_id,
                   s.status as sequence_status, smtp.provider_limit
            FROM sequence_enrollments se
            JOIN email_sequences s ON se.sequence_id = s.id
            LEFT JOIN smtp_configs smtp ON s.smtp_config_id = smtp.id
            WHERE se.id = $1
        `, [enrollment_id]);

        const enrollment = enrollRes.rows[0];
        if (!enrollment) {
            console.log(`⚠️ Enrollment not found: ${enrollment_id}`);
            return;
        }

        // --- SEQUENCE STATUS CHECK (Soft Pause) ---
        if (enrollment.sequence_status !== 'active') {
            console.log(`⏸️ Sequence ${enrollment.seq_id} is '${enrollment.sequence_status}'. Skipping enrollment ${enrollment_id}.`);
            return;
        }

        // --- DAILY LIMIT CHECK ---
        const today = new Date().toISOString().split('T')[0];
        const smtpKey = `usage:smtp:${enrollment.smtp_config_id}:${today}`;
        const seqKey = `usage:seq:${enrollment.seq_id}:${today}`;

        // 1. Check Sequence Limit
        if (enrollment.daily_send_limit) {
            const seqUsage = await redisConnection.get(seqKey) || 0;
            if (parseInt(seqUsage) >= enrollment.daily_send_limit) {
                console.log(`⏳ Sequence Limit reached for ${enrollment.seq_id}. Rescheduling...`);
                await sequenceQueue.add('startSequence', { enrollment_id }, { delay: 1000 * 60 * 60 * 24 }); // 24h delay
                return;
            }
        }

        // 2. Check SMTP Global Limit
        if (enrollment.provider_limit) {
            const smtpUsage = await redisConnection.get(smtpKey) || 0;
            if (parseInt(smtpUsage) >= enrollment.provider_limit) {
                console.log(`⏳ SMTP Global Limit reached for ${enrollment.smtp_config_id}. Rescheduling...`);
                await sequenceQueue.add('startSequence', { enrollment_id }, { delay: 1000 * 60 * 60 * 24 }); // 24h delay
                return;
            }
        }

        if (enrollment.status !== 'enrolled') {
            console.log(`ℹ️ Enrollment ${enrollment_id} is not in 'enrolled' status (Current: ${enrollment.status})`);
            return;
        }

        // Get current record to find next
        let currentRecord = null;
        if (enrollment.current_step_id) {
            const res = await pool.query('SELECT * FROM sequence_steps WHERE id = $1', [enrollment.current_step_id]);
            currentRecord = res.rows[0];
        }

        const step = await getNextStep(enrollment, currentRecord);

        if (!step) {
            console.log(`🏁 Sequence completed for ${enrollment_id}`);
            await pool.query('UPDATE sequence_enrollments SET status = $1 WHERE id = $2', ['completed', enrollment_id]);
            return;
        }

        console.log(`🏃 Processing ${step.step_type} (idx: ${step.order_index}) for ${enrollment_id}`);

        if (step.step_type === 'email') {
            let targetRes = await pool.query('SELECT * FROM leads WHERE id = $1', [enrollment.lead_id]);
            if (targetRes.rows.length === 0) {
                targetRes = await pool.query(`
                    SELECT c.*, comp.name as company_name FROM contacts c 
                    LEFT JOIN customers comp ON c.customer_id = comp.id WHERE c.id = $1`, [enrollment.lead_id]);
            }

            const targetData = targetRes.rows[0];
            if (targetData && targetData.email) {
                const dynamicSubject = replaceTags(step.subject, targetData);
                const dynamicBody = replaceTags(step.body, targetData);
                const trackingUrl = `${process.env.APP_URL || 'http://localhost:5000'}/api/email/logo/sequence/${enrollment_id}/${step.id}`;
                const trackedBody = `${dynamicBody}<img src="${trackingUrl}" width="1" height="1" style="display:none;" />`;

                console.log(`📧 Queuing email for ${targetData.email} (Enrollment: ${enrollment_id})`);
                await emailQueue.add('sendEmail', {
                    tenant_id: enrollment.tenant_id,
                    smtp_id: enrollment.smtp_config_id,
                    sequence_id: enrollment.seq_id,
                    enrollment_id: enrollment_id,
                    step_id: step.id,
                    from: enrollment.sender_email,
                    to: targetData.email,
                    subject: dynamicSubject,
                    html: trackedBody
                });

                // Update Usage Counters (Atomic)
                await redisConnection.multi()
                    .incr(smtpKey)
                    .expire(smtpKey, 60 * 60 * 24 * 2) // Expire after 48h
                    .incr(seqKey)
                    .expire(seqKey, 60 * 60 * 24 * 2)
                    .exec();
            } else {
                console.log(`⚠️ No email found for target ${enrollment.lead_id}`);
            }

            await pool.query('UPDATE sequence_enrollments SET current_step_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [step.id, enrollment_id]);

            // Peek next step for scheduling
            const nextStep = await getNextStep(enrollment, step);
            if (nextStep) {
                if (nextStep.step_type === 'delay') {
                    const delayMs = (nextStep.delay_days * 24 * 60 * 60 * 1000) + (nextStep.delay_hours * 60 * 60 * 1000) + (nextStep.delay_minutes * 60 * 1000);
                    await sequenceQueue.add('processStep', { enrollment_id }, { delay: delayMs });
                    await pool.query('UPDATE sequence_enrollments SET next_run_at = $1, current_step_id = $2 WHERE id = $3', [new Date(Date.now() + delayMs), nextStep.id, enrollment_id]);
                } else {
                    await sequenceQueue.add('processStep', { enrollment_id });
                }
            } else {
                await pool.query('UPDATE sequence_enrollments SET status = $1 WHERE id = $2', ['completed', enrollment_id]);
            }

        } else if (step.step_type === 'delay') {
            await pool.query('UPDATE sequence_enrollments SET current_step_id = $1, next_run_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [step.id, enrollment_id]);
            await sequenceQueue.add('processStep', { enrollment_id });

        } else if (step.step_type === 'condition') {
            await pool.query('UPDATE sequence_enrollments SET current_step_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [step.id, enrollment_id]);
            await sequenceQueue.add('processStep', { enrollment_id });
        }

    } catch (error) {
        console.error(`❌ Error in sequence worker for enrollment ${enrollment_id}:`, error);
        throw error;
    }

}, {
    connection: redisConnection,
    concurrency: 10
});

module.exports = sequenceWorker;
