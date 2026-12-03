const dns = require('dns');
if (!process.env.VERCEL && !process.env.VERCEL_ENV && !process.env.AWS_LAMBDA_FUNCTION_NAME && process.platform === 'win32') {
    try {
        dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
    } catch (e) {
        console.warn('DNS server configuration warning:', e.message);
    }
}

const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const zlib = require('zlib');
const bcrypt = require('bcrypt');
const envBackend = path.resolve(__dirname, '.env');
const envRoot = path.resolve(__dirname, '../.env');
if (fs.existsSync(envBackend)) {
    require('dotenv').config({ path: envBackend });
} else if (fs.existsSync(envRoot)) {
    require('dotenv').config({ path: envRoot });
} else {
    require('dotenv').config();
}
const bodyParser = require('body-parser');
const cors = require('cors');
let open = null;
let sqlite3 = null;
try {
    open = require('sqlite').open;
    sqlite3 = require('sqlite3').verbose();
} catch (e) {
    console.warn('[SQLite Notice] SQLite native bindings unavailable in serverless environment:', e.message);
}
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const { z } = require('zod');


function checkProductionSafety(operationName, isDestructive = false) {
    if (process.env.NODE_ENV === 'production' && isDestructive) {
        if (process.env.ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS !== 'CONFIRMED_AND_APPROVED') {
            const errMessage = `[SECURITY GUARD] Destructive operation "${operationName}" blocked in production! Requires explicit env ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS="CONFIRMED_AND_APPROVED".`;
            console.error(errMessage);
            throw new Error(errMessage);
        }
    }
}


if (!global.activityLogs) {
    global.activityLogs = [];
}

const serverVerifiedEmails = new Map(); // Store verified email records (L1 cache): email -> { timestamp, expiresAt, token }

function getKolkataTimestamp() {
    const now = new Date();
    try {
        const options = {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        };
        const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(now);
        const map = {};
        parts.forEach(p => map[p.type] = p.value);
        return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second} IST`;
    } catch (e) {
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istDate = new Date(now.getTime() + istOffset);
        return istDate.toISOString().replace('T', ' ').substring(0, 19) + ' IST';
    }
}

function escapeHtml(str) {
    if (!str || typeof str !== 'string') return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function sanitizeCleanText(str, maxLength = 100) {
    if (!str || typeof str !== 'string') return '';
    return str
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // remove invisible ASCII control characters
        .replace(/<[^>]*>/g, '') // strip all HTML markup
        .replace(/[\\$;`|]/g, '') // strip potential shell/command injection symbols from text inputs
        .trim()
        .substring(0, maxLength);
}

function verifyImageMagicBytes(buffer) {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 12) {
        return { valid: false, reason: 'File buffer too small or invalid' };
    }

    // JPEG signature: FF D8 FF
    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
        return { valid: true, format: 'jpeg', mime: 'image/jpeg' };
    }

    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47 &&
        buffer[4] === 0x0D && buffer[5] === 0x0A && buffer[6] === 0x1A && buffer[7] === 0x0A) {
        return { valid: true, format: 'png', mime: 'image/png' };
    }

    // WebP signature: RIFF (bytes 0-3) and WEBP (bytes 8-11)
    if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
        buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) {
        return { valid: true, format: 'webp', mime: 'image/webp' };
    }

    return { valid: false, reason: 'File signature does not match JPEG, PNG, or WebP image formats' };
}

async function logActivity(action, details = '') {
    const timestamp = getKolkataTimestamp();
    const cleanAction = String(action || '').replace(/[\r\n\t]/g, ' ').trim().toUpperCase();
    const cleanDetails = String(details || '').replace(/[\r\n\t]/g, ' ').trim();
    const formattedLine = `[${timestamp}] ${cleanAction}${cleanDetails ? ': ' + cleanDetails : ''}`;
    console.log(`[AUDIT LOG] ${formattedLine}`);

    if (!global.activityLogs) {
        global.activityLogs = [];
    }
    global.activityLogs.unshift(formattedLine);
    if (global.activityLogs.length > 500) {
        global.activityLogs.pop();
    }

    try {
        if (!isDbMongo() && !db) {
            await initialiseDBAndServer();
        }
    } catch (e) { }

    if (isDbMongo()) {
        try {
            const ActivityLogModel = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
            await new ActivityLogModel({
                timestamp,
                action: action.toUpperCase(),
                details,
                formatted: formattedLine,
                created_at: new Date()
            }).save();
        } catch (err) {
            console.warn('[Audit Log Mongo Write Warning]:', err.message);
        }
    }

    if (db) {
        try {
            await db.run('INSERT INTO activity_logs (timestamp, action, details, formatted) VALUES (?, ?, ?, ?)',
                [timestamp, action.toUpperCase(), details, formattedLine]);
        } catch (err) { }
    }

    try {
        const dataDir = path.join(__dirname, 'data');
        const defaultLogDir = fs.existsSync(dataDir) ? dataDir : __dirname;
        const logFilePath = process.env.VERCEL ? path.join(os.tmpdir(), 'activity_log.txt') : path.join(defaultLogDir, 'activity_log.txt');
        fs.appendFileSync(logFilePath, formattedLine + '\n', 'utf8');

        const adminLogPath = process.env.VERCEL ? path.join(os.tmpdir(), 'admin_activity.log') : path.join(defaultLogDir, 'admin_activity.log');
        fs.appendFileSync(adminLogPath, formattedLine + '\n', 'utf8');
    } catch (err) {
        console.warn('[Audit Log Write Warning]:', err.message);
    }
}


const inMemoryOtps = new Map();



// ==========================================
// MESSAGE CRYPTO ENGINE (AES-256-GCM AT REST)
// ==========================================
const MESSAGE_ENCRYPTION_PREFIX = 'v1:';

function getMessageCryptoKey() {
    const rawKey = process.env.MESSAGE_ENCRYPTION_KEY || JWT_SECRET;
    return crypto.createHash('sha256').update(String(rawKey).trim()).digest();
}

function encryptMessagePayload(plainText) {
    if (plainText === null || plainText === undefined) return '';
    const textStr = String(plainText);
    try {
        const key = getMessageCryptoKey();
        const iv = crypto.randomBytes(12); // Standard 96-bit IV
        const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
        let encrypted = cipher.update(textStr, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const tag = cipher.getAuthTag().toString('hex');
        return `${MESSAGE_ENCRYPTION_PREFIX}${iv.toString('hex')}:${tag}:${encrypted}`;
    } catch (err) {
        console.error('[Crypto Error] Failed to encrypt message payload:', err.message);
        return textStr;
    }
}

function decryptMessagePayload(storedText) {
    if (!storedText || typeof storedText !== 'string') return '';
    if (!storedText.startsWith(MESSAGE_ENCRYPTION_PREFIX)) {
        // Return legacy plaintext directly
        return storedText;
    }
    try {
        const parts = storedText.substring(MESSAGE_ENCRYPTION_PREFIX.length).split(':');
        if (parts.length !== 3) {
            return storedText;
        }
        const [ivHex, tagHex, cipherHex] = parts;
        const key = getMessageCryptoKey();
        const iv = Buffer.from(ivHex, 'hex');
        const tag = Buffer.from(tagHex, 'hex');
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAuthTag(tag);
        let decrypted = decipher.update(cipherHex, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    } catch (err) {
        console.error('[Crypto Error] Decryption failure (integrity tag mismatch):', err.message);
        return '[Encrypted message - Decryption unavailable]';
    }
}

function hashOtp(identifier, rawOtp) {
    const salt = (process.env.OTP_SALT || JWT_SECRET).trim();
    return crypto.createHmac('sha256', salt).update(String(identifier).trim().toLowerCase() + ':' + String(rawOtp).trim()).digest('hex');
}

function generateSecureOtp() {
    return crypto.randomInt(100000, 1000000).toString();
}

async function saveOtp({ email, otp, durationMinutes = 10, isMongoConnected, OtpModel, db }) {
    const cleanEmail = email.trim().toLowerCase();
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);
    const createdAt = new Date();
    const otpHashed = hashOtp(cleanEmail, otp);

    if (isMongoConnected && OtpModel) {
        try {
            await OtpModel.deleteMany({ email: cleanEmail });
            await new OtpModel({
                email: cleanEmail,
                otp: otpHashed,
                expires_at: expiresAt,
                attempts: 0,
                created_at: createdAt
            }).save();
            return;
        } catch (err) {
            console.error('[OTP Storage] MongoDB Save Error:', err.message);
        }
    }

    if (db) {
        try {
            await db.run('DELETE FROM otps WHERE email = ?', [cleanEmail]);
            await db.run(
                'INSERT INTO otps (email, otp, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)',
                [cleanEmail, otpHashed, expiresAt.toISOString(), createdAt.toISOString()]
            );
            return;
        } catch (err) {
            console.error('[OTP Storage] SQLite Save Error:', err.message);
        }
    }

    inMemoryOtps.set(cleanEmail, { otp: otpHashed, expiresAt, attempts: 0, createdAt });
}

async function checkSendCooldown(email, { isMongoConnected, OtpModel, db, cooldownSeconds = 60 }) {
    const cleanEmail = email.trim().toLowerCase();
    let lastCreated = null;

    if (isMongoConnected && OtpModel) {
        try {
            const doc = await OtpModel.findOne({ email: cleanEmail }).lean();
            if (doc && doc.created_at) {
                lastCreated = new Date(doc.created_at).getTime();
            }
        } catch (err) {
            console.error('[OTP Cooldown] MongoDB lookup error:', err.message);
        }
    } else if (db) {
        try {
            const row = await db.get('SELECT created_at FROM otps WHERE email = ?', [cleanEmail]);
            if (row && row.created_at) {
                lastCreated = new Date(row.created_at).getTime();
            }
        } catch (err) {
            console.error('[OTP Cooldown] SQLite lookup error:', err.message);
        }
    }

    if (!lastCreated && inMemoryOtps.has(cleanEmail)) {
        lastCreated = inMemoryOtps.get(cleanEmail).createdAt.getTime();
    }

    if (lastCreated) {
        const elapsedSeconds = Math.floor((Date.now() - lastCreated) / 1000);
        if (elapsedSeconds < cooldownSeconds) {
            return { allowed: false, cooldownRemaining: cooldownSeconds - elapsedSeconds };
        }
    }

    return { allowed: true, cooldownRemaining: 0 };
}

async function checkPhoneSendCooldown(phone, { isMongoConnected, PhoneOtpModel, db, cooldownSeconds = 60 }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    let lastCreated = null;

    if (isMongoConnected && PhoneOtpModel) {
        try {
            const doc = await PhoneOtpModel.findOne({ phone: cleanPhone }).lean();
            if (doc && doc.created_at) {
                lastCreated = new Date(doc.created_at).getTime();
            }
        } catch (err) {
            console.error('[Phone OTP Cooldown] MongoDB lookup error:', err.message);
        }
    } else if (db) {
        try {
            const row = await db.get('SELECT created_at FROM phone_otps WHERE phone = ?', [cleanPhone]);
            if (row && row.created_at) {
                lastCreated = new Date(row.created_at).getTime();
            }
        } catch (err) {
            console.error('[Phone OTP Cooldown] SQLite lookup error:', err.message);
        }
    }

    if (!lastCreated && inMemoryPhoneOtps.has(cleanPhone)) {
        lastCreated = inMemoryPhoneOtps.get(cleanPhone).createdAt.getTime();
    }

    if (lastCreated) {
        const elapsedSeconds = Math.floor((Date.now() - lastCreated) / 1000);
        if (elapsedSeconds < cooldownSeconds) {
            return { allowed: false, cooldownRemaining: cooldownSeconds - elapsedSeconds };
        }
    }

    return { allowed: true, cooldownRemaining: 0 };
}

async function verifyOtp({ email, inputOtp, isMongoConnected, OtpModel, db }) {
    const cleanEmail = email.trim().toLowerCase();
    let record = null;

    if (isMongoConnected && OtpModel) {
        try {
            record = await OtpModel.findOne({ email: cleanEmail }).lean();
        } catch (err) {
            console.error('[OTP Verify] MongoDB lookup error:', err.message);
        }
    }

    if (!record && db) {
        try {
            const row = await db.get('SELECT * FROM otps WHERE email = ?', [cleanEmail]);
            if (row) {
                record = {
                    email: row.email,
                    otp: row.otp,
                    expires_at: new Date(row.expires_at),
                    attempts: row.attempts || 0
                };
            }
        } catch (err) {
            console.error('[OTP Verify] SQLite lookup error:', err.message);
        }
    }

    if (!record && inMemoryOtps.has(cleanEmail)) {
        const mem = inMemoryOtps.get(cleanEmail);
        record = {
            email: cleanEmail,
            otp: mem.otp,
            expires_at: mem.expiresAt,
            attempts: mem.attempts
        };
    }

    if (!record) {
        return { success: false, error: 'No verification code was sent to this email. Please request a new OTP.' };
    }

    const now = new Date();
    const expiresAt = new Date(record.expires_at);
    if (now > expiresAt) {
        await deleteOtp(cleanEmail, { isMongoConnected, OtpModel, db });
        return { success: false, error: 'OTP has expired. Please request a new verification code.' };
    }

    if (record.attempts >= 5) {
        await deleteOtp(cleanEmail, { isMongoConnected, OtpModel, db });
        return { success: false, error: 'Too many failed verification attempts. Please request a new OTP.' };
    }

    const expectedOtpVal = String(record.otp || '').trim();
    const calculatedHash = hashOtp(cleanEmail, inputOtp.trim());
    let isOtpMatch = false;

    if (expectedOtpVal.length === 64) {
        const aBuf = Buffer.from(calculatedHash);
        const bBuf = Buffer.from(expectedOtpVal);
        isOtpMatch = aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
    } else {
        isOtpMatch = (expectedOtpVal === inputOtp.trim());
    }

    if (isOtpMatch) {
        await deleteOtp(cleanEmail, { isMongoConnected, OtpModel, db });
        return { success: true };
    } else {
        const newAttempts = (record.attempts || 0) + 1;
        await incrementAttempts(cleanEmail, newAttempts, { isMongoConnected, OtpModel, db });
        const remaining = 5 - newAttempts;
        return { success: false, error: `Invalid OTP code. You have ${remaining} attempt(s) remaining.` };
    }
}

async function incrementAttempts(email, attempts, { isMongoConnected, OtpModel, db }) {
    if (isMongoConnected && OtpModel) {
        try { await OtpModel.updateOne({ email }, { attempts }); } catch (e) { }
    } else if (db) {
        try { await db.run('UPDATE otps SET attempts = ? WHERE email = ?', [attempts, email]); } catch (e) { }
    }
    if (inMemoryOtps.has(email)) {
        inMemoryOtps.get(email).attempts = attempts;
    }
}

async function deleteOtp(email, { isMongoConnected, OtpModel, db }) {
    if (isMongoConnected && OtpModel) {
        try { await OtpModel.deleteOne({ email }); } catch (e) { }
    }
    if (db) {
        try { await db.run('DELETE FROM otps WHERE email = ?', [email]); } catch (e) { }
    }
    inMemoryOtps.delete(email);
}

const EMAIL_VERIFICATION_VALIDITY_HOURS = 24;

async function markEmailAsVerified(email, token, durationHours = EMAIL_VERIFICATION_VALIDITY_HOURS) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationHours * 60 * 60 * 1000);
    serverVerifiedEmails.set(cleanEmail, {
        token: token || '',
        timestamp: now.getTime(),
        expiresAt: expiresAt.getTime()
    });

    if (isDbMongo() && VerifiedEmail) {
        try {
            await VerifiedEmail.findOneAndUpdate(
                { email: cleanEmail },
                { $set: { email: cleanEmail, token: token || '', verified_at: now, expires_at: expiresAt } },
                { upsert: true, new: true }
            );
        } catch (err) {
            console.error('[Email Verify Storage] MongoDB save error:', err.message);
        }
    }

    if (db) {
        try {
            await db.run(
                'INSERT OR REPLACE INTO verified_emails (email, token, verified_at, expires_at) VALUES (?, ?, ?, ?)',
                [cleanEmail, token || '', now.toISOString(), expiresAt.toISOString()]
            );
        } catch (err) {
            console.error('[Email Verify Storage] SQLite save error:', err.message);
        }
    }
}

async function isEmailVerifiedPersistently(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return false;

    const nowMs = Date.now();
    if (serverVerifiedEmails.has(cleanEmail)) {
        const entry = serverVerifiedEmails.get(cleanEmail);
        const expiryMs = entry.expiresAt || (entry.timestamp + EMAIL_VERIFICATION_VALIDITY_HOURS * 60 * 60 * 1000);
        if (nowMs < expiryMs) {
            return true;
        }
        serverVerifiedEmails.delete(cleanEmail);
    }

    if (isDbMongo() && VerifiedEmail) {
        try {
            const doc = await VerifiedEmail.findOne({ email: cleanEmail }).lean();
            if (doc && doc.expires_at && new Date(doc.expires_at).getTime() > nowMs) {
                serverVerifiedEmails.set(cleanEmail, {
                    token: doc.token || '',
                    timestamp: new Date(doc.verified_at || nowMs).getTime(),
                    expiresAt: new Date(doc.expires_at).getTime()
                });
                return true;
            }
        } catch (err) {
            console.error('[Email Verify Lookup] MongoDB lookup error:', err.message);
        }
    }

    if (db) {
        try {
            const row = await db.get('SELECT * FROM verified_emails WHERE email = ?', [cleanEmail]);
            if (row && row.expires_at && new Date(row.expires_at).getTime() > nowMs) {
                serverVerifiedEmails.set(cleanEmail, {
                    token: row.token || '',
                    timestamp: new Date(row.verified_at || nowMs).getTime(),
                    expiresAt: new Date(row.expires_at).getTime()
                });
                return true;
            }
        } catch (err) {
            console.error('[Email Verify Lookup] SQLite lookup error:', err.message);
        }
    }

    return false;
}

async function clearVerifiedEmailRecord(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    serverVerifiedEmails.delete(cleanEmail);
    if (isDbMongo() && VerifiedEmail) {
        try { await VerifiedEmail.deleteMany({ email: cleanEmail }); } catch (e) { }
    }
    if (db) {
        try { await db.run('DELETE FROM verified_emails WHERE email = ?', [cleanEmail]); } catch (e) { }
    }
}

const inMemoryPhoneOtps = new Map();
const verificationPhoneOtps = {};

async function savePhoneOtp({ phone, otp, durationMinutes = 10, isMongoConnected, PhoneOtpModel, db }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);
    const createdAt = new Date();

    if (isMongoConnected && PhoneOtpModel) {
        try {
            await PhoneOtpModel.deleteMany({ phone: cleanPhone });
            await new PhoneOtpModel({
                phone: cleanPhone,
                otp: hashOtp(cleanPhone, otp),
                expires_at: expiresAt,
                attempts: 0,
                created_at: createdAt
            }).save();
            return;
        } catch (err) {
            console.error('[Phone OTP Save] MongoDB error:', err.message);
        }
    }

    if (db) {
        try {
            await db.run('DELETE FROM phone_otps WHERE phone = ?', [cleanPhone]);
            const otpHashed = hashOtp(cleanPhone, otp);
            await db.run(
                'INSERT INTO phone_otps (phone, otp, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)',
                [cleanPhone, otpHashed, expiresAt.toISOString(), createdAt.toISOString()]
            );
            return;
        } catch (err) {
            console.error('[Phone OTP Save] SQLite error:', err.message);
        }
    }

    inMemoryPhoneOtps.set(cleanPhone, {
        otp: otpHashed,
        expiresAt,
        attempts: 0,
        createdAt
    });
}

async function verifyPhoneOtp({ phone, inputOtp, isMongoConnected, PhoneOtpModel, db }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    let record = null;

    if (isMongoConnected && PhoneOtpModel) {
        try {
            record = await PhoneOtpModel.findOne({ phone: cleanPhone }).lean();
        } catch (err) {
            console.error('[Phone OTP Verify] MongoDB lookup error:', err.message);
        }
    }

    if (!record && db) {
        try {
            const row = await db.get('SELECT * FROM phone_otps WHERE phone = ?', [cleanPhone]);
            if (row) {
                record = {
                    phone: row.phone,
                    otp: row.otp,
                    expires_at: new Date(row.expires_at),
                    attempts: row.attempts || 0
                };
            }
        } catch (err) {
            console.error('[Phone OTP Verify] SQLite lookup error:', err.message);
        }
    }

    if (!record && inMemoryPhoneOtps.has(cleanPhone)) {
        const mem = inMemoryPhoneOtps.get(cleanPhone);
        record = {
            phone: cleanPhone,
            otp: mem.otp,
            expires_at: mem.expiresAt,
            attempts: mem.attempts
        };
    }

    if (!record) {
        return { success: false, error: 'No verification code was sent to this phone number. Please request a new OTP.' };
    }

    const now = new Date();
    const expiresAt = new Date(record.expires_at);
    if (now > expiresAt) {
        await deletePhoneOtp(cleanPhone, { isMongoConnected, PhoneOtpModel, db });
        return { success: false, error: 'Phone OTP has expired. Please request a new verification code.' };
    }

    if (record.attempts >= 5) {
        await deletePhoneOtp(cleanPhone, { isMongoConnected, PhoneOtpModel, db });
        return { success: false, error: 'Too many failed verification attempts. Please request a new phone OTP.' };
    }

    const expectedPhoneOtpVal = String(record.otp || '').trim();
    const calculatedPhoneHash = hashOtp(cleanPhone, String(inputOtp || '').trim());
    let isPhoneOtpMatch = false;

    if (expectedPhoneOtpVal.length === 64) {
        const aBuf = Buffer.from(calculatedPhoneHash);
        const bBuf = Buffer.from(expectedPhoneOtpVal);
        isPhoneOtpMatch = aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
    } else {
        isPhoneOtpMatch = (expectedPhoneOtpVal === String(inputOtp || '').trim());
    }

    if (isPhoneOtpMatch) {
        await deletePhoneOtp(cleanPhone, { isMongoConnected, PhoneOtpModel, db });
        return { success: true };
    } else {
        const newAttempts = (record.attempts || 0) + 1;
        await incrementPhoneAttempts(cleanPhone, newAttempts, { isMongoConnected, PhoneOtpModel, db });
        const remaining = 5 - newAttempts;
        return { success: false, error: `Invalid phone OTP code. You have ${remaining} attempt(s) remaining.` };
    }
}

async function incrementPhoneAttempts(phone, attempts, { isMongoConnected, PhoneOtpModel, db }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    if (isMongoConnected && PhoneOtpModel) {
        try { await PhoneOtpModel.updateOne({ phone: cleanPhone }, { attempts }); } catch (e) { }
    } else if (db) {
        try { await db.run('UPDATE phone_otps SET attempts = ? WHERE phone = ?', [attempts, cleanPhone]); } catch (e) { }
    }
    if (inMemoryPhoneOtps.has(cleanPhone)) {
        inMemoryPhoneOtps.get(cleanPhone).attempts = attempts;
    }
}

async function deletePhoneOtp(phone, { isMongoConnected, PhoneOtpModel, db }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    if (isMongoConnected && PhoneOtpModel) {
        try { await PhoneOtpModel.deleteMany({ phone: cleanPhone }); } catch (e) { }
    }
    if (db) {
        try { await db.run('DELETE FROM phone_otps WHERE phone = ?', [cleanPhone]); } catch (e) { }
    }
    inMemoryPhoneOtps.delete(cleanPhone);
    delete verificationPhoneOtps[cleanPhone];
}


const DEFAULT_BREVO_API_KEY = (process.env.BREVO_API_KEY || '').trim();

async function sendEmail({ to, subject, text, html = null, attachments = [] }) {
    const recipient = Array.isArray(to) ? to.join(',') : to;
    console.log(`[Email] Dispatching email to: ${recipient.split('@')[1] || 'recipient'}`);


    if (html && typeof html === 'string') {
        const antiTrimNonce = `<span style="display:none !important; opacity:0; color:transparent; font-size:1px; line-height:1px; max-height:0px; max-width:0px; overflow:hidden; mso-hide:all;">[ID:${Date.now()}-${Math.floor(Math.random() * 10000)}]</span>`;
        if (html.includes('</div>')) {
            const lastIdx = html.lastIndexOf('</div>');
            html = html.substring(0, lastIdx) + antiTrimNonce + html.substring(lastIdx);
        } else {
            html += antiTrimNonce;
        }
    }

    const brevoApiKey = (process.env.BREVO_API_KEY || DEFAULT_BREVO_API_KEY).trim();
    const resendApiKey = process.env.RESEND_API_KEY || (process.env.EMAIL_API_KEY && process.env.EMAIL_API_KEY.startsWith('re_') ? process.env.EMAIL_API_KEY : null);
    const sendgridApiKey = process.env.SENDGRID_API_KEY;
    const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_FROM || 'libinesh444@gmail.com').trim();
    const senderName = (process.env.BREVO_SENDER_NAME || 'XPLOITX 2027').trim();
    const fromAddress = senderEmail.includes('<') ? senderEmail : `"${senderName}" <${senderEmail}>`;


    if (brevoApiKey) {
        console.log('[EmailService] Using Brevo HTTPS Email API (Vercel Serverless Ready)');
        try {
            const recipientList = (Array.isArray(to) ? to : [to]).map(e => ({ email: e }));

            const formattedAttachments = attachments.map(att => {
                let contentBase64 = '';
                if (typeof att.content === 'string') {
                    contentBase64 = att.content;
                } else if (Buffer.isBuffer(att.content)) {
                    contentBase64 = att.content.toString('base64');
                } else if (att.path && fs.existsSync(att.path)) {
                    contentBase64 = fs.readFileSync(att.path).toString('base64');
                }
                return {
                    name: att.filename || 'attachment.pdf',
                    content: contentBase64
                };
            }).filter(att => att.content);

            const payload = {
                sender: { name: senderName, email: senderEmail },
                to: recipientList,
                subject: subject,
                htmlContent: html || `<p>${text}</p>`,
                textContent: text
            };

            if (formattedAttachments.length > 0) {
                payload.attachment = formattedAttachments;
            }

            const response = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                    'api-key': brevoApiKey.trim(),
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (response.ok) {
                console.log(`[EmailService] ✅ Email delivered via Brevo HTTPS API. ID: ${data.messageId || data.id}`);
                return { success: true, messageId: data.messageId || data.id, provider: 'Brevo' };
            } else {
                console.error(`[EmailService] ❌ Brevo API Error (${response.status}):`, data);
            }
        } catch (err) {
            console.error('[EmailService] ❌ Exception calling Brevo HTTPS API:', err.message);
        }
    }


    if (resendApiKey) {
        console.log('[EmailService] Using Resend HTTPS Email API');
        try {
            const formattedAttachments = attachments.map(att => ({
                filename: att.filename,
                content: typeof att.content === 'string' ? att.content : Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content
            }));

            const payload = {
                from: process.env.EMAIL_FROM || 'XPLOITX 2027 <onboarding@resend.dev>',
                to: Array.isArray(to) ? to : [to],
                subject: subject,
                html: html || `<p>${text}</p>`,
                text: text
            };

            if (formattedAttachments.length > 0) {
                payload.attachments = formattedAttachments;
            }

            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${resendApiKey.trim()}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (response.ok) {
                console.log(`[EmailService] ✅ Email delivered via Resend. ID: ${data.id}`);
                return { success: true, messageId: data.id, provider: 'Resend' };
            } else {
                console.error(`[EmailService] ❌ Resend API Error:`, data);
            }
        } catch (err) {
            console.error('[EmailService] ❌ Exception calling Resend API:', err.message);
        }
    }


    if (sendgridApiKey) {
        console.log('[EmailService] Using SendGrid HTTPS Email API');
        try {
            const payload = {
                personalizations: [{ to: (Array.isArray(to) ? to : [to]).map(e => ({ email: e })) }],
                from: { email: senderEmail },
                subject: subject,
                content: [
                    { type: 'text/plain', value: text || '' },
                    ...(html ? [{ type: 'text/html', value: html }] : [])
                ]
            };

            const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${sendgridApiKey.trim()}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.status >= 200 && response.status < 300) {
                console.log('[EmailService] ✅ Email delivered via SendGrid.');
                return { success: true, provider: 'SendGrid' };
            } else {
                const errText = await response.text();
                console.error(`[EmailService] ❌ SendGrid API Error:`, errText);
            }
        } catch (err) {
            console.error('[EmailService] ❌ SendGrid Exception:', err.message);
        }
    }


    console.log('[EmailService] Using Nodemailer SMTP Transport');
    const smtpConfig = process.env.SMTP_HOST ? {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
        auth: {
            user: (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim(),
            pass: (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').replace(/\s+/g, '')
        },
        tls: { rejectUnauthorized: false },
        connectionTimeout: 8000,
        greetingTimeout: 5000,
        socketTimeout: 8000
    } : {
        service: 'gmail',
        auth: {
            user: (process.env.EMAIL_USER || '').trim(),
            pass: (process.env.EMAIL_PASS || '').replace(/\s+/g, '')
        },
        tls: { rejectUnauthorized: false },
        connectionTimeout: 8000,
        greetingTimeout: 5000,
        socketTimeout: 8000
    };

    try {
        const transporter = nodemailer.createTransport(smtpConfig);
        const mailOptions = {
            from: fromAddress,
            to: to,
            subject: subject,
            text: text,
            html: html
        };

        if (attachments && attachments.length > 0) {
            mailOptions.attachments = attachments;
        }

        const sendPromise = transporter.sendMail(mailOptions);
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error("SMTP connection timed out.")), 9000)
        );

        const info = await Promise.race([sendPromise, timeoutPromise]);
        console.log("[EmailService] ✅ Email sent via SMTP: %s", info.messageId);
        return { success: true, messageId: info.messageId, provider: 'SMTP' };
    } catch (error) {
        console.error("[EmailService] ❌ SMTP Error:", error.message);
        return { success: false, error: error.message, provider: 'SMTP' };
    }
}

async function sendSMS({ to, message, otp }) {
    const cleanPhone = String(to || '').replace(/\D/g, '').slice(-10);
    const fullPhone = '+91' + cleanPhone;
    const brevoApiKey = (process.env.BREVO_API_KEY || DEFAULT_BREVO_API_KEY).trim();
    const twilioSid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
    const twilioAuth = (process.env.TWILIO_AUTH_TOKEN || '').trim();
    const twilioFrom = (process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_FROM || '').trim();
    const fast2smsKey = (process.env.FAST2SMS_API_KEY || '').trim();
    const msg91Key = (process.env.MSG91_AUTH_KEY || '').trim();
    const smsContent = message || `Your XPLOITX 2027 verification code is: ${otp}. Valid for 10 minutes.`;

    // 1. Brevo Transactional SMS
    if (brevoApiKey) {
        try {
            console.log(`[SMS Service] Dispatching Brevo Transactional SMS to 91${cleanPhone}`);
            const brevoRes = await fetch('https://api.brevo.com/v3/transactionalSMS/send', {
                method: 'POST',
                headers: {
                    'accept': 'application/json',
                    'content-type': 'application/json',
                    'api-key': brevoApiKey
                },
                body: JSON.stringify({
                    type: 'transactional',
                    sender: 'XPLOITX',
                    recipient: '91' + cleanPhone,
                    content: smsContent
                })
            });
            const smsData = await brevoRes.json().catch(() => ({}));
            if (brevoRes.ok && (smsData.reference || smsData.messageId)) {
                console.log(`[SMS Service] ✅ Brevo SMS sent to 91${cleanPhone}`);
                return { success: true, provider: 'Brevo', reference: smsData.reference || smsData.messageId };
            }
            console.warn(`[SMS Service] Brevo SMS response (${brevoRes.status}):`, smsData);
        } catch (e) {
            console.warn('[SMS Service] Brevo SMS exception:', e.message);
        }
    }

    // 2. Twilio SMS
    if (twilioSid && twilioAuth && twilioFrom) {
        try {
            console.log(`[SMS Service] Dispatching Twilio SMS to ${fullPhone}`);
            const authHeader = 'Basic ' + Buffer.from(`${twilioSid}:${twilioAuth}`).toString('base64');
            const twilioRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
                method: 'POST',
                headers: {
                    'Authorization': authHeader,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams({
                    To: fullPhone,
                    From: twilioFrom,
                    Body: smsContent
                }).toString()
            });
            const twilioData = await twilioRes.json().catch(() => ({}));
            if (twilioRes.ok && twilioData.sid) {
                console.log(`[SMS Service] ✅ Twilio SMS sent: ${twilioData.sid}`);
                return { success: true, provider: 'Twilio', sid: twilioData.sid };
            }
            console.warn(`[SMS Service] Twilio SMS failed (${twilioRes.status}):`, twilioData);
        } catch (e) {
            console.warn('[SMS Service] Twilio SMS exception:', e.message);
        }
    }

    // 3. Fast2SMS
    if (fast2smsKey) {
        try {
            console.log(`[SMS Service] Dispatching Fast2SMS to ${cleanPhone}`);
            const fastRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
                method: 'POST',
                headers: {
                    'authorization': fast2smsKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    route: 'v3',
                    sender_id: 'TXTIND',
                    message: smsContent,
                    language: 'english',
                    flash: 0,
                    numbers: cleanPhone
                })
            });
            const fastData = await fastRes.json().catch(() => ({}));
            if (fastRes.ok && (fastData.return === true || fastData.status_code === 200)) {
                console.log(`[SMS Service] ✅ Fast2SMS sent to ${cleanPhone}`);
                return { success: true, provider: 'Fast2SMS' };
            }
            console.warn(`[SMS Service] Fast2SMS error:`, fastData);
        } catch (e) {
            console.warn('[SMS Service] Fast2SMS exception:', e.message);
        }
    }

    // 4. MSG91
    if (msg91Key) {
        try {
            console.log(`[SMS Service] Dispatching MSG91 OTP to 91${cleanPhone}`);
            const msg91Res = await fetch(`https://control.msg91.com/api/v5/otp?template_id=${process.env.MSG91_TEMPLATE_ID || ''}&mobile=91${cleanPhone}&authkey=${msg91Key}&otp=${otp}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const msg91Data = await msg91Res.json().catch(() => ({}));
            if (msg91Res.ok && msg91Data.type === 'success') {
                console.log(`[SMS Service] ✅ MSG91 OTP sent to 91${cleanPhone}`);
                return { success: true, provider: 'MSG91' };
            }
            console.warn(`[SMS Service] MSG91 error:`, msg91Data);
        } catch (e) {
            console.warn('[SMS Service] MSG91 exception:', e.message);
        }
    }

    // 5. Fallback Mock / Console dispatch (development or missing keys)
    console.log(`[SMS Service (Mock/Console)] 📱 Code for +91${cleanPhone}: ${otp} | Content: "${smsContent}"`);
    return { success: true, provider: 'Mock', message: 'SMS logged to console (no active SMS provider keys configured).' };
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const IS_VERCEL_SERVERLESS = process.env.VERCEL === '1' || !!process.env.VERCEL_ENV;

// Lightweight built-in gzip compression for API JSON payloads > 1KB to minimize Fast Origin Transfer
app.use('/api', (req, res, next) => {
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    if (!/\bgzip\b/i.test(acceptEnc)) return next();
    const origJson = res.json.bind(res);
    res.json = (body) => {
        if (res.headersSent) return origJson(body);
        try {
            const raw = Buffer.from(JSON.stringify(body), 'utf8');
            if (raw.length < 1024) return origJson(body);
            const gz = zlib.gzipSync(raw, { level: 6 });
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            return res.send(gz);
        } catch {
            return origJson(body);
        }
    };
    next();
});

// Fast, zero-stream-bug gzip middleware for static web assets when running outside Vercel CDN
if (!IS_VERCEL_SERVERLESS) {
const gzStaticCache = new Map();
const gzMimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8'
};
const gzSearchDirs = [
    path.join(__dirname, '../frontend'),
    path.join(__dirname, '../frontend/pages'),
    path.join(__dirname, '../frontend/css'),
    path.join(__dirname, '../frontend/js'),
    path.join(__dirname, '../frontend/assets'),
    path.join(__dirname, '../frontend/assets/brand'),
    path.join(__dirname, '../public')
];

app.use(async (req, res, next) => {
    if (req.method !== 'GET' || !/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) return next();
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();

    let cleanPath = req.path;
    if (cleanPath === '/' || cleanPath === '/home' || cleanPath === '/index') cleanPath = '/index.html';
    else if (!path.extname(cleanPath) && /^\/[a-z0-9-]+$/i.test(cleanPath)) cleanPath = `${cleanPath}.html`;

    const ext = path.extname(cleanPath).toLowerCase();
    const mime = gzMimeMap[ext];
    if (!mime) return next();

    const relPath = cleanPath.replace(/^\/+/, '');
    if (relPath.includes('..')) return next();

    try {
        for (const base of gzSearchDirs) {
            const fullPath = path.resolve(base, relPath);
            if (!fullPath.startsWith(path.resolve(base))) continue;
            if (!fs.existsSync(fullPath)) continue;
            const stat = await fs.promises.stat(fullPath);
            if (!stat.isFile() || stat.size < 1024 || stat.size > 2 * 1024 * 1024) continue;

            const cacheKey = `${fullPath}:${stat.mtimeMs}`;
            let gzBuf = gzStaticCache.get(cacheKey);
            if (!gzBuf) {
                const raw = await fs.promises.readFile(fullPath);
                gzBuf = zlib.gzipSync(raw, { level: 6 });
                if (gzStaticCache.size > 80) gzStaticCache.clear();
                gzStaticCache.set(cacheKey, gzBuf);
            }

            res.setHeader('Content-Type', mime);
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            res.setHeader('Cache-Control', ext === '.html'
                ? 'public, max-age=0, must-revalidate'
                : 'public, max-age=86400, stale-while-revalidate=604800');
            return res.send(gzBuf);
        }
    } catch (_) {
        // Fall through cleanly to express.static
    }
    next();
});
}

// Enforce HTTPS and canonical www host redirection in production behind reverse proxies
app.use((req, res, next) => {
    const isProdHostCheck = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || !!process.env.VERCEL_ENV;
    if (isProdHostCheck) {
        const host = String(req.headers.host || '').toLowerCase().split(':')[0];
        const proto = req.headers['x-forwarded-proto'];
        const isGetHead = req.method === 'GET' || req.method === 'HEAD';
        const isApiPath = req.url && req.url.startsWith('/api/');
        if (host === 'xploitxctf.me' && isGetHead && !isApiPath) {
            return res.redirect(308, `https://www.xploitxctf.me${req.originalUrl || req.url}`);
        }
        if (proto && proto.toLowerCase() !== 'https') {
            return res.redirect(301, `https://${req.headers.host}${req.originalUrl || req.url}`);
        }
    }
    next();
});

app.use((req, res, next) => {
    if (req.url && req.url.includes('/api/auth/')) {
        console.log(`[AUTH API] ${req.method} ${req.url} from ${req.ip} (Origin: ${req.headers.origin || 'none'})`);
    }
    next();
});

