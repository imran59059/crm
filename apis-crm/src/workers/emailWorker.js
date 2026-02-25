const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const { sendDynamicEmail } = require('../utils/mailer');

const redisConnection = new IORedis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null
});

const emailWorker = new Worker('emailQueue', async (job) => {
    const { tenant_id, smtp_id, to, subject, html, text } = job.data;

    console.log(`📨 Processing Email Job for ${to}`);

    try {
        await sendDynamicEmail({ tenant_id, smtp_id, to, subject, html, text });
    } catch (error) {
        console.error(`❌ Email Job Failed for ${to}:`, error.message);
        throw error; // Let BullMQ handle retries
    }
}, {
    connection: redisConnection,
    concurrency: 20 // High concurrency for emails
});

emailWorker.on('completed', (job) => {
    console.log(`✅ Email Sent: ${job.data.to}`);
});

emailWorker.on('failed', (job, err) => {
    console.error(`💥 Email Failed: ${job.data.to} - ${err.message}`);
});

module.exports = emailWorker;
