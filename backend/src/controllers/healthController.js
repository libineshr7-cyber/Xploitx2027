'use strict';

const { isDbMongo, getSqliteDb } = require('../config/database');
const { isEmailConfigured, isSmsConfigured } = require('../config/env');
const { EVENT_INFO } = require('../../../shared/constants');

async function getHealth(req, res) {
    const mongo = isDbMongo();
    const sqlite = Boolean(getSqliteDb());
    const dbConnected = mongo || sqlite;

    return res.status(dbConnected ? 200 : 503).json({
        ok: dbConnected,
        status: dbConnected ? 'operational' : 'degraded',
        event: EVENT_INFO.SHORT_NAME,
        database: mongo ? 'mongodb' : (sqlite ? 'sqlite' : 'unavailable'),
        capabilities: {
            emailOtpEnabled: isEmailConfigured(),
            phoneOtpEnabled: isSmsConfigured(),
            captchaRequired: true
        },
        timestamp: new Date().toISOString()
    });
}

module.exports = {
    getHealth
};
