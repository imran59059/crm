const { Worker } = require('bullmq');
const redisConnection = require('../config/redis');
const { sendDynamicEmail } = require('../utils/mailer');
const pool = require('../config/database');

const emailWorker = new Worker('emailQueue', async (job) => {
    const { tenant_id, smtp_id, from, to, subject, html, text } = job.data;

    console.log(`📨 Processing Email Job for ${to}`);

    try {
        await sendDynamicEmail({ tenant_id, smtp_id, from, to, subject, html, text });
    } catch (error) {
        console.error(`❌ Email Job Failed for ${to}:`, error.message);
        throw error; // Let BullMQ handle retries
    }
}, {
    connection: redisConnection,
    concurrency: 1
});

emailWorker.on('completed', async (job) => {
    console.log(`✅ Email Sent: ${job.data.to}`);

    const { enrollment_id, step_id } = job.data;
    if (!enrollment_id || !step_id) return; // non-sequence email, skip

    try {
        await pool.query(
            'INSERT INTO sequence_logs (enrollment_id, step_id, event_type) VALUES ($1, $2, $3)',
            [enrollment_id, step_id, 'sent']
        );
    } catch (err) {
        console.error(`⚠️ Failed to log 'sent' event for enrollment ${enrollment_id}:`, err.message);
    }
});

emailWorker.on('failed', async (job, err) => {
    console.error(`💥 Email Failed: ${job.data.to} - ${err.message}`);

    const { enrollment_id, step_id } = job.data;
    if (!enrollment_id || !step_id) return; // non-sequence email, skip

    // Only log after final retry attempt (attemptsMade === max retries)
    const maxAttempts = job.opts?.attempts ?? 1;
    if (job.attemptsMade < maxAttempts) return;

    try {
        await pool.query(
            'INSERT INTO sequence_logs (enrollment_id, step_id, event_type) VALUES ($1, $2, $3)',
            [enrollment_id, step_id, 'bounced']
        );
    } catch (logErr) {
        console.error(`⚠️ Failed to log 'bounced' event for enrollment ${enrollment_id}:`, logErr.message);
    }
});

module.exports = emailWorker;
