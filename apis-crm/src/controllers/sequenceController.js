const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');
const sequenceQueue = require('../queues/sequenceQueue');

/**
 * Get all sequences for a tenant
 */
const getSequences = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const result = await pool.query(
            `SELECT s.*,
       (SELECT COUNT(*) FROM sequence_steps WHERE sequence_id = s.id) AS step_count,
       (SELECT COUNT(*) FROM sequence_enrollments WHERE sequence_id = s.id) AS enrollment_count,
       COALESCE(s.sender_email, (SELECT from_email FROM smtp_configs WHERE id = s.smtp_config_id)) AS display_sender_email,
       ROUND(
         COALESCE(
           (
             SELECT COUNT(DISTINCT CASE WHEN sl.event_type = 'opened' THEN sl.enrollment_id END)::numeric
             FROM sequence_enrollments se2
             JOIN sequence_logs sl ON sl.enrollment_id = se2.id
             WHERE se2.sequence_id = s.id
           ), 0
         )
         * 100.0
         / NULLIF(
             (SELECT COUNT(*) FROM sequence_logs sl2
              JOIN sequence_enrollments se3 ON sl2.enrollment_id = se3.id
              WHERE se3.sequence_id = s.id AND sl2.event_type = 'sent'),
             0
           ),
         1
       ) AS open_rate
       FROM email_sequences s
       WHERE tenant_id = $1
       ORDER BY created_at DESC`,
            [tenant_id]
        );

        const rows = result.rows.map(row => ({
            ...row,
            openRate: row.open_rate ? parseFloat(row.open_rate) : null
        }));

        res.json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new sequence with its steps
 */
const createSequence = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id, id: user_id } = req.user;
        const { name, status, steps, smtp_config_id, sender_email, daily_send_limit } = req.body;
        const validStatuses = ['draft', 'active', 'paused'];
        const sequenceStatus = validStatuses.includes(status) ? status : 'draft';

        await client.query('BEGIN');

        // 1. Create Sequence
        const seqRes = await client.query(
            'INSERT INTO email_sequences (tenant_id, name, status, smtp_config_id, sender_email, daily_send_limit) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [tenant_id, name, sequenceStatus, smtp_config_id, sender_email, daily_send_limit || 50]
        );
        const sequence = seqRes.rows[0];

        // 2. Create Steps if provided
        if (steps && Array.isArray(steps)) {
            for (let i = 0; i < steps.length; i++) {
                const step = steps[i];
                await client.query(
                    `INSERT INTO sequence_steps (
            sequence_id, step_type, order_index, subject, body, 
            delay_days, delay_hours, delay_minutes, condition_type, condition_value,
            true_step_index, false_step_index, next_step_index
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
                    [
                        sequence.id, step.step_type, i, step.subject, step.body,
                        step.delay_days || 0, step.delay_hours || 0, step.delay_minutes || 0,
                        step.condition_type, step.condition_value,
                        step.true_step_index, step.false_step_index,
                        step.next_step_index
                    ]
                );
            }
        }

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CREATE',
            entity_table: 'email_sequences',
            entity_id: sequence.id,
            new_values: req.body
        });

        res.status(201).json({ success: true, data: sequence });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Get a single sequence with its steps
 */
const getSequenceById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        const seqRes = await pool.query(
            'SELECT * FROM email_sequences WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (seqRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Sequence not found' });
        }

        const stepsRes = await pool.query(
            'SELECT * FROM sequence_steps WHERE sequence_id = $1 ORDER BY order_index ASC',
            [id]
        );

        res.json({
            success: true,
            data: {
                ...seqRes.rows[0],
                steps: stepsRes.rows
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update a sequence and replace its steps
 */
const updateSequence = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;
        const { name, status, steps, smtp_config_id, sender_email, daily_send_limit } = req.body;

        await client.query('BEGIN');

        // 1. Update Sequence Info
        const upRes = await client.query(
            'UPDATE email_sequences SET name = $1, status = $2, smtp_config_id = $3, sender_email = $4, daily_send_limit = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 AND tenant_id = $7 RETURNING *',
            [name, status, smtp_config_id, sender_email, daily_send_limit, id, tenant_id]
        );

        if (upRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Sequence not found' });
        }

        // 2. Refresh Steps (Delete and Re-insert)
        if (steps && Array.isArray(steps)) {
            await client.query('DELETE FROM sequence_steps WHERE sequence_id = $1', [id]);

            for (let i = 0; i < steps.length; i++) {
                const step = steps[i];
                await client.query(
                    `INSERT INTO sequence_steps (
            sequence_id, step_type, order_index, subject, body, 
            delay_days, delay_hours, delay_minutes, condition_type, condition_value,
            true_step_index, false_step_index, next_step_index
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
                    [
                        id, step.step_type, i, step.subject, step.body,
                        step.delay_days || 0, step.delay_hours || 0, step.delay_minutes || 0,
                        step.condition_type, step.condition_value,
                        step.true_step_index, step.false_step_index,
                        step.next_step_index
                    ]
                );
            }
        }

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'UPDATE',
            entity_table: 'email_sequences',
            entity_id: id,
            new_values: req.body
        });

        res.json({ success: true, message: 'Sequence updated successfully' });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Delete a sequence
 */