const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL;

app.use(helmet({
    contentSecurityPolicy: isProduction ? {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "blob:", "https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net", "https://unpkg.com"],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://use.fontawesome.com"],
            styleSrcElem: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://use.fontawesome.com"],
            fontSrc: ["'self'", "data:", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com", "https://use.fontawesome.com"],
            imgSrc: ["'self'", "data:", "https://raw.githubusercontent.com", "https://img.icons8.com", "https://api.qrserver.com", "https://quickchart.io", "blob:", "https://*.google.com", "https://*.gstatic.com", "https://*.googleapis.com"],
            connectSrc: ["'self'", "blob:", "data:", "https://xploitx-backend.onrender.com", "https://quickchart.io", "https://*.google.com", "https://*.googleapis.com"],
            frameSrc: ["'self'", "https://www.google.com", "https://maps.google.com", "https://*.google.com"],
            workerSrc: ["'self'", "blob:"],
            frameAncestors: ["'none'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            upgradeInsecureRequests: null
        }
    } : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: { action: 'deny' },
    hsts: {
        maxAge: isProduction ? 31536000 : 100,
        includeSubDomains: true,
        preload: true
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    permittedCrossDomainPolicies: { permittedPolicies: 'none' }
}));

app.use((req, res, next) => {
    res.setHeader('Strict-Transport-Security', (process.env.NODE_ENV === 'production' || process.env.VERCEL) ? 'max-age=31536000; includeSubDomains; preload' : 'max-age=100');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});


const allowedOrigins = [
    'https://xploitxctf.me',
    'https://www.xploitxctf.me',
    'https://xploitx-2027.vercel.app',
    'https://xploitx-2027-sepia.vercel.app',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : null,
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Disallow 'null' and 'file://' to prevent sandboxed iframe exploitation
        if (
            !origin ||
            origin.startsWith('http://localhost') ||
            origin.startsWith('http://127.0.0.1') ||
            allowedOrigins.includes(origin)
        ) {
            callback(null, true);
        } else {
            callback(new Error('CORS Policy Blocked: Access from origin ' + origin + ' is not allowed'));
        }
    },
    credentials: true
}));

app.use(bodyParser.json({ limit: '5mb' }));


app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object') {
        mongoSanitize.sanitize(req.body, { replaceWith: '_' });
    }
    if (req.params && typeof req.params === 'object') {
        mongoSanitize.sanitize(req.params, { replaceWith: '_' });
    }
    next();
});


const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    skip: () => process.env.NODE_ENV !== 'production',
    handler: (req, res) => {
        const clientIp = (req.headers['x-forwarded-for'] ? req.headers['x-forwarded-for'].split(',')[0].trim() : (req.ip || req.socket.remoteAddress || '127.0.0.1')).replace(/^::ffff:/, '');
        console.warn(`[SECURITY ALERT] Admin login brute-force threshold exceeded for IP: ${clientIp}`);
        logActivity('SECURITY ALERT', `Brute-force lockout triggered on /api/admin/login from IP: ${clientIp}`);
        res.status(429).json({ error: 'Too many failed admin login attempts. Terminal locked for 15 minutes.' });
    },
    standardHeaders: true,
    legacyHeaders: false
});

const attendanceLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skip: () => process.env.NODE_ENV !== 'production',
    message: { error: 'Too many attendance login attempts. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false
});

const otpRequestLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 5 : 50,
    message: { error: 'Too many OTP requests. Please wait 10 minutes.' },
    standardHeaders: true,
    legacyHeaders: false
});

const otpVerifyLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 10 : 50,
    message: { error: 'Too many OTP verification attempts. Please wait 10 minutes.' },
    standardHeaders: true,
    legacyHeaders: false
});

const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 5 : 50,
    message: { error: 'Registration limit reached for this IP. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false
});

const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 10 : 50,
    message: { error: 'Upload limit reached. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false
});

const emailCheckLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 25 : 100,
    message: { error: 'Too many email checks from this IP. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false
});

const draftRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 25 : 100,
    message: { error: 'Too many draft requests. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false
});

const paymentUploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 10 : 50,
    message: { error: 'Too many payment proof upload attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false
});

const qrRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 60 : 300,
    message: { error: 'Too many QR generation requests. Please slow down.' },
    standardHeaders: true,
    legacyHeaders: false
});

const portalLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 15 : 100,
    message: { error: 'Too many portal login attempts. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false
});

const portalRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 20 : 100,
    message: { error: 'Too many change requests. Please wait a few minutes before submitting another request.' },
    standardHeaders: true,
    legacyHeaders: false
});

const apiGeneralLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 500 : 5000,
    skip: (req) => {
        if (req.path.startsWith('/core/') || req.headers['authorization']) return true;
        return false;
    },
    message: { error: 'Too many API requests from this IP. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false
});
app.use('/api/', apiGeneralLimiter);



app.use((req, res, next) => {
    const reqPath = (req.path || '').toLowerCase();

    // Active honeypot to detect and neutralize malicious web scanners
    const honeypotTraps = [
        '/wp-admin', '/wp-login', '/phpmyadmin', '/pma', '/admin.php',
        '/.env', '/.git', '/.aws', '/config.json', '/id_rsa', '/web.config',
        '/.well-known/security.txt', '/eval-stdin.php', '/solr', '/actuator'
    ];

    if (honeypotTraps.some(trap => reqPath.includes(trap))) {
        const clientIp = (req.headers['x-forwarded-for'] ? req.headers['x-forwarded-for'].split(',')[0].trim() : (req.ip || '127.0.0.1')).replace(/^::ffff:/, '');
        console.warn(`[HONEYPOT TRIGGERED] Intercepted hostile scan for ${req.path} from IP: ${clientIp}`);
        logActivity('HONEYPOT INTERCEPT', `Hostile scan attempt blocked: "${req.path}" from IP: ${clientIp}`);
        return res.status(403).json({ error: '403 Forbidden: Hostile probe detected and logged to security audit trail.' });
    }

    if (
        reqPath.includes('.env') ||
        reqPath.includes('.git') ||
        reqPath.includes('.db') ||
        reqPath.includes('.json') ||
        reqPath.includes('.log') ||
        reqPath.includes('.key') ||
        reqPath.includes('.pem') ||
        reqPath.includes('.sqlite') ||
        reqPath.includes('node_modules') ||
        reqPath.includes('package.json')
    ) {
        return res.status(403).json({ error: '403 Forbidden: Access to sensitive system file is strictly prohibited.' });
    }

    if (reqPath === '/uploads' || reqPath === '/uploads/' || reqPath === '/backend' || reqPath === '/backend/') {
        return res.status(403).json({ error: '403 Forbidden: Directory browsing is prohibited.' });
    }

    next();
});


const IS_PROD_RUNTIME = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || !!process.env.VERCEL_ENV;
const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (secret && secret.trim().length >= 16) {
        return secret.trim();
    }
    if (IS_PROD_RUNTIME) {
        throw new Error('[SECURITY GUARD] Fatal: JWT_SECRET environment variable must be configured in production (min 16 characters).');
    }
    if (!global._ephemeralJwtSecret) {
        global._ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
    }
    return global._ephemeralJwtSecret;
};

const JWT_SECRET = getJwtSecret();
const HAS_CONFIGURED_JWT_SECRET = !!(process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0);

if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || !!process.env.VERCEL_ENV) {
    const configuredAdmins = [
        process.env.ADMIN_PASS_ADMINISTRATOR,
        process.env.ADMIN_PASS_JESIN,
        process.env.ADMIN_PASS_ASHISH,
        process.env.ADMIN_PASS_MADHU,
        process.env.ADMIN_PASS_JESHWANTH
    ].filter(v => typeof v === 'string' && v.trim().length > 0);
    if (configuredAdmins.length === 0) {
        throw new Error('[SECURITY GUARD] Fatal: At least one ADMIN_PASS_* environment variable must be configured in production.');
    }
    if (!process.env.MONGODB_URI || !process.env.MONGODB_URI.trim()) {
        throw new Error('[SECURITY GUARD] Fatal: MONGODB_URI environment variable must be configured in production.');
    }
}


const parseCookies = (req) => {
    const list = {};
    const rc = req && req.headers && req.headers.cookie;
    if (rc) {
        rc.split(';').forEach(cookie => {
            const parts = cookie.split('=');
            if (parts.length >= 2) {
                list[parts[0].trim()] = decodeURIComponent(parts.slice(1).join('=').trim());
            }
        });
    }
    return list;
};


const isAttendanceAuthenticated = (req) => {
    try {
        const authHeader = req.headers && req.headers['authorization'];
        const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
        if (!bearerToken) return false;

        const decoded = jwt.verify(bearerToken, JWT_SECRET, { algorithms: ['HS256'] });
        if (decoded && decoded.username && (decoded.role === 'admin' || decoded.scope === 'attendance')) {
            return decoded;
        }
        return false;
    } catch (e) {
        return false;
    }
};


const verifyAttendanceAuth = (req, res, next) => {
    const authHeader = req.headers && req.headers['authorization'];
    const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    if (!bearerToken) {
        return res.status(401).json({ error: 'Unauthorized: Valid attendance authentication token required.' });
    }

    try {
        const decoded = jwt.verify(bearerToken, JWT_SECRET, { algorithms: ['HS256'] });
        if (decoded && decoded.username && (decoded.role === 'admin' || decoded.scope === 'attendance')) {
            req.user = decoded;
            return next();
        }
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions for attendance terminal.' });
    } catch (e) {
        return res.status(403).json({ error: 'Forbidden: Invalid or expired attendance token.' });
    }
};



const verifyAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers && req.headers['authorization'];
        const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : (req.query && req.query.token ? req.query.token : null);
        const apiKey = (req.headers && (req.headers['x-api-key'] || req.headers['x-token'])) || (req.query && req.query.api_key ? req.query.api_key : null);

        // Check if private API key is configured and matches
        const configuredApiKey = (process.env.API_KEY || process.env.XPLOITX_API_KEY || '').trim();
        const providedKey = (apiKey ? String(apiKey).trim() : null) ||
            (bearerToken && configuredApiKey && bearerToken === configuredApiKey ? bearerToken : null);

        if (configuredApiKey && providedKey) {
            const keyBuffer = Buffer.from(providedKey);
            const expectedBuffer = Buffer.from(configuredApiKey);
            if (keyBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(keyBuffer, expectedBuffer)) {
                req.user = { username: 'API_KEY_SERVICE', role: 'admin' };
                return next();
            }
        }

        if (!bearerToken) {
            res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            return res.status(401).json({ error: 'Unauthorized: Admin authentication token or private API key required.' });
        }

        // Check revoked tokens blacklist
        if (isDbMongo()) {
            const tokenHash = crypto.createHash('sha256').update(bearerToken).digest('hex');
            const isRevoked = await RevokedToken.findOne({ token_hash: tokenHash }).lean();
            if (isRevoked) {
                res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
                return res.status(401).json({ error: 'Session has been invalidated. Please sign in again.' });
            }
        } else if (db) {
            const tokenHash = crypto.createHash('sha256').update(bearerToken).digest('hex');
            const isRevoked = await db.get("SELECT 1 FROM revoked_tokens WHERE token_hash = ?", [tokenHash]);
            if (isRevoked) {
                res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
                return res.status(401).json({ error: 'Session has been invalidated. Please sign in again.' });
            }
        }

        jwt.verify(bearerToken, JWT_SECRET, { algorithms: ['HS256'] }, (err, user) => {
            if (err || !user || !user.username || user.role !== 'admin') {
                res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
                res.setHeader('Pragma', 'no-cache');
                res.setHeader('Expires', '0');
                return res.status(403).json({ error: 'Forbidden: Valid admin authorization required.' });
            }
            req.user = user;
            next();
        });
    } catch (authErr) {
        console.error('verifyAdmin catch error:', authErr);
        return res.status(401).json({ error: 'Authentication verification failed.' });
    }
};

const verifyTeamAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers && req.headers['authorization'];
        const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : (req.query && req.query.token ? req.query.token : null);

        if (!bearerToken) {
            res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            return res.status(401).json({ error: 'Authentication required. Please sign in to your team portal.' });
        }

        // Check revoked tokens blacklist
        if (isDbMongo()) {
            const tokenHash = crypto.createHash('sha256').update(bearerToken).digest('hex');
            const isRevoked = await RevokedToken.findOne({ token_hash: tokenHash }).lean();
            if (isRevoked) {
                res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
                return res.status(401).json({ error: 'Session has been invalidated. Please sign in again.' });
            }
        } else if (db) {
            const tokenHash = crypto.createHash('sha256').update(bearerToken).digest('hex');
            const isRevoked = await db.get("SELECT 1 FROM revoked_tokens WHERE token_hash = ?", [tokenHash]);
            if (isRevoked) {
                res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
                return res.status(401).json({ error: 'Session has been invalidated. Please sign in again.' });
            }
        }

        jwt.verify(bearerToken, JWT_SECRET, { algorithms: ['HS256'] }, (err, payload) => {
            if (err || !payload || payload.type !== 'team_portal' || !payload.team_id || !payload.team_db_id) {
                res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
                res.setHeader('Pragma', 'no-cache');
                res.setHeader('Expires', '0');
                return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
            }
            req.teamUser = payload;
            next();
        });
    } catch (authErr) {
        console.error('verifyAdmin catch error:', authErr);
        return res.status(401).json({ error: 'Authentication verification failed.' });
    }
};

if (!IS_VERCEL_SERVERLESS) {
app.get(['/portal', '/portal.html'], (req, res) => {
    const filePath = fs.existsSync(path.join(__dirname, '../frontend/pages/portal.html'))
        ? path.join(__dirname, '../frontend/pages/portal.html')
        : path.join(__dirname, '../public/portal.html');
    res.sendFile(filePath);
});

app.get(['/attendance', '/attendance.html'], (req, res) => {
    const attendancePath = fs.existsSync(path.join(__dirname, '../frontend/pages/attendance.html'))
        ? path.join(__dirname, '../frontend/pages/attendance.html')
        : path.join(__dirname, '../public/attendance.html');
    res.sendFile(attendancePath);
});

app.get(['/attendance-login', '/attendance-login.html'], (req, res) => {
    res.redirect('/attendance');
});

app.get(['/register', '/register.html'], (req, res) => {
    const filePath = fs.existsSync(path.join(__dirname, '../frontend/pages/register.html'))
        ? path.join(__dirname, '../frontend/pages/register.html')
        : path.join(__dirname, '../public/register.html');
    res.sendFile(filePath);
});

app.get(['/register-international', '/register-international.html'], (req, res) => {
    const filePath = fs.existsSync(path.join(__dirname, '../frontend/pages/register-international.html'))
        ? path.join(__dirname, '../frontend/pages/register-international.html')
        : path.join(__dirname, '../public/register-international.html');
    res.sendFile(filePath);
});

app.get(['/register-national', '/register-national.html'], (req, res) => {
    const filePath = fs.existsSync(path.join(__dirname, '../frontend/pages/register-national.html'))
        ? path.join(__dirname, '../frontend/pages/register-national.html')
        : path.join(__dirname, '../public/register-national.html');
    res.sendFile(filePath);
});
}

app.get('/api/health', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.json({
        status: 'ok',
        service: 'xploitx-api',
        commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
        timestamp: new Date().toISOString()
    });
});

app.get('/api/core/system.js', (req, res) => {
    res.type('application/javascript');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(path.join(__dirname, 'assets/script.js'));
});

app.get('/api/core/registration.js', (req, res) => {
    res.type('application/javascript');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(path.join(__dirname, 'assets/register.js'));
});

// Google Search Console Verification Endpoint
app.get('/google055d25ee15558478.html', (req, res) => {
    res.type('text/html');
    res.send('google-site-verification: google055d25ee15558478.html');
});
app.get('/google055d25ee15558478', (req, res) => {
    res.type('text/html');
    res.send('google-site-verification: google055d25ee15558478.html');
});

// Structured Frontend Serving Architecture (served by Vercel Static CDN in serverless; Express static locally/Render)
if (!IS_VERCEL_SERVERLESS) {
const staticCacheOpts = {
    etag: true,
    setHeaders: (res, filePath) => {
        if (/\.html?$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        } else {
            res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
        }
    }
};
const staticHtmlCacheOpts = { ...staticCacheOpts, extensions: ['html'] };

const frontendDir = path.join(__dirname, '../frontend');
if (fs.existsSync(frontendDir)) {
    // 1. Explicit subfolder static mounts
    app.use('/pages', express.static(path.join(frontendDir, 'pages'), staticHtmlCacheOpts));
    app.use('/css', express.static(path.join(frontendDir, 'css'), staticCacheOpts));
    app.use('/js', express.static(path.join(frontendDir, 'js'), staticCacheOpts));
    app.use('/assets', express.static(path.join(frontendDir, 'assets'), staticCacheOpts));

    // 2. Direct root mounting for backward compatibility with existing relative URLs
    app.use(express.static(frontendDir, staticHtmlCacheOpts));
    app.use(express.static(path.join(frontendDir, 'pages'), staticHtmlCacheOpts));
    app.use(express.static(path.join(frontendDir, 'css'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'js'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets/brand'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets/gallery'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets/tracks'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets/sponsors'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets/team'), staticCacheOpts));
    app.use(express.static(path.join(frontendDir, 'assets/docs'), staticCacheOpts));
}

// 3. Fallback to public/ if present
if (fs.existsSync(path.join(__dirname, '../public'))) {
    app.use(express.static(path.join(__dirname, '../public'), staticHtmlCacheOpts));
}
}


const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    try {
        fs.mkdirSync(uploadsDir, { recursive: true });
    } catch (e) {
        console.warn("Could not create uploads directory:", e.message);
    }
}


app.use('/uploads', verifyAdmin, express.static(path.join(__dirname, 'uploads'), {
    dotfiles: 'ignore',
    index: false,
    setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', "default-src 'none'");
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
    }
}));

app.use('/uploads', verifyAdmin, express.static(path.join(os.tmpdir(), 'uploads'), {
    dotfiles: 'ignore',
    index: false,
    setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', "default-src 'none'");
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
    }
}));


function sendTeamPaymentProofResponse(res, team) {
    if (!team) return false;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    // 1. Prefer persistent DB base64 image (survives serverless ephemeral storage)
    const rawData = team.payment_proof_data || (team.payment_proof && team.payment_proof.startsWith('data:') ? team.payment_proof : null);
    if (rawData && typeof rawData === 'string') {
        const trimmed = rawData.trim();
        const matches = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
        if (matches) {
            const mimeType = matches[1] === 'image/jpg' ? 'image/jpeg' : matches[1];
            const imgBuffer = Buffer.from(matches[2].replace(/\s+/g, ''), 'base64');
            res.set('Content-Type', mimeType);
            res.send(imgBuffer);
            return true;
        }
        // Fallback if stored as raw base64 without data URI prefix
        if (!trimmed.startsWith('/') && !trimmed.startsWith('http') && trimmed.length > 64) {
            const imgBuffer = Buffer.from(trimmed.replace(/\s+/g, ''), 'base64');
            const magic = verifyImageMagicBytes(imgBuffer);
            res.set('Content-Type', (magic && magic.mime) ? magic.mime : 'image/jpeg');
            res.send(imgBuffer);
            return true;
        }
    }

    // 2. Fallback to disk file path if present
    if (
        team.payment_proof &&
        team.payment_proof !== 'NOT_PROVIDED' &&
        team.payment_proof !== 'INLINE_BASE64' &&
        !team.payment_proof.startsWith('data:') &&
        !team.payment_proof.startsWith('/api/')
    ) {
        const proofFile = path.basename(team.payment_proof);
        const dirs = [path.resolve(__dirname, 'uploads'), path.resolve(os.tmpdir(), 'uploads')];
        for (const dir of dirs) {
            const candidate = path.resolve(dir, proofFile);
            if (candidate.startsWith(dir) && fs.existsSync(candidate)) {
                res.sendFile(candidate, { maxAge: 0 });
                return true;
            }
        }
    }
    return false;
}

app.get('/api/admin/payment-proof/:teamId', verifyAdmin, async (req, res) => {
    try {
        if (!isDbMongo() && !db) {
            await initialiseDBAndServer();
        }
        const rawId = String(req.params.teamId || '').trim();
        if (!rawId) return res.status(400).json({ error: 'Missing teamId parameter.' });

        let team = null;
        if (isDbMongo()) {
            const escapedId = rawId.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            team = await Team.findOne({
                $or: [
                    { team_id: rawId },
                    { team_id: { $regex: `^${escapedId}$`, $options: 'i' } }
                ]
            }).lean();
        } else if (db) {
            team = await db.get(`SELECT * FROM teams WHERE UPPER(team_id) = UPPER(?)`, [rawId]);
        }

        if (!team) return res.status(404).send('Team not found');
        if (sendTeamPaymentProofResponse(res, team)) return;
        return res.status(404).send('Payment proof not uploaded or unavailable');
    } catch (e) {
        console.error('[Admin Payment Proof] Lookup error:', e.message);
        return res.status(500).send('Failed to retrieve payment proof');
    }
});

app.get('/uploads/:filename', verifyAdmin, async (req, res) => {
    const rawFilename = req.params.filename;
    if (!rawFilename || typeof rawFilename !== 'string' || !/^[a-zA-Z0-9_\-\.]+$/.test(rawFilename)) {
        return res.status(400).json({ error: '400 Bad Request: Invalid filename syntax.' });
    }
    const filename = path.basename(rawFilename);
    const ext = path.extname(filename).toLowerCase();

    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf'];
    if (!allowedExtensions.includes(ext)) {
        return res.status(403).json({ error: '403 Forbidden: File type execution or access prohibited.' });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const localDir = path.resolve(__dirname, 'uploads');
    const localPath = path.resolve(localDir, filename);
    const tmpDir = path.resolve(os.tmpdir(), 'uploads');
    const tmpPath = path.resolve(tmpDir, filename);

    if (localPath.startsWith(localDir) && fs.existsSync(localPath)) {
        return res.sendFile(localPath, { maxAge: 0 });
    } else if (tmpPath.startsWith(tmpDir) && fs.existsSync(tmpPath)) {
        return res.sendFile(tmpPath, { maxAge: 0 });
    }


    try {
        if (!isDbMongo() && !db) {
            await initialiseDBAndServer();
        }
        const baseNameNoExt = path.basename(filename, ext);
        const fullMatch = baseNameNoExt.replace(/[^a-zA-Z0-9_-]/g, '');
        const splitTeamId = baseNameNoExt.split('_')[0].replace(/[^a-zA-Z0-9_-]/g, '');
        const escapedFilename = filename.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        let team = null;

        if (isDbMongo()) {
            team = await Team.findOne({
                $or: [
                    { payment_proof: filename },
                    { payment_proof: { $regex: escapedFilename, $options: 'i' } },
                    { team_id: fullMatch },
                    { team_id: splitTeamId }
                ]
            }).lean();
        } else if (db) {
            team = await db.get(
                `SELECT * FROM teams WHERE payment_proof LIKE ? OR team_id IN (?, ?)`,
                [`%${filename}%`, fullMatch, splitTeamId]
            );
        }

        if (sendTeamPaymentProofResponse(res, team)) return;
    } catch (dbErr) {
        console.error('[Upload Serve] DB Fallback lookup error:', dbErr.message);
    }

    return res.status(404).send('File not found');
});


app.use(async (req, res, next) => {
    try {
        if (!isDbMongo() && !db) {
            if (!dbInitPromise) {
                dbInitPromise = initialiseDBAndServer();
            }
            await dbInitPromise;
        }
    } catch (e) {
        console.error('Middleware DB connect error:', e.message);
    } finally {
        dbInitPromise = null;
    }
    next();
});


const multer = require('multer');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let uploadDir;
        if (process.env.VERCEL === '1' || process.env.VERCEL_ENV) {
            uploadDir = path.join(os.tmpdir(), 'uploads');
        } else {
            uploadDir = path.join(__dirname, 'uploads');
        }

        try {
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }
            cb(null, uploadDir);
        } catch (err) {
            console.warn('Primary upload dir creation failed, falling back to os.tmpdir():', err.message);
            const fallbackDir = os.tmpdir();
            try {
                if (!fs.existsSync(fallbackDir)) {
                    fs.mkdirSync(fallbackDir, { recursive: true });
                }
            } catch (e) { }
            cb(null, fallbackDir);
        }
    },
    filename: (req, file, cb) => {
        const rawTeamId = req.body && typeof req.body.teamId === 'string' ? req.body.teamId : 'upload';
        const safeTeamId = path.basename(rawTeamId).replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 50) || 'team';
        const ext = path.extname(file.originalname || '').toLowerCase();
        const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.png';
        const safeFilename = `${safeTeamId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`;
        cb(null, safeFilename);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname || '').toLowerCase());
    const mimetype = allowedTypes.test((file.mimetype || '').toLowerCase());

    if (extname && mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('Invalid file format. Upload payment screenshots in JPEG, PNG, or WebP format only'));
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 1,
        fields: 30
    }
});


const teamSchema = new mongoose.Schema({
    team_id: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    event: String,
    participation_type: { type: String, default: 'online' },
    day: String,
    transaction_id: String,
    payment_proof: String,
    payment_proof_data: String,
    payment_verified: { type: Number, default: 0 },
    terms_version: { type: String, default: 'v2027.1' },
    terms_accepted_at: { type: Date, default: Date.now },
    created_at: { type: Date, default: Date.now }
});

const memberSchema = new mongoose.Schema({
    team_id: { type: String, required: true },
    name: { type: String, required: true },
    age: Number,
    email: String,
    phone: String,
    whatsapp: String,
    college: String,
    district: String,
    department: String,
    year: String,
    country: String,
    role: { type: String, enum: ['LEADER', 'MEMBER'], default: 'MEMBER' },
    attendance_status: { type: String, default: 'ABSENT' },
    entry_time: Date,
    laptop_ack: { type: Boolean, default: false },
    internet_ack: { type: Boolean, default: false },
    tech_ack_timestamp: { type: Date },
    tech_ack_policy_version: { type: String }
});

const technicalAcknowledgementSchema = new mongoose.Schema({
    participant_id: { type: String, required: true, index: true },
    team_id: { type: String, required: true, index: true },
    member_email: String,
    member_role: String,
    laptop_acknowledged: { type: Boolean, required: true, default: false },
    internet_acknowledged: { type: Boolean, required: true, default: false },
    accepted_at: { type: Date, required: true, default: Date.now },
    policy_version: { type: String, required: true },
    created_at: { type: Date, default: Date.now }
});

const attendanceSchema = new mongoose.Schema({
    team_id: { type: String, unique: true, required: true },
    team_name: String,
    team_leader_name: String,
    team_leader_phone: String,
    status: { type: String, default: 'ABSENT' },
    entry_time: { type: Date, default: Date.now }
});

const otpSchema = new mongoose.Schema({
    email: { type: String, required: true, index: true },
    otp: { type: String, required: true },
    expires_at: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
});

const activityLogSchema = new mongoose.Schema({
    timestamp: { type: String, required: true },
    action: { type: String, required: true },
    details: { type: String, default: '' },
    formatted: { type: String, required: true },
    created_at: { type: Date, default: Date.now }
});

const Team = mongoose.model('Team', teamSchema);
const Member = mongoose.model('Member', memberSchema);
const Attendance = mongoose.model('Attendance', attendanceSchema);
const Otp = mongoose.model('Otp', otpSchema);
const verifiedEmailSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, index: true },
    token: { type: String, default: '' },
    verified_at: { type: Date, default: Date.now },
    expires_at: { type: Date, required: true, index: true }
});
const VerifiedEmail = mongoose.models.VerifiedEmail || mongoose.model('VerifiedEmail', verifiedEmailSchema);
const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
const TechnicalAcknowledgement = mongoose.model('TechnicalAcknowledgement', technicalAcknowledgementSchema);

const phoneOtpSchema = new mongoose.Schema({
    phone: { type: String, required: true, index: true },
    otp: { type: String, required: true },
    expires_at: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
});

const registrationDraftSchema = new mongoose.Schema({
    draft_token: { type: String, unique: true, required: true, index: true },
    participation_type: { type: String, default: 'offline' },
    step: { type: Number, default: 1 },
    team_name: String,
    leader_email: String,
    leader_phone: String,
    email_verified: { type: Number, default: 0 },
    phone_verified: { type: Number, default: 0 },
    terms_version: String,
    terms_accepted_at: Date,
    team_size: { type: Number, default: 1 },
    draft_data: String,
    created_at: { type: Date, default: Date.now },
    expires_at: { type: Date, required: true }
});

const PhoneOtp = mongoose.models.PhoneOtp || mongoose.model('PhoneOtp', phoneOtpSchema);
const RegistrationDraft = mongoose.models.RegistrationDraft || mongoose.model('RegistrationDraft', registrationDraftSchema);

const odLetterSchema = new mongoose.Schema({
    team_id: { type: String, required: true, index: true },
    team_db_id: { type: String },
    reference_id: { type: String, unique: true, required: true, index: true },
    status: { type: String, required: true, default: 'PENDING', enum: ['PENDING', 'APPROVED', 'REJECTED', 'REVOKED'] },
    requested_by_member_id: String,
    requested_by_name: String,
    requested_by_email: String,
    requested_at: { type: Date, default: Date.now },
    reviewed_by: String,
    reviewed_at: Date,
    admin_notes: String,
    rejection_reason: String,
    revocation_reason: String,
    revoked_at: Date,
    roster_snapshot: String,
    verification_hash: String,
    download_count: { type: Number, default: 0 },
    last_downloaded_at: Date,
    created_at: { type: Date, default: Date.now }
});
const OdLetter = mongoose.models.OdLetter || mongoose.model('OdLetter', odLetterSchema);

const teamNotificationSchema = new mongoose.Schema({
    team_id: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, default: 'INFO' },
    is_read: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
});
const TeamNotification = mongoose.models.TeamNotification || mongoose.model('TeamNotification', teamNotificationSchema);

const revokedTokenSchema = new mongoose.Schema({
    token_hash: { type: String, unique: true, required: true, index: true },
    expires_at: { type: Date, required: true },
    created_at: { type: Date, default: Date.now }
});
const RevokedToken = mongoose.models.RevokedToken || mongoose.model('RevokedToken', revokedTokenSchema);

async function sendTeamNotification(teamId, title, message, type = 'INFO') {
    if (isDbMongo()) {
        try {
            await new TeamNotification({
                team_id: teamId,
                title,
                message,
                type,
                created_at: new Date()
            }).save();
        } catch (e) {
            console.error('[Mongo Notification Error]:', e.message);
        }
    }
    if (db) {
        try {
            await db.run(
                `INSERT INTO team_notifications (team_id, title, message, type) VALUES (?, ?, ?, ?)`,
                [teamId, title, message, type]
            );
        } catch (e) {
            console.error('[SQLite Notification Error]:', e.message);
        }
    }
}

let isMongoConnected = false;
let db = null;
let dbInitPromise = null;
const DBPath = fs.existsSync(path.join(__dirname, 'data/hackathon.db'))
    ? path.join(__dirname, 'data/hackathon.db')
    : path.join(__dirname, 'hackathon.db');

function isDbMongo() {
    return mongoose.connection && mongoose.connection.readyState === 1;
}

const initialiseDBAndServer = async () => {
    if (isDbMongo()) {
        isMongoConnected = true;
        return;
    }
    const mongoUri = (process.env.MONGODB_URI || '').trim();
    const isProductionEnv = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || !!process.env.VERCEL_ENV;
    if (isProductionEnv && !mongoUri) {
        console.error('[SECURITY GUARD] MONGODB_URI environment variable is required in production. Refusing insecure fallback.');
        return;
    }

    if (!mongoUri && isProductionEnv) {
        console.error('[SECURITY GUARD] Fatal: MONGODB_URI missing in production.');
        return;
    }

    if (mongoUri) {
        try {
            await mongoose.connect(mongoUri, {
                serverSelectionTimeoutMS: 15000
            });
            isMongoConnected = true;
            console.log('✅ Connected to MongoDB Atlas successfully!');
        } catch (err) {
            console.error('❌ MongoDB Atlas Connection Error:', err.message);
            if (isProductionEnv) {
                console.error('[SECURITY GUARD] Production environment requires MongoDB Atlas. Silent SQLite fallback disabled to prevent data divergence.');
                return;
            } else {
                console.log('⚠️ Falling back to local SQLite database in development...');
            }
        }
    }

    if (!db && open && sqlite3) {
        try {
            db = await open({
                filename: DBPath,
                driver: sqlite3.Database,
            });
            await initDb();
        } catch (err) {
            console.log(`DB Error: ${err.message}`);
        }
    }

    if (process.env.VERCEL !== '1' && !process.env.VERCEL_ENV) {
        if (!app.get('server_started') && require.main === module) {
            const http = require('http');
            const serverInst = http.createServer(app);
            serverInst.on('error', (err) => {
                if (err.code === 'EADDRINUSE') {
                    console.log(`[Server Notice]: Port ${PORT} is already in use by another running process.`);
                } else {
                    console.error('[Server Error]:', err.message);
                }
            });
            serverInst.listen(PORT, '0.0.0.0', () => {
                console.log(`🚀 Server started at http://localhost:${PORT}/ (Bound to 0.0.0.0)`);
                if (isDbMongo()) {
                    console.log(`🍃 Database Engine: MongoDB Atlas Connected`);
                } else {
                    console.log(`📁 Database Engine: SQLite (Local Backup)`);
                }
            });
            app.set('server_started', true);
        }
    } else {
        console.log(`🚀 Vercel Serverless environment initialized.`);
    }
};

