const { Worker } = require('bullmq');
const redisConnection = require('../config/redis');
const pool = require('../config/database');
const { sendDynamicEmail } = require('../utils/mailer');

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
 * Find the next step in the sequence
 */
const getNextStep = async (enrollment, currentStep) => {
    if (!currentStep) {
        // Start of sequence
        const res = await pool.query(
            'SELECT * FROM sequence_steps WHERE sequence_id = $1 ORDER BY order_index ASC LIMIT 1',
            [enrollment.sequence_id]
        );
        return res.rows[0];
    }

    // Explicit jump/end
    if (currentStep.next_step_index === -1) return null; // End Sequence
    if (currentStep.next_step_index !== null && currentStep.next_step_index !== undefined) {
        const res = await pool.query(
            'SELECT * FROM sequence_steps WHERE sequence_id = $1 AND order_index = $2',
            [enrollment.sequence_id, currentStep.next_step_index]
        );
        return res.rows[0];
    }

    // Linear fallback
    const res = await pool.query(
        'SELECT * FROM sequence_steps WHERE sequence_id = $1 AND order_index > $2 ORDER BY order_index ASC LIMIT 1',
        [enrollment.sequence_id, currentStep.order_index]
    );
    return res.rows[0];
};

const sequenceWorker = new Worker('sequenceQueue', async (job) => {
    const { enrollment_id } = job.data;

    const enrollRes = await pool.query('SELECT * FROM sequence_enrollments WHERE id = $1', [enrollment_id]);
    const enrollment = enrollRes.rows[0];

    if (!enrollment || enrollment.status !== 'enrolled') return;

    // 1. Get the step we are supposed to process now
    let currentStepRecord = null;
    if (enrollment.current_step_id) {
        const stepRes = await pool.query('SELECT * FROM sequence_steps WHERE id = $1', [enrollment.current_step_id]);
        currentStepRecord = stepRes.rows[0];
    }

    const step = await getNextStep(enrollment, currentStepRecord);

    if (!step) {
        await pool.query('UPDATE sequence_enrollments SET status = $1 WHERE id = $2', ['completed', enrollment_id]);
        return;
    }

    console.log(`🏃 Processing step ${step.id} (${step.step_type}) for enrollment ${enrollment_id}`);

    if (step.step_type === 'email') {
        let targetRes = await pool.query('SELECT * FROM leads WHERE id = $1', [enrollment.lead_id]);
        if (targetRes.rows.length === 0) {
            targetRes = await pool.query(`
                SELECT c.*, comp.name as company_name 
                FROM contacts c 
                LEFT JOIN companies comp ON c.company_id = comp.id 
                WHERE c.id = $1`, [enrollment.lead_id]);
        }

        const targetData = targetRes.rows[0];
        if (targetData && targetData.email) {
            const dynamicSubject = replaceTags(step.subject, targetData);
            const dynamicBody = replaceTags(step.body, targetData);
            const trackingUrl = `${process.env.APP_URL || 'http://localhost:5000'}/api/email/logo/sequence/${enrollment_id}/${step.id}`;
            const trackedBody = `${dynamicBody}<img src="${trackingUrl}" width="1" height="1" style="display:none;" />`;

            await sendDynamicEmail({
                tenant_id: enrollment.tenant_id,
                to: targetData.email,
                subject: dynamicSubject,
                html: trackedBody
            });
        }

        await pool.query('UPDATE sequence_enrollments SET current_step_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [step.id, enrollment_id]);

        const nextStep = await getNextStep(enrollment, step);
        const sequenceQueue = require('../queues/sequenceQueue');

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
        const sequenceQueue = require('../queues/sequenceQueue');
        await sequenceQueue.add('processStep', { enrollment_id });

    } else if (step.step_type === 'condition') {
        let met = false;
        const logRes = await pool.query('SELECT id FROM sequence_logs WHERE enrollment_id = $1 AND event_type = $2 LIMIT 1', [enrollment_id, 'opened']);
        met = (step.condition_type === 'opened' ? logRes.rows.length > 0 : logRes.rows.length === 0);

        const nextIndex = met ? step.true_step_index : step.false_step_index;
        if (nextIndex !== undefined && nextIndex !== null && nextIndex !== -1) {
            const nextStepFind = await pool.query('SELECT id FROM sequence_steps WHERE sequence_id = $1 AND order_index = $2', [enrollment.sequence_id, nextIndex]);
            if (nextStepFind.rows.length > 0) {
                // Find step BEFORE the target index
                const prevRes = await pool.query('SELECT id FROM sequence_steps WHERE sequence_id = $1 AND order_index < $2 ORDER BY order_index DESC LIMIT 1', [enrollment.sequence_id, nextIndex]);
                await pool.query('UPDATE sequence_enrollments SET current_step_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [prevRes.rows[0]?.id || null, enrollment_id]);
                const sequenceQueue = require('../queues/sequenceQueue');
                await sequenceQueue.add('processStep', { enrollment_id });
            } else {
                await pool.query('UPDATE sequence_enrollments SET status = $1 WHERE id = $2', ['completed', enrollment_id]);
            }
        } else {
            await pool.query('UPDATE sequence_enrollments SET status = $1 WHERE id = $2', ['completed', enrollment_id]);
        }
    }

}, {
    connection: redisConnection,
    concurrency: 10
});

module.exports = sequenceWorker;