const deleteSequence = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;

        const result = await pool.query(
            'DELETE FROM email_sequences WHERE id = $1 AND tenant_id = $2 RETURNING *',
            [id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Sequence not found' });
        }

        await auditLogger({
            tenant_id,
            user_id,
            action: 'DELETE',
            entity_table: 'email_sequences',
            entity_id: id,
            old_values: result.rows[0]
        });

        res.json({ success: true, message: 'Sequence deleted' });
    } catch (error) {
        next(error);
    }
};

/**
 * Enroll a lead into a sequence
 */
const enrollLead = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { sequence_id, lead_id } = req.body;

        // 1. Validate sequence belongs to tenant and is active
        const seqRes = await pool.query(
            'SELECT status FROM email_sequences WHERE id = $1 AND tenant_id = $2',
            [sequence_id, tenant_id]
        );

        if (seqRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Sequence not found' });
        }

        if (seqRes.rows[0].status === 'draft') {
            return res.status(400).json({ success: false, message: 'Sequence is in draft status' });
        }

        // 2. Check if lead already enrolled
        const checkRes = await pool.query(
            'SELECT id FROM sequence_enrollments WHERE sequence_id = $1 AND lead_id = $2',
            [sequence_id, lead_id]
        );

        if (checkRes.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'Lead already enrolled in this sequence' });
        }

        // 3. Create Enrollment
        const enrollRes = await pool.query(
            'INSERT INTO sequence_enrollments (tenant_id, sequence_id, lead_id, status) VALUES ($1, $2, $3, $4) RETURNING *',
            [tenant_id, sequence_id, lead_id, 'enrolled']
        );
        const enrollment = enrollRes.rows[0];

        // 4. Trigger first step via queue
        await sequenceQueue.add('startSequence', { enrollment_id: enrollment.id });

        await auditLogger({
            tenant_id,
            user_id,
            action: 'ENROLL',
            entity_table: 'sequence_enrollments',
            entity_id: enrollment.id,
            new_values: req.body
        });

        res.json({ success: true, message: 'Lead enrolled successfully', data: enrollment });
    } catch (error) {
        if (error.code === '23505') { // Unique constraint violation
            return res.status(400).json({ success: false, message: 'Lead already enrolled in this sequence' });
        }
        next(error);
    }
};

/**
 * Bulk enroll leads or contacts based on filters
 */