async function initDb() {
    if (!db) return;
    await db.run(`CREATE TABLE IF NOT EXISTS teams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_id TEXT UNIQUE, 
        name TEXT,
        email TEXT UNIQUE,
        event TEXT,
        transaction_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        payment_proof TEXT,
        payment_proof_data TEXT,
        payment_verified INTEGER DEFAULT 0
    )`);

    try { await db.run(`ALTER TABLE teams ADD COLUMN payment_proof TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE teams ADD COLUMN payment_proof_data TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE teams ADD COLUMN payment_verified INTEGER DEFAULT 0`); } catch (e) { }
    try { await db.run(`ALTER TABLE teams ADD COLUMN day TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE teams ADD COLUMN participation_type TEXT DEFAULT 'online'`); } catch (e) { }

    await db.run(`CREATE TABLE IF NOT EXISTS members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_db_id INTEGER,
        name TEXT,
        age INTEGER,
        email TEXT,
        phone TEXT,
        whatsapp TEXT,
        college TEXT,
        district TEXT,
        department TEXT,
        year TEXT,
        country TEXT,
        role TEXT,
        FOREIGN KEY(team_db_id) REFERENCES teams(id)
    )`);

    try { await db.run(`ALTER TABLE members ADD COLUMN department TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN year TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN country TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN laptop_ack INTEGER DEFAULT 0`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN internet_ack INTEGER DEFAULT 0`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN tech_ack_timestamp TEXT`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN tech_ack_policy_version TEXT`); } catch (e) { }

    await db.run(`CREATE TABLE IF NOT EXISTS technical_acknowledgements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        participant_id INTEGER,
        team_id TEXT NOT NULL,
        member_email TEXT,
        member_role TEXT,
        laptop_acknowledged INTEGER NOT NULL DEFAULT 0,
        internet_acknowledged INTEGER NOT NULL DEFAULT 0,
        accepted_at DATETIME NOT NULL,
        policy_version TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(participant_id) REFERENCES members(id)
    )`);
    try { await db.run(`CREATE INDEX IF NOT EXISTS idx_tech_ack_team ON technical_acknowledgements(team_id)`); } catch (e) { }
    try { await db.run(`CREATE INDEX IF NOT EXISTS idx_tech_ack_participant ON technical_acknowledgements(participant_id)`); } catch (e) { }

    await db.run(`CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_id TEXT UNIQUE,
        team_name TEXT UNIQUE,
        team_leader_name TEXT,
        team_leader_phone TEXT UNIQUE,
        status TEXT DEFAULT 'ABSENT', 
        entry_time DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS otps (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        otp TEXT,
        expires_at DATETIME,
        attempts INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS verified_emails (
        email TEXT PRIMARY KEY,
        token TEXT,
        verified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT,
        action TEXT,
        details TEXT,
        formatted TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    try { await db.run(`ALTER TABLE attendance ADD COLUMN entry_time DATETIME DEFAULT CURRENT_TIMESTAMP`); } catch (e) { }
    try { await db.run(`ALTER TABLE attendance ADD COLUMN status TEXT DEFAULT 'ABSENT'`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN attendance_status TEXT DEFAULT 'ABSENT'`); } catch (e) { }
    try { await db.run(`ALTER TABLE members ADD COLUMN entry_time DATETIME`); } catch (e) { }

    await db.run(`CREATE TABLE IF NOT EXISTS team_change_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_id TEXT NOT NULL,
        team_db_id INTEGER NOT NULL,
        requester_member_id INTEGER NOT NULL,
        requester_name TEXT NOT NULL,
        requester_email TEXT NOT NULL,
        requester_role TEXT NOT NULL,
        request_type TEXT NOT NULL,
        target_member_id INTEGER,
        target_member_name TEXT,
        requested_data TEXT NOT NULL,
        current_data TEXT,
        status TEXT DEFAULT 'PENDING',
        admin_notes TEXT,
        reviewed_by TEXT,
        reviewed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(team_db_id) REFERENCES teams(id)
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS team_notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_id TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT DEFAULT 'INFO',
        is_read INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS team_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_id TEXT NOT NULL,
        sender_type TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        sender_email TEXT,
        sender_role TEXT,
        message_text TEXT NOT NULL,
        category TEXT DEFAULT 'General',
        is_read INTEGER DEFAULT 0,
        idempotency_key TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    try { await db.run(`ALTER TABLE team_messages ADD COLUMN idempotency_key TEXT`); } catch (e) { }

    await db.run(`CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'General',
        target_audience TEXT DEFAULT 'ALL',
        author_name TEXT NOT NULL,
        is_urgent INTEGER DEFAULT 0,
        idempotency_key TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS announcement_reads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        announcement_id INTEGER NOT NULL,
        team_id TEXT NOT NULL,
        read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(announcement_id, team_id),
        FOREIGN KEY(announcement_id) REFERENCES announcements(id)
    )`);

    try { await db.run(`ALTER TABLE announcements ADD COLUMN idempotency_key TEXT`); } catch (e) { }

    await db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA busy_timeout = 5000;
        PRAGMA synchronous = NORMAL;
        CREATE INDEX IF NOT EXISTS idx_team_messages_team_created ON team_messages(team_id, created_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_team_messages_unread ON team_messages(team_id, sender_type, is_read);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_team_messages_idempotency ON team_messages(idempotency_key) WHERE idempotency_key IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_announcements_audience ON announcements(target_audience, is_urgent DESC, created_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_announcements_idempotency ON announcements(idempotency_key) WHERE idempotency_key IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_announcement_reads_lookup ON announcement_reads(team_id, announcement_id);
        CREATE INDEX IF NOT EXISTS idx_team_notifications_lookup ON team_notifications(team_id, is_read, created_at DESC);
    `);
    try { await db.run(`CREATE INDEX IF NOT EXISTS idx_team_messages_team ON team_messages(team_id)`); } catch (e) { }

    await db.run(`CREATE TABLE IF NOT EXISTS revoked_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token_hash TEXT UNIQUE NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS od_letters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        team_id TEXT NOT NULL,
        team_db_id INTEGER NOT NULL,
        reference_id TEXT UNIQUE NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',
        requested_by_member_id INTEGER,
        requested_by_name TEXT,
        requested_by_email TEXT,
        requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        reviewed_by TEXT,
        reviewed_at DATETIME,
        admin_notes TEXT,
        rejection_reason TEXT,
        revocation_reason TEXT,
        revoked_at DATETIME,
        roster_snapshot TEXT,
        verification_hash TEXT,
        download_count INTEGER DEFAULT 0,
        last_downloaded_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(team_db_id) REFERENCES teams(id)
    )`);

    try {
        await db.run("ALTER TABLE members ADD COLUMN register_no TEXT");
    } catch (e) {
        // column already exists
    }


    await db.run(`CREATE TABLE IF NOT EXISTS registration_drafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        draft_token TEXT UNIQUE NOT NULL,
        participation_type TEXT NOT NULL DEFAULT 'offline',
        step INTEGER DEFAULT 1,
        team_name TEXT,
        leader_email TEXT,
        leader_phone TEXT,
        email_verified INTEGER DEFAULT 0,
        phone_verified INTEGER DEFAULT 0,
        terms_version TEXT,
        terms_accepted_at DATETIME,
        team_size INTEGER DEFAULT 1,
        draft_data TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL
    )`);

    await db.run(`CREATE TABLE IF NOT EXISTS phone_otps (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone TEXT UNIQUE NOT NULL,
        otp TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        attempts INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    try { await db.run("ALTER TABLE teams ADD COLUMN terms_version TEXT"); } catch (e) { }
    try { await db.run("ALTER TABLE teams ADD COLUMN terms_accepted_at DATETIME"); } catch (e) { }

    console.log('SQLite Database initialized.');
}



async function getTeamCount() {
    if (isDbMongo()) {
        return await Team.countDocuments();
    }
    if (db) {
        const result = await db.get('SELECT COUNT(*) as count FROM teams');
        return result ? result.count : 0;
    }
    return 0;
}

async function getNextTeamId() {
    let existingIds = new Set();
    let maxIdNum = 0;

    const extractNumber = (tid) => {
        if (!tid || typeof tid !== 'string') return 0;
        const match = tid.match(/^XCTF-26-(\d+)$/i);
        return match ? parseInt(match[1], 10) : 0;
    };

    if (isDbMongo()) {
        const teams = await Team.find({}, { team_id: 1 }).lean();
        teams.forEach(t => {
            if (t.team_id) {
                existingIds.add(t.team_id);
                const num = extractNumber(t.team_id);
                if (num > maxIdNum) maxIdNum = num;
            }
        });
    } else if (db) {
        const teams = await db.all('SELECT team_id FROM teams');
        teams.forEach(t => {
            if (t.team_id) {
                existingIds.add(t.team_id);
                const num = extractNumber(t.team_id);
                if (num > maxIdNum) maxIdNum = num;
            }
        });
    }

    let nextNum = maxIdNum + 1;
    while (true) {
        const candidate = `XCTF-26-${String(nextNum).padStart(4, '0')}`;
        if (!existingIds.has(candidate)) {
            return candidate;
        }
        nextNum++;
    }
}

async function findTeamByName(name) {
    if (isDbMongo()) {
        return await Team.findOne({ name: new RegExp('^' + name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') }).lean();
    }
    if (db) {
        return await db.get('SELECT * FROM teams WHERE name = ? COLLATE NOCASE', [name]);
    }
    return null;
}

async function findRegistrationByEmail(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) return null;

    if (isDbMongo()) {
        try {

            const team = await Team.findOne({ email: new RegExp('^' + cleanEmail.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') }).lean();
            if (team) {
                return { registered: true, teamId: team.team_id, teamName: team.name, role: 'LEADER', email: team.email };
            }

            const member = await Member.findOne({ email: new RegExp('^' + cleanEmail.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') }).lean();
            if (member) {
                const parentTeam = await Team.findOne({ team_id: member.team_id }).lean();
                return {
                    registered: true,
                    teamId: member.team_id,
                    teamName: parentTeam ? parentTeam.name : member.team_id,
                    role: member.role || 'MEMBER',
                    email: member.email
                };
            }
        } catch (e) {
            console.error('Error checking MongoDB for email registration:', e.message);
        }
    }
    if (db) {
        try {

            const team = await db.get('SELECT team_id, name, email FROM teams WHERE LOWER(email) = ?', [cleanEmail]);
            if (team) {
                return { registered: true, teamId: team.team_id, teamName: team.name, role: 'LEADER', email: team.email };
            }

            const member = await db.get(`
                SELECT m.email, m.role, t.team_id, t.name as team_name 
                FROM members m 
                LEFT JOIN teams t ON m.team_db_id = t.id 
                WHERE LOWER(m.email) = ?
            `, [cleanEmail]);
            if (member) {
                return {
                    registered: true,
                    teamId: member.team_id || 'UNKNOWN',
                    teamName: member.team_name || 'Existing Team',
                    role: member.role || 'MEMBER',
                    email: member.email
                };
            }
        } catch (e) {
            console.error('Error checking SQLite for email registration:', e.message);
        }
    }
    return null;
}

async function findRegistrationByPhone(phone) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10) return null;

    if (isDbMongo()) {
        try {
            const member = await Member.findOne({
                $or: [
                    { phone: new RegExp(cleanPhone + '$') },
                    { whatsapp: new RegExp(cleanPhone + '$') }
                ]
            }).lean();
            if (member) {
                return { registered: true, role: member.role || 'MEMBER' };
            }
            const att = await Attendance.findOne({
                team_leader_phone: new RegExp(cleanPhone + '$')
            }).lean();
            if (att) {
                return { registered: true, role: 'LEADER' };
            }
        } catch (e) {
            console.error('Error checking MongoDB for phone registration:', e.message);
        }
    }
    if (db) {
        try {
            const member = await db.get(`
                SELECT id, role FROM members 
                WHERE phone LIKE '%' || ? OR whatsapp LIKE '%' || ?
            `, [cleanPhone, cleanPhone]);
            if (member) {
                return { registered: true, role: member.role || 'MEMBER' };
            }
            const att = await db.get(`
                SELECT id FROM attendance WHERE team_leader_phone LIKE '%' || ?
            `, [cleanPhone]);
            if (att) {
                return { registered: true, role: 'LEADER' };
            }
        } catch (e) {
            console.error('Error checking SQLite for phone registration:', e.message);
        }
    }
    return null;
}

async function findTeamByEmail(email) {
    const reg = await findRegistrationByEmail(email);
    if (!reg) return null;
    if (isDbMongo()) {
        return await Team.findOne({ team_id: reg.teamId }).lean();
    }
    if (db) {
        return await db.get('SELECT * FROM teams WHERE team_id = ?', [reg.teamId]);
    }
    return reg;
}

async function findTeamById(teamId) {
    if (isDbMongo()) {
        return await Team.findOne({ team_id: teamId }).lean();
    }
    if (db) {
        return await db.get('SELECT * FROM teams WHERE team_id = ?', [teamId]);
    }
    return null;
}

async function findTeamByUTR(utr) {
    if (isDbMongo()) {
        return await Team.findOne({ transaction_id: utr }).lean();
    }
    if (db) {
        return await db.get('SELECT team_id FROM teams WHERE transaction_id = ?', [utr]);
    }
    return null;
}

// ==========================================
// AUTHORITATIVE REGISTRATION CONFIGURATION
// ==========================================
const NATIONAL_PACKAGE_PRICING = {
    1: 150,
    2: 300,
    3: 450,
    4: 600
};

const INTERNATIONAL_PACKAGE_PRICING = {
    1: 5,
    2: 10,
    3: 15,
    4: 20
};

const TERMS_VERSION = 'v2027.1';
const CAPTCHA_SECRET = process.env.CAPTCHA_SECRET || JWT_SECRET;

function generateCaptchaChallenge() {
    const num1 = Math.floor(Math.random() * 20) + 5;
    const num2 = Math.floor(Math.random() * 20) + 2;
    const solution = String(num1 + num2);
    const timestamp = Date.now();
    const payload = `${timestamp}:${solution}`;
    const signature = crypto.createHmac('sha256', CAPTCHA_SECRET).update(payload).digest('hex');
    const token = Buffer.from(`${timestamp}:${signature}`).toString('base64');
    return {
        question: `Security verification: What is ${num1} + ${num2}?`,
        token
    };
}

function verifyCaptchaChallenge(token, answer) {
    if (!token || !answer) return false;
    try {
        const decoded = Buffer.from(token, 'base64').toString('utf8');
        const [timestampStr, signature] = decoded.split(':');
        const timestamp = parseInt(timestampStr, 10);
        // Challenge valid for 10 minutes
        if (Date.now() - timestamp > 10 * 60 * 1000) return false;

        const cleanAns = String(answer).trim();
        const payload = `${timestamp}:${cleanAns}`;
        const expectedSig = crypto.createHmac('sha256', CAPTCHA_SECRET).update(payload).digest('hex');
        return crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSig, 'hex'));
    } catch (e) {
        return false;
    }
}

async function saveRegistrationDraftRecord({ draftToken, track, step, formData }) {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7-day retention
    const teamName = formData.teamName || '';
    const leaderEmail = (formData.leaderEmail || '').toLowerCase();
    const leaderPhone = String(formData.leaderPhone || '').replace(/\D/g, '').slice(-10);
    const emailVerified = formData.emailVerified ? 1 : 0;
    const phoneVerified = formData.phoneVerified ? 1 : 0;
    const termsVersion = formData.termsVersion || TERMS_VERSION;
    const termsAcceptedAt = formData.termsAcceptedAt ? new Date(formData.termsAcceptedAt) : null;
    const teamSize = parseInt(formData.teamSize || '1', 10);
    const draftDataStr = JSON.stringify(formData);

    if (isDbMongo()) {
        try {
            await RegistrationDraft.findOneAndUpdate(
                { draft_token: draftToken },
                {
                    draft_token: draftToken,
                    participation_type: track || 'offline',
                    step: step || 1,
                    team_name: teamName,
                    leader_email: leaderEmail,
                    leader_phone: leaderPhone,
                    email_verified: emailVerified,
                    phone_verified: phoneVerified,
                    terms_version: termsVersion,
                    terms_accepted_at: termsAcceptedAt,
                    team_size: teamSize,
                    draft_data: draftDataStr,
                    expires_at: expiresAt
                },
                { upsert: true, new: true }
            );
            return { draftToken, expiresAt };
        } catch (e) {
            console.error('Error saving Mongo draft:', e.message);
        }
    }

    if (db) {
        try {
            await db.run(`
                INSERT INTO registration_drafts (
                    draft_token, participation_type, step, team_name, leader_email, leader_phone,
                    email_verified, phone_verified, terms_version, terms_accepted_at, team_size, draft_data, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(draft_token) DO UPDATE SET
                    participation_type = excluded.participation_type,
                    step = excluded.step,
                    team_name = excluded.team_name,
                    leader_email = excluded.leader_email,
                    leader_phone = excluded.leader_phone,
                    email_verified = excluded.email_verified,
                    phone_verified = excluded.phone_verified,
                    terms_version = excluded.terms_version,
                    terms_accepted_at = excluded.terms_accepted_at,
                    team_size = excluded.team_size,
                    draft_data = excluded.draft_data,
                    expires_at = excluded.expires_at
            `, [
                draftToken, track || 'offline', step || 1, teamName, leaderEmail, leaderPhone,
                emailVerified, phoneVerified, termsVersion, termsAcceptedAt ? termsAcceptedAt.toISOString() : null,
                teamSize, draftDataStr, expiresAt.toISOString()
            ]);
            return { draftToken, expiresAt };
        } catch (e) {
            console.error('Error saving SQLite draft:', e.message);
        }
    }
    return { draftToken, expiresAt };
}

async function getRegistrationDraftRecord(draftToken) {
    if (!draftToken) return null;
    const now = new Date();

    if (isDbMongo()) {
        try {
            const draft = await RegistrationDraft.findOne({ draft_token: draftToken }).lean();
            if (draft) {
                if (new Date(draft.expires_at) < now) {
                    await RegistrationDraft.deleteOne({ draft_token: draftToken });
                    return { expired: true };
                }
                return {
                    expired: false,
                    draftToken: draft.draft_token,
                    track: draft.participation_type,
                    step: draft.step,
                    expiresAt: draft.expires_at,
                    formData: JSON.parse(draft.draft_data || '{}')
                };
            }
        } catch (e) {
            console.error('Error reading Mongo draft:', e.message);
        }
    }

    if (db) {
        try {
            const row = await db.get('SELECT * FROM registration_drafts WHERE draft_token = ?', [draftToken]);
            if (row) {
                if (new Date(row.expires_at) < now) {
                    await db.run('DELETE FROM registration_drafts WHERE draft_token = ?', [draftToken]);
                    return { expired: true };
                }
                return {
                    expired: false,
                    draftToken: row.draft_token,
                    track: row.participation_type,
                    step: row.step,
                    expiresAt: row.expires_at,
                    formData: JSON.parse(row.draft_data || '{}')
                };
            }
        } catch (e) {
            console.error('Error reading SQLite draft:', e.message);
        }
    }
    return null;
}

async function deleteRegistrationDraftRecord(draftToken) {
    if (!draftToken) return;
    if (isDbMongo()) {
        try { await RegistrationDraft.deleteOne({ draft_token: draftToken }); } catch (e) { }
    }
    if (db) {
        try { await db.run('DELETE FROM registration_drafts WHERE draft_token = ?', [draftToken]); } catch (e) { }
    }
}

async function getAllTeamsData() {
    if (isDbMongo()) {
        const [teams, allMembers, teamsWithProof] = await Promise.all([
            Team.find({}, { payment_proof_data: 0 }).lean(),
            Member.find().lean(),
            Team.find({ payment_proof_data: { $exists: true, $nin: ["", null] } }, { team_id: 1, _id: 0 }).lean()
        ]);
        const proofDataSet = new Set(teamsWithProof.map(x => x.team_id));
        const memberMap = new Map();
        for (const m of allMembers) {
            if (!memberMap.has(m.team_id)) memberMap.set(m.team_id, []);
            memberMap.get(m.team_id).push(m);
        }
        return teams.map(t => {
            const rawProof = t.payment_proof ? String(t.payment_proof).trim() : '';
            const hasDiskOrPath = Boolean(rawProof && rawProof !== 'NOT_PROVIDED' && rawProof !== 'INLINE_BASE64');
            const hasDbBlob = proofDataSet.has(t.team_id) || rawProof === 'INLINE_BASE64';
            return {
                ...t,
                id: t._id.toString(),
                has_payment_proof: hasDiskOrPath || hasDbBlob,
                payment_proof: hasDiskOrPath ? rawProof : (hasDbBlob ? `/api/admin/payment-proof/${t.team_id}` : 'NOT_PROVIDED'),
                members: memberMap.get(t.team_id) || []
            };
        });
    }
    if (db) {
        const [teams, allMembers] = await Promise.all([
            db.all(`SELECT id, team_id, name, email, event, participation_type, transaction_id, created_at, payment_proof, payment_verified, day, (CASE WHEN payment_proof_data IS NOT NULL AND payment_proof_data != '' THEN 1 ELSE 0 END) AS has_db_proof FROM teams`),
            db.all(`SELECT * FROM members`)
        ]);
        const memberMap = new Map();
        for (const m of allMembers) {
            if (!memberMap.has(m.team_db_id)) memberMap.set(m.team_db_id, []);
            memberMap.get(m.team_db_id).push(m);
        }
        return teams.map(team => {
            const rawProof = team.payment_proof ? String(team.payment_proof).trim() : '';
            const hasDiskOrPath = Boolean(rawProof && rawProof !== 'NOT_PROVIDED' && rawProof !== 'INLINE_BASE64');
            const hasDbBlob = Boolean(team.has_db_proof) || rawProof === 'INLINE_BASE64';
            return {
                ...team,
                has_payment_proof: hasDiskOrPath || hasDbBlob,
                payment_proof: hasDiskOrPath ? rawProof : (hasDbBlob ? `/api/admin/payment-proof/${team.team_id}` : 'NOT_PROVIDED'),
                members: memberMap.get(team.id) || []
            };
        });
    }
    return [];
}

async function getTeamDataWithMembers(teamId) {
    if (isDbMongo()) {
        const team = await Team.findOne({ team_id: teamId }).lean();
        if (!team) return null;
        const members = await Member.find({ team_id: teamId }).lean();
        return { team: { ...team, id: team._id.toString() }, members };
    }
    if (db) {
        const team = await db.get(`SELECT * FROM teams WHERE team_id = ?`, [teamId]);
        if (!team) return null;
        const members = await db.all(`SELECT * FROM members WHERE team_db_id = ?`, [team.id]);
        return { team, members };
    }
    return null;
}

const TECH_READINESS_POLICY_VERSION = 'v2027.1-TECH';

function isNationalOfflineRegistration(event, participationType) {
    const pt = typeof participationType === 'string' ? participationType.trim().toLowerCase() : '';
    const ev = typeof event === 'string' ? event.trim().toLowerCase() : '';
    if (pt === 'online' || pt === 'international') return false;
    if (pt === 'offline' || pt === 'national') return true;
    if (ev.includes('international') || ev.includes('online')) return false;
    return ev.includes('offline') || /\bnational\b/.test(ev);
}

async function createTeamRecord({ teamName, email, event, participationType, day, transactionId, paymentProof, paymentProofData, members, termsVersion, termsAcceptedAt }) {
    const partType = isNationalOfflineRegistration(event, participationType) ? 'offline' : 'online';
    const safeTeamName = sanitizeCleanText(teamName, 50);
    const safeEmail = (email || '').trim().toLowerCase().substring(0, 100);
    const safeEvent = sanitizeCleanText(event, 100);
    const safeDay = sanitizeCleanText(day || "15 - 16 FEBRUARY 2027", 60);
    const safeTxId = sanitizeCleanText(transactionId || "NOT_PROVIDED", 50);
    const serverTechAckDate = new Date();
    const serverTechAckIso = serverTechAckDate.toISOString();

    const sanitizedMembers = (members || []).map((m, idx) => {
        const laptopAck = partType === 'offline' && m.laptopAck === true;
        const internetAck = partType === 'offline' && m.internetAck === true;
        return {
            name: sanitizeCleanText(m.name, 60),
            age: m.age !== undefined && m.age !== '' && !isNaN(parseInt(m.age, 10)) ? parseInt(m.age, 10) : 20,
            email: (m.email || '').trim().toLowerCase().substring(0, 100),
            phone: String(m.phone || '').replace(/[^0-9]/g, '').slice(-10),
            whatsapp: String(m.whatsapp || m.phone || '').replace(/[^0-9]/g, '').slice(-10),
            college: sanitizeCleanText(m.college, 120),
            district: sanitizeCleanText(m.district || m.department || '', 100),
            department: sanitizeCleanText(m.department || m.district || '', 100),
            year: sanitizeCleanText(m.year || '3rd Year', 40),
            country: sanitizeCleanText(m.country || 'India', 60),
            role: idx === 0 ? 'LEADER' : 'MEMBER',
            laptop_ack: laptopAck,
            internet_ack: internetAck,
            tech_ack_timestamp: (laptopAck && internetAck) ? serverTechAckIso : null,
            tech_ack_policy_version: (laptopAck && internetAck) ? TECH_READINESS_POLICY_VERSION : null
        };
    });

    if (isDbMongo()) {
        const teamIdStr = await getNextTeamId();
        const newTeam = new Team({
            team_id: teamIdStr,
            name: safeTeamName,
            email: safeEmail,
            event: safeEvent,
            participation_type: partType,
            day: safeDay,
            transaction_id: safeTxId,
            payment_proof: paymentProof || "",
            payment_proof_data: paymentProofData || "",
            payment_verified: 0,
            terms_version: termsVersion || "v2027.1",
            terms_accepted_at: termsAcceptedAt || new Date()
        });
        await newTeam.save();

        for (const m of sanitizedMembers) {
            const newMember = new Member({
                team_id: teamIdStr,
                name: m.name,
                age: m.age,
                email: m.email,
                phone: m.phone,
                whatsapp: m.whatsapp,
                college: m.college,
                district: m.district,
                department: m.department,
                year: m.year,
                country: m.country,
                role: m.role,
                laptop_ack: m.laptop_ack,
                internet_ack: m.internet_ack,
                tech_ack_timestamp: m.tech_ack_timestamp ? serverTechAckDate : undefined,
                tech_ack_policy_version: m.tech_ack_policy_version || undefined
            });
            await newMember.save();

            if (partType === 'offline' && m.laptop_ack && m.internet_ack) {
                await new TechnicalAcknowledgement({
                    participant_id: newMember._id.toString(),
                    team_id: teamIdStr,
                    member_email: m.email,
                    member_role: m.role,
                    laptop_acknowledged: true,
                    internet_acknowledged: true,
                    accepted_at: serverTechAckDate,
                    policy_version: TECH_READINESS_POLICY_VERSION
                }).save();
            }
        }
        return { teamId: teamIdStr, teamDbId: newTeam._id.toString() };
    }

    if (db) {
        const teamIdStr = await getNextTeamId();
        const result = await db.run(
            `INSERT INTO teams (team_id, name, email, event, participation_type, day, transaction_id, payment_proof, payment_proof_data, payment_verified, terms_version, terms_accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
            [teamIdStr, safeTeamName, safeEmail, safeEvent, partType, safeDay, safeTxId, paymentProof || "", paymentProofData || "", termsVersion || "v2027.1", (termsAcceptedAt || new Date()).toISOString()]
        );
        const teamDbId = result.lastID;

        for (const m of sanitizedMembers) {
            const mRes = await db.run(
                `INSERT INTO members (team_db_id, name, age, email, phone, whatsapp, college, district, department, year, country, role, laptop_ack, internet_ack, tech_ack_timestamp, tech_ack_policy_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    teamDbId, m.name, m.age, m.email, m.phone, m.whatsapp, m.college, m.district, m.department, m.year, m.country, m.role,
                    m.laptop_ack ? 1 : 0, m.internet_ack ? 1 : 0, m.tech_ack_timestamp, m.tech_ack_policy_version
                ]
            );
            if (partType === 'offline' && m.laptop_ack && m.internet_ack) {
                await db.run(
                    `INSERT INTO technical_acknowledgements (participant_id, team_id, member_email, member_role, laptop_acknowledged, internet_acknowledged, accepted_at, policy_version) VALUES (?, ?, ?, ?, 1, 1, ?, ?)`,
                    [mRes.lastID, teamIdStr, m.email, m.role, serverTechAckIso, TECH_READINESS_POLICY_VERSION]
                );
            }
        }
        return { teamId: teamIdStr, teamDbId };
    }

    throw new Error('Database server is initializing or unavailable. Please try again in a few seconds.');
}

async function updatePaymentStatus(teamId, status) {
    if (isDbMongo()) {
        await Team.updateOne({ team_id: teamId }, { payment_verified: status });
    }
    if (db) {
        try {
            await db.run(`UPDATE teams SET payment_verified = ? WHERE team_id = ?`, [status, teamId]);
        } catch (e) { }
    }
}

async function updatePaymentProof(teamId, proofPath, transactionId, proofData = null) {
    if (isDbMongo()) {
        const updateDoc = { payment_proof: proofPath };
        if (transactionId) updateDoc.transaction_id = transactionId;
        if (proofData) updateDoc.payment_proof_data = proofData;
        await Team.updateOne({ team_id: teamId }, updateDoc);
    }
    if (db) {
        try {
            if (transactionId && proofData) {
                await db.run(`UPDATE teams SET payment_proof = ?, transaction_id = ?, payment_proof_data = ? WHERE team_id = ?`, [proofPath, transactionId, proofData, teamId]);
            } else if (proofData) {
                await db.run(`UPDATE teams SET payment_proof = ?, payment_proof_data = ? WHERE team_id = ?`, [proofPath, proofData, teamId]);
            } else if (transactionId) {
                await db.run(`UPDATE teams SET payment_proof = ?, transaction_id = ? WHERE team_id = ?`, [proofPath, transactionId, teamId]);
            } else {
                await db.run(`UPDATE teams SET payment_proof = ? WHERE team_id = ?`, [proofPath, teamId]);
            }
        } catch (e) { }
    }
}

async function updateTeamAndMembers(teamId, name, event, members) {
    const partType = (event && String(event).toLowerCase().includes('offline')) ? 'offline' : 'online';
    const safeName = sanitizeCleanText(name, 50);
    const safeEvent = sanitizeCleanText(event, 100);

    const leaderMember = (members || []).find(m => m.role === 'LEADER') || (members || [])[0];
    const leaderEmail = leaderMember && leaderMember.email ? String(leaderMember.email).trim().toLowerCase().substring(0, 100) : null;

    if (isDbMongo()) {
        const updateDoc = { name: safeName, event: safeEvent, participation_type: partType };
        if (leaderEmail) updateDoc.email = leaderEmail;
        await Team.updateOne({ team_id: teamId }, updateDoc);
        await Member.deleteMany({ team_id: teamId });
        for (let i = 0; i < members.length; i++) {
            const m = members[i];
            const role = m.role || (i === 0 ? 'LEADER' : 'MEMBER');
            const parsedAge = m.age !== undefined && m.age !== '' && !isNaN(parseInt(m.age, 10)) ? parseInt(m.age, 10) : undefined;
            await new Member({
                team_id: teamId,
                name: sanitizeCleanText(m.name, 60),
                age: parsedAge,
                email: (m.email || '').trim().toLowerCase().substring(0, 100),
                phone: String(m.phone || '').replace(/[^0-9]/g, '').slice(-10),
                whatsapp: String(m.whatsapp || m.phone || '').replace(/[^0-9]/g, '').slice(-10),
                college: sanitizeCleanText(m.college, 120),
                district: sanitizeCleanText(m.district || m.department || '', 100),
                department: sanitizeCleanText(m.department || m.district || '', 100),
                year: sanitizeCleanText(m.year || '3rd Year', 40),
                country: sanitizeCleanText(m.country || 'India', 60),
                role
            }).save();
        }
    }
    if (db) {
        try {
            const team = await db.get(`SELECT * FROM teams WHERE team_id = ?`, [teamId]);
            if (team) {
                if (leaderEmail) {
                    await db.run(`UPDATE teams SET name = ?, email = ?, event = ?, participation_type = ? WHERE id = ?`, [safeName, leaderEmail, safeEvent, partType, team.id]);
                } else {
                    await db.run(`UPDATE teams SET name = ?, event = ?, participation_type = ? WHERE id = ?`, [safeName, safeEvent, partType, team.id]);
                }
                await db.run(`DELETE FROM members WHERE team_db_id = ?`, [team.id]);
                for (let i = 0; i < members.length; i++) {
                    const m = members[i];
                    const role = m.role || (i === 0 ? 'LEADER' : 'MEMBER');
                    const parsedAge = m.age !== undefined && m.age !== '' && !isNaN(parseInt(m.age, 10)) ? parseInt(m.age, 10) : null;
                    await db.run(
                        `INSERT INTO members (team_db_id, name, age, email, phone, whatsapp, college, district, department, year, country, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            team.id,
                            sanitizeCleanText(m.name, 60),
                            parsedAge,
                            (m.email || '').trim().toLowerCase().substring(0, 100),
                            String(m.phone || '').replace(/[^0-9]/g, '').slice(-10),
                            String(m.whatsapp || m.phone || '').replace(/[^0-9]/g, '').slice(-10),
                            sanitizeCleanText(m.college, 120),
                            sanitizeCleanText(m.district || m.department || '', 100),
                            sanitizeCleanText(m.department || m.district || '', 100),
                            sanitizeCleanText(m.year || '3rd Year', 40),
                            sanitizeCleanText(m.country || 'India', 60),
                            role
                        ]
                    );
                }
            }
        } catch (e) { }
    }
}

async function deleteTeamRecord(teamId) {
    if (isDbMongo()) {
        try {
            await Team.deleteOne({ team_id: teamId });
            await Member.deleteMany({ team_id: teamId });
            await Attendance.deleteOne({ team_id: teamId });
            if (mongoose.models.TechnicalAcknowledgement) {
                await mongoose.models.TechnicalAcknowledgement.deleteMany({ team_id: teamId });
            }
            if (mongoose.models.OdLetter) {
                await mongoose.models.OdLetter.deleteMany({ team_id: teamId });
            }
            if (mongoose.models.TeamNotification) {
                await mongoose.models.TeamNotification.deleteMany({ team_id: teamId });
            }
        } catch (mErr) {
            console.error('[Mongo Delete Team Error]:', mErr.message);
        }
    }
    if (db) {
        try {
            const team = await db.get(`SELECT id FROM teams WHERE team_id = ?`, [teamId]);
            if (team) {
                await db.run('DELETE FROM members WHERE team_db_id = ?', [team.id]);
                await db.run('DELETE FROM teams WHERE id = ?', [team.id]);
                await db.run('DELETE FROM attendance WHERE team_id = ?', [teamId]);
                await db.run('DELETE FROM technical_acknowledgements WHERE team_id = ?', [teamId]).catch(() => { });
                await db.run('DELETE FROM od_letters WHERE team_id = ?', [teamId]).catch(() => { });
                await db.run('DELETE FROM team_notifications WHERE team_id = ?', [teamId]).catch(() => { });
            }
        } catch (e) {
            console.error('[SQLite Delete Team Error]:', e.message);
        }
    }
}

async function addAttendanceRecord(teamId, teamName, leaderName, leaderPhone) {
    if (isDbMongo()) {
        await Attendance.updateOne(
            { team_id: teamId },
            { $setOnInsert: { team_id: teamId, team_name: teamName, team_leader_name: leaderName, team_leader_phone: leaderPhone, status: 'ABSENT' } },
            { upsert: true }
        );
    }
    if (db) {
        try {
            await db.run(`INSERT OR IGNORE INTO attendance (team_id, team_name, team_leader_name, team_leader_phone, status) VALUES (?, ?, ?, ?, 'ABSENT')`,
                [teamId, teamName, leaderName, leaderPhone]);
        } catch (e) { }
    }
    exportDatabaseBackup().catch(() => { });
}


const dataDir = path.join(__dirname, 'data');
const defaultBackupDir = fs.existsSync(dataDir) ? dataDir : __dirname;
const BACKUP_JSON_PATH = path.join(process.env.VERCEL ? os.tmpdir() : defaultBackupDir, 'database_backup.json');
const BACKUP_DB_PATH = path.join(process.env.VERCEL ? os.tmpdir() : defaultBackupDir, 'hackathon_backup.db');

async function exportDatabaseBackup() {
    try {
        let teams = [];
        let members = [];
        let attendance = [];
        let otps = [];
        let activityLogs = [];

        if (isDbMongo()) {
            teams = await Team.find().lean();
            members = await Member.find().lean();
            attendance = await Attendance.find().lean();
            otps = await Otp.find().lean();
            if (mongoose.models.ActivityLog) {
                activityLogs = await mongoose.models.ActivityLog.find().lean();
            }
        }

        if (teams.length === 0 && db) {
            teams = await db.all('SELECT * FROM teams');
            members = await db.all('SELECT * FROM members');
            attendance = await db.all('SELECT * FROM attendance');
            otps = await db.all('SELECT * FROM otps');
            activityLogs = await db.all('SELECT * FROM activity_logs');
        }

        const backupData = {
            export_timestamp: getKolkataTimestamp(),
            summary: {
                total_teams: teams.length,
                total_members: members.length,
                total_attendance_records: attendance.length,
                total_activity_logs: activityLogs.length
            },
            teams,
            members,
            attendance,
            otps,
            activityLogs
        };

        fs.writeFileSync(BACKUP_JSON_PATH, JSON.stringify(backupData, null, 2), 'utf8');

        if (fs.existsSync(DBPath)) {
            try {
                fs.copyFileSync(DBPath, BACKUP_DB_PATH);
            } catch (copyErr) { }
        }

        console.log(`[DATABASE BACKUP SUCCESS] Backup exported (${teams.length} teams) to database_backup.json & hackathon_backup.db`);
        return backupData;
    } catch (err) {
        console.error('[DATABASE BACKUP ERROR]:', err.message);
        return null;
    }
}

if (!process.env.VERCEL && !process.env.VERCEL_ENV && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
    initialiseDBAndServer().then(() => {
        setTimeout(() => {
            exportDatabaseBackup().catch(() => { });
        }, 3000);
    });
}










function logAdminActivity(action, details = '') {
    const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
    const logEntry = `[${timestamp}] ${action}${details ? ': ' + details : ''}\n`;
    const logPath = path.join(__dirname, 'admin_activity.log');
    fs.appendFile(logPath, logEntry, (err) => {
        if (err) console.error('Error writing to admin log:', err);
    });
}


const adminLoginSchema = z.object({
    username: z.string().min(1, 'Username required').max(50).trim(),
    password: z.string().min(1, 'Password required').max(100).trim()
});

const otpRequestSchema = z.object({
    email: z.string().email('Invalid email address').max(100).trim().toLowerCase(),
    name: z.string().max(100).optional()
});

const otpVerifySchema = z.object({
    email: z.string().email('Invalid email address').max(100).trim().toLowerCase(),
    otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d+$/, 'OTP must be numeric')
});


app.post('/api/admin/login', adminLoginLimiter, async (req, res) => {
    try {
        if (IS_PROD_RUNTIME && !HAS_CONFIGURED_JWT_SECRET) {
            return res.status(503).json({ error: 'Authentication service is not configured for production.' });
        }
        const validation = adminLoginSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.issues[0].message });
        }
        const { username, password } = validation.data;

        const cleanUsername = username.trim();
        const cleanPassword = password.trim();

        // Server-configured bcrypt password hashes / secrets for authorized administrator accounts (no hardcoded credential fallbacks)
        const adminAccounts = {
            "Administrator": process.env.ADMIN_PASS_ADMINISTRATOR,
            "Jesin Milesh": process.env.ADMIN_PASS_JESIN,
            "Ashish": process.env.ADMIN_PASS_ASHISH,
            "Madhu": process.env.ADMIN_PASS_MADHU,
            "Jeshwanth": process.env.ADMIN_PASS_JESHWANTH
        };

        const canonicalMap = {
            "Administrator": "Administrator",
            "Jesin Milesh": "Jesin Milesh",
            "Ashish": "Ashish",
            "Madhu": "Madhu",
            "Jeshwanth": "Jeshwanth"
        };

        let isValid = false;
        const matchedKey = Object.keys(adminAccounts).find(k => k.toLowerCase() === cleanUsername.toLowerCase());
        let expectedPass = matchedKey ? adminAccounts[matchedKey] : null;

        if (expectedPass && typeof expectedPass === 'string') {
            expectedPass = expectedPass.replace(/^["']|["']$/g, '').trim();
            if (expectedPass.length > 0) {
                if (expectedPass.startsWith('$2b$') || expectedPass.startsWith('$2a$')) {
                    isValid = bcrypt.compareSync(cleanPassword, expectedPass);
                } else {
                    // Constant-time buffer comparison to prevent timing attacks
                    const userBuf = Buffer.from(cleanPassword);
                    const expBuf = Buffer.from(expectedPass);
                    if (userBuf.length === expBuf.length && crypto.timingSafeEqual(userBuf, expBuf)) {
                        isValid = true;
                    }
                }
            }
        } else {
            // Anti-user-enumeration: execute full bcrypt compare against dummy hash to match ~80ms bcrypt duration exactly
            const DUMMY_BCRYPT_HASH = "$2b$10$EsQblWKBZo7/kfD8B0lkPuhxEFzO5AQFU7Qc/FZKl1YWi72zVCxWK";
            bcrypt.compareSync(cleanPassword, DUMMY_BCRYPT_HASH);
        }

        const clientIp = (req.headers['x-forwarded-for'] ? req.headers['x-forwarded-for'].split(',')[0].trim() : (req.ip || req.socket.remoteAddress || '127.0.0.1')).replace(/^::ffff:/, '');

        if (isValid) {
            const canonicalUser = matchedKey ? (canonicalMap[matchedKey] || matchedKey) : cleanUsername;
            await logActivity('ADMIN LOGIN', `Operative "${canonicalUser}" logged into Admin Console from IP: ${clientIp}`);
            const token = jwt.sign({ username: canonicalUser, role: 'admin' }, JWT_SECRET, { expiresIn: '2h', algorithm: 'HS256' });

            // STRICT ZERO-COOKIE POLICY: No session cookies are set. Authentication is 100% ephemeral in-memory.
            res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            return res.json({ success: true, token: token, user: canonicalUser });
        } else {
            await logActivity('ADMIN LOGIN FAILED', `Failed login attempt for operative "${cleanUsername}" from IP: ${clientIp}`);
            // Jitter delay (50-120ms) to defeat automated timing analysis and brute force scrapers
            await new Promise(r => setTimeout(r, 50 + crypto.randomInt(0, 70)));
            res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
            return res.status(401).json({ error: 'Invalid Credentials' });
        }
    } catch (err) {
        console.error('Error in /api/admin/login:', err);
        res.status(500).json({ error: 'Authentication failed' });
    }
});


app.post('/api/admin/logout', async (req, res) => {
    let user = 'Admin';
    const authHeader = req.headers && req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    if (token) {
        try {
            const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
            if (decoded && decoded.username) user = decoded.username;
        } catch (e) { }
    }
    if (user === 'Admin' && req.body && req.body.username) {
        user = req.body.username;
    }
    await logActivity('ADMIN LOGOUT', `Operative "${user}" logged out of Admin Console`);
    res.clearCookie('admin_token', { path: '/' });

    if (token && db) {
        try {
            const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
            await db.run("INSERT OR IGNORE INTO revoked_tokens (token_hash, expires_at) VALUES (?, datetime('now', '+24 hours'))", [tokenHash]);
        } catch (e) { }
    }
    res.json({ success: true });
});


function extractLogTimestamp(line) {
    if (!line) return 0;

    const m1 = String(line).match(/^\[(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})/);
    if (m1) {
        const pad = (n) => String(n).padStart(2, '0');
        const d = new Date(`${m1[1]}-${m1[2]}-${m1[3]}T${pad(m1[4])}:${m1[5]}:${m1[6]}+05:30`);
        return d.getTime() || 0;
    }

    const m2 = String(line).match(/^\[(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2}):(\d{2})\s*(am|pm)?/i);
    if (m2) {
        let hr = parseInt(m2[4], 10);
        const ampm = (m2[7] || '').toLowerCase();
        if (ampm === 'pm' && hr < 12) hr += 12;
        if (ampm === 'am' && hr === 12) hr = 0;
        const pad = (n) => String(n).padStart(2, '0');
        const d = new Date(`${m2[3]}-${pad(m2[2])}-${pad(m2[1])}T${pad(hr)}:${m2[5]}:${m2[6]}+05:30`);
        return d.getTime() || 0;
    }

    const m3 = String(line).match(/^\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})/);
    if (m3) {
        const d = new Date(m3[1]);
        return d.getTime() || 0;
    }
    return 0;
}


app.get('/api/admin/activity-log', verifyAdmin, async (req, res) => {
    try {
        const currentUser = req.user ? req.user.username : '';
        if (!currentUser || (currentUser !== 'Administrator' && currentUser !== 'Jesin Milesh' && currentUser !== 'Jeshwanth' && req.user.role !== 'admin')) {
            return res.status(403).json({ error: 'Access Denied: High Command Administrator clearance required.' });
        }
        let logs = [];


        const backupPaths = [
            path.join(__dirname, 'data', 'database_backup.json'),
            path.join(__dirname, 'database_backup.json'),
            path.join(__dirname, '../database_backup.json'),
            path.join(process.cwd(), 'database_backup.json'),
            path.join(process.cwd(), 'backend', 'data', 'database_backup.json'),
            path.join(process.cwd(), 'backend', 'database_backup.json')
        ];

        for (const bPath of backupPaths) {
            if (fs.existsSync(bPath)) {
                try {
                    const backupData = JSON.parse(fs.readFileSync(bPath, 'utf8'));
                    if (backupData && backupData.activityLogs && Array.isArray(backupData.activityLogs)) {
                        backupData.activityLogs.forEach(l => {
                            const line = l.formatted || `[${l.timestamp || getKolkataTimestamp()}] ${l.action || 'LOG'}${l.details ? ': ' + l.details : ''}`;
                            if (line && !logs.includes(line)) {
                                logs.push(line);
                            }
                        });
                    }
                } catch (err) { }
            }
        }


        try {
            const mongoUri = (process.env.MONGODB_URI || "").trim();
            if (mongoUri) {
                if (!isDbMongo()) {
                    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 }).catch(() => { });
                }
                if (isDbMongo()) {
                    const ActivityLogModel = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
                    const dbLogs = await ActivityLogModel.find().sort({ created_at: -1 }).limit(500).lean();
                    if (dbLogs && dbLogs.length > 0) {
                        dbLogs.forEach(l => {
                            const line = l.formatted || `[${l.timestamp}] ${l.action}${l.details ? ': ' + l.details : ''}`;
                            if (line && !logs.includes(line)) {
                                logs.push(line);
                            }
                        });
                    }
                }
            }
        } catch (err) {
            console.warn('MongoDB Atlas activity log query warning:', err.message);
        }


        if (typeof db !== 'undefined' && db && db.all) {
            try {
                const dbLogs = await db.all('SELECT formatted, timestamp, action, details FROM activity_logs ORDER BY id ASC LIMIT 500');
                if (dbLogs && dbLogs.length > 0) {
                    dbLogs.forEach(l => {
                        const line = l.formatted || `[${l.timestamp}] ${l.action}${l.details ? ': ' + l.details : ''}`;
                        if (line && !logs.includes(line)) {
                            logs.push(line);
                        }
                    });
                }
            } catch (err) { }
        }


        const adminLogPaths = [
            process.env.VERCEL ? path.join(os.tmpdir(), 'admin_activity.log') : path.join(__dirname, 'data', 'admin_activity.log'),
            path.join(__dirname, 'admin_activity.log'),
            path.join(process.cwd(), 'admin_activity.log'),
            path.join(process.cwd(), 'backend', 'data', 'admin_activity.log'),
            path.join(process.cwd(), 'backend', 'admin_activity.log')
        ];

        for (const aPath of adminLogPaths) {
            if (fs.existsSync(aPath)) {
                try {
                    const adminContent = fs.readFileSync(aPath, 'utf8');
                    const adminLines = adminContent.trim().split('\n').filter(Boolean);
                    adminLines.forEach(line => {
                        if (line && !logs.includes(line)) {
                            logs.push(line);
                        }
                    });
                } catch (err) { }
            }
        }

        const logFilePaths = [
            process.env.VERCEL ? path.join(os.tmpdir(), 'activity_log.txt') : path.join(__dirname, 'data', 'activity_log.txt'),
            path.join(__dirname, 'activity_log.txt'),
            path.join(process.cwd(), 'activity_log.txt'),
            path.join(process.cwd(), 'backend', 'data', 'activity_log.txt'),
            path.join(process.cwd(), 'backend', 'activity_log.txt')
        ];

        for (const lPath of logFilePaths) {
            if (fs.existsSync(lPath)) {
                try {
                    const content = fs.readFileSync(lPath, 'utf8');
                    const fileLines = content.trim().split('\n').filter(Boolean);
                    fileLines.forEach(line => {
                        if (line && !logs.includes(line)) {
                            logs.push(line);
                        }
                    });
                } catch (err) { }
            }
        }


        if (global.activityLogs && global.activityLogs.length > 0) {
            global.activityLogs.forEach(line => {
                if (line && !logs.includes(line)) {
                    logs.push(line);
                }
            });
        }


        logs = logs.map(line => String(line).replace(/\s*from IP:\s*[^\n\r]+/gi, '').trim()).filter(Boolean);


        logs = Array.from(new Set(logs));


        logs.sort((a, b) => {
            const timeA = extractLogTimestamp(a);
            const timeB = extractLogTimestamp(b);
            if (timeA !== timeB) {
                return timeB - timeA;
            }
            return 0;
        });

        const logOutput = logs.length > 0
            ? logs.join('\n')
            : `[${getKolkataTimestamp()}] ADMIN LOGIN: Operative "${req.user ? req.user.username : 'Administrator'}" logged into Admin Console`;

        res.json({ log: logOutput, count: logs.length });
    } catch (err) {
        console.error('Error serving activity log:', err);
        const fallbackLog = `[${getKolkataTimestamp()}] ADMIN LOGIN: Operative "${req.user ? req.user.username : 'Administrator'}" logged into Admin Console`;
        res.json({ log: fallbackLog, count: 1 });
    }
});


app.get('/admin_activity.log', verifyAdmin, (req, res) => {
    if (!req.user || req.user.username !== 'Administrator') {
        return res.status(403).send('Access Denied: High Command Administrator clearance required.');
    }
    const dataLogPath = path.join(__dirname, 'data', 'admin_activity.log');
    const adminLogPath = path.join(__dirname, 'admin_activity.log');
    if (fs.existsSync(dataLogPath)) {
        res.sendFile(dataLogPath);
    } else if (fs.existsSync(adminLogPath)) {
        res.sendFile(adminLogPath);
    } else {
        const rootPath = path.join(process.cwd(), 'admin_activity.log');
        if (fs.existsSync(rootPath)) {
            res.sendFile(rootPath);
        } else {
            res.status(404).send('Log file not found');
        }
    }
});


app.post('/api/admin/clear-activity-log', verifyAdmin, (req, res) => {
    return res.status(403).json({ error: 'Access Denied: Clear log feature has been permanently disabled.' });
});


app.get('/api/admin/backup-db', verifyAdmin, async (req, res) => {
    try {
        const backup = await exportDatabaseBackup();
        res.json({ success: true, backup });
    } catch (err) {
        console.error('Error generating database backup:', err);
        const safeErr = process.env.NODE_ENV === 'production' ? 'Failed to generate database backup' : ('Failed to generate database backup: ' + err.message);
        res.status(500).json({ error: safeErr });
    }
});


async function validateEmailDomain(email) {
    if (!email || typeof email !== 'string') return { valid: false, reason: 'Email address is required.' };
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailRegex.test(cleanEmail)) {
        return { valid: false, reason: 'Please enter a valid email format.' };
    }
    const parts = cleanEmail.split('@');
    if (parts.length !== 2) return { valid: false, reason: 'Invalid email address.' };
    const domain = parts[1];

    try {
        const mxRecords = await dns.promises.resolveMx(domain);
        if (!mxRecords || mxRecords.length === 0) {
            return { valid: false, reason: `The email domain "@${domain}" does not appear to accept emails.` };
        }
    } catch (dnsErr) {
        if (dnsErr.code === 'ENOTFOUND' || dnsErr.code === 'ENODATA' || dnsErr.code === 'EREFUSED') {
            return { valid: false, reason: `The email domain "@${domain}" is not a valid mail domain.` };
        }
    }
    return { valid: true };
}

const verificationOtps = {};


function wrapEmailHtml(innerContent, subjectTitle = 'XPLOITX 2027 CTF') {
    const cleanTitle = (subjectTitle || 'XPLOITX 2027 CTF').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>${cleanTitle}</title>
    <style>
        /* Baseline client resets */
        html, body {
            margin: 0 !important;
            padding: 0 !important;
            height: 100% !important;
            width: 100% !important;
            background-color: #02040a;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
        }
        table, td {
            mso-table-lspace: 0pt !important;
            mso-table-rspace: 0pt !important;
        }
        table {
            border-spacing: 0 !important;
            border-collapse: collapse !important;
            margin: 0 auto !important;
        }
        img {
            -ms-interpolation-mode: bicubic;
            border: 0;
            height: auto;
            line-height: 100%;
            outline: none;
            text-decoration: none;
        }
        *[x-apple-data-detectors] {
            color: inherit !important;
            text-decoration: none !important;
        }

        /* MOBILE VIEW ONLY STYLING (Screen <= 600px) */
        @media only screen and (max-width: 600px) {
            .email-outer-wrapper {
                padding: 10px 4px !important;
            }
            .email-container {
                width: 100% !important;
                max-width: 100% !important;
                padding: 14px 10px !important;
                box-sizing: border-box !important;
                border-radius: 6px !important;
            }
            .email-content-card {
                padding: 16px 12px !important;
                box-sizing: border-box !important;
                font-size: 13.5px !important;
                line-height: 1.55 !important;
            }
            .email-detail-box {
                padding: 12px 10px !important;
                box-sizing: border-box !important;
                margin: 14px 0 !important;
            }
            .email-detail-box h4 {
                font-size: 13px !important;
            }
            .email-detail-box p {
                font-size: 13px !important;
                word-break: break-word !important;
            }
            .email-detail-box ol {
                padding-left: 18px !important;
                font-size: 13px !important;
            }
            .email-detail-box li {
                margin-bottom: 6px !important;
                word-break: break-word !important;
            }
            /* Switch headers: Hide desktop 3-col header on mobile */
            .desktop-header {
                display: none !important;
                max-height: 0px !important;
                overflow: hidden !important;
                mso-hide: all !important;
            }
            /* Switch headers: Show mobile 2-row header on mobile */
            .mobile-header {
                display: table !important;
                width: 100% !important;
                max-height: none !important;
                overflow: visible !important;
            }
            /* OTP Box responsive styling */
            .otp-container {
                margin: 18px 0 !important;
            }
            .otp-badge {
                padding: 10px 18px !important;
                font-size: 26px !important;
                letter-spacing: 5px !important;
            }
            /* QR pass box */
            .qr-pass-box {
                padding: 14px 8px !important;
                margin: 18px 0 !important;
            }
            .qr-pass-box h3 {
                font-size: 14.5px !important;
            }
            .qr-img-wrapper {
                padding: 6px !important;
            }
            .qr-img {
                width: 170px !important;
                height: 170px !important;
                max-width: 100% !important;
            }
            .od-letter-box {
                padding: 12px 10px !important;
            }
            .footer-heading {
                font-size: 11px !important;
                letter-spacing: 0.5px !important;
            }
            .footer-icon {
                margin: 0 8px !important;
            }
            .footer-icon img {
                width: 28px !important;
                height: 28px !important;
            }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #02040a; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="email-outer-wrapper" style="background-color: #02040a; padding: 20px 8px; width: 100%;">
        <tr>
            <td align="center" valign="top">
                ${innerContent}
            </td>
        </tr>
    </table>
</body>
</html>`;
}

function getEmailHeaderHtml(subtitle = 'DEPARTMENT OF CYBER SECURITY') {
    let deptText = 'DEPARTMENT OF CYBER SECURITY';
    if (subtitle && !subtitle.includes('PRATHYUSHA')) {
        deptText = subtitle;
    }
    return `
        <!-- DESKTOP HEADER (Preserved unchanged for laptop/desktop view) -->
        <table role="presentation" class="desktop-header" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse; width: 100%; margin-bottom: 20px;">
            <tr>
                <!-- PEC Logo on Left Side -->
                <td align="left" valign="middle" style="width: 75px; min-width: 70px; padding-right: 8px;">
                    <img src="https://raw.githubusercontent.com/ashish1207kh/XploitX-2026-beta-/main/public/PEC%20Logo.png" alt="Prathyusha Engineering College Logo" width="75" style="width: 75px; max-width: 75px; height: auto; display: block; border: 0; outline: none;" />
                </td>
                <!-- Center: First Prathyusha Engineering College, then Department of Cyber Security (All in White) -->
                <td align="center" valign="middle" style="padding: 0 6px; text-align: center;">
                    <div style="color: #ffffff; font-size: 15px; font-weight: bold; letter-spacing: 0.8px; line-height: 1.3; text-transform: uppercase; margin: 0;">PRATHYUSHA ENGINEERING COLLEGE</div>
                    <div style="color: #ffffff; font-size: 9.5px; letter-spacing: 0.5px; text-transform: uppercase; margin: 2px 0 3px 0; opacity: 0.85;">(AN AUTONOMOUS INSTITUTION)</div>
                    <div style="color: #ffffff; font-size: 12.5px; font-weight: bold; letter-spacing: 0.8px; text-transform: uppercase; margin: 0 0 4px 0;">${deptText}</div>
                    <div style="color: #00ff66; font-size: 18px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; margin: 4px 0 0 0;">XPLOITX 2027</div>
                </td>
                <!-- XploitX Beta Logo on Right Side (Larger & Clearer) -->
                <td align="right" valign="middle" style="width: 150px; min-width: 135px; padding-left: 8px;">
                    <img src="https://raw.githubusercontent.com/ashish1207kh/XploitX-2026-beta-/main/public/xploitx_logo.png" alt="XPLOITX 2027 Logo" width="150" style="width: 150px; max-width: 155px; height: auto; display: block; border: 0; outline: none;" />
                </td>
            </tr>
        </table>

        <!-- MOBILE HEADER (Dedicated 2-row layout: balanced logos on row 1, centered full-width text on row 2) -->
        <!--[if !mso]><!-->
        <table role="presentation" class="mobile-header" border="0" cellpadding="0" cellspacing="0" width="100%" style="display: none; max-height: 0px; overflow: hidden; mso-hide: all; border-collapse: collapse; width: 100%; margin-bottom: 16px;">
            <!-- Row 1: College & Event Logos side-by-side with balanced alignment -->
            <tr>
                <td align="left" valign="middle" style="padding-bottom: 12px; width: 45%;">
                    <img src="https://raw.githubusercontent.com/ashish1207kh/XploitX-2026-beta-/main/public/PEC%20Logo.png" alt="Prathyusha Engineering College Logo" width="58" style="width: 58px; max-width: 58px; height: auto; display: block; border: 0; outline: none;" />
                </td>
                <td align="right" valign="middle" style="padding-bottom: 12px; width: 55%;">
                    <img src="https://raw.githubusercontent.com/ashish1207kh/XploitX-2026-beta-/main/public/xploitx_logo.png" alt="XPLOITX 2027 Logo" width="112" style="width: 112px; max-width: 115px; height: auto; display: block; border: 0; outline: none;" />
                </td>
            </tr>
            <!-- Row 2: College & Event Details centered across 100% width -->
            <tr>
                <td colspan="2" align="center" valign="middle" style="text-align: center; padding: 2px 0 0 0;">
                    <div style="color: #ffffff; font-size: 13.5px; font-weight: bold; letter-spacing: 0.6px; line-height: 1.35; text-transform: uppercase; margin: 0;">PRATHYUSHA ENGINEERING COLLEGE</div>
                    <div style="color: #ffffff; font-size: 9px; letter-spacing: 0.5px; text-transform: uppercase; margin: 2px 0 3px 0; opacity: 0.85;">(AN AUTONOMOUS INSTITUTION)</div>
                    <div style="color: #ffffff; font-size: 11.5px; font-weight: bold; letter-spacing: 0.6px; text-transform: uppercase; margin: 0 0 4px 0;">${deptText}</div>
                    <div style="color: #00ff66; font-size: 16.5px; font-weight: 800; letter-spacing: 1.8px; text-transform: uppercase; margin: 3px 0 0 0;">XPLOITX 2027</div>
                </td>
            </tr>
        </table>
        <!--<![endif]-->

        <div style="height: 1px; background: linear-gradient(90deg, transparent, #00ff66, transparent); margin-bottom: 20px;"></div>
    `;
}

function getEmailFooterHtml(includeWhatsApp = true) {
    const whatsappIcon = includeWhatsApp ? `
                <a href="https://chat.whatsapp.com/LDDhYBN90bJEJWyAxEBLFR" target="_blank" class="footer-icon" style="text-decoration: none; margin: 0 12px; display: inline-block;">
                    <img src="https://img.icons8.com/color/96/whatsapp.png" alt="WhatsApp Group" width="32" height="32" style="vertical-align: middle; border: 0; outline: none;">
                </a>` : '';

    const uniqueId = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

    return `
        <div style="margin-top: 20px; text-align: center; padding-top: 15px;">
            <p class="footer-heading" style="font-weight: bold; font-size: 12px; margin-bottom: 12px; color: #8b9bb4; letter-spacing: 1px;">CONNECT WITH US & FIND VENUE LOCATION</p>
            <div style="text-align: center;">
                <a href="https://instagram.com/xploitxctf.2k26" target="_blank" class="footer-icon" style="text-decoration: none; margin: 0 12px; display: inline-block;">
                    <img src="https://img.icons8.com/color/96/instagram-new.png" alt="Instagram" width="32" height="32" style="vertical-align: middle; border: 0; outline: none;">
                </a>${whatsappIcon}
                <a href="https://maps.app.goo.gl/fEMAzGYaPhuvDfi86" target="_blank" class="footer-icon" style="text-decoration: none; margin: 0 12px; display: inline-block;">
                    <img src="https://img.icons8.com/color/96/google-maps.png" alt="Location Map" width="32" height="32" style="vertical-align: middle; border: 0; outline: none;">
                </a>
            </div>
            <span style="display:none !important; opacity:0; color:transparent; font-size:1px; line-height:1px; max-height:0px; max-width:0px; overflow:hidden; mso-hide:all;">[Ref: ${uniqueId}]</span>
        </div>
    `;
}


async function generateQrWithLogo(qrData) {
    const QRCode = require('qrcode');
    const { PNG } = require('pngjs');

    const qrBuffer = await QRCode.toBuffer(qrData, {
        errorCorrectionLevel: 'H',
        type: 'png',
        margin: 2,
        width: 420,
        color: {
            dark: '#000000',
            light: '#ffffff'
        }
    });

    const qrPng = PNG.sync.read(qrBuffer);

    const logoCandidates = [
        path.join(__dirname, 'assets/xploitx_logo.png'),
        path.join(__dirname, '../frontend/assets/brand/xploitx_logo.png'),
        path.join(__dirname, '../public/xploitx_logo.png')
    ];
    const logoPath = logoCandidates.find(p => fs.existsSync(p)) || logoCandidates[0];
    if (fs.existsSync(logoPath)) {
        try {
            const logoBuffer = fs.readFileSync(logoPath);
            const logoPng = PNG.sync.read(logoBuffer);


            const targetW = 110;
            const targetH = Math.round(targetW / (logoPng.width / logoPng.height));
            const pad = 3;

            const startX = Math.round((qrPng.width - targetW) / 2);
            const startY = Math.round((qrPng.height - targetH) / 2);


            for (let y = -pad; y < targetH + pad; y++) {
                for (let x = -pad; x < targetW + pad; x++) {
                    const px = startX + x;
                    const py = startY + y;
                    if (px >= 0 && px < qrPng.width && py >= 0 && py < qrPng.height) {
                        const idx = (qrPng.width * py + px) << 2;
                        qrPng.data[idx] = 255;
                        qrPng.data[idx + 1] = 255;
                        qrPng.data[idx + 2] = 255;
                        qrPng.data[idx + 3] = 255;
                    }
                }
            }


            for (let y = 0; y < targetH; y++) {
                for (let x = 0; x < targetW; x++) {
                    const srcX = Math.floor((x / targetW) * logoPng.width);
                    const srcY = Math.floor((y / targetH) * logoPng.height);
                    const srcIdx = (logoPng.width * srcY + srcX) << 2;

                    const srcA = logoPng.data[srcIdx + 3] / 255;
                    if (srcA > 0.05) {
                        const destX = startX + x;
                        const destY = startY + y;
                        const destIdx = (qrPng.width * destY + destX) << 2;

                        qrPng.data[destIdx] = Math.round(logoPng.data[srcIdx] * srcA + 255 * (1 - srcA));
                        qrPng.data[destIdx + 1] = Math.round(logoPng.data[srcIdx + 1] * srcA + 255 * (1 - srcA));
                        qrPng.data[destIdx + 2] = Math.round(logoPng.data[srcIdx + 2] * srcA + 255 * (1 - srcA));
                        qrPng.data[destIdx + 3] = 255;
                    }
                }
            }
        } catch (logoErr) {
            console.warn('[QR] Failed to overlay logo onto QR:', logoErr.message);
        }
    }

    const finalBuffer = PNG.sync.write(qrPng);
    return 'data:image/png;base64,' + finalBuffer.toString('base64');
}


app.get('/api/qr', qrRateLimiter, async (req, res) => {
    try {
        const rawText = req.query.data || req.query.text || 'XPLOITX 2027';
        const text = String(rawText).trim();
        if (text.length > 500) {
            return res.status(400).json({ error: 'QR data input exceeds maximum allowed limit of 500 characters.' });
        }
        const dataUrl = await generateQrWithLogo(text);
        const imgBuffer = Buffer.from(dataUrl.split('base64,')[1], 'base64');
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.send(imgBuffer);
    } catch (e) {
        console.error('QR generation error:', e);
        res.status(500).json({ error: 'Failed to generate QR code.' });
    }
});




// ==========================================
// REGISTRATION WIZARD API ENDPOINTS
// ==========================================

// Authoritative Pricing Endpoint
app.get('/api/registration/pricing-config', (req, res) => {
    res.json({
        national: {
            track: 'national',
            name: 'National — Offline',
            venue: 'Prathyusha Engineering College, Chennai',
            currency: 'INR',
            currencySymbol: '₹',
            minMembers: 1,
            maxMembers: 4,
            packages: {
                1: { members: 1, price: 150, label: '1 Member (Solo Leader)', total: 150 },
                2: { members: 2, price: 300, label: '2 Members (Leader + 1 Member)', total: 300 },
                3: { members: 3, price: 450, label: '3 Members (Leader + 2 Members)', total: 450 },
                4: { members: 4, price: 600, label: '4 Members (Leader + 3 Members)', total: 600 }
            }
        },
        international: {
            track: 'international',
            name: 'International — Online',
            venue: 'Virtual CTF Platform (Worldwide)',
            currency: 'USD',
            currencySymbol: '$',
            feePerParticipant: 5,
            minMembers: 1,
            maxMembers: 4,
            packages: {
                1: { members: 1, price: 5, label: '1 Member (Solo Leader)', total: 5 },
                2: { members: 2, price: 10, label: '2 Members (Leader + 1 Member)', total: 10 },
                3: { members: 3, price: 15, label: '3 Members (Leader + 2 Members)', total: 15 },
                4: { members: 4, price: 20, label: '4 Members (Leader + 3 Members)', total: 20 }
            },
            message: 'International online registration fee is $5 USD per participant ($5 for 1 member, $10 for 2, $15 for 3, $20 for 4).'
        }
    });
});

// Official Terms & Conditions Endpoint
app.get('/api/registration/terms', (req, res) => {
    res.json({
        version: TERMS_VERSION,
        title: 'XPLOITX 2027 – National Track Terms & Conditions',
        effectiveDate: '2026-10-20',
        sections: [
            {
                title: '1. Eligibility & Team Composition',
                content: 'XPLOITX 2027 National Track is an in-person, on-campus cybersecurity competition held at Prathyusha Engineering College, Chennai. Participation is strictly open to bona fide college and university students across India pursuing undergraduate or postgraduate programs. Teams may consist of 1 to 4 members (1 Team Leader and up to 3 Squad Members). Each participant may register with only one team. All participants must provide valid institutional details during registration.'
            },
            {
                title: '2. On-Campus Code of Conduct & Ethics',
                content: 'All participants must abide by Prathyusha Engineering College campus safety regulations, academic honesty, and ethical hacking principles. Strictly prohibited activities include Denial-of-Service (DoS/DDoS) attacks against competition infrastructure or the college network, physical tampering with networking hardware or event infrastructure, unauthorized interference with fellow teams or their systems, and any activity that disrupts the competition or compromises its integrity.'
            },
            {
                title: '3. Physical Attendance & OD Letter Policy',
                content: 'Every registered team member must report physically to Prathyusha Engineering College, Chennai, on 10 & 11 February 2027 by 08:00 AM IST, carrying a valid institutional identity card. Physical on-campus entry check-in is mandatory. Official Anna University / Prathyusha Engineering College On-Duty (OD) letters are issued exclusively to participants who complete physical attendance check-in. Participants must follow the prescribed campus entry and verification procedures.'
            },
            {
                title: '4. Fixed Package Pricing & Modifications',
                content: 'The National Track operates under a fixed registration fee of ₹150 per participant: 1 Member (Solo Leader) = ₹150, 2 Members = ₹300, 3 Members = ₹450, 4 Members = ₹600. Package includes full 24-hour event participation and competition access, and official On-Duty (OD) certificates subject to attendance and verification requirements. Food and refreshments are not included in the registration fee; food stalls and mess facilities will be available at the venue, and food tokens will be provided at the venue for convenient food purchases. ₹0 hidden charges and ₹0 additional taxes apply. Post-registration squad composition changes must receive formal approval through the official Team Portal.'
            },
            {
                title: '5. Equipment & Network Environment',
                content: 'Participants are expected to bring their own laptops and chargers. The organizers will provide isolated gigabit LAN connections, Wi-Fi connectivity as a fallback, and UPS power backup for network infrastructure. Organizers will not be liable for personal hardware damage incurred through improper power usage, faulty equipment, or external devices.'
            },
            {
                title: '6. Organizer Authority & Disqualification',
                content: 'The XPLOITX 2027 Technical Committee and jury reserve the authority to make final decisions regarding challenge scoring, flag validations, rule violations, and competition disputes. Activities that may result in immediate disqualification include flag sharing between teams, credential trading or unauthorized sharing of access credentials, malicious activities targeting competition infrastructure, and any attempt to manipulate scores or compromise competition fairness. The Technical Committee\'s decisions shall be final.'
            },
            {
                title: '7. Registration, Withdrawal & Refund Policy',
                content: 'All registration fees are strictly non-refundable once registration has been completed, regardless of the reason for cancellation or withdrawal. Participants who voluntarily leave or withdraw from the event while the competition is in progress will not be eligible to receive event participation certificates. No refund will be provided to participants who leave the event before its official conclusion. All participants are expected to remain present and comply with the event schedule and participation requirements.'
            }
        ]
    });
});

// Phone duplicate check
app.get('/api/auth/check-phone', async (req, res) => {
    try {
        const phone = (req.query.phone || '').trim();
        const cleanPhone = phone.replace(/\D/g, '').slice(-10);
        if (!cleanPhone || cleanPhone.length !== 10) {
            return res.status(400).json({ error: 'Valid 10-digit mobile number is required.' });
        }
        const existing = await findRegistrationByPhone(cleanPhone);
        if (existing) {
            return res.json({
                exists: true,
                message: 'This phone number is already registered.'
            });
        }
        return res.json({ exists: false });
    } catch (e) {
        console.error('Check phone error:', e);
        res.status(500).json({ error: 'Failed to verify phone availability.' });
    }
});

// Phone OTP Request
app.post('/api/auth/send-phone-otp', otpRequestLimiter, async (req, res) => {
    try {
        const { phone, name } = req.body;
        const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
        if (!cleanPhone || !/^[6-9]\d{9}$/.test(cleanPhone)) {
            return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
        }

        const existingReg = await findRegistrationByPhone(cleanPhone);
        if (existingReg) {
            return res.status(400).json({ error: 'This phone number is already registered.' });
        }

        const cooldown = await checkPhoneSendCooldown(cleanPhone, { isMongoConnected: isDbMongo(), PhoneOtpModel: PhoneOtp, db });
        if (!cooldown.allowed) {
            return res.status(429).json({
                error: `Please wait ${cooldown.cooldownRemaining} seconds before requesting a new phone verification code.`
            });
        }

        const otp = generateSecureOtp();
        verificationPhoneOtps[cleanPhone] = otp;
        await savePhoneOtp({ phone: cleanPhone, otp, durationMinutes: 10, isMongoConnected: isDbMongo(), PhoneOtpModel: PhoneOtp, db });

        const smsResult = await sendSMS({ to: cleanPhone, otp });
        await logActivity('PHONE OTP DISPATCHED', `Verification phone OTP dispatched to ${cleanPhone} (Leader: "${name || 'Operative'}", Provider: ${smsResult.provider})`);

        const responsePayload = { success: true, message: 'OTP sent to mobile number.' };
        res.json(responsePayload);
    } catch (err) {
        console.error('Error in /api/auth/send-phone-otp:', err);
        res.status(500).json({ error: 'Internal server error while sending phone OTP.' });
    }
});

// Phone OTP Verification
app.post('/api/auth/verify-phone-otp', otpVerifyLimiter, async (req, res) => {
    try {
        const { phone, otp } = req.body;
        const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
        const cleanOtp = String(otp || '').trim();
        if (!cleanPhone || !cleanOtp) {
            return res.status(400).json({ error: 'Phone number and OTP code are required.' });
        }

        if (verificationPhoneOtps[cleanPhone] && verificationPhoneOtps[cleanPhone] === cleanOtp) {
            delete verificationPhoneOtps[cleanPhone];
            await deletePhoneOtp(cleanPhone, { isMongoConnected: isDbMongo(), PhoneOtpModel: PhoneOtp, db });
            await logActivity('PHONE OTP VERIFIED', `Phone number "${cleanPhone}" successfully verified via OTP`);
            return res.json({ success: true, message: 'Mobile number verified successfully!' });
        }

        const result = await verifyPhoneOtp({ phone: cleanPhone, inputOtp: cleanOtp, isMongoConnected: isDbMongo(), PhoneOtpModel: PhoneOtp, db });
        if (result.success) {
            delete verificationPhoneOtps[cleanPhone];
            await logActivity('PHONE OTP VERIFIED', `Phone number "${cleanPhone}" successfully verified via OTP`);
            return res.json({ success: true, message: 'Mobile number verified successfully!' });
        } else {
            await logActivity('PHONE OTP FAILED', `Failed phone OTP verification attempt for "${cleanPhone}": ${result.error || 'Invalid OTP code'}`);
            return res.status(400).json({ error: result.error || 'Invalid OTP code' });
        }
    } catch (err) {
        console.error('Error in /api/auth/verify-phone-otp:', err);
        res.status(500).json({ error: 'Internal server error while verifying phone OTP.' });
    }
});

// CAPTCHA / Anti-Bot Challenge
app.get('/api/auth/captcha-challenge', (req, res) => {
    const challenge = generateCaptchaChallenge();
    res.json(challenge);
});

// Resumable Drafts (7-day retention)
app.post('/api/registration/draft', draftRateLimiter, async (req, res) => {
    try {
        // Enforce maximum payload size to prevent database bloat DoS
        if (req.body && JSON.stringify(req.body).length > 60000) {
            return res.status(413).json({ error: 'Draft payload exceeds maximum allowed size of 60KB.' });
        }
        const { draftToken, track, step, formData } = req.body;
        const token = draftToken || crypto.randomBytes(24).toString('hex');
        const saved = await saveRegistrationDraftRecord({
            draftToken: token,
            track: track || 'offline',
            step: step || 1,
            formData: formData || {}
        });
        res.json({ success: true, draftToken: token, expiresAt: saved.expiresAt, step: step || 1 });
    } catch (e) {
        console.error('Save draft error:', e);
        res.status(500).json({ error: 'Failed to save registration draft.' });
    }
});

app.get('/api/registration/draft/:token', async (req, res) => {
    try {
        const draft = await getRegistrationDraftRecord(req.params.token);
        if (!draft) {
            return res.status(404).json({ error: 'Draft not found.' });
        }
        if (draft.expired) {
            return res.status(410).json({ error: 'Draft has expired (7-day limit reached). Please start a new registration.' });
        }
        res.json({ success: true, draft });
    } catch (e) {
        console.error('Get draft error:', e);
        res.status(500).json({ error: 'Failed to retrieve registration draft.' });
    }
});

app.delete('/api/registration/draft/:token', async (req, res) => {
    try {
        await deleteRegistrationDraftRecord(req.params.token);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to delete draft.' });
    }
});

app.get('/api/auth/check-email', emailCheckLimiter, async (req, res) => {
    try {
        const email = (req.query.email || '').trim().toLowerCase();
        if (!email || !email.includes('@')) {
            return res.status(400).json({ error: 'Valid email address is required.' });
        }
        const existing = await findRegistrationByEmail(email);
        if (existing) {
            return res.json({
                exists: true,
                message: `The email "${email}" already exists. Please use another email ID for registration.`
            });
        }
        return res.json({ exists: false });
    } catch (e) {
        console.error('Check email error:', e);
        res.status(500).json({ error: 'Failed to verify email availability.' });
    }
});


app.post(['/api/auth/send-verification-otp', '/api/auth/send-otp'], otpRequestLimiter, async (req, res) => {
    try {
        const validation = otpRequestSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.issues[0].message });
        }
        let { email, name } = validation.data;
        email = email.trim().toLowerCase();

        const domainCheck = await validateEmailDomain(email);
        if (!domainCheck.valid) {
            return res.status(400).json({ error: domainCheck.reason || 'Invalid email address format.' });
        }

        const existingReg = await findRegistrationByEmail(email);
        if (existingReg) {
            return res.status(400).json({
                error: `The email "${email}" is already registered. Please use another email ID for registration.`
            });
        }

        const cooldown = await checkSendCooldown(email, { isMongoConnected: isDbMongo(), OtpModel: Otp, db });
        if (!cooldown.allowed) {
            return res.status(429).json({
                error: `Please wait ${cooldown.cooldownRemaining} seconds before requesting a new email verification code.`
            });
        }

        const otp = generateSecureOtp();
        verificationOtps[email] = otp;
        await saveOtp({ email, otp, durationMinutes: 10, isMongoConnected: isDbMongo(), OtpModel: Otp, db });

        const subject = "Email Verification OTP - XPLOITX 2027";
        const recipientName = name ? name.trim() : "Team Leader";

        const innerHtml = `
        <div class="email-container" style="font-family: Arial, Helvetica, sans-serif; background-color: #050914; color: #ffffff; padding: 30px; border-radius: 8px; border: 1px solid #00ff66; max-width: 580px; width: 100%; margin: 0 auto; box-sizing: border-box;">
            ${getEmailHeaderHtml('DEPARTMENT OF CYBER SECURITY')}
            
            <div class="email-content-card" style="background: rgba(2, 6, 18, 0.85); padding: 22px; border-radius: 6px; border-left: 4px solid #00ff66; margin-bottom: 22px; box-sizing: border-box;">
                <h2 style="color: #ffffff; font-size: 18px; margin-top: 0;">Verification Code</h2>
                <p style="color: #d1d5db; font-size: 14px; line-height: 1.5;">Dear <b>${recipientName}</b>,</p>
                <p style="color: #d1d5db; font-size: 14px; line-height: 1.5;">Your one-time verification code for registering in <b>XPLOITX 2027</b> is:</p>
                
                <div class="otp-container" style="text-align: center; margin: 26px 0;">
                    <span class="otp-badge" style="display: inline-block; background: #02040a; color: #00ff66; border: 2px dashed #00ff66; padding: 14px 28px; font-size: 32px; font-weight: bold; letter-spacing: 8px; border-radius: 6px; box-shadow: 0 0 15px rgba(0, 255, 102, 0.3);">
                        ${otp}
                    </span>
                </div>
                
                <p style="color: #8b9bb4; font-size: 13px;">This OTP is valid for 10 minutes. Please enter this code on the registration page to complete your email verification.</p>
                <p style="color: #8b9bb4; font-size: 12px; margin-top: 15px;">If you did not request this email, please ignore this message.</p>
            </div>
            
            ${getEmailFooterHtml(false)}
        </div>`;
        const html = wrapEmailHtml(innerHtml, subject);

        const text = `XPLOITX 2027 - Email Verification\n\nDear ${recipientName},\n\nUse the code below to verify your email address:\n\n${otp}\n\nThis OTP is valid for 10 minutes.\n\nPrathyusha Engineering College - Department of Cyber Security`;

        const hasEmailProvider = !!(process.env.BREVO_API_KEY || DEFAULT_BREVO_API_KEY || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY || (process.env.EMAIL_USER && !process.env.EMAIL_USER.includes('your-email')));
        if (hasEmailProvider) {
            const result = await sendEmail({ to: email, subject, text, html });
            if (!result.success) {
                let errorMsg = result.error || "Failed to send email.";
                await logActivity('OTP DISPATCH FAILED', `Failed to dispatch verification OTP to ${email}: ${errorMsg}`);

                let userFacingError = 'Unable to deliver verification email. Please check your email address and try again.';
                const lowerErr = errorMsg.toLowerCase();
                if (lowerErr.includes('address not found') || lowerErr.includes('does not exist') || lowerErr.includes('user unknown') || lowerErr.includes('rejected') || lowerErr.includes('550 5.1.1')) {
                    userFacingError = `The email address "${email}" could not be reached. Please check for spelling mistakes and provide an active email.`;
                }

                if (process.env.NODE_ENV !== 'production') {
                    console.log(`[Email Dispatch Error]: ${errorMsg}`);
                }

                return res.status(400).json({ error: userFacingError });
            }
        } else {
            console.log(`[Email Provider Missing]: No email provider credentials configured.`);
            return res.status(500).json({ error: 'Email service is currently unavailable. Please contact event administrators.' });
        }

        await logActivity('OTP DISPATCHED', `Verification OTP dispatched and sent successfully to ${email} (Recipient: "${recipientName}")`);
        return res.json({ success: true, message: `Verification code sent to ${email}. Please check your inbox.` });
    } catch (err) {
        console.error('Error in /api/auth/send-verification-otp:', err);
        res.status(500).json({ error: 'Internal server error while sending OTP.' });
    }
});

app.post(['/api/auth/verify-email-otp', '/api/auth/verify-otp'], otpVerifyLimiter, async (req, res) => {
    try {
        const validation = otpVerifySchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.issues[0].message });
        }
        const { email, otp } = validation.data;

        const cleanEmail = email.trim().toLowerCase();

        async function persistEmailVerification(verifiedEmail) {
            const token = jwt.sign(
                { email: verifiedEmail, purpose: 'registration_email_verified', iat: Math.floor(Date.now() / 1000) },
                JWT_SECRET,
                { expiresIn: '24h', algorithm: 'HS256' }
            );
            await markEmailAsVerified(verifiedEmail, token, EMAIL_VERIFICATION_VALIDITY_HOURS);
            return token;
        }

        if (verificationOtps[cleanEmail] && verificationOtps[cleanEmail] === otp) {
            delete verificationOtps[cleanEmail];
            await deleteOtp(cleanEmail, { isMongoConnected: isDbMongo(), OtpModel: Otp, db });
            await logActivity('OTP VERIFIED', `Email address "${cleanEmail}" successfully verified via OTP`);
            const verificationToken = await persistEmailVerification(cleanEmail);
            return res.json({ success: true, message: 'Email address verified successfully!', verificationToken });
        }

        const result = await verifyOtp({ email: cleanEmail, inputOtp: otp, isMongoConnected: isDbMongo(), OtpModel: Otp, db });
        if (result.success) {
            delete verificationOtps[cleanEmail];
            await logActivity('OTP VERIFIED', `Email address "${cleanEmail}" successfully verified via OTP`);
            const verificationToken = await persistEmailVerification(cleanEmail);
            return res.json({ success: true, message: 'Email address verified successfully!', verificationToken });
        } else {
            await logActivity('OTP FAILED', `Failed OTP verification attempt for email "${email}": ${result.error || 'Invalid OTP code'}`);
            return res.status(400).json({ error: result.error || 'Invalid OTP code' });
        }
    } catch (err) {
        console.error('Error in /api/auth/verify-email-otp:', err);
        res.status(500).json({ error: 'Internal server error while verifying OTP.' });
    }
});

async function sendRegistrationVerificationEmail(leader, teamName) {
    const hasEmailProvider = !!(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY || (process.env.EMAIL_USER && !process.env.EMAIL_USER.includes('your-email')));
    if (!hasEmailProvider) return;
    const recipientEmail = leader.email;
    if (!recipientEmail || !recipientEmail.includes('@')) return;

    const subject = "XPLOITX 2027 - Registration Under Verification";

    const textContent = `Dear ${leader.name},\n\nGreetings from Team XploitX!\n\nWe are pleased to inform you that your registration for XPLOITX 2027 has been successfully received.\n\nWe have successfully received your team registration details. Your team profile is currently under verification.\n\nOur team will confirm your registration and issue your squad credentials within 1–2 working days.\n\nEVENT DETAILS\n\nEvent: XPLOITX 2027\nDate & Time: 15th February 2027, 10:00 AM to 16th February 2027, 10:00 AM\nVenue: Prathyusha Engineering College, Tiruvallur\n\nOnce your team has been successfully verified, you will receive a confirmation email containing further event details, OD letters, and portal access instructions.\n\nThank you for registering for XPLOITX 2027.\n\nWe look forward to seeing you at the event!\n\nRegards,\nTeam XploitX\nPrathyusha Engineering College\nDepartment of Cyber Security`;

    const innerHtml = `
    <div class="email-container" style="font-family: Arial, sans-serif; background-color: #050914; color: #ffffff; padding: 25px; border-radius: 8px; border: 1px solid #00ff66; max-width: 600px; width: 100%; margin: 0 auto; box-sizing: border-box;">
        ${getEmailHeaderHtml('DEPARTMENT OF CYBER SECURITY')}

        <div class="email-content-card" style="background: rgba(2, 6, 18, 0.9); padding: 20px; border-radius: 6px; border-left: 4px solid #00ff66; margin-bottom: 20px; line-height: 1.6; color: #d1d5db; font-size: 14px; box-sizing: border-box;">
            <p style="color: #ffffff; font-size: 15px; margin-top: 0;">Dear <b>${escapeHtml(leader.name)}</b>,</p>

            <p>Greetings from Team XploitX!</p>

            <p>We are pleased to inform you that your registration for <b>XPLOITX 2027</b> has been successfully received.</p>

            <p>We have successfully received your team registration details. Your squad registration is currently under review by the coordination committee.</p>

            <div class="email-detail-box" style="background-color: #02040a; padding: 15px; border-radius: 5px; border: 1px solid #00ff66; margin: 20px 0; box-sizing: border-box;">
                <h4 style="color: #ffd700; margin: 0 0 10px 0; font-size: 14px; letter-spacing: 1px;">EVENT DETAILS</h4>
                <p style="margin: 3px 0;"><b>Event:</b> XPLOITX 2027</p>
                <p style="margin: 3px 0;"><b>Date & Time:</b> 15th February 2027, 10:00 AM to 16th February 2027, 10:00 AM</p>
                <p style="margin: 3px 0;"><b>Venue:</b> Prathyusha Engineering College, Tiruvallur</p>
                <p style="margin: 3px 0;"><b>Registration:</b> Confirmed (Free Pass)</p>
            </div>

            <p>Once your registration is reviewed, you will receive your On-Duty (OD) letters and Team Portal access instructions.</p>

            <p>Thank you for registering for XPLOITX 2027.</p>

            <p>We look forward to seeing you at the event!</p>

            <p style="color: #8b9bb4; font-size: 13px; margin-top: 20px;">Regards,<br><b style="color: #ffffff;">Team XploitX</b><br>Prathyusha Engineering College<br>Department of Cyber Security</p>
        </div>
        ${getEmailFooterHtml(false)}
    </div>`;

    const htmlContent = wrapEmailHtml(innerHtml, subject);

    await sendEmail({ to: recipientEmail, subject, text: textContent, html: htmlContent });
    await logActivity('EMAIL DISPATCHED', `Registration verification email dispatched to Leader "${leader.name}" (${recipientEmail}) for Team "${teamName}"`);
}

app.get('/api/admin/data', verifyAdmin, async (req, res) => {
    try {
        const operative = req.user ? req.user.username : 'Admin';
        if (operative !== 'Administrator') {
            if (!global.lastDataLogTime) global.lastDataLogTime = {};
            const now = Date.now();
            if (!global.lastDataLogTime[operative] || now - global.lastDataLogTime[operative] > 60000) {
                global.lastDataLogTime[operative] = now;
                logActivity('DATA ACCESS', `Operative "${operative}" viewed full teams roster`);
            }
        }
        const fullData = await getAllTeamsData();
        res.json(fullData);
    } catch (e) { console.error('Data retrieval error:', e); res.status(500).json({ error: 'Internal administrative query error.' }); }
});

app.get('/api/team/:id', verifyAdmin, async (req, res) => {
    try {
        const data = await getTeamDataWithMembers(req.params.id);
        if (!data) return res.status(404).json({ error: 'Team not found' });

        const operative = (req.user && req.user.username) ? req.user.username : 'Admin';
        if (operative !== 'Administrator') {
            logActivity('DATA ACCESS', `Operative "${operative}" inspected dossier for Team [${req.params.id}]`);
        }
        return res.json(data);
    } catch (e) {
        res.status(500).json({ error: 'Failed to retrieve team details' });
    }
});


app.get('/api/registration/count', verifyAdmin, async (req, res) => {
    try {
        const count = await getTeamCount();
        res.json({ count });
    } catch (e) {
        console.error('Team count error:', e);
        res.status(500).json({ error: 'Failed to retrieve registration statistics.' });
    }
});


app.post('/api/admin/update_team', verifyAdmin, async (req, res) => {
    const teamId = req.body.teamId || req.body.team_id;
    if (!teamId) {
        return res.status(400).json({ error: 'Team ID is required.' });
    }
    const { name, event, members } = req.body;
    const operative = req.user ? req.user.username : 'Admin';
    try {
        const existing = await getTeamDataWithMembers(teamId);
        if (!existing || !existing.team) {
            return res.status(404).json({ error: `Team [${teamId}] not found.` });
        }
        let diffs = [];
        const norm = (v) => String(v ?? '').trim();
        if (existing && existing.team) {
            if (name && norm(existing.team.name) !== norm(name)) {
                diffs.push(`Team Name: "${norm(existing.team.name)}" ➔ "${norm(name)}"`);
            }
            if (event && norm(existing.team.event) !== norm(event)) {
                diffs.push(`Event: "${norm(existing.team.event)}" ➔ "${norm(event)}"`);
            }
            if (members && Array.isArray(members)) {
                const oldMembers = existing.members || [];
                const maxLen = Math.max(oldMembers.length, members.length);
                for (let i = 0; i < maxLen; i++) {
                    const oldM = oldMembers[i];
                    const newM = members[i];
                    if (oldM && newM) {
                        const mLabel = (oldM.role === 'LEADER' || i === 0) ? 'Leader' : `Member ${i + 1}`;
                        const displayName = norm(newM.name) || norm(oldM.name);
                        const labelWithName = displayName ? `${mLabel} (${displayName})` : mLabel;

                        if (norm(oldM.name) !== norm(newM.name)) {
                            diffs.push(`${mLabel} Name: "${norm(oldM.name)}" ➔ "${norm(newM.name)}"`);
                        }
                        if (norm(oldM.email) !== norm(newM.email)) {
                            diffs.push(`${labelWithName} Email: "${norm(oldM.email)}" ➔ "${norm(newM.email)}"`);
                        }
                        if (norm(oldM.phone) !== norm(newM.phone)) {
                            diffs.push(`${labelWithName} Phone: "${norm(oldM.phone)}" ➔ "${norm(newM.phone)}"`);
                        }
                        if (norm(oldM.whatsapp) !== norm(newM.whatsapp)) {
                            diffs.push(`${labelWithName} WhatsApp: "${norm(oldM.whatsapp)}" ➔ "${norm(newM.whatsapp)}"`);
                        }
                        if (norm(oldM.college) !== norm(newM.college)) {
                            diffs.push(`${labelWithName} College: "${norm(oldM.college)}" ➔ "${norm(newM.college)}"`);
                        }
                        if (norm(oldM.district) !== norm(newM.district)) {
                            diffs.push(`${labelWithName} District: "${norm(oldM.district)}" ➔ "${norm(newM.district)}"`);
                        }
                        if (norm(oldM.age) !== norm(newM.age)) {
                            diffs.push(`${labelWithName} Age: "${norm(oldM.age)}" ➔ "${norm(newM.age)}"`);
                        }
                    } else if (!oldM && newM) {
                        diffs.push(`Added Member ${i + 1}: "${norm(newM.name)}" (${newM.role || 'MEMBER'})`);
                    } else if (oldM && !newM) {
                        diffs.push(`Removed Member ${i + 1}: "${norm(oldM.name)}"`);
                    }
                }
            }
        }
        await updateTeamAndMembers(teamId, name, event, members);
        const diffSummary = diffs.length > 0 ? diffs.join(', ') : 'No data changes detected';
        await logActivity('DATA MODIFIED', `Team [${teamId}] modified by Operative "${operative}": [${diffSummary}]`);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Internal server error occurred.' });
    }
});

app.post('/api/team/:id/update', verifyAdmin, async (req, res) => {
    const { members } = req.body;
    const operative = req.user ? req.user.username : 'Admin';
    try {
        const team = await findTeamById(req.params.id);
        if (!team) return res.status(404).json({ error: 'Team not found' });
        const existing = await getTeamDataWithMembers(req.params.id);
        let diffs = [];
        const norm = (v) => String(v ?? '').trim();
        if (existing && existing.members && Array.isArray(members)) {
            const oldMembers = existing.members || [];
            const maxLen = Math.max(oldMembers.length, members.length);
            for (let i = 0; i < maxLen; i++) {
                const oldM = oldMembers[i];
                const newM = members[i];
                if (oldM && newM) {
                    const mLabel = (oldM.role === 'LEADER' || i === 0) ? 'Leader' : `Member ${i + 1}`;
                    const displayName = norm(newM.name) || norm(oldM.name);
                    const labelWithName = displayName ? `${mLabel} (${displayName})` : mLabel;

                    if (norm(oldM.name) !== norm(newM.name)) {
                        diffs.push(`${mLabel} Name: "${norm(oldM.name)}" ➔ "${norm(newM.name)}"`);
                    }
                    if (norm(oldM.email) !== norm(newM.email)) {
                        diffs.push(`${labelWithName} Email: "${norm(oldM.email)}" ➔ "${norm(newM.email)}"`);
                    }
                    if (norm(oldM.phone) !== norm(newM.phone)) {
                        diffs.push(`${labelWithName} Phone: "${norm(oldM.phone)}" ➔ "${norm(newM.phone)}"`);
                    }
                    if (norm(oldM.whatsapp) !== norm(newM.whatsapp)) {
                        diffs.push(`${labelWithName} WhatsApp: "${norm(oldM.whatsapp)}" ➔ "${norm(newM.whatsapp)}"`);
                    }
                    if (norm(oldM.college) !== norm(newM.college)) {
                        diffs.push(`${labelWithName} College: "${norm(oldM.college)}" ➔ "${norm(newM.college)}"`);
                    }
                    if (norm(oldM.district) !== norm(newM.district)) {
                        diffs.push(`${labelWithName} District: "${norm(oldM.district)}" ➔ "${norm(newM.district)}"`);
                    }
                    if (norm(oldM.age) !== norm(newM.age)) {
                        diffs.push(`${labelWithName} Age: "${norm(oldM.age)}" ➔ "${norm(newM.age)}"`);
                    }
                } else if (!oldM && newM) {
                    diffs.push(`Added Member ${i + 1}: "${norm(newM.name)}"`);
                } else if (oldM && !newM) {
                    diffs.push(`Removed Member ${i + 1}: "${norm(oldM.name)}"`);
                }
            }
        }
        await updateTeamAndMembers(req.params.id, team.name, team.event, members);
        const diffSummary = diffs.length > 0 ? diffs.join(', ') : 'No data changes detected';
        await logActivity('DATA MODIFIED', `Team [${req.params.id}] modified by Operative "${operative}": [${diffSummary}]`);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Failed to update team record' }); }
});

const memberValidationSchema = z.object({
    name: z.string().min(2, 'Member name must be at least 2 characters').max(60, 'Member name too long').trim(),
    email: z.string().email('Invalid member email format').max(100).trim().toLowerCase(),
    phone: z.string().trim().optional().default(''),
    whatsapp: z.string().trim().optional().default(''),
    college: z.string().min(2, 'College name must be at least 2 characters').max(120, 'College name too long').trim(),
    district: z.string().max(100).optional(),
    department: z.string().max(100).optional(),
    year: z.string().max(50).optional(),
    state: z.string().max(60).optional(),
    city: z.string().max(60).optional(),
    country: z.string().max(60).optional(),
    age: z.union([z.number(), z.string()]).optional(),
    role: z.string().max(20).optional().default('MEMBER'),
    laptopAck: z.boolean({ invalid_type_error: 'Personal Laptop acknowledgement must be a boolean value.' }).optional(),
    internetAck: z.boolean({ invalid_type_error: 'Internet Connectivity acknowledgement must be a boolean value.' }).optional()
});

const registrationPayloadSchema = z.object({
    teamName: z.string().min(2, 'Team name must be at least 2 characters').max(50, 'Team name cannot exceed 50 characters').trim(),
    email: z.string().email('Invalid primary email format').max(100).trim().toLowerCase(),
    event: z.string().max(120).optional().default('XPLOITX 2027 (International Online)'),
    participationType: z.string().max(30).optional(),
    day: z.string().max(60).optional().default('15 - 16 FEBRUARY 2027'),
    utrNumber: z.string().max(40).optional().default('FREE_ENTRY'),
    members: z.array(memberValidationSchema).min(1, 'Team size must be between 1 and 4 members (1 Leader and up to 3 Squad Members).').max(4, 'Team cannot exceed 4 members.'),
    emailVerificationToken: z.string().optional()
});

app.post('/api/auth/register-with-payment', registrationLimiter, upload.single('paymentProof'), async (req, res) => {
    try {
        const { teamName, email, event } = req.body;
        const utrNumber = req.body.utrNumber || req.body.transactionId;
        let parsedMembers;
        try {
            parsedMembers = typeof req.body.members === 'string' ? JSON.parse(req.body.members) : req.body.members;
        } catch (e) {
            return res.status(400).json({ error: 'Invalid members data format' });
        }

        const validation = registrationPayloadSchema.safeParse({
            teamName,
            email,
            event: req.body.event,
            participationType: req.body.participationType,
            day: req.body.day,
            utrNumber,
            members: parsedMembers,
            emailVerificationToken: req.body.emailVerificationToken
        });

        if (!validation.success) {
            const firstError = validation.error.issues?.[0]?.message || validation.error.errors?.[0]?.message || 'Invalid registration data';
            return res.status(400).json({ error: firstError });
        }

        const validData = validation.data;
        const validTeamName = validData.teamName;
        const validEmail = validData.email;
        const validUtr = validData.utrNumber;
        const members = validData.members;

        const isNationalOffline = isNationalOfflineRegistration(validData.event, validData.participationType);
        if (!isNationalOffline && process.env.ENABLE_INTERNATIONAL_REGISTRATION !== 'true') {
            return res.status(503).json({
                error: 'International Online Registration is currently closed (Opening Soon) while payment gateway configuration is finalized.'
            });
        }

        // Server-Side Email OTP Verification Guard (JWT + Persistent DB Check across Vercel instances)
        const leaderEmail = (validEmail || members[0]?.email || '').trim().toLowerCase();
        const clientToken = req.body.emailVerificationToken || req.body.verificationToken || req.headers['x-email-verification-token'];

        let isEmailVerified = false;
        if (clientToken) {
            try {
                const decoded = jwt.verify(clientToken, JWT_SECRET, { algorithms: ['HS256'] });
                if (decoded && decoded.email === leaderEmail && decoded.purpose === 'registration_email_verified') {
                    isEmailVerified = true;
                }
            } catch (e) {
                // Token invalid or expired — fall through to persistent DB verification lookup
            }
        }
        if (!isEmailVerified) {
            isEmailVerified = await isEmailVerifiedPersistently(leaderEmail);
        }

        if (!isEmailVerified) {
            return res.status(403).json({
                error: 'Server verification required: Team Leader email has not been verified with OTP. Please complete email verification before submitting.'
            });
        }

        // Mandatory National Offline Technical Readiness Validation (Server-Side Enforced)
        // Every registered participant must individually confirm both Personal Laptop & Internet declarations.
        // Client-supplied timestamps or policy versions are never trusted.
        if (isNationalOffline) {
            if (req.body.leaderAcceptedForAll !== undefined) {
                return res.status(400).json({
                    error: 'Forged acknowledgement rejected: Team leader cannot accept technical declarations on behalf of other participants.'
                });
            }
            for (let idx = 0; idx < members.length; idx++) {
                const m = members[idx];
                const rawMember = Array.isArray(parsedMembers) ? parsedMembers[idx] : null;
                if (rawMember && (
                    rawMember.techAckTimestamp !== undefined ||
                    rawMember.tech_ack_timestamp !== undefined ||
                    rawMember.acceptedAt !== undefined ||
                    rawMember.policyVersion !== undefined ||
                    rawMember.techPolicyVersion !== undefined ||
                    rawMember.laptop_ack !== undefined ||
                    rawMember.internet_ack !== undefined
                )) {
                    return res.status(400).json({
                        error: 'Forged acknowledgement metadata rejected: Acceptance timestamps and policy versions are strictly server-generated.'
                    });
                }
                if (rawMember && (rawMember.laptopAck !== true || rawMember.internetAck !== true)) {
                    const label = idx === 0 ? 'Team Leader' : `Squad Member ${idx + 1} (${m.name})`;
                    if (rawMember.laptopAck !== true) {
                        return res.status(400).json({
                            error: `Mandatory Personal Laptop declaration must be individually accepted by ${label}.`
                        });
                    }
                    if (rawMember.internetAck !== true) {
                        return res.status(400).json({
                            error: `Mandatory Internet Connectivity declaration must be individually accepted by ${label}.`
                        });
                    }
                }
                if (m.laptopAck !== true || m.internetAck !== true) {
                    const label = idx === 0 ? 'Team Leader' : `Squad Member ${idx + 1} (${m.name})`;
                    return res.status(400).json({
                        error: `Both Personal Laptop and Internet Connectivity declarations are mandatory for ${label}.`
                    });
                }
            }
        }

        const leader = members[0];

        // Server-Side Pricing Authority: Package Pricing (₹150 per participant for National Offline)
        const memberCount = members.length;
        if (memberCount < 1 || memberCount > 4) {
            return res.status(400).json({ error: 'Team size must be between 1 and 4 members (1 Leader and up to 3 Squad Members).' });
        }
        const NATIONAL_PACKAGE_PRICING = { 1: 150, 2: 300, 3: 450, 4: 600 };
        const INTERNATIONAL_PACKAGE_PRICING = { 1: 5, 2: 10, 3: 15, 4: 20 };
        const serverCalculatedFee = isNationalOffline
            ? (NATIONAL_PACKAGE_PRICING[memberCount] || (memberCount * 150))
            : (INTERNATIONAL_PACKAGE_PRICING[memberCount] || (memberCount * 5));

        // Anti-Bot / CAPTCHA Validation if provided
        if (req.body.captchaToken && req.body.captchaAnswer) {
            const isCaptchaValid = verifyCaptchaChallenge(req.body.captchaToken, req.body.captchaAnswer);
            if (!isCaptchaValid) {
                return res.status(400).json({ error: 'Anti-bot security verification failed. Please solve the security question.' });
            }
        }

        // Squad-wide Phone Uniqueness Check (Only if real phone numbers are supplied, ignoring dummy placeholders)
        const squadPhones = new Set();
        for (const m of members) {
            const rawP = m.whatsapp || m.phone || '';
            const cleanP = String(rawP).replace(/\D/g, '').slice(-10);
            if (cleanP && cleanP.length === 10 && cleanP !== '0000000000' && !/^0+$/.test(cleanP)) {
                if (squadPhones.has(cleanP)) {
                    return res.status(400).json({
                        error: `Duplicate phone number "${cleanP}" detected within your squad.`
                    });
                }
                squadPhones.add(cleanP);
                const existingPhone = await findRegistrationByPhone(cleanP);
                if (existingPhone) {
                    return res.status(400).json({
                        error: 'This phone number is already registered.'
                    });
                }
            }
        }

        const file = req.file;

        const existingTeamName = await findTeamByName(validTeamName);
        if (existingTeamName) return res.status(400).json({ error: 'Team Name taken.' });

        const squadEmails = new Set();
        for (const m of members) {
            const mEmail = (m.email || '').trim().toLowerCase();
            if (!mEmail) continue;
            if (squadEmails.has(mEmail)) {
                return res.status(400).json({
                    error: `Duplicate email "${m.email}" detected within your squad. Every squad member must have a unique email address.`
                });
            }
            squadEmails.add(mEmail);
        }

        if (validEmail && !squadEmails.has(validEmail)) {
            squadEmails.add(validEmail);
        }

        for (const mEmail of squadEmails) {
            const existingReg = await findRegistrationByEmail(mEmail);
            if (existingReg) {
                return res.status(400).json({
                    error: 'This email address is already registered.'
                });
            }
        }

        if (isNationalOffline) {
            if (!validUtr || validUtr === 'FREE_ENTRY' || validUtr.length < 6) {
                return res.status(400).json({ error: 'Valid 12-digit UPI UTR / Transaction ID is required for National Offline registration.' });
            }
            const existingUTR = await findTeamByUTR(validUtr);
            if (existingUTR) {
                return res.status(400).json({ error: 'This UTR / Transaction ID is already used by another team.' });
            }
        } else if (validUtr && validUtr !== 'FREE_ENTRY' && validUtr !== 'FREE_PASS' && validUtr !== 'NOT_PROVIDED') {
            const existingUTR = await findTeamByUTR(validUtr);
            if (existingUTR) {
                return res.status(400).json({ error: 'UTR already used.' });
            }
        }

        let proofBase64 = null;
        const inlineProofCandidate =
            (req.body.paymentProof && typeof req.body.paymentProof === 'string' && req.body.paymentProof.startsWith('data:image/'))
                ? req.body.paymentProof
                : ((req.body.paymentProofData && typeof req.body.paymentProofData === 'string' && req.body.paymentProofData.startsWith('data:image/'))
                    ? req.body.paymentProofData
                    : null);

        if (file) {
            try {
                const fileBuf = file.buffer || (file.path && fs.existsSync(file.path) ? fs.readFileSync(file.path) : null);
                if (fileBuf) {
                    const magicCheck = verifyImageMagicBytes(fileBuf);
                    if (!magicCheck.valid) {
                        if (file.path && fs.existsSync(file.path)) {
                            try { fs.unlinkSync(file.path); } catch (e) { }
                        }
                        await logActivity('SECURITY WARNING', `Blocked invalid/spoofed upload: "${file.originalname}" from IP: ${req.ip || 'unknown'}`);
                        return res.status(400).json({ error: 'Security verification failed: Uploaded payment proof is not a valid JPEG, PNG, or WebP image.' });
                    }
                    const mimeType = magicCheck.mime || file.mimetype || 'image/jpeg';
                    proofBase64 = `data:${mimeType};base64,${fileBuf.toString('base64')}`;
                }
            } catch (e) {
                console.error("Base64 conversion error in register:", e.message);
            }
        } else if (inlineProofCandidate) {
            try {
                const b64Data = inlineProofCandidate.split(';base64,').pop();
                const fileBuf = Buffer.from(b64Data, 'base64');
                const magicCheck = verifyImageMagicBytes(fileBuf);
                if (magicCheck.valid) {
                    proofBase64 = inlineProofCandidate;
                }
            } catch (e) { }
        }

        const initialFilePath = file ? ('/uploads/' + file.filename) : (proofBase64 ? 'INLINE_BASE64' : 'NOT_PROVIDED');
        const record = await createTeamRecord({
            teamName: validTeamName,
            email: validEmail,
            event: validData.event,
            participationType: validData.participationType,
            day: validData.day,
            transactionId: validUtr,
            amount: serverCalculatedFee,
            paymentProof: initialFilePath,
            paymentProofData: proofBase64,
            members
        });

        const teamIdStr = record.teamId;


        if (file) {
            let newDbPath = initialFilePath;
            if (file.path && fs.existsSync(file.path)) {
                const oldPath = file.path;
                const ext = path.extname(file.originalname);
                const secretSuffix = crypto.randomBytes(8).toString('hex');
                const newFilename = `${teamIdStr}_${secretSuffix}${ext}`;
                const newPath = path.join(path.dirname(oldPath), newFilename);

                try {
                    fs.renameSync(oldPath, newPath);
                    newDbPath = '/uploads/' + newFilename;
                } catch (renameErr) {
                    console.error("File Rename Error:", renameErr);
                }
            } else if (file.filename) {
                const ext = path.extname(file.originalname);
                const secretSuffix = crypto.randomBytes(8).toString('hex');
                newDbPath = '/uploads/' + teamIdStr + '_' + secretSuffix + ext;
            }

            await updatePaymentProof(teamIdStr, newDbPath, utrNumber, proofBase64);
        } else if (proofBase64) {
            await updatePaymentProof(teamIdStr, `/api/admin/payment-proof/${teamIdStr}`, validUtr, proofBase64);
        }


        const leaderObj = members[0] || { name: teamName, email: email };
        await sendRegistrationVerificationEmail(leaderObj, teamName);

        await logActivity('NEW REGISTRATION', `New strike team registered: Team "${teamName}" [${teamIdStr}] | Leader: ${email} | Members: ${members.length} | UTR: ${utrNumber || 'N/A'}`);

        if (req.body.draftToken) {
            await deleteRegistrationDraftRecord(req.body.draftToken);
        }
        if (leaderEmail) {
            await clearVerifiedEmailRecord(leaderEmail);
        }
        res.json({
            success: true,
            teamId: teamIdStr,
            teamName: validTeamName,
            track: isNationalOffline ? 'National — Offline' : 'International — Online',
            confirmedSize: members.length,
            amountPaid: serverCalculatedFee,
            status: 'PENDING_VERIFICATION'
        });

    } catch (err) {
        console.error("Registration Error:", err);
        const safeMsg = process.env.NODE_ENV === 'production' ? 'Registration processing failed. Please verify your details and try again.' : err.message;
        res.status(500).json({ error: safeMsg });
    }
});

const intlRegistrationSchema = z.object({
    teamName: z.string().trim().min(2, 'Team Name must be at least 2 characters').max(50, 'Team Name must be at most 50 characters'),
    leaderName: z.string().trim().min(2, 'Leader Full Name is required').max(60),
    country: z.string().trim().min(2, 'Country is required').max(60),
    email: z.string().trim().email('Valid contact email address is required').max(100),
    teamSize: z.coerce.number().int().min(1).max(4),
    institution: z.string().trim().max(120).optional().default(''),
    discord: z.string().trim().max(60).optional().default(''),
    paymentReference: z.string().trim().max(80).optional().default(''),
    paymentProofData: z.string().max(1500000).optional().default(''),
    captchaToken: z.string().min(1, 'Security challenge token is required'),
    captchaAnswer: z.string().min(1, 'Please solve the security challenge')
});

app.post('/api/auth/register-international', registrationLimiter, async (req, res) => {
    try {
        await initialiseDBAndServer();
        const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || !!process.env.VERCEL_ENV;
        if (isProd && !isDbMongo()) {
            return res.status(503).json({ error: 'Database unavailable. Please try again in a moment.' });
        }

        const parsed = intlRegistrationSchema.safeParse(req.body || {});
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
        }

        const {
            teamName,
            leaderName,
            country,
            email,
            teamSize,
            institution,
            discord,
            paymentReference,
            paymentProofData,
            captchaToken,
            captchaAnswer
        } = parsed.data;

        if (!verifyCaptchaChallenge(captchaToken, captchaAnswer)) {
            return res.status(400).json({ error: 'Anti-bot verification failed. Please refresh and solve the security question.' });
        }

        const cleanTeamName = sanitizeCleanText(teamName, 50);
        const cleanLeaderName = sanitizeCleanText(leaderName, 60);
        const cleanCountry = sanitizeCleanText(country, 60);
        const cleanEmail = email.trim().toLowerCase();
        const cleanInstitution = sanitizeCleanText(institution || 'International Online Squad', 120);
        const cleanDiscord = sanitizeCleanText(discord || 'International Online', 60);
        const cleanPayRef = sanitizeCleanText(paymentReference || '', 50);

        if (cleanCountry.toLowerCase() === 'india') {
            return res.status(400).json({ error: 'Indian student squads must register through the National Offline Track.' });
        }

        const existingTeam = await findTeamByName(cleanTeamName);
        if (existingTeam) {
            return res.status(409).json({ error: 'Team Name is already taken. Please choose another name.' });
        }

        const existingEmail = await findRegistrationByEmail(cleanEmail);
        if (existingEmail) {
            return res.status(409).json({ error: 'This email address is already registered with an existing team.' });
        }

        if (cleanPayRef && !/^INTL_PENDING/i.test(cleanPayRef) && cleanPayRef !== 'NOT_PROVIDED') {
            const existingRef = await findTeamByUTR(cleanPayRef);
            if (existingRef) {
                return res.status(409).json({ error: 'This payment reference ID has already been submitted.' });
            }
        }

        let validatedProofBase64 = '';
        if (paymentProofData && typeof paymentProofData === 'string' && paymentProofData.startsWith('data:image/')) {
            const b64 = paymentProofData.split(';base64,').pop() || '';
            const buf = Buffer.from(b64, 'base64');
            const magic = verifyImageMagicBytes(buf);
            if (!magic.valid) {
                return res.status(400).json({ error: 'Uploaded payment proof must be a valid JPEG, PNG, or WebP image.' });
            }
            validatedProofBase64 = `data:${magic.mime || 'image/jpeg'};base64,${buf.toString('base64')}`;
        }

        const serverFeeUsd = INTERNATIONAL_PACKAGE_PRICING[teamSize] || (teamSize * 5);
        const txRecord = cleanPayRef || 'INTL_PENDING_CHECKOUT';
        const regStatus = cleanPayRef ? 'PENDING_PAYMENT_VERIFICATION' : 'REGISTERED_PENDING_CHECKOUT';

        const created = await createTeamRecord({
            teamName: cleanTeamName,
            email: cleanEmail,
            event: `XPLOITX 2.0 International Online (${teamSize} Members - $${serverFeeUsd} USD)`,
            participationType: 'online',
            day: '15 - 16 FEBRUARY 2027',
            transactionId: txRecord,
            paymentProof: validatedProofBase64 ? 'INLINE_BASE64' : 'NOT_PROVIDED',
            paymentProofData: validatedProofBase64,
            members: [{
                name: cleanLeaderName,
                email: cleanEmail,
                college: cleanInstitution,
                department: cleanDiscord,
                country: cleanCountry,
                role: 'LEADER',
                phone: '0000000000',
                whatsapp: '0000000000'
            }]
        });

        const teamIdStr = created.teamId;
        let emailDispatched = false;
        try {
            const subject = `XPLOITX 2027 International Team Registered — ${teamIdStr}`;
            const textContent = `Dear ${cleanLeaderName},\n\nYour international squad "${cleanTeamName}" has been registered in the XPLOITX 2027 server database.\n\nTeam ID: ${teamIdStr}\nCountry: ${cleanCountry}\nDeclared Squad Size: ${teamSize} Member(s)\nRegistration Fee: $${serverFeeUsd} USD ($5 per member)\nStatus: ${cleanPayRef ? 'Pending Administrative Payment Verification' : 'Registered — Checkout / Invoice Verification Pending'}\n\nOur organizing team will review your submission and email your international checkout/portal access details shortly.\n\nRegards,\nTeam XploitX\nDepartment of Cyber Security, Prathyusha Engineering College`;
            const htmlContent = wrapEmailHtml(`
                <div style="font-family: Arial, sans-serif; background-color: #050914; color: #ffffff; padding: 24px; border-radius: 8px; border: 1px solid #3985ff; max-width: 600px; margin: 0 auto;">
                    ${getEmailHeaderHtml('INTERNATIONAL ONLINE TRACK')}
                    <div style="background: rgba(2, 6, 18, 0.9); padding: 20px; border-radius: 6px; border-left: 4px solid #3985ff; color: #d1d5db; font-size: 14px; line-height: 1.6;">
                        <p style="color: #ffffff; margin-top: 0;">Dear <b>${escapeHtml(cleanLeaderName)}</b>,</p>
                        <p>Your International Online squad has been recorded on the XPLOITX 2027 server and queued for administrative verification.</p>
                        <div style="background: #02040a; padding: 14px; border-radius: 6px; border: 1px solid #3985ff; margin: 16px 0;">
                            <p style="margin: 4px 0;"><b>Team ID:</b> ${escapeHtml(teamIdStr)}</p>
                            <p style="margin: 4px 0;"><b>Team Name:</b> ${escapeHtml(cleanTeamName)}</p>
                            <p style="margin: 4px 0;"><b>Country:</b> ${escapeHtml(cleanCountry)}</p>
                            <p style="margin: 4px 0;"><b>Declared Team Size:</b> ${teamSize} Member(s)</p>
                            <p style="margin: 4px 0;"><b>Fee Total:</b> $${serverFeeUsd} USD ($5 USD / participant)</p>
                            <p style="margin: 4px 0;"><b>Payment Reference:</b> ${escapeHtml(txRecord)}</p>
                        </div>
                        <p>Admins will verify your squad details and dispatch international checkout/VPN instructions to this email address.</p>
                    </div>
                    ${getEmailFooterHtml(false)}
                </div>
            `, subject);
            const mailRes = await sendEmail({ to: cleanEmail, subject, text: textContent, html: htmlContent });
            emailDispatched = Boolean(mailRes && mailRes.success);
        } catch (mailErr) {
            console.warn('[Intl Reg Email Warning]:', mailErr.message);
        }

        await logActivity('NEW INTERNATIONAL REGISTRATION', `International squad "${cleanTeamName}" [${teamIdStr}] (${cleanCountry}) | Leader: ${cleanEmail} | Size: ${teamSize} | Fee: $${serverFeeUsd} USD | Ref: ${txRecord}`);

        return res.json({
            success: true,
            teamId: teamIdStr,
            teamName: cleanTeamName,
            country: cleanCountry,
            teamSize,
            feeUsd: serverFeeUsd,
            currency: 'USD',
            status: regStatus,
            emailDispatched
        });
    } catch (err) {
        console.error('International Registration Error:', err);
        const safeMsg = process.env.NODE_ENV === 'production' ? 'Registration failed. Please verify your entries and try again.' : err.message;
        return res.status(500).json({ error: safeMsg });
    }
});

app.post('/api/payment/upload', paymentUploadLimiter, verifyTeamAuth, upload.single('paymentProof'), async (req, res) => {
    const { teamId, utrNumber } = req.body;
    const authTeamId = (req.teamUser && req.teamUser.team_id) ? req.teamUser.team_id.toUpperCase().trim() : '';
    const targetTeamId = String(teamId || '').toUpperCase().trim();
    if (!authTeamId || authTeamId !== targetTeamId) {
        return res.status(403).json({ error: 'Access Denied: You may only upload payment proof for your own authenticated team.' });
    }
    const file = req.file;
    if (!file || !teamId) return res.status(400).json({ error: 'Missing Data' });

    if (utrNumber) {
        const existingUTR = await findTeamByUTR(utrNumber);
        if (existingUTR && existingUTR.team_id !== teamId) {
            return res.status(400).json({ error: 'UTR already used.' });
        }
    }

    let proofBase64 = null;
    try {
        const fileBuf = file.buffer || (file.path && fs.existsSync(file.path) ? fs.readFileSync(file.path) : null);
        if (fileBuf) {
            const magicCheck = verifyImageMagicBytes(fileBuf);
            if (!magicCheck.valid) {
                if (file.path && fs.existsSync(file.path)) {
                    try { fs.unlinkSync(file.path); } catch (e) { }
                }
                await logActivity('SECURITY WARNING', `Blocked invalid/spoofed upload on /api/payment/upload: "${file.originalname}"`);
                return res.status(400).json({ error: 'Security verification failed: Uploaded file is not a valid JPEG, PNG, or WebP image.' });
            }
            const mimeType = magicCheck.mime || file.mimetype || 'image/jpeg';
            proofBase64 = `data:${mimeType};base64,${fileBuf.toString('base64')}`;
        }
    } catch (e) {
        console.error("Base64 conversion error in payment/upload:", e.message);
    }

    let filePath = '/uploads/' + file.filename;
    if (file.path && fs.existsSync(file.path)) {
        const ext = path.extname(file.originalname);
        const secretSuffix = crypto.randomBytes(8).toString('hex');
        const newFilename = `${teamId}_${secretSuffix}${ext}`;
        const newPath = path.join(path.dirname(file.path), newFilename);
        try {
            fs.renameSync(file.path, newPath);
            filePath = '/uploads/' + newFilename;
        } catch (e) { }
    }

    await updatePaymentProof(teamId, filePath, utrNumber, proofBase64);

    res.json({ success: true });
});

app.post('/api/admin/verify_payment', verifyAdmin, async (req, res) => {
    const teamId = req.body.teamId || req.body.team_id;
    const operative = req.user ? req.user.username : 'Admin';
    try {
        const data = await getTeamDataWithMembers(teamId);
        if (!data || !data.team) return res.status(404).json({ error: "Team not found" });

        const teamData = data.team;
        const members = data.members || [];
        const prevStatus = teamData.payment_verified === 1 ? 'READY (CONFIRMED)' : (teamData.payment_verified === -1 ? 'WRONG DETAILS (REJECTED)' : 'STANDBY (REVIEW)');
        const teamName = teamData.name || 'Unknown';

        await updatePaymentStatus(teamId, 1);
        const leader = members.find(m => m.role === 'LEADER') || members[0];

        if (leader) {
            await addAttendanceRecord(teamId, teamData.name, leader.name, leader.phone);



            const qrData = JSON.stringify({ teamId, teamName: teamData.name, leaderName: leader.name });
            const qrImage = await generateQrWithLogo(qrData);




            const logoUrl = 'https://raw.githubusercontent.com/ashish1207kh/XploitX-2026-beta-/main/public/xploitx_logo.png';
            let publicQrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(qrData)}&centerImageUrl=${encodeURIComponent(logoUrl)}&ecLevel=H&size=350&centerImageSizeRatio=0.32`;
            const hostUrl = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null);
            if (hostUrl && hostUrl.startsWith('http') && !hostUrl.includes('localhost')) {
                publicQrUrl = `${hostUrl}/api/qr?data=${encodeURIComponent(qrData)}`;
            }


            let odPdfBuffer = null;
            try {
                odPdfBuffer = await generateODPdfInternal(teamData);
            } catch (pdfErr) {
                console.error("OD PDF Generation Error:", pdfErr);
            }

            const attachments = [{
                filename: `${teamId}_Pass.png`,
                content: qrImage.split("base64,")[1],
                encoding: 'base64',
                cid: 'event-qr-code'
            }];

            if (odPdfBuffer) {
                attachments.push({
                    filename: `${teamId}_OD_Letter.pdf`,
                    content: odPdfBuffer
                });
            }

            const whatsappLink = "https://chat.whatsapp.com/LDDhYBN90bJEJWyAxEBLFR";
            const recipientEmails = Array.from(new Set(members.map(m => m.email).concat([teamData.email]).filter(e => e && e.includes('@'))));

            const membersListText = members.map((m, i) => `${i + 1}. ${m.name} – ${m.college || leader.college || 'Prathyusha Engineering College'}`).join('\n');
            const membersListHtml = members.map(m => `<li><b>${escapeHtml(m.name)}</b> – ${escapeHtml(m.college || leader.college || 'Prathyusha Engineering College')}</li>`).join('');

            const textContent = `Dear Participants,\n\nGreetings from Team XploitX!\n\nWe are pleased to inform you that your payment for XPLOITX 2027 has been successfully verified.\n\nYour team’s registration is now officially confirmed for the event.\n\nTEAM & REGISTRATION DETAILS\n\nTeam ID: ${teamId}\nTeam Name: ${teamData.name}\nTeam Leader: ${leader.name}\nPayment Status: VERIFIED\nRegistration Status: CONFIRMED\n\nTEAM MEMBERS\n\n${membersListText}\n\nEVENT DETAILS\n\nEvent: XPLOITX 2027\nDate & Time: 15th February 2027, 10:00 AM to 16th February 2027, 10:00 AM\nVenue: Prathyusha Engineering College, Tiruvallur\nOrganized By: Department of Cybersecurity\nInstitution: Prathyusha Engineering College\n\nYour payment has been successfully verified, and your team is officially confirmed to participate in XPLOITX 2027.\n\nClick Here ( ${whatsappLink} ) to join the official participant WhatsApp group.\n\nPlease keep this email for your future reference and ensure that all team members are informed about the event details.\n\nThank you for participating in XPLOITX 2027.\n\nWe look forward to welcoming your team and wish you the very best for the competition!\n\nRegards,\nTeam XploitX\nPrathyusha Engineering College\nDepartment of Cyber Security`;

            const innerHtml = `
                <div class="email-container" style="font-family: Arial, sans-serif; background-color: #050914; color: #ffffff; padding: 25px; border-radius: 8px; border: 1px solid #00ff66; max-width: 600px; width: 100%; margin: 0 auto; box-sizing: border-box;">
                    ${getEmailHeaderHtml('DEPARTMENT OF CYBER SECURITY')}

                    <div class="email-content-card" style="background: rgba(2, 6, 18, 0.9); padding: 20px; border-radius: 6px; border-left: 4px solid #00ff66; margin-bottom: 20px; line-height: 1.6; color: #d1d5db; font-size: 14px; box-sizing: border-box;">
                        <p style="color: #ffffff; font-size: 15px; margin-top: 0;">Dear Participants,</p>

                        <p>Greetings from Team XploitX!</p>

                        <p>We are pleased to inform you that your payment for <b>XPLOITX 2027</b> has been successfully verified.</p>

                        <p style="color: #00ff66; font-weight: bold;">Your team’s registration is now officially confirmed for the event.</p>

                        <div class="email-detail-box" style="background-color: #02040a; padding: 15px; border-radius: 5px; border: 1px solid #00ff66; margin: 20px 0; box-sizing: border-box;">
                            <h4 style="color: #ffd700; margin: 0 0 10px 0; font-size: 14px; letter-spacing: 1px;">TEAM & REGISTRATION DETAILS</h4>
                            <p style="margin: 3px 0;"><b>Team ID:</b> <span style="color: #00ff66; font-weight: bold;">${teamId}</span></p>
                            <p style="margin: 3px 0;"><b>Team Name:</b> ${escapeHtml(teamData.name)}</p>
                            <p style="margin: 3px 0;"><b>Team Leader:</b> ${escapeHtml(leader.name)}</p>
                            <p style="margin: 3px 0;"><b>Payment Status:</b> <span style="color: #00ff66; font-weight: bold;">VERIFIED</span></p>
                            <p style="margin: 3px 0;"><b>Registration Status:</b> <span style="color: #00ff66; font-weight: bold;">CONFIRMED</span></p>
                        </div>

                        <div class="email-detail-box" style="background-color: #02040a; padding: 15px; border-radius: 5px; border: 1px solid #00ff66; margin: 20px 0; box-sizing: border-box;">
                            <h4 style="color: #ffd700; margin: 0 0 10px 0; font-size: 14px; letter-spacing: 1px;">TEAM MEMBERS</h4>
                            <ol style="margin: 5px 0; padding-left: 20px;">
                                ${membersListHtml}
                            </ol>
                        </div>

                        <div class="email-detail-box" style="background-color: #02040a; padding: 15px; border-radius: 5px; border: 1px solid #00ff66; margin: 20px 0; box-sizing: border-box;">
                            <h4 style="color: #ffd700; margin: 0 0 10px 0; font-size: 14px; letter-spacing: 1px;">EVENT DETAILS</h4>
                            <p style="margin: 3px 0;"><b>Event:</b> XPLOITX 2027</p>
                            <p style="margin: 3px 0;"><b>Date & Time:</b> 15th February 2027, 10:00 AM to 16th February 2027, 10:00 AM</p>
                            <p style="margin: 3px 0;"><b>Venue:</b> Prathyusha Engineering College, Tiruvallur</p>
                            <p style="margin: 3px 0;"><b>Organized By:</b> Department of Cybersecurity</p>
                            <p style="margin: 3px 0;"><b>Institution:</b> Prathyusha Engineering College</p>
                        </div>

                        <div class="qr-pass-box" style="text-align: center; margin: 24px 0; border: 2px dashed #00ff66; padding: 20px; background: #02040a; border-radius: 8px; box-sizing: border-box;">
                            <h3 style="color: #ffd700; margin-top: 0; font-size: 16px; letter-spacing: 1px;">YOUR OFFICIAL EVENT ENTRY PASS</h3>
                            <p style="color: #8b9bb4; font-size: 13px; margin-bottom: 14px;">Present this QR code at the venue check-in desk</p>
                            <div class="qr-img-wrapper" style="display: inline-block; background-color: #ffffff; padding: 8px; border: 2px solid #00ff66; border-radius: 8px; line-height: 0;">
                                <img src="${publicQrUrl}" width="200" height="200" class="qr-img" style="width: 200px; height: 200px; display: block; margin: 0 auto; border: 0; outline: none;" alt="Entry QR Code - ${teamId}" />
                            </div>
                            <p style="color: #00ff66; font-weight: bold; font-size: 18px; margin: 12px 0 4px 0; letter-spacing: 1px;">${teamId}</p>
                            <p style="color: #8b9bb4; font-size: 12px; margin: 0 0 10px 0;">(High-resolution pass also attached: <b style="color: #ffffff;">${teamId}_Pass.png</b>)</p>
                            <div>
                                <a href="${publicQrUrl}" target="_blank" style="color: #00ff66; font-size: 12px; text-decoration: underline; font-weight: bold;">Click here to view / download pass QR</a>
                            </div>
                        </div>

                        <div class="od-letter-box" style="background: rgba(0, 255, 102, 0.1); border: 1px solid #00ff66; border-radius: 6px; padding: 15px; margin-bottom: 20px; box-sizing: border-box;">
                            <h4 style="color: #00ff66; margin: 0 0 8px 0; font-size: 15px;">📄 ON-DUTY (OD) LETTER ATTACHED (PDF FORMAT)</h4>
                            <p style="color: #d1d5db; font-size: 13px; margin: 0;">Your official <b>On-Duty (OD) Permission Letter PDF</b> is attached to this email (<b>${teamId}_OD_Letter.pdf</b>).</p>
                        </div>

                        <p>Your payment has been successfully verified, and your team is officially confirmed to participate in XPLOITX 2027.</p>

                        <p style="color: #d1d5db; font-size: 14px;"><a href="${whatsappLink}" style="color: #00ff66; font-weight: bold; text-decoration: underline;">Click Here</a> to join the official participant WhatsApp group.</p>

                        <p>Please keep this email for your future reference and ensure that all team members are informed about the event details.</p>

                        <p>Thank you for participating in XPLOITX 2027.</p>

                        <p>We look forward to welcoming your team and wish you the very best for the competition!</p>

                        <p style="color: #8b9bb4; font-size: 13px; margin-top: 20px;">Regards,<br><b style="color: #ffffff;">Team XploitX</b><br>Prathyusha Engineering College<br>Department of Cyber Security</p>
                    </div>
                    ${getEmailFooterHtml(true)}
                </div>
            `;
            const htmlContent = wrapEmailHtml(innerHtml, 'XPLOITX 2027 - Payment Verified & Registration Confirmed');

            const hasEmailProvider = !!(process.env.BREVO_API_KEY || DEFAULT_BREVO_API_KEY || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY || (process.env.EMAIL_USER && !process.env.EMAIL_USER.includes('your-email')));
            if (hasEmailProvider) {
                for (const emailAddr of recipientEmails) {
                    await sendEmail({ to: emailAddr, subject: 'XPLOITX 2027 - Payment Verified & Registration Confirmed', text: textContent, html: htmlContent, attachments });
                }
                await logActivity('EMAIL DISPATCHED', `Confirmation email with OD Letter PDF & Entry QR pass dispatched to ${recipientEmails.join(', ')} (Team [${teamId}])`);
            }
        }
        await logActivity('STATUS MODIFIED', `Team [${teamId}] ("${teamName}") status changed from "${prevStatus}" ➔ "READY (CONFIRMED)" by Operative "${operative}"`);
        res.json({ success: true, message: 'Team verified and OD letter sent successfully' });
    } catch (e) {
        console.error("Verify Payment Error:", e);
        res.status(500).json({ error: 'Internal server error occurred.' });
    }
});

app.get('/api/admin/od_letter/:teamId', verifyAdmin, async (req, res) => {
    try {
        const data = await getTeamDataWithMembers(req.params.teamId);
        if (!data) return res.status(404).json({ error: 'Team not found' });

        const pdfBuffer = await generateODPdfInternal(data.team);
        if (!pdfBuffer) return res.status(500).json({ error: 'Failed to generate OD PDF' });

        logActivity('DOWNLOAD OD PDF', `OD Letter PDF downloaded for Team ID: ${req.params.teamId} by ${req.user ? req.user.username : 'Admin'}`);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${req.params.teamId}_OD_Letter.pdf"`);
        res.send(pdfBuffer);
    } catch (e) {
        res.status(500).json({ error: 'Internal server error occurred.' });
    }
});

app.post('/api/admin/reject_payment', verifyAdmin, async (req, res) => {
    const teamId = req.body.teamId || req.body.team_id;
    const operative = req.user ? req.user.username : 'Admin';
    try {
        const existing = await getTeamDataWithMembers(teamId);
        const prevStatus = existing && existing.team ? (existing.team.payment_verified === 1 ? 'READY (CONFIRMED)' : (existing.team.payment_verified === -1 ? 'WRONG DETAILS (REJECTED)' : 'STANDBY (REVIEW)')) : 'STANDBY';
        const teamName = existing && existing.team ? existing.team.name : 'Unknown';

        await updatePaymentStatus(teamId, -1);
        logActivity('STATUS MODIFIED', `Team [${teamId}] ("${teamName}") status changed from "${prevStatus}" ➔ "WRONG DETAILS (REJECTED)" by Operative "${operative}"`);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Internal server error occurred.' }); }
});

app.post('/api/admin/resend_confirmation', verifyAdmin, async (req, res) => {
    const teamId = req.body.teamId || req.body.team_id;
    const { memberName, email, event } = req.body;
    try {
        const memberObj = { name: memberName, email: email };
        await sendRegistrationVerificationEmail(memberObj, teamId || event);
        logActivity('RESEND CONFIRMATION', `Verification email resent to ${email} (Team ID: ${teamId}) by ${req.user ? req.user.username : 'Admin'}`);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Internal server error occurred.' });
    }
});

app.post('/api/admin/restore_payment', verifyAdmin, async (req, res) => {
    const teamId = req.body.teamId || req.body.team_id;
    const operative = req.user ? req.user.username : 'Admin';
    try {
        const existing = await getTeamDataWithMembers(teamId);
        const prevStatus = existing && existing.team ? (existing.team.payment_verified === 1 ? 'READY (CONFIRMED)' : (existing.team.payment_verified === -1 ? 'WRONG DETAILS (REJECTED)' : 'STANDBY (REVIEW)')) : 'WRONG DETAILS';
        const teamName = existing && existing.team ? existing.team.name : 'Unknown';

        await updatePaymentStatus(teamId, 0);
        logActivity('STATUS MODIFIED', `Team [${teamId}] ("${teamName}") status changed from "${prevStatus}" ➔ "STANDBY (REVIEW)" by Operative "${operative}"`);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Internal server error occurred.' }); }
});

async function generateODPdfInternal(teamObj, options = {}) {
    return new Promise(async (resolve, reject) => {
        try {
            const PDFDocument = require('pdfkit');
            const QRCode = require('qrcode');

            const doc = new PDFDocument({ size: 'A4', margin: 35 });
            let buffers = [];
            doc.on('data', chunk => buffers.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(buffers)));
            doc.on('error', err => reject(err));

            let members = [];
            if (options && options.rosterSnapshot) {
                try {
                    members = typeof options.rosterSnapshot === 'string' ? JSON.parse(options.rosterSnapshot) : options.rosterSnapshot;
                } catch (e) { }
            }

            if (!members || members.length === 0) {
                if (isDbMongo()) {
                    members = await Member.find({ team_id: teamObj.team_id }).lean();
                } else if (db) {
                    members = await db.all('SELECT * FROM members WHERE team_db_id = ? ORDER BY CASE WHEN role = "LEADER" THEN 0 ELSE 1 END, id ASC', [teamObj.id]);
                }
            }

            if (!teamObj || !members || members.length === 0) {
                doc.end();
                return;
            }

            const pecCandidates = [
                path.join(__dirname, 'assets/PEC Logo.png'),
                path.join(__dirname, '../frontend/assets/brand/PEC Logo.png'),
                path.join(__dirname, '../public/PEC Logo.png')
            ];
            const pecLogoPath = pecCandidates.find(p => fs.existsSync(p)) || pecCandidates[0];

            // 1. Institutional Header
            let headerY = 32;
            if (fs.existsSync(pecLogoPath)) {
                doc.image(pecLogoPath, 42, headerY - 5, { width: 62, height: 62 });
            }

            doc.font('Times-Bold').fontSize(16).fillColor('#000000')
                .text('PRATHYUSHA ENGINEERING COLLEGE', 105, headerY, { width: 455, align: 'center' });

            doc.font('Times-Bold').fontSize(11)
                .text('AN AUTONOMOUS INSTITUTION', 105, headerY + 20, { width: 455, align: 'center' });

            doc.font('Times-Roman').fontSize(8.5)
                .text('Approved by AICTE | Affiliated to Anna University', 105, headerY + 34, { width: 455, align: 'center' });
            doc.text("Accredited by NAAC with 'A' Grade", 105, headerY + 45, { width: 455, align: 'center' });
            doc.text('Tiruvallur – 602 025, Tamil Nadu, India.', 105, headerY + 56, { width: 455, align: 'center' });

            doc.moveTo(35, 102).lineTo(560, 102).lineWidth(0.8).strokeColor('#000000').stroke();

            // Date & Ref formatting
            const issueDateRaw = (options && options.issueDate) ? options.issueDate : new Date();
            const d = new Date(issueDateRaw);
            const pad = (n) => String(n).padStart(2, '0');
            const formattedDate = !isNaN(d.getTime()) ? `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}` : '15-02-2027';
            const refId = (options && options.referenceId) ? options.referenceId : `XCTF-27-OD-${(teamObj.team_id || '0001').replace(/^XCTF-26-/, '')}`;

            doc.font('Times-Roman').fontSize(9).text(`Ref: ${refId}`, 38, 109, { width: 250, align: 'left' });
            doc.font('Times-Roman').fontSize(9).text(`Date: ${formattedDate}`, 390, 109, { width: 170, align: 'right' });

            // 2. Titles
            let currentY = 126;
            doc.font('Times-Bold').fontSize(12).text('ON-DUTY (OD) LETTER', 35, currentY, { align: 'center', underline: true });
            currentY += 20;
            doc.font('Times-Bold').fontSize(10).text('TO WHOMSOEVER IT MAY CONCERN', 35, currentY, { align: 'center' });

            // 3. Body text
            currentY += 24;
            doc.font('Times-Roman').fontSize(9.5).fillColor('#000000');

            doc.text('This is to certify that the following students are permitted to participate in ', 35, currentY, { continued: true });
            doc.font('Times-Bold').text('“ XPLOITX 2027 ”', { continued: true });
            doc.font('Times-Roman').text(', organized by the Department of Cybersecurity, Prathyusha Engineering College, Tiruvallur.');
            currentY += 26;

            doc.font('Times-Roman').text('The event is scheduled to be conducted from ', 35, currentY, { continued: true });
            doc.font('Times-Bold').text('15th February 2027, 10:00 AM to 16th February 2027, 10:00 AM', { continued: true });
            doc.font('Times-Roman').text(' at ', { continued: true });
            doc.font('Times-Bold').text('Prathyusha Engineering College, Tiruvallur.');
            currentY += 26;

            const numWords = ['one', 'two', 'three', 'four', 'five', 'six'];
            const countWord = numWords[members.length - 1] || `${members.length}`;

            doc.font('Times-Roman').text(`The following ${countWord}-member team, including the Team Leader, may be granted On-Duty (OD) permission for the duration of the event to enable them to participate in the `, 35, currentY, { continued: true });
            doc.font('Times-Bold').text('XPLOITX 2027.');
            currentY += 30;

            // 4. Team Details Header
            doc.font('Times-Bold').fontSize(10).text('TEAM DETAILS', 35, currentY, { align: 'center' });
            currentY += 16;

            doc.font('Times-Bold').fontSize(9.5).text(`Team ID: ${teamObj.team_id || teamObj.id}`, 35, currentY);
            currentY += 16;

            // 5. Roster Table (7 columns matching reference PDF)
            const colWidths = [28, 65, 115, 65, 132, 70, 50]; // Total: 525 pt
            const headers = ['S. No.', 'Role', 'Name of the Participant', 'Register /\nID No.', 'College /\nInstitution', 'Department', 'Year'];
            const startX = 35;
            const headerHeight = 24;
            const rowHeight = 22;

            doc.lineWidth(0.8).strokeColor('#000000');
            doc.rect(startX, currentY, 525, headerHeight).stroke();

            let curX = startX;
            doc.font('Times-Bold').fontSize(8);

            headers.forEach((h, idx) => {
                const w = colWidths[idx];
                doc.text(h, curX + 2, currentY + (h.includes('\n') ? 3 : 7), { width: w - 4, align: 'center' });
                curX += w;
                if (idx < headers.length - 1) {
                    doc.moveTo(curX, currentY).lineTo(curX, currentY + headerHeight).stroke();
                }
            });

            currentY += headerHeight;

            doc.font('Times-Roman').fontSize(7.5);

            members.forEach((m, idx) => {
                doc.rect(startX, currentY, 525, rowHeight).stroke();
                let xPos = startX;

                const roleLabel = (m.role && m.role.toUpperCase() === 'LEADER') ? 'Team Leader' : (idx === 0 ? 'Team Leader' : 'Team Member');
                const rowData = [
                    (idx + 1).toString(),
                    roleLabel,
                    m.name || '-',
                    m.register_no || m.id_no || '-',
                    m.college || teamObj.college || (members[0] && members[0].college) || 'Prathyusha Engineering College',
                    m.department || 'Cyber Security',
                    m.year || '3rd Year'
                ];

                rowData.forEach((val, cIdx) => {
                    const w = colWidths[cIdx];
                    const align = cIdx === 2 ? 'left' : 'center';
                    const padLeft = cIdx === 2 ? 6 : 2;
                    if (val) {
                        doc.text(val, xPos + padLeft, currentY + 5, { width: w - (padLeft * 2), align: align, lineGap: 0 });
                    }
                    xPos += w;
                    if (cIdx < rowData.length - 1) {
                        doc.moveTo(xPos, currentY).lineTo(xPos, currentY + rowHeight).stroke();
                    }
                });

                currentY += rowHeight;
            });

            currentY += 20;

            // 6. Event Details Block
            doc.font('Times-Bold').fontSize(10).text('EVENT DETAILS', 35, currentY, { align: 'center' });
            currentY += 16;

            const evtDetails = [
                { label: 'Event Name', val: 'XPLOITX 2027' },
                { label: 'Organized By', val: 'Department of Cybersecurity, Prathyusha Engineering College' },
                { label: 'Date & Time', val: '15th February 2027, 10:00 AM to 16th February 2027, 10:00 AM' },
                { label: 'Venue', val: 'Prathyusha Engineering College, Tiruvallur' },
                { label: 'Purpose', val: 'Participation in XPLOITX 2027' }
            ];

            const labelX = 65;
            const colonX = 160;
            const valX = 170;

            evtDetails.forEach(item => {
                doc.font('Times-Bold').fontSize(9).text(item.label, labelX, currentY, { width: 90 });
                doc.font('Times-Bold').fontSize(9).text(':', colonX, currentY);
                doc.font('Times-Bold').fontSize(9).text(item.val, valX, currentY, { width: 350 });
                currentY += 14;
            });

            currentY += 14;

            doc.font('Times-Roman').fontSize(9.5).text('This letter is issued for the purpose of granting On-Duty permission to the above-mentioned participants for attending and participating in the ', 35, currentY, { continued: true });
            doc.font('Times-Bold').text('XPLOITX 2027.');

            // 7. QR Code for verification
            try {
                const qrUrl = `https://xploitx.pec.edu/verify/od/${encodeURIComponent(refId)}`;
                const qrBuffer = await QRCode.toBuffer(qrUrl, { margin: 1, width: 60 });
                doc.image(qrBuffer, 490, 645, { width: 55, height: 55 });
                doc.font('Times-Roman').fontSize(6).fillColor('#666666').text('Scan to Verify', 490, 703, { width: 55, align: 'center' });
            } catch (qrErr) {
                console.error('QR code generation error:', qrErr);
            }

            // 8. Signatures Block
            const sigY = 720;
            doc.moveTo(55, sigY).lineTo(165, sigY).lineWidth(0.8).strokeColor('#000000').stroke();
            doc.moveTo(230, sigY).lineTo(340, sigY).stroke();
            doc.moveTo(405, sigY).lineTo(515, sigY).stroke();

            doc.font('Times-Bold').fontSize(8.5).fillColor('#000000');
            doc.text('Signature of Student', 55, sigY + 8, { width: 110, align: 'center' });
            doc.text('Signature of Mentor', 230, sigY + 8, { width: 110, align: 'center' });
            doc.text('Signature of HOD', 405, sigY + 8, { width: 110, align: 'center' });

            doc.moveTo(35, 762).lineTo(560, 762).lineWidth(0.8).strokeColor('#000000').stroke();

            // Footer note
            doc.font('Times-Roman').fontSize(7).fillColor('#555555')
                .text(`Digitally Generated & Verified via XPLOITX Official Registry | Ref: ${refId} | Tamper-evident bonafide institutional record`, 35, 770, { align: 'center' });

            doc.end();

        } catch (err) {
            reject(err);
        }
    });
}

app.post('/api/admin/delete_team', verifyAdmin, async (req, res) => {
    const teamId = req.body.teamId || req.body.team_id;
    if (!teamId) {
        return res.status(400).json({ error: 'Team ID is required.' });
    }
    const operative = req.user ? req.user.username : 'Admin';
    try {
        const existing = await getTeamDataWithMembers(teamId);
        const teamName = existing && existing.team ? existing.team.name : 'Unknown';
        const leader = existing && existing.members ? (existing.members.find(m => m.role === 'LEADER') || existing.members[0]) : null;
        const leaderName = leader && leader.name ? leader.name : 'Unknown';
        await deleteTeamRecord(teamId);
        await logActivity('DATA DELETED', `Deleted record for Team ID: ${teamId} (Team: "${teamName}", Leader: "${leaderName}") by ${operative}`);
        res.json({ success: true, message: `Team [${teamId}] deleted successfully.` });
    } catch (e) {
        console.error('[Admin Delete Team Error]:', e);
        res.status(500).json({ error: 'Failed to delete team record.' });
    }
});




const attendanceLoginSchema = z.object({
    username: z.string().min(1, 'Username is required').max(50).trim(),
    password: z.string().min(1, 'Security key is required').max(100).trim()
});


app.post('/api/attendance/login', attendanceLoginLimiter, (req, res) => {
    try {
        if (IS_PROD_RUNTIME && !HAS_CONFIGURED_JWT_SECRET) {
            return res.status(503).json({ error: 'Authentication service is not configured for production.' });
        }
        const validation = attendanceLoginSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ error: validation.error.issues[0].message });
        }
        const { username, password } = validation.data;
        const cleanUsername = username.trim();
        const cleanPassword = password.trim();


        const adminAccounts = {
            "Administrator": process.env.ADMIN_PASS_ADMINISTRATOR,
            "Jesin Milesh": process.env.ADMIN_PASS_JESIN,
            "Ashish": process.env.ADMIN_PASS_ASHISH,
            "Madhu": process.env.ADMIN_PASS_MADHU,
            "Jeshwanth": process.env.ADMIN_PASS_JESHWANTH,
            "Rubika": process.env.ATTENDANCE_PASS_RUBIKA,
            "Subashini": process.env.ATTENDANCE_PASS_SUBASHINI,
            "Tharun": process.env.ATTENDANCE_PASS_THARUN,
            "attendance": process.env.ATTENDANCE_SECURITY_KEY || process.env.ADMIN_PASS_ADMINISTRATOR
        };

        const canonicalMap = {
            "Administrator": "Administrator",
            "Jesin Milesh": "Jesin Milesh",
            "Ashish": "Ashish",
            "Madhu": "Madhu",
            "Jeshwanth": "Jeshwanth",
            "Rubika": "Rubika",
            "Subashini": "Subashini",
            "Tharun": "Tharun",
            "attendance": "Attendance Officer"
        };


        const operationalKey = process.env.ATTENDANCE_SECURITY_KEY || process.env.ATTENDANCE_KEY;
        if (operationalKey && cleanUsername.toLowerCase() === 'attendance') {
            adminAccounts['attendance'] = operationalKey;
            canonicalMap['attendance'] = 'Attendance Officer';
        }

        let isValid = false;
        const matchedKey = Object.keys(adminAccounts).find(k => k.toLowerCase() === cleanUsername.toLowerCase());
        let expectedPass = matchedKey ? adminAccounts[matchedKey] : null;

        if (expectedPass && typeof expectedPass === 'string') {
            expectedPass = expectedPass.replace(/^["']|["']$/g, '').trim();
            if (expectedPass.length > 0) {
                if (expectedPass.startsWith('$2b$') || expectedPass.startsWith('$2a$')) {
                    isValid = bcrypt.compareSync(cleanPassword, expectedPass);
                } else {
                    const userBuf = Buffer.from(cleanPassword);
                    const expBuf = Buffer.from(expectedPass);
                    if (userBuf.length === expBuf.length && crypto.timingSafeEqual(userBuf, expBuf)) {
                        isValid = true;
                    }
                }
            }
        } else {
            const DUMMY_BCRYPT_HASH = "$2b$10$EsQblWKBZo7/kfD8B0lkPuhxEFzO5AQFU7Qc/FZKl1YWi72zVCxWK";
            bcrypt.compareSync(cleanPassword, DUMMY_BCRYPT_HASH);
        }

        if (isValid) {
            const canonicalUser = matchedKey ? (canonicalMap[matchedKey] || matchedKey) : cleanUsername;
            logActivity('ATTENDANCE LOGIN', `Operative "${canonicalUser}" authenticated into Attendance Terminal`);

            const adminUsers = ["Administrator", "Admin", "Jesin Milesh", "Jesin", "Ashish", "Madhu", "Jeshwanth", "Jeswanth"];
            const assignedRole = adminUsers.includes(canonicalUser) ? 'admin' : 'attendance_operative';

            const token = jwt.sign(
                { username: canonicalUser, role: assignedRole, scope: 'attendance' },
                JWT_SECRET,
                { expiresIn: '2h', algorithm: 'HS256' }
            );


            res.clearCookie('attendance_token', { path: '/' });

            return res.json({
                success: true,
                message: 'Authentication verified',
                user: canonicalUser,
                token: token
            });
        } else {
            logActivity('ATTENDANCE LOGIN FAILED', `Failed login attempt for operative "${username}"`);
            return res.status(401).json({
                error: 'Invalid username or security key. Please verify your credentials and try again.'
            });
        }
    } catch (err) {
        console.error('[Attendance Login Error]:', err);
        return res.status(500).json({ error: 'Unable to authenticate right now. Please try again.' });
    }
});


app.get('/api/attendance/verify-session', (req, res) => {
    const session = isAttendanceAuthenticated(req);
    if (!session) {
        return res.status(401).json({ authenticated: false, error: 'Unauthenticated' });
    }
    return res.json({
        authenticated: true,
        user: session.username
    });
});


app.post('/api/attendance/logout', async (req, res) => {
    let user = 'Operative';
    const session = isAttendanceAuthenticated(req);
    if (session && session.username) {
        user = session.username;
    } else if (req.body && req.body.username) {
        user = req.body.username;
    }
    await logActivity('ATTENDANCE LOGOUT', `Operative "${user}" logged out of Attendance Terminal`);
    res.clearCookie('attendance_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/'
    });
    return res.json({ success: true, message: 'Session terminated' });
});


app.get('/api/attendance/scan_info/:teamId', verifyAttendanceAuth, async (req, res) => {
    const { teamId } = req.params;
    try {
        const data = await getTeamDataWithMembers(teamId);
        if (!data) return res.status(404).json({ error: 'Team not found' });

        const team = data.team;
        const members = data.members;
        const leader = members.find(m => m.role === 'LEADER') || members[0] || {};

        res.json({
            team: {
                id: team.team_id,
                name: team.name,
                leaderName: leader.name || 'Unknown',
                college: leader.college || 'Unknown'
            },
            members: members.map(m => ({
                id: isDbMongo() ? m._id.toString() : m.id,
                name: m.name,
                college: m.college,
                status: m.attendance_status || 'ABSENT'
            }))
        });
    } catch (e) { res.status(500).json({ error: 'Internal server error occurred.' }); }
});


app.post('/api/attendance/mark_members', verifyAttendanceAuth, async (req, res) => {
    const { teamId, memberStatuses } = req.body;
    try {
        const data = await getTeamDataWithMembers(teamId);
        if (!data) return res.status(404).json({ error: 'Team not found' });

        const now = new Date();
        let anyPresent = false;

        for (const item of memberStatuses) {
            const isPresent = item.status === 'PRESENT';
            if (isPresent) anyPresent = true;


            if (isDbMongo()) {
                let updated = false;

                if (item.id && typeof item.id === 'string' && item.id.length === 24 && /^[0-9a-fA-F]{24}$/.test(item.id)) {
                    const resMongo = await Member.updateOne(
                        { _id: item.id },
                        {
                            $set: {
                                attendance_status: isPresent ? 'PRESENT' : 'ABSENT',
                                ...(isPresent ? { entry_time: now } : {})
                            }
                        }
                    );
                    if (resMongo.matchedCount > 0) updated = true;
                }


                if (!updated && (item.name || item.id)) {
                    await Member.updateOne(
                        { team_id: teamId, name: item.name || item.id },
                        {
                            $set: {
                                attendance_status: isPresent ? 'PRESENT' : 'ABSENT',
                                ...(isPresent ? { entry_time: now } : {})
                            }
                        }
                    );
                }
            }


            if (db) {
                try {
                    if (item.id && !isNaN(parseInt(item.id))) {
                        await db.run(
                            `UPDATE members SET attendance_status = ?, entry_time = ? WHERE id = ?`,
                            [isPresent ? 'PRESENT' : 'ABSENT', isPresent ? new Date().toISOString() : null, item.id]
                        );
                    } else {
                        await db.run(
                            `UPDATE members SET attendance_status = ?, entry_time = ? WHERE team_db_id = (SELECT id FROM teams WHERE team_id = ?) AND name = ?`,
                            [isPresent ? 'PRESENT' : 'ABSENT', isPresent ? new Date().toISOString() : null, teamId, item.name || item.id]
                        );
                    }
                } catch (sqliteErr) {
                    console.error('[SQLite Attendance Sync Warning]:', sqliteErr.message);
                }
            }
        }


        const overallStatus = anyPresent ? 'PRESENT' : 'ABSENT';
        if (isDbMongo()) {
            await Attendance.updateOne(
                { team_id: teamId },
                {
                    $set: {
                        status: overallStatus,
                        ...(anyPresent ? { entry_time: now } : {})
                    }
                },
                { upsert: true }
            );
        }
        if (db) {
            try {
                await db.run(
                    `UPDATE attendance SET status = ?, entry_time = ? WHERE team_id = ?`,
                    [overallStatus, anyPresent ? new Date().toISOString() : null, teamId]
                );
            } catch (sqliteErr) { }
        }

        const prevMemberMap = {};
        if (data && data.members && Array.isArray(data.members)) {
            data.members.forEach(m => {
                const key = String(m.id || m._id || m.name);
                prevMemberMap[key] = m.attendance_status || 'ABSENT';
                if (m.name) prevMemberMap[m.name] = m.attendance_status || 'ABSENT';
            });
        }

        const memberDiffs = memberStatuses.map(m => {
            const prev = prevMemberMap[String(m.id)] || prevMemberMap[m.name] || 'ABSENT';
            const curr = m.status;
            if (prev !== curr) {
                return `${m.name || m.id}: "${prev}" ➔ "${curr}"`;
            }
            return `${m.name || m.id}: "${curr}"`;
        }).join(', ');

        const operative = req.user ? req.user.username : 'Attendance Officer';
        await logActivity('ATTENDANCE MODIFIED', `Team [${teamId}] ("${data.team.name}") attendance updated by Operative "${operative}": [${memberDiffs}] (Overall Status: ${overallStatus})`);

        res.json({ success: true, message: 'Attendance status successfully updated across database' });
    } catch (e) {
        console.error('[Mark Members Error]:', e);
        res.status(500).json({ error: 'Failed to update attendance records' });
    }
});

app.post('/api/attendance/toggle_member', verifyAttendanceAuth, async (req, res) => {
    const { teamId, memberId, memberName, newStatus } = req.body;
    try {
        const targetStatus = newStatus === 'PRESENT' ? 'PRESENT' : 'ABSENT';
        const now = new Date();
        const entryTime = targetStatus === 'PRESENT' ? now : null;

        if (isDbMongo()) {
            let updated = false;
            if (memberId && typeof memberId === 'string' && /^[0-9a-fA-F]{24}$/.test(memberId)) {
                const r = await Member.updateOne(
                    { _id: memberId },
                    { $set: { attendance_status: targetStatus, entry_time: entryTime } }
                );
                if (r.matchedCount > 0) updated = true;
            }
            if (!updated && (memberName || memberId)) {
                await Member.updateOne(
                    { team_id: teamId, name: memberName || memberId },
                    { $set: { attendance_status: targetStatus, entry_time: entryTime } }
                );
            }
            const presentCount = await Member.countDocuments({ team_id: teamId, attendance_status: 'PRESENT' });
            const overallStatus = presentCount > 0 ? 'PRESENT' : 'ABSENT';
            await Attendance.updateOne(
                { team_id: teamId },
                { $set: { status: overallStatus, ...(presentCount > 0 ? { entry_time: now } : {}) } },
                { upsert: true }
            );
        } else if (db) {
            if (memberId && !isNaN(parseInt(memberId))) {
                await db.run(
                    `UPDATE members SET attendance_status = ?, entry_time = ? WHERE id = ?`,
                    [targetStatus, entryTime ? entryTime.toISOString() : null, memberId]
                );
            } else {
                await db.run(
                    `UPDATE members SET attendance_status = ?, entry_time = ? WHERE team_db_id = (SELECT id FROM teams WHERE team_id = ?) AND name = ?`,
                    [targetStatus, entryTime ? entryTime.toISOString() : null, teamId, memberName || memberId]
                );
            }
            const row = await db.get(`SELECT COUNT(*) as c FROM members WHERE team_db_id = (SELECT id FROM teams WHERE team_id = ?) AND attendance_status = 'PRESENT'`, [teamId]);
            const overallStatus = (row && row.c > 0) ? 'PRESENT' : 'ABSENT';
            await db.run(`UPDATE attendance SET status = ?, entry_time = ? WHERE team_id = ?`, [overallStatus, overallStatus === 'PRESENT' ? now.toISOString() : null, teamId]);
        }

        const operative = req.user ? req.user.username : 'Attendance Officer';
        await logActivity('ATTENDANCE TOGGLE', `Member [${memberName || memberId}] (Team ${teamId}) status set to "${targetStatus}" by ${operative}`);

        res.json({ success: true, status: targetStatus, entry_time: entryTime });
    } catch (e) {
        console.error('[Toggle Member Error]:', e);
        res.status(500).json({ error: 'Failed to update member attendance' });
    }
});


app.get('/api/attendance/all', verifyAttendanceAuth, async (req, res) => {
    try {
        if (isDbMongo()) {
            const members = await Member.find().lean();
            const rows = members.map(m => ({
                id: m._id.toString(),
                team_id: m.team_id,
                name: m.name,
                role: m.role,
                college: m.college,
                status: m.attendance_status || 'ABSENT',
                entry_time: m.entry_time
            }));
            return res.json(rows);
        }
        if (db) {
            const rows = await db.all(`
                SELECT 
                    m.id, 
                    t.team_id, 
                    m.name, 
                    m.role, 
                    m.college, 
                    m.attendance_status as status, 
                    m.entry_time 
                FROM members m 
                JOIN teams t ON m.team_db_id = t.id 
                ORDER BY t.team_id ASC
            `);
            return res.json(rows);
        }
        res.json([]);
    } catch (e) { res.status(500).json({ error: 'Failed to fetch attendance log' }); }
});

// ==========================================
// TEAM PORTAL & ROSTER MANAGEMENT API
// ==========================================

// 1. Team Portal Authentication
app.post('/api/portal/login', portalLoginLimiter, async (req, res) => {
    try {
        const teamId = req.body.teamId || req.body.team_id;
        const email = req.body.email;
        const cleanTeamId = (teamId || '').trim().toUpperCase();
        const cleanEmail = (email || '').trim().toLowerCase();

        if (!cleanTeamId || !cleanEmail) {
            return res.status(400).json({ error: 'Both Team ID and Registered Email are required.' });
        }

        if (!isDbMongo() && !db) {
            return res.status(503).json({ error: 'Database service unavailable.' });
        }

        let team = null;
        let member = null;
        if (isDbMongo()) {
            team = await Team.findOne({ team_id: new RegExp('^' + cleanTeamId + '$', 'i') }).lean();
            if (team) {
                team.id = team._id.toString();
                member = await Member.findOne({ team_id: team.team_id, email: new RegExp('^' + cleanEmail.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') }).lean();
                if (member) member.id = member._id.toString();
            }
        } else if (db) {
            team = await db.get(`SELECT * FROM teams WHERE UPPER(team_id) = ?`, [cleanTeamId]);
            if (team) {
                member = await db.get(`SELECT * FROM members WHERE team_db_id = ? AND LOWER(TRIM(email)) = ?`, [team.id, cleanEmail]);
            }
        }

        if (!team || !member) {
            return res.status(401).json({ error: 'Invalid Team ID or registered email address. Please verify your credentials.' });
        }

        const role = member.role ? member.role.toUpperCase() : 'MEMBER';

        const token = jwt.sign({
            type: 'team_portal',
            team_id: team.team_id,
            team_db_id: team.id,
            member_id: member.id,
            name: member.name,
            email: member.email,
            role: role
        }, JWT_SECRET, { expiresIn: '24h', algorithm: 'HS256' });

        await logActivity('PORTAL LOGIN', `Member "${member.name}" (${role}) signed into Team Portal for Team [${team.team_id}]`);

        return res.json({
            success: true,
            token,
            team: {
                team_id: team.team_id,
                name: team.name,
                event: team.event,
                day: team.day || '15 - 16 FEBRUARY 2027',
                participation_type: team.participation_type || (team.event && team.event.toLowerCase().includes('offline') ? 'offline' : 'online'),
                payment_verified: team.payment_verified,
                created_at: team.created_at
            },
            user: {
                id: member.id,
                name: member.name,
                email: member.email,
                role: role,
                college: member.college,
                department: member.department,
                phone: member.phone
            }
        });
    } catch (e) {
        console.error('Portal Login Error:', e);
        return res.status(500).json({ error: 'Internal server error during portal authentication.' });
    }
});

// 2. Fetch Team Dashboard Data
app.get('/api/portal/team', verifyTeamAuth, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database unavailable' });

        let team = null;
        let members = [];
        let changeRequests = [];
        let notifications = [];

        if (isDbMongo()) {
            team = await Team.findOne({ team_id: new RegExp('^' + req.teamUser.team_id + '$', 'i') }).lean();
            if (team) {
                team.id = team._id.toString();
                members = await Member.find({ team_id: team.team_id }).sort({ role: 1, _id: 1 }).lean();
                members = members.map(m => ({ ...m, id: m._id.toString() }));
                notifications = await TeamNotification.find({ team_id: team.team_id }).sort({ created_at: -1 }).limit(20).lean();
                notifications = notifications.map(n => ({ ...n, id: n._id.toString() }));
            }
        } else if (db) {
            team = await db.get(`SELECT id, team_id, name, email, event, day, participation_type, payment_verified, created_at FROM teams WHERE id = ?`, [req.teamUser.team_db_id]);
            if (team) {
                members = await db.all(`
                    SELECT id, name, age, email, phone, whatsapp, college, department, year, country, role, attendance_status,
                           laptop_ack, internet_ack, tech_ack_timestamp, tech_ack_policy_version
                    FROM members 
                    WHERE team_db_id = ? 
                    ORDER BY CASE WHEN role = 'LEADER' THEN 0 ELSE 1 END, id ASC
                `, [team.id]);

                changeRequests = await db.all(`
                    SELECT id, request_type, target_member_id, target_member_name, requested_data, current_data, status, admin_notes, reviewed_by, reviewed_at, requester_name, requester_role, created_at 
                    FROM team_change_requests 
                    WHERE team_db_id = ? 
                    ORDER BY created_at DESC
                `, [team.id]);

                notifications = await db.all(`
                    SELECT id, title, message, type, is_read, created_at 
                    FROM team_notifications 
                    WHERE team_id = ? 
                    ORDER BY created_at DESC 
                    LIMIT 20
                `, [team.team_id]);
            }
        }

        if (!team) {
            return res.status(404).json({ error: 'Team record not found.' });
        }

        return res.json({
            success: true,
            team: {
                team_id: team.team_id,
                name: team.name,
                event: team.event,
                day: team.day || '15 - 16 FEBRUARY 2027',
                participation_type: team.participation_type || (team.event && team.event.toLowerCase().includes('offline') ? 'offline' : 'online'),
                payment_verified: team.payment_verified,
                created_at: team.created_at
            },
            members,
            changeRequests: changeRequests.map(r => {
                let parsedReq = {};
                let parsedCur = {};
                try { parsedReq = JSON.parse(r.requested_data); } catch (e) { }
                try { parsedCur = JSON.parse(r.current_data); } catch (e) { }
                return { ...r, requested_data: parsedReq, current_data: parsedCur };
            }),
            notifications,
            currentUser: req.teamUser,
            allowedCapacity: 4,
            minCapacity: 1,
            currentSize: members.length,
            feePerMember: (String(team.participation_type || '').toLowerCase() === 'online' || String(team.event || '').toLowerCase().includes('international')) ? 5 : 150,
            currency: (String(team.participation_type || '').toLowerCase() === 'online' || String(team.event || '').toLowerCase().includes('international')) ? 'USD' : 'INR',
            paymentUpi: '8122079494@pthdfc',
            paymentPayee: 'XploitX 2027 CTF Registration'
        });
    } catch (e) {
        console.error('Fetch Portal Team Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve team dashboard data.' });
    }
});

// 3. Submit Roster Change Request
app.post('/api/portal/change-requests', verifyTeamAuth, portalRequestLimiter, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database unavailable' });

        const requestType = req.body.requestType || req.body.request_type;
        const targetMemberId = req.body.targetMemberId || req.body.target_member_id;
        const data = req.body.data || req.body.requested_data || req.body.proposedData || {};
        const reason = req.body.reason || req.body.change_reason || '';
        const validTypes = ['ADD_MEMBER', 'REMOVE_MEMBER', 'UPDATE_MEMBER'];
        if (!validTypes.includes(requestType)) {
            return res.status(400).json({ error: `Invalid request type. Must be one of: ${validTypes.join(', ')}` });
        }

        const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.teamUser.team_db_id]);
        if (!team) return res.status(404).json({ error: 'Team not found.' });

        const currentMembers = await db.all(`SELECT * FROM members WHERE team_db_id = ?`, [team.id]);
        const requesterRole = req.teamUser.role ? req.teamUser.role.toUpperCase() : 'MEMBER';
        const isLeader = requesterRole === 'LEADER';

        let targetMemberName = null;
        let currentSnapshot = null;
        let sanitizedRequestedData = {};

        if (requestType === 'ADD_MEMBER') {
            if (!isLeader) {
                return res.status(403).json({ error: 'Permission Denied: Only the Team Leader can submit requests to add new squad members.' });
            }

            const pendingAdds = (await db.get(
                `SELECT COUNT(*) as count FROM team_change_requests WHERE team_db_id = ? AND request_type = 'ADD_MEMBER' AND status = 'PENDING'`,
                [team.id]
            )).count;

            if (currentMembers.length + pendingAdds >= 4) {
                return res.status(400).json({ error: 'Cannot add member: Team has already reached the maximum limit of 4 members (including pending requests).' });
            }

            if (!data || typeof data !== 'object') {
                return res.status(400).json({ error: 'Member details payload is required.' });
            }

            const name = sanitizeCleanText(data.name || '', 60);
            const email = (data.email || '').trim().toLowerCase();
            const phone = sanitizeCleanText(data.phone || '', 20);
            const college = sanitizeCleanText(data.college || '', 100);
            const department = sanitizeCleanText(data.department || '', 100);
            const year = sanitizeCleanText(data.year || '', 30);
            const country = sanitizeCleanText(data.country || 'India', 60);
            const age = parseInt(data.age) || 20;

            if (name.length < 2) return res.status(400).json({ error: 'Member name must be at least 2 characters.' });
            if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email address is required.' });
            if (!phone || !/^[0-9]{10}$/.test(phone)) return res.status(400).json({ error: 'Phone number must be a valid 10-digit number.' });
            if (college.length < 2) return res.status(400).json({ error: 'College / Institution name is required.' });

            const emailExistsInTeam = currentMembers.some(m => (m.email || '').toLowerCase().trim() === email);
            if (emailExistsInTeam) {
                return res.status(400).json({ error: `A member with email "${email}" is already in your team roster.` });
            }

            const pendingEmailExists = await db.get(
                `SELECT id FROM team_change_requests WHERE team_db_id = ? AND request_type = 'ADD_MEMBER' AND status = 'PENDING' AND requested_data LIKE ?`,
                [team.id, `%"email":"${email}"%`]
            );
            if (pendingEmailExists) {
                return res.status(400).json({ error: `A pending add-member request for email "${email}" already exists.` });
            }

            // Direct free teammate addition (No payment required)
            const FEE_PER_MEMBER = 0;
            const utr = sanitizeCleanText(data.utr || data.utrNumber || 'FREE_ADDITION_' + Date.now(), 40).trim();

            // Mandatory Technical Readiness Verification for National Offline Teams
            const isTeamNationalOffline = isNationalOfflineRegistration(team.event, team.participation_type);
            let newMemberLaptopAck = false;
            let newMemberInternetAck = false;
            if (isTeamNationalOffline) {
                if (data.laptopAck !== true) {
                    return res.status(400).json({ error: 'New participant must individually accept the Mandatory Personal Laptop declaration.' });
                }
                if (data.internetAck !== true) {
                    return res.status(400).json({ error: 'New participant must individually accept the Mandatory Internet Connectivity declaration.' });
                }
                newMemberLaptopAck = true;
                newMemberInternetAck = true;
            }

            sanitizedRequestedData = {
                name,
                email,
                phone,
                college,
                department,
                year,
                country,
                age,
                fee: FEE_PER_MEMBER,
                currency: 'INR',
                utr: utr,
                payment_status: 'PENDING_VERIFICATION',
                laptopAck: newMemberLaptopAck,
                internetAck: newMemberInternetAck,
                techAckTimestamp: isTeamNationalOffline ? new Date().toISOString() : null,
                techPolicyVersion: isTeamNationalOffline ? TECH_READINESS_POLICY_VERSION : null
            };
        } else if (requestType === 'REMOVE_MEMBER') {
            if (!isLeader) {
                return res.status(403).json({ error: 'Permission Denied: Only the Team Leader can submit requests to remove members.' });
            }

            if (!targetMemberId) {
                return res.status(400).json({ error: 'Target member ID is required for removal.' });
            }

            const target = currentMembers.find(m => m.id === parseInt(targetMemberId));
            if (!target) {
                return res.status(404).json({ error: 'Selected member was not found in your team roster.' });
            }

            if (target.role === 'LEADER') {
                return res.status(400).json({ error: 'Team Leader cannot be removed from the team.' });
            }

            targetMemberName = target.name;
            currentSnapshot = {
                id: target.id,
                name: target.name,
                email: target.email,
                phone: target.phone,
                college: target.college,
                department: target.department,
                year: target.year,
                role: target.role
            };

            sanitizedRequestedData = {
                reason: sanitizeCleanText((data && data.reason) || 'Roster removal requested by Team Leader', 200)
            };
        } else if (requestType === 'UPDATE_MEMBER') {
            if (!targetMemberId) {
                return res.status(400).json({ error: 'Target member ID is required for updates.' });
            }

            const target = currentMembers.find(m => m.id === parseInt(targetMemberId));
            if (!target) {
                return res.status(404).json({ error: 'Selected member was not found in your team roster.' });
            }

            if (!isLeader && target.id !== req.teamUser.member_id) {
                return res.status(403).json({ error: 'Permission Denied: Members may only request detail corrections for their own profile.' });
            }

            targetMemberName = target.name;
            currentSnapshot = {
                id: target.id,
                name: target.name,
                phone: target.phone,
                whatsapp: target.whatsapp,
                college: target.college,
                department: target.department,
                year: target.year,
                country: target.country,
                age: target.age
            };

            sanitizedRequestedData = {
                name: data.name ? sanitizeCleanText(data.name, 60) : target.name,
                phone: data.phone ? sanitizeCleanText(data.phone, 20) : target.phone,
                whatsapp: data.whatsapp ? sanitizeCleanText(data.whatsapp, 20) : target.whatsapp,
                college: data.college ? sanitizeCleanText(data.college, 100) : target.college,
                department: data.department ? sanitizeCleanText(data.department, 100) : target.department,
                year: data.year ? sanitizeCleanText(data.year, 30) : target.year,
                country: data.country ? sanitizeCleanText(data.country, 60) : target.country,
                age: data.age ? (parseInt(data.age) || target.age) : target.age
            };
        }

        const insertResult = await db.run(`
            INSERT INTO team_change_requests (
                team_id, team_db_id, requester_member_id, requester_name, requester_email, requester_role,
                request_type, target_member_id, target_member_name, requested_data, current_data, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
        `, [
            team.team_id,
            team.id,
            req.teamUser.member_id,
            req.teamUser.name,
            req.teamUser.email,
            requesterRole,
            requestType,
            targetMemberId ? parseInt(targetMemberId) : null,
            targetMemberName,
            JSON.stringify(sanitizedRequestedData),
            currentSnapshot ? JSON.stringify(currentSnapshot) : null
        ]);

        const requestId = insertResult.lastID;

        // Notification for team
        await db.run(`
            INSERT INTO team_notifications (team_id, title, message, type)
            VALUES (?, ?, ?, ?)
        `, [
            team.team_id,
            `Change Request Submitted (#${requestId})`,
            `Request to ${requestType.replace('_', ' ').toLowerCase()} submitted by ${req.teamUser.name}. Awaiting administrator review.`,
            'INFO'
        ]);

        await logActivity(
            'ROSTER CHANGE REQUEST',
            `Team [${team.team_id}] submitted ${requestType} request #${requestId} by ${req.teamUser.name} (${requesterRole})`
        );

        return res.json({
            success: true,
            requestId,
            message: 'Your roster change request has been submitted and is currently PENDING admin review. The official roster remains unchanged until verified by an administrator.'
        });
    } catch (e) {
        console.error('Submit Change Request Error:', e);
        return res.status(500).json({ error: 'Failed to submit change request.' });
    }
});

// 4. Mark notifications as read
app.post('/api/portal/notifications/mark-read', verifyTeamAuth, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database unavailable' });
        await db.run(`UPDATE team_notifications SET is_read = 1 WHERE team_id = ?`, [req.teamUser.team_id]);
        return res.json({ success: true });
    } catch (e) {
        return res.status(500).json({ error: 'Failed to update notifications.' });
    }
});

