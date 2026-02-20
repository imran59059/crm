const { Worker } = require('bullmq');
const redisConnection = require('../config/redis');
const { sendDynamicEmail } = require('../utils/mailer');

const emailWorker = new Worker('emailQueue', async (job) => {
    const { tenant_id, smtp_id, to, subject, html, text } = job.data;

    console.log(`🔄 Processing email job ${job.id} for ${to}`);

    try {
        await sendDynamicEmail({
            tenant_id,
            smtp_id,
            to,
            subject,
            html,
            text
        });
        console.log(`✅ Job ${job.id} completed`);
    } catch (error) {
        console.error(`❌ Job ${job.id} failed:`, error.message);
        throw error; // Let BullMQ handle retries
    }
}, {
    connection: redisConnection,
    concurrency: 5, // Process 5 emails at a time
});

emailWorker.on('failed', (job, err) => {
    console.error(`🔴 Job ${job.id} permanently failed:`, err.message);
});

module.exports = emailWorker;
