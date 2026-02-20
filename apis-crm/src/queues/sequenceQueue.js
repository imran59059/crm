const { Queue } = require('bullmq');
const redisConnection = require('../config/redis');

const sequenceQueue = new Queue('sequenceQueue', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 5,
        backoff: {
            type: 'exponential',
            delay: 10000,
        },
        removeOnComplete: true,
    },
});

module.exports = sequenceQueue;