// ==========================================
// ADMIN ROSTER CHANGE APPROVAL API
// ==========================================

// 1. List change requests with filters
app.get('/api/admin/change-requests', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database unavailable' });

        const statusFilter = (req.query.status || 'ALL').toUpperCase();
        const typeFilter = (req.query.type || 'ALL').toUpperCase();
        const search = (req.query.search || '').trim().toLowerCase();

        let sql = `
            SELECT 
                r.id, r.team_id, r.team_db_id, r.requester_member_id, r.requester_name, r.requester_email, r.requester_role,
                r.request_type, r.target_member_id, r.target_member_name, r.requested_data, r.current_data,
                r.status, r.admin_notes, r.reviewed_by, r.reviewed_at, r.created_at,
                t.name as team_name, t.participation_type, t.payment_verified, t.event
            FROM team_change_requests r
            JOIN teams t ON r.team_db_id = t.id
            WHERE 1=1
        `;
        const params = [];

        if (statusFilter !== 'ALL') {
            sql += ` AND r.status = ?`;
            params.push(statusFilter);
        }

        if (typeFilter !== 'ALL') {
            sql += ` AND r.request_type = ?`;
            params.push(typeFilter);
        }

        if (search) {
            sql += ` AND (LOWER(r.team_id) LIKE ? OR LOWER(t.name) LIKE ? OR LOWER(r.requester_name) LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        sql += ` ORDER BY CASE WHEN r.status = 'PENDING' THEN 0 ELSE 1 END, r.created_at DESC`;

        const rows = await db.all(sql, params);

        const totalCount = (await db.get(`SELECT COUNT(*) as count FROM team_change_requests`)).count;
        const pendingCount = (await db.get(`SELECT COUNT(*) as count FROM team_change_requests WHERE status = 'PENDING'`)).count;
        const approvedCount = (await db.get(`SELECT COUNT(*) as count FROM team_change_requests WHERE status = 'APPROVED'`)).count;
        const rejectedCount = (await db.get(`SELECT COUNT(*) as count FROM team_change_requests WHERE status = 'REJECTED'`)).count;

        const parsedRows = rows.map(r => {
            let requested = {};
            let current = {};
            try { requested = JSON.parse(r.requested_data); } catch (e) { }
            try { current = JSON.parse(r.current_data); } catch (e) { }
            return {
                ...r,
                requested_data: requested,
                current_data: current
            };
        });

        return res.json({
            success: true,
            requests: parsedRows,
            counts: {
                total: totalCount,
                pending: pendingCount,
                approved: approvedCount,
                rejected: rejectedCount
            }
        });
    } catch (e) {
        console.error('Admin Change Requests Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve change requests.' });
    }
});

// 2. Approve change request (Atomic Transaction)
app.post('/api/admin/change-requests/:id/approve', verifyAdmin, async (req, res) => {
    const operative = req.user ? req.user.username : 'Administrator';
    const { adminNotes } = req.body;
    const reqId = parseInt(req.params.id);

    if (!db) return res.status(503).json({ error: 'Database unavailable' });

    await db.run('BEGIN TRANSACTION');
    try {
        const requestItem = await db.get(`SELECT * FROM team_change_requests WHERE id = ? AND status = 'PENDING'`, [reqId]);
        if (!requestItem) {
            await db.run('ROLLBACK');
            return res.status(400).json({ error: 'Change request not found or it has already been processed.' });
        }

        const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [requestItem.team_db_id]);
        if (!team) {
            await db.run('ROLLBACK');
            return res.status(404).json({ error: 'Associated team record no longer exists.' });
        }

        const currentMembers = await db.all(`SELECT * FROM members WHERE team_db_id = ?`, [team.id]);
        let changeSummary = '';

        if (requestItem.request_type === 'ADD_MEMBER') {
            if (currentMembers.length >= 4) {
                await db.run('ROLLBACK');
                return res.status(400).json({ error: 'Approval rejected: Official team capacity is already at the maximum limit of 4 members.' });
            }

            const newMember = JSON.parse(requestItem.requested_data);
            const isTeamOffline = isNationalOfflineRegistration(team.event, team.participation_type);
            const hasTechAck = isTeamOffline && newMember.laptopAck === true && newMember.internetAck === true;
            const ackTimestamp = hasTechAck ? (newMember.techAckTimestamp || new Date().toISOString()) : null;
            const ackPolicyVer = hasTechAck ? TECH_READINESS_POLICY_VERSION : null;

            const mInsert = await db.run(`
                INSERT INTO members (team_db_id, name, age, email, phone, whatsapp, college, district, department, year, country, role, attendance_status, laptop_ack, internet_ack, tech_ack_timestamp, tech_ack_policy_version)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MEMBER', 'ABSENT', ?, ?, ?, ?)
            `, [
                team.id,
                sanitizeCleanText(newMember.name, 60),
                parseInt(newMember.age) || 20,
                (newMember.email || '').trim().toLowerCase(),
                sanitizeCleanText(newMember.phone || '', 20),
                sanitizeCleanText(newMember.whatsapp || newMember.phone || '', 20),
                sanitizeCleanText(newMember.college || '', 100),
                sanitizeCleanText(newMember.district || newMember.department || '', 100),
                sanitizeCleanText(newMember.department || '', 100),
                sanitizeCleanText(newMember.year || '', 30),
                sanitizeCleanText(newMember.country || 'India', 60),
                hasTechAck ? 1 : 0,
                hasTechAck ? 1 : 0,
                ackTimestamp,
                ackPolicyVer
            ]);
            if (hasTechAck) {
                await db.run(
                    `INSERT INTO technical_acknowledgements (participant_id, team_id, member_email, member_role, laptop_acknowledged, internet_acknowledged, accepted_at, policy_version) VALUES (?, ?, ?, 'MEMBER', 1, 1, ?, ?)`,
                    [mInsert.lastID, team.team_id, (newMember.email || '').trim().toLowerCase(), ackTimestamp, ackPolicyVer]
                );
            }
            changeSummary = `Added new member: "${newMember.name}" (${newMember.email})`;
        } else if (requestItem.request_type === 'REMOVE_MEMBER') {
            const targetMember = currentMembers.find(m => m.id === requestItem.target_member_id);
            if (!targetMember) {
                await db.run('ROLLBACK');
                return res.status(400).json({ error: 'Approval failed: Target member no longer exists in official roster.' });
            }
            if (targetMember.role === 'LEADER') {
                await db.run('ROLLBACK');
                return res.status(400).json({ error: 'Approval rejected: Team Leader cannot be removed.' });
            }

            await db.run(`DELETE FROM members WHERE id = ? AND team_db_id = ?`, [targetMember.id, team.id]);
            changeSummary = `Removed member: "${targetMember.name}" (${targetMember.role})`;
        } else if (requestItem.request_type === 'UPDATE_MEMBER') {
            const targetMember = currentMembers.find(m => m.id === requestItem.target_member_id);
            if (!targetMember) {
                await db.run('ROLLBACK');
                return res.status(400).json({ error: 'Approval failed: Target member no longer exists in official roster.' });
            }

            const updates = JSON.parse(requestItem.requested_data);
            await db.run(`
                UPDATE members SET 
                    name = COALESCE(?, name),
                    phone = COALESCE(?, phone),
                    whatsapp = COALESCE(?, whatsapp),
                    college = COALESCE(?, college),
                    department = COALESCE(?, department),
                    year = COALESCE(?, year),
                    country = COALESCE(?, country),
                    age = COALESCE(?, age)
                WHERE id = ? AND team_db_id = ?
            `, [
                updates.name ? sanitizeCleanText(updates.name, 60) : null,
                updates.phone ? sanitizeCleanText(updates.phone, 20) : null,
                updates.whatsapp ? sanitizeCleanText(updates.whatsapp, 20) : null,
                updates.college ? sanitizeCleanText(updates.college, 100) : null,
                updates.department ? sanitizeCleanText(updates.department, 100) : null,
                updates.year ? sanitizeCleanText(updates.year, 30) : null,
                updates.country ? sanitizeCleanText(updates.country, 60) : null,
                updates.age ? parseInt(updates.age) : null,
                targetMember.id,
                team.id
            ]);
            changeSummary = `Updated details for member: "${targetMember.name}"`;
        }

        const note = adminNotes ? sanitizeCleanText(adminNotes, 200) : 'Approved by administrator';
        await db.run(`
            UPDATE team_change_requests
            SET status = 'APPROVED', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, admin_notes = ?
            WHERE id = ?
        `, [operative, note, reqId]);

        await db.run(`
            INSERT INTO team_notifications (team_id, title, message, type)
            VALUES (?, ?, ?, ?)
        `, [
            team.team_id,
            `Change Request #${reqId} Approved`,
            `Your request (${requestItem.request_type.replace('_', ' ')}) was officially approved by ${operative}. Note: ${note}`,
            'SUCCESS'
        ]);

        await db.run('COMMIT');

        await logActivity(
            'ROSTER CHANGE APPROVED',
            `Admin "${operative}" approved change request #${reqId} for Team [${team.team_id}]: ${changeSummary}`
        );

        // Auto-Revoke previously issued OD letter due to roster alteration
        try {
            if (isDbMongo()) {
                const activeOD = await OdLetter.findOne({ team_id: team.team_id, status: 'APPROVED' }).lean();
                if (activeOD) {
                    await OdLetter.updateOne(
                        { _id: activeOD._id },
                        {
                            status: 'REVOKED',
                            revoked_at: new Date(),
                            revocation_reason: 'Official squad roster modified after document issuance. Re-application required for updated squad details.'
                        }
                    );
                    await sendTeamNotification(team.team_id, 'OD Letter Revoked Due to Roster Modification', 'Your previously approved OD letter has been revoked because the verified team roster changed. Please submit a revised OD letter request.', 'ALERT');
                    await logActivity(
                        'OD LETTER AUTO-REVOKED',
                        `OD Letter ${activeOD.reference_id} auto-revoked for Team [${team.team_id}] due to roster change approval #${reqId}`
                    );
                }
            } else if (db) {
                const activeOD = await db.get("SELECT id, reference_id FROM od_letters WHERE team_db_id = ? AND status = 'APPROVED'", [team.id]);
                if (activeOD) {
                    await db.run(`
                        UPDATE od_letters 
                        SET status = 'REVOKED', 
                            revoked_at = datetime('now'), 
                            revocation_reason = 'Official squad roster modified after document issuance. Re-application required for updated squad details.' 
                        WHERE id = ?
                    `, [activeOD.id]);

                    await sendTeamNotification(team.team_id, 'OD Letter Revoked Due to Roster Modification', 'Your previously approved OD letter has been revoked because the verified team roster changed. Please submit a revised OD letter request.', 'ALERT');

                    await logActivity(
                        'OD LETTER AUTO-REVOKED',
                        `OD Letter ${activeOD.reference_id} auto-revoked for Team [${team.team_id}] due to roster change approval #${reqId}`
                    );
                }
            }
        } catch (odRevokeErr) {
            console.error('Error auto-revoking OD letter:', odRevokeErr);
        }

        return res.json({
            success: true,
            message: `Change request #${reqId} successfully approved and applied to the official roster.`
        });
    } catch (e) {
        await db.run('ROLLBACK');
        console.error('Approve Change Request Error:', e);
        console.error('Change request approval error:', e); return res.status(500).json({ error: 'Failed to process change request approval.' });
    }
});

