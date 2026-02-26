const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');
const emailQueue = require('../queues/emailQueue');
const sequenceQueue = require('../queues/sequenceQueue');

// Initialize Workers
require('../workers/emailWorker');
require('../workers/sequenceWorker');

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

const { addQueue, removeQueue, setQueues, replaceQueues } = createBullBoard({
    queues: [new BullMQAdapter(emailQueue), new BullMQAdapter(sequenceQueue)],
    serverAdapter: serverAdapter,
});

module.exports = serverAdapter;
