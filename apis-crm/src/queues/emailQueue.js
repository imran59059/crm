const { Queue } = require('bullmq');
const redisConnection = require('../config/redis');

const emailQueue = new Queue('emailQueue', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 5000, // 5 seconds
        },
        removeOnComplete: true,
        removeOnFail: 1000, // Keep 1000 failed jobs for debugging
    },
});

module.exports = emailQueue;