// 3. Reject change request
app.post('/api/admin/change-requests/:id/reject', verifyAdmin, async (req, res) => {
    const operative = req.user ? req.user.username : 'Administrator';
    const { reason } = req.body;
    const reqId = parseInt(req.params.id);

    if (!db) return res.status(503).json({ error: 'Database unavailable' });

    try {
        const requestItem = await db.get(`SELECT * FROM team_change_requests WHERE id = ? AND status = 'PENDING'`, [reqId]);
        if (!requestItem) {
            return res.status(400).json({ error: 'Change request not found or it has already been processed.' });
        }

        const cleanReason = reason ? sanitizeCleanText(reason, 300) : 'Roster change request does not comply with event guidelines.';

        await db.run(`
            UPDATE team_change_requests
            SET status = 'REJECTED', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, admin_notes = ?
            WHERE id = ?
        `, [operative, cleanReason, reqId]);

        await db.run(`
            INSERT INTO team_notifications (team_id, title, message, type)
            VALUES (?, ?, ?, ?)
        `, [
            requestItem.team_id,
            `Change Request #${reqId} Rejected`,
            `Your request (${requestItem.request_type.replace('_', ' ')}) was reviewed and rejected by ${operative}. Reason: ${cleanReason}`,
            'DANGER'
        ]);

        await logActivity(
            'ROSTER CHANGE REJECTED',
            `Admin "${operative}" rejected change request #${reqId} for Team [${requestItem.team_id}]. Reason: ${cleanReason}`
        );

        return res.json({
            success: true,
            message: `Change request #${reqId} rejected. Official roster remains untouched.`
        });
    } catch (e) {
        console.error('Reject Change Request Error:', e);
        return res.status(500).json({ error: 'Failed to reject change request.' });
    }
});


