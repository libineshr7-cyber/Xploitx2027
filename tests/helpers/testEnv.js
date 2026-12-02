'use strict';

const fs = require('fs');
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');
const bcrypt = require('bcrypt');

/**
 * Lightweight genuine RFC 5321 local SMTP receiver for testing real Nodemailer dispatch
 * without mocking emailService logic or adding OTP backdoors in production code.
 */
function startLocalSmtpCaptureServer() {
    const capturedEmails = [];
    const server = net.createServer((socket) => {
        let buffer = '';
        let inData = false;
        let dataLines = [];
        let mailFrom = '';
        let rcptTo = [];

        socket.write('220 localhost ESMTP XPLOITX Test Sink\r\n');
        socket.on('data', (chunk) => {
            buffer += chunk.toString('utf8');
            let idx;
            while ((idx = buffer.indexOf('\r\n')) !== -1) {
                const line = buffer.slice(0, idx);
                buffer = buffer.slice(idx + 2);

                if (inData) {
                    if (line === '.') {
                        inData = false;
                        const rawBody = dataLines.join('\r\n');
                        const otpMatch = rawBody.match(/\b(\d{6})\b/);
                        capturedEmails.push({
                            from: mailFrom,
                            to: rcptTo.slice(),
                            raw: rawBody,
                            extractedOtp: otpMatch ? otpMatch[1] : null
                        });
                        dataLines = [];
                        socket.write('250 2.0.0 OK queued\r\n');
                    } else {
                        dataLines.push(line.startsWith('..') ? line.slice(1) : line);
                    }
                    continue;
                }

                const upper = line.toUpperCase();
                if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
                    socket.write('250-localhost Hello\r\n250 OK\r\n');
                } else if (upper.startsWith('MAIL FROM:')) {
                    mailFrom = line.slice(10).trim();
                    socket.write('250 2.1.0 OK\r\n');
                } else if (upper.startsWith('RCPT TO:')) {
                    rcptTo.push(line.slice(8).trim());
                    socket.write('250 2.1.5 OK\r\n');
                } else if (upper === 'DATA') {
                    inData = true;
                    socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
                } else if (upper === 'QUIT') {
                    socket.write('221 Bye\r\n');
                    socket.end();
                } else if (upper === 'NOOP') {
                    socket.write('250 OK\r\n');
                } else {
                    socket.write('250 OK\r\n');
                }
            }
        });
    });

    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => {
            const addr = server.address();
            resolve({
                port: addr.port,
                capturedEmails,
                close: () => new Promise((r) => server.close(r))
            });
        });
    });
}

function createValidPngBuffer() {
    // Valid 1x1 transparent PNG signature + chunks
    return Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
        'hex'
    );
}

async function setupIsolatedAppEnvironment({ mfaSecret = null } = {}) {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xploitx-test-'));
    const sqlitePath = path.join(tmpDir, 'test.sqlite');
    const uploadDir = path.join(tmpDir, 'private_uploads');
    const smtp = await startLocalSmtpCaptureServer();

    const adminHash = await bcrypt.hash('TestAdmin!Pass#2027', 10);
    const regMgrHash = await bcrypt.hash('TestRegMgr!Pass#2027', 10);
    const attHash = await bcrypt.hash('TestAttend!Pass#2027', 10);

    const bootstrapUsers = [
        {
            username: 'test_super_admin',
            role: 'super_admin',
            passwordHash: adminHash,
            email: 'superadmin@test.local',
            mfaEnabled: Boolean(mfaSecret),
            mfaSecret: mfaSecret || null
        },
        {
            username: 'test_reg_manager',
            role: 'registration_manager',
            passwordHash: regMgrHash,
            email: 'regmgr@test.local',
            mfaEnabled: false
        },
        {
            username: 'test_attendance',
            role: 'attendance_manager',
            passwordHash: attHash,
            mfaEnabled: false
        }
    ];

    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = '';
    process.env.SQLITE_DB_PATH = sqlitePath;
    process.env.PRIVATE_UPLOAD_DIR = uploadDir;
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_isolated_verification_only_123456';
    process.env.OTP_SALT = 'test_otp_salt_for_isolated_verification_only_123456';
    process.env.CAPTCHA_SECRET = 'test_captcha_secret_for_isolated_verification_only_123456';
    process.env.MESSAGE_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    process.env.ADMIN_BOOTSTRAP_USERS_JSON = JSON.stringify(bootstrapUsers);
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String(smtp.port);
    process.env.SMTP_FROM_EMAIL = 'noreply@xploitx.test';
    process.env.SMTP_ALLOW_SELF_SIGNED = 'true';
    process.env.BREVO_API_KEY = '';
    process.env.MSG91_AUTH_KEY = '';
    process.env.FAST2SMS_API_KEY = '';
    process.env.TWILIO_ACCOUNT_SID = '';
    process.env.DISABLE_RATE_LIMITS_FOR_TEST = 'true';

    const { closeDatabases, initialiseDatabase } = require('../../backend/src/config/database');
    await closeDatabases();
    await initialiseDatabase({ force: true });

    const { createApp } = require('../../backend/src/app');
    const app = createApp();
    const httpServer = http.createServer(app);

    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const port = httpServer.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;
    process.env.APP_URL = baseUrl;

    return {
        app,
        baseUrl,
        port,
        smtp,
        tmpDir,
        cleanup: async () => {
            await new Promise((r) => httpServer.close(r));
            await closeDatabases();
            await smtp.close();
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    };
}

/**
 * Locate an installed Chromium, Chrome, or Edge executable for Playwright suites.
 */
function findChromiumExecutable(chromiumLib) {
    let playwrightManagedPath = null;
    try {
        if (chromiumLib && typeof chromiumLib.executablePath === 'function') {
            playwrightManagedPath = chromiumLib.executablePath();
        }
    } catch (_) {
        playwrightManagedPath = null;
    }
    const candidates = [
        process.env.PLAYWRIGHT_EXECUTABLE_PATH,
        process.env.CHROME_PATH,
        playwrightManagedPath,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].filter(Boolean);
    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate;
    }
    throw new Error('No Chromium/Chrome/Edge executable found for Playwright E2E.');
}

module.exports = {
    createValidPngBuffer,
    findChromiumExecutable,
    setupIsolatedAppEnvironment
};
