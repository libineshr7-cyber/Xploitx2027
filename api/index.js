'use strict';

let app;
let initError = null;

try {
    const { createApp } = require('../backend/src/app');
    app = createApp();
} catch (err) {
    initError = err;
    console.error('[Vercel Init Error]:', err && err.stack ? err.stack : err);
}

module.exports = (req, res) => {
    if (initError || !app) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.end(JSON.stringify({
            error: 'Server initialization failed.',
            message: initError ? initError.message : 'App unavailable'
        }));
    }
    return app(req, res);
};