// ==========================================
// TEAM COMMUNICATION COMMAND CENTER APIs
// ==========================================

// 1. Participant: Retrieve private conversation messages
app.get('/api/portal/messages', verifyTeamAuth, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;
        const sinceId = req.query.since_id || req.query.after_id;
        const beforeId = req.query.before_id;
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);

        let query = `
            SELECT id, team_id, sender_type, sender_name, sender_role, message_text, category, is_read, created_at
            FROM team_messages
            WHERE UPPER(team_id) = UPPER(?)
        `;
        const params = [teamId];

        if (sinceId && !isNaN(parseInt(sinceId, 10))) {
            query += ` AND id > ? ORDER BY created_at ASC, id ASC`;
            params.push(parseInt(sinceId, 10));
        } else if (beforeId && !isNaN(parseInt(beforeId, 10))) {
            query += ` AND id < ? ORDER BY created_at DESC, id DESC LIMIT ?`;
            params.push(parseInt(beforeId, 10), limit);
        } else {
            query += ` ORDER BY created_at ASC, id ASC LIMIT ?`;
            params.push(limit);
        }

        const rawMessages = await db.all(query, params);

        const messages = rawMessages.map(m => ({
            ...m,
            message_text: decryptMessagePayload(m.message_text)
        }));

        const unreadCountRow = await db.get(`
            SELECT COUNT(*) as count 
            FROM team_messages 
            WHERE UPPER(team_id) = UPPER(?) AND sender_type = 'ORGANIZER' AND is_read = 0
        `, [teamId]);

        return res.json({
            success: true,
            teamId,
            unreadCount: (unreadCountRow && unreadCountRow.count) || 0,
            messages,
            pagination: {
                count: messages.length,
                newestId: messages.length > 0 ? messages[messages.length - 1].id : null,
                oldestId: messages.length > 0 ? messages[0].id : null
            }
        });
    } catch (e) {
        console.error('Portal Get Messages Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve team messages.' });
    }
});