const bulkEnroll = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id, id: user_id } = req.user;
        const { sequence_id, target_type, filters = {} } = req.body;

        // 1. Validate sequence
        const seqRes = await client.query(
            'SELECT status FROM email_sequences WHERE id = $1 AND tenant_id = $2',
            [sequence_id, tenant_id]
        );

        if (seqRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Sequence not found' });
        }

        if (seqRes.rows[0].status === 'draft') {
            return res.status(400).json({ success: false, message: 'Sequence is in draft status' });
        }

        await client.query('BEGIN');

        // 2. Get target IDs
        let entityIds = [];
        if (target_type === 'lead') {
            let query = `SELECT id FROM leads WHERE tenant_id = $1 AND deleted_at IS NULL`;
            const params = [tenant_id];
            let paramIdx = 2;
            if (filters.lead_ids && Array.isArray(filters.lead_ids)) {
                query += ` AND id = ANY($${paramIdx})`;
                params.push(filters.lead_ids);
                paramIdx++;
            }
            if (filters.lead_quality && filters.lead_quality !== 'all') {
                query += ` AND lead_quality ILIKE $${paramIdx}`;
                params.push(filters.lead_quality);
                paramIdx++;
            }
            if (filters.status && filters.status !== 'all') {
                query += ` AND status = $${paramIdx}`;
                params.push(filters.status);
                paramIdx++;
            }
            const result = await client.query(query, params);
            entityIds = result.rows.map(r => r.id);
        } else if (target_type === 'contact') {
            let query = `SELECT id FROM contacts WHERE tenant_id = $1`;
            const params = [tenant_id];
            let paramIdx = 2;
            if (filters.contact_ids && Array.isArray(filters.contact_ids)) {
                query += ` AND id = ANY($${paramIdx})`;
                params.push(filters.contact_ids);
                paramIdx++;
            }
            if (filters.list_id) {
                query += ` AND EXISTS (SELECT 1 FROM contact_list_members WHERE contact_id = contacts.id AND list_id = $${paramIdx})`;
                params.push(filters.list_id);
                paramIdx++;
            }
            const result = await client.query(query, params);
            entityIds = result.rows.map(r => r.id);
        } else if (target_type === 'campaign') {
            const { campaign_id } = filters;
            const result = await client.query(
                `SELECT DISTINCT id FROM (
                    -- Individual Leads
                    SELECT target_id as id FROM campaign_targets WHERE campaign_id = $2 AND target_type = 'Lead'
                    UNION
                    -- Leads from segments
                    SELECT l.id FROM leads l
                    JOIN campaign_targets ct ON l.lead_quality ILIKE ct.target_value AND ct.target_type = 'LeadSegment'
                    WHERE ct.campaign_id = $2 AND l.tenant_id = $1 AND l.deleted_at IS NULL
                    UNION
                    -- Contacts from lists
                    SELECT clm.contact_id as id FROM contact_list_members clm
                    JOIN campaign_targets ct ON clm.list_id = ct.target_id AND ct.target_type = 'ContactList'
                    WHERE ct.campaign_id = $2
                    UNION
                    -- Individual Contacts
                    SELECT target_id as id FROM campaign_targets WHERE campaign_id = $2 AND target_type = 'Contact'
                ) people`,
                [tenant_id, campaign_id]
            );
            entityIds = result.rows.map(r => r.id);
        }

        console.log(`🔍 [BulkEnroll] Target Type: ${target_type}, IDs found: ${entityIds.length}`);

        if (entityIds.length === 0) {
            await client.query('ROLLBACK');
            return res.json({ success: true, count: 0, message: 'No leads found for these filters' });
        }

        // 3. Filter out already enrolled
        const alreadyEnrolled = await client.query(
            `SELECT lead_id FROM sequence_enrollments WHERE sequence_id = $1 AND lead_id = ANY($2)`,
            [sequence_id, entityIds]
        );
        const enrolledIds = new Set(alreadyEnrolled.rows.map(r => r.lead_id));
        const toEnroll = entityIds.filter(id => !enrolledIds.has(id));

        console.log(`🎯 [BulkEnroll] New enrollments to create: ${toEnroll.length}`);

        // 4. Enroll each
        const newEnrollmentIds = [];
        for (const lead_id of toEnroll) {
            const enrollRes = await client.query(
                'INSERT INTO sequence_enrollments (tenant_id, sequence_id, lead_id, status) VALUES ($1, $2, $3, $4) RETURNING id',
                [tenant_id, sequence_id, lead_id, 'enrolled']
            );
            newEnrollmentIds.push(enrollRes.rows[0].id);
        }

        await client.query('COMMIT');

        // 5. Trigger queue ONLY after COMMIT is successful
        for (const enrollmentId of newEnrollmentIds) {
            console.log(`📦 Queuing sequence start for enrollment: ${enrollmentId}`);
            await sequenceQueue.add('startSequence', { enrollment_id: enrollmentId });
        }

        await auditLogger({
            tenant_id,
            user_id,
            action: 'BULK_ENROLL',
            entity_table: 'sequence_enrollments',
            new_values: { sequence_id, target_type, filters, count: toEnroll.length }
        });

        res.json({ success: true, count: toEnroll.length, message: `Successfully enrolled ${toEnroll.length} leads` });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Get analytics for a single sequence (sent, opened, bounced, open_rate)
 */
