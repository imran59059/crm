const pool = require('../config/database');

const EmailTrace = async (req, res, next) => {
    try {
        const { id } = req.params;

        console.log('Email Trace id: ' + id);

        const img = Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0e0AAAAASUVORK5CYII=',
            'base64'
        );

        res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': img.length,
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        });

        return res.end(img);

    } catch (error) {
        next(error);
    }
};
const SequenceOpenTrace = async (req, res, next) => {
    try {
        const { enrollment_id, step_id } = req.params;

        console.log(`Email Open Trace: Enrollment ${enrollment_id}, Step ${step_id}`);

        // Log the event
        await pool.query(
            'INSERT INTO sequence_logs (enrollment_id, step_id, event_type) VALUES ($1, $2, $3)',
            [enrollment_id, step_id, 'opened']
        );

        const img = Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0e0AAAAASUVORK5CYII=',
            'base64'
        );

        res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': img.length,
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        });

        return res.end(img);

    } catch (error) {
        console.error('Error in SequenceOpenTrace:', error);
        const img = Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0e0AAAAASUVORK5CYII=',
            'base64'
        );
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(img);
    }
};

module.exports = {
    EmailTrace,
    SequenceOpenTrace
};