// 2. Participant: Send message reply to organizers
app.post('/api/portal/messages', verifyTeamAuth, portalRequestLimiter, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;
        const messageRaw = req.body.messageText || req.body.message || req.body.text;
        const idempotencyKey = (req.body.idempotencyKey || req.body.clientMessageId || req.headers['x-idempotency-key'] || '').trim();

        if (!messageRaw || typeof messageRaw !== 'string' || !messageRaw.trim()) {
            return res.status(400).json({ error: 'Message content cannot be empty.' });
        }

        const sanitized = sanitizeCleanText(messageRaw, 2000);
        if (sanitized.length < 2) {
            return res.status(400).json({ error: 'Message must contain at least 2 characters.' });
        }

        // Idempotency check: if client retries with identical idempotencyKey, return existing message record
        if (idempotencyKey) {
            const existing = await db.get(`
                SELECT id, team_id, sender_type, sender_name, sender_role, message_text, category, is_read, created_at, idempotency_key
                FROM team_messages
                WHERE idempotency_key = ? AND UPPER(team_id) = UPPER(?)
            `, [idempotencyKey, teamId]);
            if (existing) {
                return res.json({
                    success: true,
                    idempotent: true,
                    message: {
                        id: existing.id,
                        team_id: existing.team_id,
                        sender_type: existing.sender_type,
                        sender_name: existing.sender_name,
                        sender_role: existing.sender_role,
                        message_text: decryptMessagePayload(existing.message_text),
                        category: existing.category,
                        is_read: existing.is_read,
                        created_at: existing.created_at
                    }
                });
            }
        }

        const senderRole = req.teamUser.role || 'MEMBER';
        const senderName = req.teamUser.name || 'Team Member';
        const senderEmail = req.teamUser.email || '';
        const encryptedText = encryptMessagePayload(sanitized);

        const result = await db.run(`
            INSERT INTO team_messages (team_id, sender_type, sender_name, sender_email, sender_role, message_text, category, is_read, idempotency_key)
            VALUES (?, 'PARTICIPANT', ?, ?, ?, ?, 'General', 0, ?)
        `, [teamId, senderName, senderEmail, senderRole, encryptedText, idempotencyKey || null]);

        await logActivity(
            'TEAM MESSAGE SENT',
            `Team [${teamId}] member "${senderName}" (${senderRole}) sent message #${result.lastID} to organizers`
        );

        return res.json({
            success: true,
            message: {
                id: result.lastID,
                teamId,
                sender_type: 'PARTICIPANT',
                sender_name: senderName,
                sender_role: senderRole,
                message_text: sanitized,
                created_at: new Date().toISOString()
            }
        });
    } catch (e) {
        console.error('Portal Send Message Error:', e);
        return res.status(500).json({ error: 'Failed to send team message.' });
    }
});

app.post('/api/portal/messages/mark-read', verifyTeamAuth, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;

        await db.run(`
            UPDATE team_messages 
            SET is_read = 1 
            WHERE UPPER(team_id) = UPPER(?) AND sender_type = 'ORGANIZER' AND is_read = 0
        `, [teamId]);

        return res.json({ success: true, message: 'Messages marked as read.' });
    } catch (e) {
        console.error('Portal Mark Messages Read Error:', e);
        return res.status(500).json({ error: 'Failed to update message read status.' });
    }
});

// 4. Participant: Fetch authorized announcements and event updates
app.get('/api/portal/announcements', verifyTeamAuth, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;
        const categoryFilter = (req.query.category || 'ALL').trim();
        const sinceId = parseInt(req.query.since_id || req.query.after_id, 10);

        // Get team's participation type
        const team = await db.get(`SELECT participation_type, event FROM teams WHERE UPPER(team_id) = UPPER(?)`, [teamId]);
        const partType = ((team && team.participation_type) || 'ONLINE').toUpperCase();

        let query = `
            SELECT a.id, a.title, a.content, a.category, a.target_audience, a.author_name, a.is_urgent, a.created_at,
                   CASE WHEN ar.id IS NOT NULL THEN 1 ELSE 0 END AS is_read
            FROM announcements a
            LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND UPPER(ar.team_id) = UPPER(?)
            WHERE (
                UPPER(a.target_audience) = 'ALL' 
                OR UPPER(a.target_audience) = UPPER(?)
                OR UPPER(a.target_audience) = UPPER(?)
            )
        `;
        const params = [teamId, partType, teamId];

        if (sinceId && !isNaN(sinceId) && sinceId > 0) {
            query += ` AND a.id > ?`;
            params.push(sinceId);
        }

        if (categoryFilter !== 'ALL') {
            query += ` AND UPPER(a.category) = UPPER(?)`;
            params.push(categoryFilter);
        }

        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
        query += ` ORDER BY a.is_urgent DESC, a.created_at DESC, a.id DESC LIMIT ?`;
        params.push(limit);

        const announcements = await db.all(query, params);

        return res.json({
            success: true,
            teamId,
            announcements
        });
    } catch (e) {
        console.error('Portal Get Announcements Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve announcements.' });
    }
});

// 5. Participant: Mark announcement as read
app.post('/api/portal/announcements/:id/mark-read', verifyTeamAuth, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const annId = parseInt(req.params.id);
        const teamId = req.teamUser.team_id;

        if (!annId || isNaN(annId)) {
            return res.status(400).json({ error: 'Invalid announcement ID.' });
        }

        await db.run(`
            INSERT OR IGNORE INTO announcement_reads (announcement_id, team_id)
            VALUES (?, ?)
        `, [annId, teamId]);

        return res.json({ success: true, message: 'Announcement marked as read.' });
    } catch (e) {
        console.error('Portal Mark Announcement Read Error:', e);
        return res.status(500).json({ error: 'Failed to mark announcement as read.' });
    }
});

// ==========================================
// ADMIN / ORGANIZER COMMUNICATIONS APIs
// ==========================================

// 6. Admin: List registered teams with unread message counts & search
app.get('/api/admin/communications/teams', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const search = (req.query.search || '').trim().toLowerCase();

        let sql = `
            SELECT t.id, t.team_id, t.name, t.email, t.event, t.participation_type, t.payment_verified,
                   (SELECT COUNT(*) FROM team_messages m WHERE UPPER(m.team_id) = UPPER(t.team_id) AND m.sender_type = 'PARTICIPANT' AND m.is_read = 0) as unread_messages,
                   (SELECT MAX(created_at) FROM team_messages m WHERE UPPER(m.team_id) = UPPER(t.team_id)) as last_message_at,
                   (SELECT COUNT(*) FROM members mem WHERE mem.team_db_id = t.id) as member_count
            FROM teams t
        `;
        const params = [];

        if (search) {
            sql += ` WHERE LOWER(t.team_id) LIKE ? OR LOWER(t.name) LIKE ? OR LOWER(t.email) LIKE ?`;
            const q = `%${search}%`;
            params.push(q, q, q);
        }

        sql += ` ORDER BY unread_messages DESC, last_message_at DESC NULLS LAST, t.id ASC`;

        const teams = await db.all(sql, params);
        return res.json({ success: true, teams });
    } catch (e) {
        console.error('Admin Comm Teams Error:', e);
        return res.status(500).json({ error: 'Failed to fetch team list.' });
    }
});

