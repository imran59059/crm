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
module.exports = {
    EmailTrace
};