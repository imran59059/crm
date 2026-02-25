const { Queue } = require('bullmq');
const IORedis = require('ioredis');

const redisConnection = new IORedis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null
});

const emailQueue = new Queue('emailQueue', {
    connection: redisConnection
});

module.exports = emailQueue;