// 7. Admin: Retrieve private conversation for a selected team
app.get('/api/admin/communications/messages/:teamId', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = (req.params.teamId || '').trim();

        const team = await db.get(`SELECT id, team_id, name, email, event, participation_type, payment_verified FROM teams WHERE UPPER(team_id) = UPPER(?)`, [teamId]);
        if (!team) {
            return res.status(404).json({ error: 'Team not found.' });
        }

        const sinceId = req.query.since_id || req.query.after_id;
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 300);

        let query = `
            SELECT id, team_id, sender_type, sender_name, sender_email, sender_role, message_text, category, is_read, created_at
            FROM team_messages
            WHERE UPPER(team_id) = UPPER(?)
        `;
        const params = [teamId];

        if (sinceId && !isNaN(parseInt(sinceId, 10))) {
            query += ` AND id > ? ORDER BY created_at ASC, id ASC`;
            params.push(parseInt(sinceId, 10));
        } else {
            query += ` ORDER BY created_at ASC, id ASC LIMIT ?`;
            params.push(limit);
        }

        const rawMessages = await db.all(query, params);

        const messages = rawMessages.map(m => ({
            ...m,
            message_text: decryptMessagePayload(m.message_text)
        }));

        // Auto-mark incoming participant messages as read by admin
        await db.run(`
            UPDATE team_messages
            SET is_read = 1
            WHERE UPPER(team_id) = UPPER(?) AND sender_type = 'PARTICIPANT' AND is_read = 0
        `, [teamId]);

        return res.json({
            success: true,
            team,
            messages
        });
    } catch (e) {
        console.error('Admin Comm Team Messages Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve team messages.' });
    }
});

app.post('/api/admin/communications/message', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const { teamId, category } = req.body;
        const messageRaw = req.body.messageText || req.body.message || req.body.text;
        const idempotencyKey = (req.body.idempotencyKey || req.body.clientMessageId || req.headers['x-idempotency-key'] || '').trim();

        const cleanTeamId = (teamId || '').trim().toUpperCase();
        if (!cleanTeamId) {
            return res.status(400).json({ error: 'Target Team ID is required.' });
        }

        if (!messageRaw || typeof messageRaw !== 'string' || !messageRaw.trim()) {
            return res.status(400).json({ error: 'Message content cannot be empty.' });
        }

        const team = await db.get(`SELECT id, team_id, name FROM teams WHERE UPPER(team_id) = ?`, [cleanTeamId]);
        if (!team) {
            return res.status(404).json({ error: 'Target team was not found in the official registry.' });
        }

        const sanitized = sanitizeCleanText(messageRaw, 3000);
        const validCategories = ['General', 'Registration', 'Payment Query', 'Technical Issue', 'Challenge Help', 'Urgent'];
        const cleanCategory = validCategories.includes(category) ? category : 'General';
        const organizerName = req.user.fullName || req.user.username || 'XPLOITX Organizer';

        if (idempotencyKey) {
            const existing = await db.get(`
                SELECT id, team_id, sender_type, sender_name, sender_role, message_text, category, is_read, created_at, idempotency_key
                FROM team_messages
                WHERE idempotency_key = ? AND UPPER(team_id) = ?
            `, [idempotencyKey, cleanTeamId]);
            if (existing) {
                return res.json({
                    success: true,
                    idempotent: true,
                    message: {
                        id: existing.id,
                        teamId: cleanTeamId,
                        messageText: decryptMessagePayload(existing.message_text),
                        category: existing.category,
                        sender: existing.sender_name,
                        created_at: existing.created_at
                    }
                });
            }
        }

        const encryptedText = encryptMessagePayload(sanitized);

        // Atomic transaction: Insert message and create notification together
        await db.run('BEGIN IMMEDIATE TRANSACTION');
        let messageId = null;
        try {
            const result = await db.run(`
                INSERT INTO team_messages (team_id, sender_type, sender_name, sender_email, sender_role, message_text, category, is_read, idempotency_key)
                VALUES (?, 'ORGANIZER', ?, ?, 'ORGANIZER', ?, ?, 0, ?)
            `, [cleanTeamId, organizerName, 'support@xploitx.com', encryptedText, cleanCategory, idempotencyKey || null]);

            messageId = result.lastID;

            await db.run(`
                INSERT INTO team_notifications (team_id, title, message, type)
                VALUES (?, ?, ?, ?)
            `, [
                cleanTeamId,
                cleanCategory === 'Urgent' ? 'URGENT: Organizer Message' : 'Direct Organizer Message',
                sanitized.substring(0, 150) + (sanitized.length > 150 ? '...' : ''),
                cleanCategory === 'Urgent' ? 'ALERT' : 'MESSAGE'
            ]);

            await db.run('COMMIT');
        } catch (txErr) {
            await db.run('ROLLBACK');
            throw txErr;
        }

        await logActivity(
            'ORGANIZER MESSAGE SENT',
            `Operative "${organizerName}" dispatched message #${messageId} (${cleanCategory}) to Team [${cleanTeamId}]`
        );

        return res.json({
            success: true,
            message: {
                id: messageId,
                teamId: cleanTeamId,
                messageText: sanitized,
                category: cleanCategory,
                sender: organizerName,
                created_at: new Date().toISOString()
            }
        });
    } catch (e) {
        console.error('Admin Send Message Error:', e);
        return res.status(500).json({ error: 'Failed to dispatch organizer message.' });
    }
});

app.get('/api/admin/communications/announcements', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });

        const search = (req.query.search || '').trim();
        const rawAudience = (req.query.audience || 'ALL').trim().toUpperCase();
        const category = (req.query.category || 'ALL').trim();
        const days = req.query.days || req.query.date_filter;
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
        const offset = (page - 1) * limit;

        // Audience mapping
        let filterAudience = rawAudience;
        if (filterAudience === 'NATIONAL') filterAudience = 'OFFLINE';
        else if (filterAudience === 'INTERNATIONAL') filterAudience = 'ONLINE';
        else if (filterAudience === 'BOTH') filterAudience = 'ALL';

        let whereClauses = [];
        let params = [];

        if (search) {
            whereClauses.push('(a.title LIKE ? OR a.content LIKE ? OR a.author_name LIKE ?)');
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        if (filterAudience !== 'ALL' && filterAudience !== 'ANY' && filterAudience !== '') {
            whereClauses.push('UPPER(a.target_audience) = ?');
            params.push(filterAudience);
        }

        if (category !== 'ALL' && category !== '') {
            whereClauses.push('a.category = ?');
            params.push(category);
        }

        if (days === 'today') {
            whereClauses.push("DATE(a.created_at) = DATE('now')");
        } else if (days === '7d') {
            whereClauses.push("a.created_at >= datetime('now', '-7 days')");
        } else if (days === '30d') {
            whereClauses.push("a.created_at >= datetime('now', '-30 days')");
        }

        const whereSql = whereClauses.length > 0 ? ('WHERE ' + whereClauses.join(' AND ')) : '';

        // Count filtered records
        const countRow = await db.get(`SELECT COUNT(*) as count FROM announcements a ${whereSql}`, params);
        const totalFiltered = countRow ? countRow.count : 0;

        // Fetch paginated announcements
        const queryParams = [...params, limit, offset];
        const announcements = await db.all(`
            SELECT a.id, a.title, a.content, a.category, a.target_audience, a.author_name, a.is_urgent, a.created_at,
                   (SELECT COUNT(*) FROM announcement_reads ar WHERE ar.announcement_id = a.id) as read_count,
                   (SELECT COUNT(*) FROM teams) as total_teams_count
            FROM announcements a
            ${whereSql}
            ORDER BY a.created_at DESC, a.id DESC
            LIMIT ? OFFSET ?
        `, queryParams);

        // Fetch aggregate telemetry statistics
        const statsRow = await db.get(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN UPPER(target_audience) = 'ALL' THEN 1 ELSE 0 END) as both_count,
                SUM(CASE WHEN UPPER(target_audience) = 'OFFLINE' THEN 1 ELSE 0 END) as national_count,
                SUM(CASE WHEN UPPER(target_audience) = 'ONLINE' THEN 1 ELSE 0 END) as international_count,
                SUM(CASE WHEN is_urgent = 1 THEN 1 ELSE 0 END) as urgent_count,
                MAX(created_at) as latest_created_at
            FROM announcements
        `);

        const stats = {
            total: statsRow ? (statsRow.total || 0) : 0,
            both: statsRow ? (statsRow.both_count || 0) : 0,
            national: statsRow ? (statsRow.national_count || 0) : 0,
            international: statsRow ? (statsRow.international_count || 0) : 0,
            urgent: statsRow ? (statsRow.urgent_count || 0) : 0,
            latest: statsRow ? statsRow.latest_created_at : null
        };

        return res.json({
            success: true,
            announcements,
            pagination: {
                total: totalFiltered,
                page,
                limit,
                totalPages: Math.ceil(totalFiltered / limit) || 1
            },
            stats
        });
    } catch (e) {
        console.error('Admin Comm Announcements Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve announcements.' });
    }
});

// Admin: Get single announcement details & read recipients
app.get('/api/admin/communications/announcement/:id', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const annId = parseInt(req.params.id, 10);
        if (!annId || isNaN(annId)) return res.status(400).json({ error: 'Invalid announcement ID.' });

        const announcement = await db.get(`
            SELECT a.id, a.title, a.content, a.category, a.target_audience, a.author_name, a.is_urgent, a.created_at,
                   (SELECT COUNT(*) FROM announcement_reads ar WHERE ar.announcement_id = a.id) as read_count,
                   (SELECT COUNT(*) FROM teams) as total_teams_count
            FROM announcements a
            WHERE a.id = ?
        `, [annId]);

        if (!announcement) return res.status(404).json({ error: 'Announcement not found.' });

        const reads = await db.all(`
            SELECT ar.team_id, ar.read_at, t.name as team_name, t.participation_type
            FROM announcement_reads ar
            LEFT JOIN teams t ON UPPER(t.team_id) = UPPER(ar.team_id)
            WHERE ar.announcement_id = ?
            ORDER BY ar.read_at DESC
            LIMIT 50
        `, [annId]);

        return res.json({ success: true, announcement, reads });
    } catch (e) {
        console.error('Admin Announcement Detail Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve announcement details.' });
    }
});

// 10. Admin: Publish broadcast announcement or targeted event update
app.post('/api/admin/communications/announcement', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const { title, content, category, targetAudience, isUrgent } = req.body;

        const cleanTitle = sanitizeCleanText(title || '', 120);
        const cleanContent = sanitizeCleanText(content || '', 3000);

        if (!cleanTitle || cleanTitle.length < 3) {
            return res.status(400).json({ error: 'Announcement title must be at least 3 characters long.' });
        }
        if (!cleanContent || cleanContent.length < 5) {
            return res.status(400).json({ error: 'Announcement content must be at least 5 characters long.' });
        }

        const validCategories = ['General', 'Schedule', 'Challenge Release', 'Rule Clarification', 'Technical Maintenance', 'Urgent'];
        const cleanCategory = validCategories.includes(category) ? category : 'General';

        let cleanAudience = (targetAudience || 'ALL').trim().toUpperCase();
        // Map new audience values to legacy ones for backward compatibility
        if (cleanAudience === 'NATIONAL') cleanAudience = 'OFFLINE';
        else if (cleanAudience === 'INTERNATIONAL') cleanAudience = 'ONLINE';
        else if (cleanAudience === 'BOTH') cleanAudience = 'ALL';
        if (!['ALL', 'OFFLINE', 'ONLINE'].includes(cleanAudience)) {
            // Check if it's a specific team ID
            const specificTeam = await db.get(`SELECT id, team_id FROM teams WHERE UPPER(team_id) = ?`, [cleanAudience]);
            if (!specificTeam) {
                return res.status(400).json({ error: 'Target audience must be ALL, OFFLINE, ONLINE, or a valid Team ID.' });
            }
            cleanAudience = specificTeam.team_id;
        }

        const urgentFlag = (isUrgent === true || isUrgent === 1 || isUrgent === '1' || cleanCategory === 'Urgent') ? 1 : 0;
        const authorName = req.user.username || 'XPLOITX Operations';
        const idempotencyKey = (req.body.idempotencyKey || req.headers['x-idempotency-key'] || '').trim();

        // Server-side Idempotency Check: if key provided and already processed, return existing
        if (idempotencyKey) {
            const existing = await db.get("SELECT id, title, target_audience FROM announcements WHERE idempotency_key = ?", [idempotencyKey]);
            if (existing) {
                return res.json({
                    success: true,
                    announcementId: existing.id,
                    idempotent: true,
                    message: `Announcement already broadcasted (idempotency token matched).`
                });
            }
        }

        // Duplicate suppression: if identical title, content, audience sent within 10s by same author, reuse
        const recentDup = await db.get(
            "SELECT id FROM announcements WHERE title = ? AND content = ? AND target_audience = ? AND author_name = ? AND created_at >= datetime('now', '-10 seconds')",
            [cleanTitle, cleanContent, cleanAudience, authorName]
        );
        if (recentDup) {
            return res.json({
                success: true,
                announcementId: recentDup.id,
                idempotent: true,
                message: `Announcement received (rapid duplicate suppressed).`
            });
        }

        const result = await db.run(`
            INSERT INTO announcements (title, content, category, target_audience, author_name, is_urgent, idempotency_key)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [cleanTitle, cleanContent, cleanCategory, cleanAudience, authorName, urgentFlag, idempotencyKey || null]);

        const annId = result.lastID;

        // Propagate notification to relevant teams
        let targetTeams = [];
        if (cleanAudience === 'ALL') {
            targetTeams = await db.all(`SELECT team_id FROM teams`);
        } else if (cleanAudience === 'ONLINE' || cleanAudience === 'OFFLINE') {
            targetTeams = await db.all(`SELECT team_id FROM teams WHERE UPPER(participation_type) = ?`, [cleanAudience]);
        } else {
            targetTeams = [{ team_id: cleanAudience }];
        }

        for (const t of targetTeams) {
            await db.run(`
                INSERT INTO team_notifications (team_id, title, message, type)
                VALUES (?, ?, ?, ?)
            `, [
                t.team_id,
                `[${cleanCategory.toUpperCase()}] ${cleanTitle}`,
                cleanContent.substring(0, 150) + (cleanContent.length > 150 ? '...' : ''),
                urgentFlag ? 'ALERT' : 'INFO'
            ]);
        }

        await logActivity(
            'ANNOUNCEMENT PUBLISHED',
            `Admin "${authorName}" published announcement #${annId}: "${cleanTitle}" (Audience: ${cleanAudience}, Category: ${cleanCategory}, Urgent: ${urgentFlag})`
        );

        return res.json({
            success: true,
            announcementId: annId,
            notifiedTeamsCount: targetTeams.length,
            message: `Announcement published successfully to ${cleanAudience} (${targetTeams.length} teams notified).`
        });
    } catch (e) {
        console.error('Admin Publish Announcement Error:', e);
        return res.status(500).json({ error: 'Failed to publish announcement.' });
    }
});

// 11. Admin: Delete an announcement
app.delete('/api/admin/communications/announcement/:id', verifyAdmin, async (req, res) => {
    try {
        if (!db) return res.status(503).json({ error: 'Database service unavailable' });
        const annId = parseInt(req.params.id);

        if (!annId || isNaN(annId)) {
            return res.status(400).json({ error: 'Invalid announcement ID.' });
        }

        const existing = await db.get(`SELECT * FROM announcements WHERE id = ?`, [annId]);
        if (!existing) {
            return res.status(404).json({ error: 'Announcement not found.' });
        }

        await db.run(`DELETE FROM announcement_reads WHERE announcement_id = ?`, [annId]);
        await db.run(`DELETE FROM announcements WHERE id = ?`, [annId]);

        await logActivity(
            'ANNOUNCEMENT DELETED',
            `Admin "${req.user.username}" deleted announcement #${annId}: "${existing.title}"`
        );

        return res.json({ success: true, message: 'Announcement deleted successfully.' });
    } catch (e) {
        console.error('Admin Delete Announcement Error:', e);
        return res.status(500).json({ error: 'Failed to delete announcement.' });
    }
});




// ==========================================
// OD LETTER WORKFLOW & SECURITY APIS
// ==========================================

// 1. Participant: Query OD Letter Eligibility & Document Status
app.get('/api/portal/od-letter/status', verifyTeamAuth, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;

        let team = null;
        if (isDbMongo()) {
            team = await Team.findOne({ team_id: new RegExp('^' + teamId + '$', 'i') }).lean();
            if (team) team.id = team._id.toString();
        } else if (db) {
            team = await db.get(`SELECT id, team_id, name, event, participation_type, payment_verified FROM teams WHERE UPPER(team_id) = UPPER(?)`, [teamId]);
        }
        if (!team) return res.status(404).json({ error: 'Team not found.' });

        const isOffline = (team.participation_type && team.participation_type.toLowerCase() === 'offline') || (team.event && team.event.toLowerCase().includes('offline'));
        if (!isOffline) {
            return res.json({
                success: true,
                eligible: false,
                state: 'NOT_ELIGIBLE',
                message: 'On-Duty (OD) Letters are issued exclusively to verified National Offline teams attending in person at Prathyusha Engineering College, Chennai.'
            });
        }

        if (team.payment_verified !== 1) {
            return res.json({
                success: true,
                eligible: false,
                state: 'NOT_YET_AVAILABLE',
                message: 'Team registration is currently on standby / awaiting verification. OD letter access becomes available once registration payment is verified.'
            });
        }

        let odRecord = null;
        if (isDbMongo()) {
            odRecord = await OdLetter.findOne({ team_id: team.team_id }).sort({ created_at: -1 }).lean();
            if (odRecord) odRecord.id = odRecord._id.toString();
        } else if (db) {
            odRecord = await db.get(`
                SELECT id, reference_id, status, requested_at, reviewed_at, reviewed_by, admin_notes, rejection_reason, revocation_reason, revoked_at, download_count
                FROM od_letters 
                WHERE team_db_id = ? 
                ORDER BY id DESC LIMIT 1
            `, [team.id]);
        }

        if (!odRecord) {
            return res.json({
                success: true,
                eligible: true,
                state: 'NOT_YET_REQUESTED',
                message: 'Your team is eligible for an official On-Duty (OD) Letter. Team Leader may submit an issuance request for review.'
            });
        }

        return res.json({
            success: true,
            eligible: true,
            state: odRecord.status,
            odLetter: odRecord,
            message: odRecord.status === 'APPROVED' ? 'Your official OD letter is approved and ready for download.' : (odRecord.status === 'PENDING' ? 'OD Letter request is currently pending administrative verification.' : (odRecord.status === 'REVOKED' ? 'OD Letter revoked due to roster alteration. Please re-apply.' : 'OD Letter request was rejected.'))
        });
    } catch (e) {
        console.error('Portal OD Status Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve OD letter status.' });
    }
});

// 2. Participant: Submit OD Letter Request
app.post('/api/portal/od-letter/request', verifyTeamAuth, portalRequestLimiter, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;

        if (req.teamUser.role !== 'LEADER') {
            return res.status(403).json({ error: 'Permission Denied: Only the verified Team Leader can submit an On-Duty (OD) letter request.' });
        }

        let team = null;
        if (isDbMongo()) {
            team = await Team.findOne({ team_id: new RegExp('^' + teamId + '$', 'i') }).lean();
            if (team) team.id = team._id.toString();
        } else if (db) {
            team = await db.get(`SELECT id, team_id, name, event, participation_type, payment_verified FROM teams WHERE UPPER(team_id) = UPPER(?)`, [teamId]);
        }
        if (!team) return res.status(404).json({ error: 'Team record not found.' });

        const isOffline = (team.participation_type && team.participation_type.toLowerCase() === 'offline') || (team.event && team.event.toLowerCase().includes('offline'));
        if (!isOffline || team.payment_verified !== 1) {
            return res.status(400).json({ error: 'Team is not currently eligible for an OD Letter.' });
        }

        // Check if pending or approved exists
        let existing = null;
        if (isDbMongo()) {
            existing = await OdLetter.findOne({ team_id: team.team_id, status: { $in: ['PENDING', 'APPROVED'] } }).lean();
        } else if (db) {
            existing = await db.get(`
                SELECT id, status FROM od_letters WHERE team_db_id = ? AND status IN ('PENDING', 'APPROVED')
            `, [team.id]);
        }

        if (existing) {
            if (existing.status === 'APPROVED') {
                return res.status(400).json({ error: 'An official OD letter is already approved and ready for download.' });
            }
            return res.status(400).json({ error: 'An OD letter request is already pending administrator verification.' });
        }

        const refSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
        const referenceId = `XCTF-27-OD-${team.team_id.replace(/^XCTF-26-/, '')}-${refSuffix}`;

        let requestId = null;
        if (isDbMongo()) {
            const newDoc = new OdLetter({
                team_id: team.team_id,
                team_db_id: team.id,
                reference_id: referenceId,
                status: 'PENDING',
                requested_by_member_id: String(req.teamUser.member_id || ''),
                requested_by_name: req.teamUser.name,
                requested_by_email: req.teamUser.email
            });
            const saved = await newDoc.save();
            requestId = saved._id.toString();
        }
        if (db) {
            const insertResult = await db.run(`
                INSERT INTO od_letters (
                    team_id, team_db_id, reference_id, status, requested_by_member_id, requested_by_name, requested_by_email
                ) VALUES (?, ?, ?, 'PENDING', ?, ?, ?)
            `, [
                team.team_id, team.id, referenceId, req.teamUser.member_id, req.teamUser.name, req.teamUser.email
            ]);
            if (!requestId) requestId = insertResult.lastID;
        }

        await sendTeamNotification(team.team_id, 'OD Letter Request Submitted', 'Your On-Duty letter request has been submitted for administrator review.', 'INFO');

        await logActivity(
            'OD LETTER REQUEST',
            `Team [${team.team_id}] submitted OD letter request ${referenceId} by ${req.teamUser.name} (Leader)`
        );

        return res.json({
            success: true,
            requestId,
            referenceId,
            message: 'On-Duty letter request submitted successfully. Awaiting administrator review.'
        });
    } catch (e) {
        console.error('Submit OD Request Error:', e);
        return res.status(500).json({ error: 'Failed to submit OD letter request.' });
    }
});

// 3. Participant: Authorized Download of Approved OD Letter PDF
app.get('/api/portal/od-letter/download', verifyTeamAuth, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const teamId = req.teamUser.team_id;

        let team = null;
        if (isDbMongo()) {
            team = await Team.findOne({ team_id: new RegExp('^' + teamId + '$', 'i') }).lean();
            if (team) team.id = team._id.toString();
        } else if (db) {
            team = await db.get(`SELECT * FROM teams WHERE UPPER(team_id) = UPPER(?)`, [teamId]);
        }
        if (!team) return res.status(404).json({ error: 'Team not found.' });

        let approvedLetter = null;
        if (isDbMongo()) {
            approvedLetter = await OdLetter.findOne({ team_id: team.team_id, status: 'APPROVED' }).sort({ created_at: -1 }).lean();
            if (approvedLetter) approvedLetter.id = approvedLetter._id.toString();
        } else if (db) {
            approvedLetter = await db.get(`
                SELECT * FROM od_letters WHERE team_db_id = ? AND status = 'APPROVED' ORDER BY id DESC LIMIT 1
            `, [team.id]);
        }

        if (!approvedLetter) {
            return res.status(403).json({ error: 'Access Denied: No approved On-Duty letter is available for download for this team.' });
        }

        const pdfBuffer = await generateODPdfInternal(team, {
            referenceId: approvedLetter.reference_id,
            issueDate: approvedLetter.reviewed_at || approvedLetter.created_at,
            rosterSnapshot: approvedLetter.roster_snapshot,
            verificationHash: approvedLetter.verification_hash
        });

        if (isDbMongo()) {
            await OdLetter.updateOne(
                { _id: approvedLetter._id || approvedLetter.id },
                { $inc: { download_count: 1 }, last_downloaded_at: new Date() }
            );
        }
        if (db) {
            try {
                await db.run(`
                    UPDATE od_letters 
                    SET download_count = download_count + 1, last_downloaded_at = datetime('now')
                    WHERE id = ?
                `, [approvedLetter.id]);
            } catch (e) { }
        }

        await logActivity(
            'OD LETTER DOWNLOADED',
            `Team [${teamId}] member "${req.teamUser.name}" downloaded approved OD letter ${approvedLetter.reference_id}`
        );

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="XPLOITX_OD_Letter_${teamId}.pdf"`);
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        return res.send(pdfBuffer);
    } catch (e) {
        console.error('Download OD Letter Error:', e);
        return res.status(500).json({ error: 'Failed to generate OD letter PDF.' });
    }
});

// 4. Public Document Integrity Verification Endpoint
app.get('/api/verify/od/:referenceId', async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const cleanRef = (req.params.referenceId || '').trim();

        let record = null;
        if (isDbMongo()) {
            const letter = await OdLetter.findOne({ reference_id: new RegExp('^' + cleanRef.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') }).lean();
            if (letter) {
                const team = await Team.findOne({ team_id: letter.team_id }).lean();
                record = {
                    id: letter._id.toString(),
                    reference_id: letter.reference_id,
                    status: letter.status,
                    created_at: letter.created_at,
                    reviewed_at: letter.reviewed_at,
                    revoked_at: letter.revoked_at,
                    revocation_reason: letter.revocation_reason,
                    verification_hash: letter.verification_hash,
                    team_id: letter.team_id,
                    team_name: team ? team.name : 'Unknown Team',
                    event: team ? team.event : 'XPLOITX 2027'
                };
            }
        } else if (db) {
            record = await db.get(`
                SELECT o.id, o.reference_id, o.status, o.created_at, o.reviewed_at, o.revoked_at, o.revocation_reason, o.verification_hash,
                       t.team_id, t.name as team_name, t.event
                FROM od_letters o
                JOIN teams t ON o.team_db_id = t.id
                WHERE UPPER(o.reference_id) = UPPER(?)
            `, [cleanRef]);
        }

        if (!record) {
            return res.status(404).json({ verified: false, error: 'Document reference identifier was not found in the official registry.' });
        }

        return res.json({
            verified: record.status === 'APPROVED',
            status: record.status,
            referenceId: record.reference_id,
            teamId: record.team_id,
            teamName: record.team_name,
            eventName: 'XPLOITX 2027',
            institution: 'Prathyusha Engineering College',
            department: 'Department of Cyber Security',
            issueDate: record.reviewed_at || record.created_at,
            isRevoked: record.status === 'REVOKED',
            revocationReason: record.status === 'REVOKED' ? record.revocation_reason : null,
            message: record.status === 'APPROVED'
                ? 'Official document authenticated and verified in the XPLOITX registry.'
                : (record.status === 'REVOKED' ? 'Warning: This document has been officially REVOKED and is no longer valid.' : 'This document is currently pending administrative review.')
        });
    } catch (e) {
        return res.status(500).json({ error: 'Document verification service error.' });
    }
});

// 5. Admin: List OD Letter Requests with Filters
app.get('/api/admin/od-letters', verifyAdmin, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const statusFilter = (req.query.status || 'ALL').toUpperCase();
        const search = (req.query.search || '').trim().toLowerCase();

        let requests = [];
        if (isDbMongo()) {
            const query = {};
            if (statusFilter !== 'ALL') {
                query.status = statusFilter;
            }
            if (search) {
                query.$or = [
                    { team_id: new RegExp(search, 'i') },
                    { reference_id: new RegExp(search, 'i') },
                    { requested_by_name: new RegExp(search, 'i') }
                ];
            }
            const docs = await OdLetter.find(query).sort({ status: 1, requested_at: -1 }).lean();
            for (const doc of docs) {
                const team = await Team.findOne({ team_id: doc.team_id }).lean();
                const memberCount = await Member.countDocuments({ team_id: doc.team_id });
                requests.push({
                    id: doc._id.toString(),
                    team_id: doc.team_id,
                    team_db_id: team ? team._id.toString() : doc.team_db_id,
                    reference_id: doc.reference_id,
                    status: doc.status,
                    requested_by_name: doc.requested_by_name,
                    requested_by_email: doc.requested_by_email,
                    requested_at: doc.requested_at,
                    reviewed_by: doc.reviewed_by,
                    reviewed_at: doc.reviewed_at,
                    admin_notes: doc.admin_notes,
                    rejection_reason: doc.rejection_reason,
                    revocation_reason: doc.revocation_reason,
                    revoked_at: doc.revoked_at,
                    download_count: doc.download_count,
                    team_name: team ? team.name : 'Unknown',
                    event: team ? team.event : 'XPLOITX 2027',
                    participation_type: team ? team.participation_type : 'offline',
                    payment_verified: team ? team.payment_verified : 0,
                    member_count: memberCount
                });
            }
        } else if (db) {
            let sql = `
                SELECT o.id, o.team_id, o.team_db_id, o.reference_id, o.status, o.requested_by_name, o.requested_by_email,
                       o.requested_at, o.reviewed_by, o.reviewed_at, o.admin_notes, o.rejection_reason, o.revocation_reason,
                       o.revoked_at, o.download_count,
                       t.name as team_name, t.event, t.participation_type, t.payment_verified,
                       (SELECT COUNT(*) FROM members m WHERE m.team_db_id = t.id) as member_count
                FROM od_letters o
                JOIN teams t ON o.team_db_id = t.id
            `;
            const params = [];
            const conditions = [];

            if (statusFilter !== 'ALL') {
                conditions.push(`UPPER(o.status) = ?`);
                params.push(statusFilter);
            }

            if (search) {
                conditions.push(`(LOWER(o.team_id) LIKE ? OR LOWER(t.name) LIKE ? OR LOWER(o.reference_id) LIKE ?)`);
                const q = `%${search}%`;
                params.push(q, q, q);
            }

            if (conditions.length > 0) {
                sql += ` WHERE ` + conditions.join(' AND ');
            }

            sql += ` ORDER BY CASE WHEN o.status = 'PENDING' THEN 0 ELSE 1 END, o.requested_at DESC`;

            requests = await db.all(sql, params);
        }

        return res.json({ success: true, requests });
    } catch (e) {
        console.error('Admin OD Letters Error:', e);
        return res.status(500).json({ error: 'Failed to retrieve OD letter requests.' });
    }
});

// 6. Admin: Approve OD Letter Request
app.post('/api/admin/od-letters/:id/approve', verifyAdmin, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const id = req.params.id;
        const adminNotes = sanitizeCleanText(req.body.adminNotes || '', 300);

        let letter = null;
        let team = null;
        let members = [];

        if (isDbMongo()) {
            letter = mongoose.Types.ObjectId.isValid(id) ? await OdLetter.findById(id).lean() : await OdLetter.findOne({ reference_id: id }).lean();
            if (letter) {
                team = await Team.findOne({ team_id: letter.team_id }).lean();
                members = await Member.find({ team_id: letter.team_id }).lean();
            }
        } else if (db) {
            letter = await db.get(`SELECT * FROM od_letters WHERE id = ?`, [parseInt(id)]);
            if (letter) {
                team = await db.get(`SELECT * FROM teams WHERE id = ?`, [letter.team_db_id]);
                members = await db.all(`
                    SELECT id, name, role, college, department, year, register_no 
                    FROM members 
                    WHERE team_db_id = ? 
                    ORDER BY CASE WHEN role = 'LEADER' THEN 0 ELSE 1 END, id ASC
                `, [letter.team_db_id]);
            }
        }

        if (!letter || !team) return res.status(404).json({ error: 'OD letter request or associated team not found.' });

        if (letter.status === 'APPROVED') {
            return res.status(400).json({ error: 'This OD letter is already approved.' });
        }

        const verificationHash = crypto.createHmac('sha256', JWT_SECRET).update(`${letter.reference_id}:${team.team_id}:${members.length}`).digest('hex').substring(0, 16).toUpperCase();

        if (isDbMongo()) {
            await OdLetter.updateOne(
                { _id: letter._id },
                {
                    status: 'APPROVED',
                    reviewed_by: req.user.username || 'Admin',
                    reviewed_at: new Date(),
                    admin_notes: adminNotes,
                    roster_snapshot: JSON.stringify(members),
                    verification_hash: verificationHash
                }
            );
        }
        if (db) {
            try {
                await db.run(`
                    UPDATE od_letters 
                    SET status = 'APPROVED',
                        reviewed_by = ?,
                        reviewed_at = datetime('now'),
                        admin_notes = ?,
                        roster_snapshot = ?,
                        verification_hash = ?
                    WHERE id = ?
                `, [
                    req.user.username || 'Admin',
                    adminNotes,
                    JSON.stringify(members),
                    verificationHash,
                    letter.id
                ]);
            } catch (e) { }
        }

        await sendTeamNotification(team.team_id, 'On-Duty (OD) Letter Approved', 'Your official On-Duty (OD) letter has been approved and is now ready for download in Event Resources.', 'INFO');

        await logActivity(
            'OD LETTER APPROVED',
            `Admin "${req.user.username}" approved OD letter ${letter.reference_id} for Team [${team.team_id}]`
        );

        return res.json({
            success: true,
            referenceId: letter.reference_id,
            message: `OD letter ${letter.reference_id} approved successfully.`
        });
    } catch (e) {
        console.error('Approve OD Error:', e);
        return res.status(500).json({ error: 'Failed to approve OD letter request.' });
    }
});

// 7. Admin: Reject OD Letter Request
app.post('/api/admin/od-letters/:id/reject', verifyAdmin, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const id = req.params.id;
        const reason = sanitizeCleanText(req.body.reason || 'Verification criteria not met', 300);

        let letter = null;
        if (isDbMongo()) {
            letter = mongoose.Types.ObjectId.isValid(id) ? await OdLetter.findById(id).lean() : await OdLetter.findOne({ reference_id: id }).lean();
        } else if (db) {
            letter = await db.get(`SELECT * FROM od_letters WHERE id = ?`, [parseInt(id)]);
        }

        if (!letter) return res.status(404).json({ error: 'OD letter request not found.' });

        if (isDbMongo()) {
            await OdLetter.updateOne(
                { _id: letter._id },
                {
                    status: 'REJECTED',
                    reviewed_by: req.user.username || 'Admin',
                    reviewed_at: new Date(),
                    rejection_reason: reason
                }
            );
        }
        if (db) {
            try {
                await db.run(`
                    UPDATE od_letters 
                    SET status = 'REJECTED',
                        reviewed_by = ?,
                        reviewed_at = datetime('now'),
                        rejection_reason = ?
                    WHERE id = ?
                `, [req.user.username || 'Admin', reason, letter.id]);
            } catch (e) { }
        }

        await sendTeamNotification(letter.team_id, 'OD Letter Request Rejected', `Your OD letter request was rejected: ${reason}`, 'ALERT');

        await logActivity(
            'OD LETTER REJECTED',
            `Admin "${req.user.username}" rejected OD letter request #${id} for Team [${letter.team_id}]. Reason: ${reason}`
        );

        return res.json({ success: true, message: 'OD letter request rejected with recorded reason.' });
    } catch (e) {
        console.error('Reject OD Error:', e);
        return res.status(500).json({ error: 'Failed to reject OD letter request.' });
    }
});

// 8. Admin: Revoke Issued OD Letter
app.post('/api/admin/od-letters/:id/revoke', verifyAdmin, async (req, res) => {
    try {
        if (!isDbMongo() && !db) return res.status(503).json({ error: 'Database service unavailable' });
        const id = req.params.id;
        const reason = sanitizeCleanText(req.body.reason || 'Revoked by organizing committee', 300);

        let letter = null;
        if (isDbMongo()) {
            letter = mongoose.Types.ObjectId.isValid(id) ? await OdLetter.findById(id).lean() : await OdLetter.findOne({ reference_id: id }).lean();
        } else if (db) {
            letter = await db.get(`SELECT * FROM od_letters WHERE id = ?`, [parseInt(id)]);
        }

        if (!letter) return res.status(404).json({ error: 'OD letter record not found.' });

        if (isDbMongo()) {
            await OdLetter.updateOne(
                { _id: letter._id },
                {
                    status: 'REVOKED',
                    revoked_at: new Date(),
                    revocation_reason: reason
                }
            );
        }
        if (db) {
            try {
                await db.run(`
                    UPDATE od_letters 
                    SET status = 'REVOKED',
                        revoked_at = datetime('now'),
                        revocation_reason = ?
                    WHERE id = ?
                `, [reason, letter.id]);
            } catch (e) { }
        }

        await sendTeamNotification(letter.team_id, 'OD Letter Revoked', `Your issued OD letter (${letter.reference_id}) was revoked: ${reason}`, 'ALERT');

        await logActivity(
            'OD LETTER REVOKED',
            `Admin "${req.user.username}" revoked OD letter ${letter.reference_id} for Team [${letter.team_id}]. Reason: ${reason}`
        );

        return res.json({ success: true, message: `OD letter ${letter.reference_id} has been revoked.` });
    } catch (e) {
        console.error('Revoke OD Error:', e);
        return res.status(500).json({ error: 'Failed to revoke OD letter.' });
    }
});

// 9. Server-Side Logout Endpoints (Immediate Token Revocation)
app.post('/api/portal/logout', verifyTeamAuth, async (req, res) => {
    try {
        const authHeader = req.headers && req.headers['authorization'];
        const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
        if (token) {
            const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
            if (isDbMongo()) {
                try {
                    await new RevokedToken({ token_hash: tokenHash, expires_at: expiresAt }).save();
                } catch (e) { }
            }
            if (db) {
                try {
                    await db.run(`INSERT OR IGNORE INTO revoked_tokens (token_hash, expires_at) VALUES (?, datetime('now', '+24 hours'))`, [tokenHash]);
                } catch (e) { }
            }
        }
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        return res.json({ success: true, message: 'Portal session invalidated successfully.' });
    } catch (e) {
        return res.status(500).json({ error: 'Logout error.' });
    }
});

app.use((err, req, res, next) => {
    if (err) {
        console.error('[Global Error Middleware Caught]:', err);

        // Handle Multer upload errors cleanly
        if (err.name === 'MulterError' || err.code === 'LIMIT_FILE_SIZE') {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ error: 'File size limit exceeded. Payment proof cannot exceed 5MB.' });
            }
            return res.status(400).json({ error: `File upload error: ${err.message}` });
        }

        // Handle Zod validation errors cleanly
        if (err.name === 'ZodError') {
            const firstIssue = err.issues && err.issues[0] ? err.issues[0].message : 'Validation failed';
            return res.status(400).json({ error: firstIssue, details: err.issues });
        }

        // Handle CORS errors cleanly
        if (err.message && err.message.startsWith('CORS Policy Blocked:')) {
            return res.status(403).json({ error: err.message });
        }

        const status = err.status || err.statusCode || 500;
        const msg = (process.env.NODE_ENV === 'production' && status >= 500)
            ? 'An unexpected error occurred processing your request.'
            : err.message;
        return res.status(status).json({ error: msg });
    }
    next();
});

module.exports = app;
module.exports.sendEmail = sendEmail;
module.exports.getEmailHeaderHtml = getEmailHeaderHtml;
module.exports.getEmailFooterHtml = getEmailFooterHtml;
module.exports.wrapEmailHtml = wrapEmailHtml;
module.exports.generateQrWithLogo = generateQrWithLogo;
module.exports.generateODPdfInternal = generateODPdfInternal;
module.exports.sendSMS = sendSMS;