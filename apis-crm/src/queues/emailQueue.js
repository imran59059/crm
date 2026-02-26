const { Queue } = require('bullmq');
const redisConnection = require('../config/redis');

const emailQueue = new Queue('emailQueue', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 10000, // Wait 10s before first retry
        },
        removeOnComplete: true,
    },
    limiter: {
        max: 2, // Max 2 emails
        duration: 5000, // per 5 seconds
    }
});

module.exports = emailQueue;