const getSequenceAnalytics = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        // Verify ownership
        const seqCheck = await pool.query(
            'SELECT id FROM email_sequences WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );
        if (seqCheck.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Sequence not found' });
        }

        const result = await pool.query(
            `SELECT
               COUNT(*) FILTER (WHERE sl.event_type = 'sent')                                    AS sent,
               COUNT(DISTINCT CASE WHEN sl.event_type = 'opened' THEN sl.enrollment_id END)      AS opened,
               COUNT(*) FILTER (WHERE sl.event_type = 'bounced')                                 AS bounced
             FROM sequence_enrollments se
             JOIN sequence_logs sl ON sl.enrollment_id = se.id
             WHERE se.sequence_id = $1`,
            [id]
        );

        const row = result.rows[0];
        const sent = parseInt(row.sent) || 0;
        const opened = parseInt(row.opened) || 0;
        const bounced = parseInt(row.bounced) || 0;

        // Total enrolled for this sequence (same denominator as sequences-list)
        const enrolledRes = await pool.query(
            'SELECT COUNT(*) AS total FROM sequence_enrollments WHERE sequence_id = $1',
            [id]
        );
        const totalEnrolled = parseInt(enrolledRes.rows[0].total) || 0;
        const openRate = sent > 0 ? parseFloat(((opened / sent) * 100).toFixed(1)) : 0;

        res.json({
            success: true,
            data: { sent, opened, bounced, openRate }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all sequences a lead is enrolled in
 */
const getLeadEnrollments = async (req, res, next) => {
    try {
        const { leadId } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(
            `SELECT se.*, s.name as sequence_name, s.status as sequence_status,
             (SELECT COUNT(*) FROM sequence_steps WHERE sequence_id = s.id) AS step_count,
             (SELECT order_index FROM sequence_steps WHERE id = se.current_step_id) AS current_step_order
             FROM sequence_enrollments se
             JOIN email_sequences s ON se.sequence_id = s.id
             WHERE se.lead_id = $1 AND se.tenant_id = $2
             ORDER BY se.created_at DESC`,
            [leadId, tenant_id]
        );

        res.json({ success: true, data: result.rows });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete/Unenroll a lead from a sequence
 */
const deleteEnrollment = async (req, res, next) => {
    try {
        const { enrollmentId } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(
            'DELETE FROM sequence_enrollments WHERE id = $1 AND tenant_id = $2 RETURNING *',
            [enrollmentId, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Enrollment not found' });
        }

        await auditLogger({
            tenant_id,
            user_id: req.user.id,
            action: 'UNENROLL',
            entity_table: 'sequence_enrollments',
            entity_id: enrollmentId,
            old_values: result.rows[0]
        });

        res.json({ success: true, message: 'Lead unenrolled from sequence' });
    } catch (error) {
        next(error);
    }
};

module.exports = {

    getSequences,
    createSequence,
    getSequenceById,
    updateSequence,
    deleteSequence,
    enrollLead,
    bulkEnroll,
    getSequenceAnalytics,
    getLeadEnrollments,
    deleteEnrollment
};

