const { Worker } = require('bullmq');
const redisConnection = require('../config/redis');
const { sendDynamicEmail } = require('../utils/mailer');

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

emailWorker.on('completed', (job) => {
    console.log(`✅ Email Sent: ${job.data.to}`);
});

emailWorker.on('failed', (job, err) => {
    console.error(`💥 Email Failed: ${job.data.to} - ${err.message}`);
});

module.exports = emailWorker;
