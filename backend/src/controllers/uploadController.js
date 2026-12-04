'use strict';

const fs = require('fs');
const path = require('path');
const { getPrivateUploadDir } = require('../config/env');
const { isDbMongo, getSqliteDb } = require('../config/database');
const { PaymentProofBlob, Team } = require('../models/mongooseModels');
const { getSafeStoredFilename } = require('../security/uploadSecurity');
const { COOKIE_NAMES, ROLES } = require('../../../shared/constants');
const { verifySessionToken, isTokenRevoked } = require('../security/secrets');
const { normalizeRole } = require('../security/rbac');
const { extractToken } = require('../middleware/authMiddleware');
const { findTeamById } = require('../services/dataAccess');

async function authorizeUploadViewer(req, requestedFilename) {
    // 1. Check Admin session (cookie or header)
    const adminAuth = extractToken(req, COOKIE_NAMES.ADMIN);
    if (adminAuth.token && !(await isTokenRevoked(adminAuth.token))) {
        try {
            const dec = verifySessionToken(adminAuth.token);
            const role = normalizeRole(dec && dec.role);
            if (dec && dec.username && dec.scope === 'admin' && role && role !== ROLES.ATTENDANCE_MANAGER && role !== ROLES.PARTICIPANT) {
                return { authorized: true, actor: dec.username };
            }
        } catch {
            // Fall through to participant check
        }
    }

    // 2. Check Participant Portal session — must strictly own this file!
    const portalAuth = extractToken(req, COOKIE_NAMES.PORTAL);
    if (portalAuth.token && !(await isTokenRevoked(portalAuth.token))) {
        try {
            const dec = verifySessionToken(portalAuth.token);
            if (dec && dec.type === 'team_portal' && dec.team_id) {
                const team = await findTeamById(dec.team_id);
                if (team && team.payment_proof && team.payment_proof.endsWith('/' + requestedFilename)) {
                    return { authorized: true, actor: dec.team_id };
                }
            }
        } catch {
            // Invalid portal token
        }
    }

    return { authorized: false };
}

function getMimeFromExt(filename) {
    const ext = path.extname(filename).toLowerCase();
    if (ext === '.png') return 'image/png';
    if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
    if (ext === '.webp') return 'image/webp';
    if (ext === '.pdf') return 'application/pdf';
    return 'application/octet-stream';
}

function detectMimeFromBuffer(buf, fallbackMime) {
    if (!buf || buf.length < 4) return fallbackMime;
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return 'application/pdf';
    if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return fallbackMime;
}

function getExtFromMime(mimeType) {
    if (!mimeType) return '.png';
    const lower = String(mimeType).toLowerCase();
    if (lower.includes('jpeg') || lower.includes('jpg')) return '.jpg';
    if (lower.includes('webp')) return '.webp';
    if (lower.includes('pdf')) return '.pdf';
    return '.png';
}

function parseInlineProofData(dataStr, fallbackMime = 'image/png') {
    if (!dataStr || typeof dataStr !== 'string') return null;
    const trimmed = dataStr.trim();
    if (!trimmed) return null;

    const match = /^data:([a-zA-Z0-9.+/-]+);base64,(.+)$/s.exec(trimmed);
    const declaredMime = match ? match[1].toLowerCase() : null;
    const base64Body = (match ? match[2] : trimmed).replace(/\s+/g, '');
    if (!base64Body) return null;

    const fileBuf = Buffer.from(base64Body, 'base64');
    if (!fileBuf || fileBuf.length === 0) return null;

    const mimeType = detectMimeFromBuffer(fileBuf, declaredMime || fallbackMime);
    return { fileBuf, mimeType };
}

function sendProtectedProofBuffer(res, fileBuf, mimeType, downloadName) {
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', String(fileBuf.length));
    res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
    return res.send(fileBuf);
}

async function getProtectedUpload(req, res) {
    const safeFilename = getSafeStoredFilename(req.params.filename);
    if (!safeFilename) {
        return res.status(400).json({ error: 'Invalid filename requested.' });
    }

    const authz = await authorizeUploadViewer(req, safeFilename);
    if (!authz.authorized) {
        return res.status(401).json({ error: 'Unauthorized: Valid administrator or owning team authentication required.' });
    }

    let fileBuf = null;
    let mimeType = getMimeFromExt(safeFilename);

    const diskPath = path.join(getPrivateUploadDir(), safeFilename);
    if (fs.existsSync(diskPath)) {
        fileBuf = fs.readFileSync(diskPath);
    } else if (isDbMongo()) {
        const doc = await PaymentProofBlob.findOne({ filename: safeFilename }).lean();
        if (doc && doc.data_base64) {
            fileBuf = Buffer.from(doc.data_base64, 'base64');
            mimeType = doc.mime_type || mimeType;
        } else {
            const escaped = safeFilename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const teamDoc = await Team.findOne({
                $or: [
                    { payment_proof: `/uploads/${safeFilename}` },
                    { payment_proof: safeFilename },
                    { payment_proof: { $regex: new RegExp(`/${escaped}$`) } }
                ],
                payment_proof_data: { $exists: true, $nin: [null, ''] }
            }).lean();
            if (teamDoc && teamDoc.payment_proof_data) {
                const parsed = parseInlineProofData(teamDoc.payment_proof_data, mimeType);
                if (parsed) {
                    fileBuf = parsed.fileBuf;
                    mimeType = parsed.mimeType;
                }
            }
        }
    } else {
        const db = getSqliteDb();
        if (db) {
            const row = await db.get('SELECT mime_type, data_base64 FROM payment_proof_blobs WHERE filename = ?', [safeFilename]);
            if (row && row.data_base64) {
                fileBuf = Buffer.from(row.data_base64, 'base64');
                mimeType = row.mime_type || mimeType;
            } else {
                const teamRow = await db.get(
                    "SELECT payment_proof_data FROM teams WHERE (payment_proof = ? OR payment_proof = ?) AND payment_proof_data IS NOT NULL AND payment_proof_data != ''",
                    [`/uploads/${safeFilename}`, safeFilename]
                );
                if (teamRow && teamRow.payment_proof_data) {
                    const parsed = parseInlineProofData(teamRow.payment_proof_data, mimeType);
                    if (parsed) {
                        fileBuf = parsed.fileBuf;
                        mimeType = parsed.mimeType;
                    }
                }
            }
        }
    }

    if (!fileBuf) {
        return res.status(404).json({ error: 'Payment proof file not found.' });
    }

    return sendProtectedProofBuffer(res, fileBuf, mimeType, safeFilename);
}

async function getAdminTeamPaymentProof(req, res) {
    const teamId = String(req.params.teamId || '').trim();
    if (!teamId) {
        return res.status(400).json({ error: 'Invalid team ID requested.' });
    }

    let team = null;
    if (isDbMongo()) {
        team = await Team.findOne({ team_id: teamId }).lean();
    } else {
        const db = getSqliteDb();
        if (db) {
            team = await db.get('SELECT team_id, payment_proof, payment_proof_data FROM teams WHERE team_id = ?', [teamId]);
        }
    }

    if (!team) {
        return res.status(404).json({ error: 'Team not found.' });
    }

    const rawProof = String(team.payment_proof || '');
    const safeFilename = rawProof && rawProof.includes('/')
        ? getSafeStoredFilename(path.basename(rawProof))
        : getSafeStoredFilename(rawProof);

    let fileBuf = null;
    let mimeType = safeFilename ? getMimeFromExt(safeFilename) : 'image/png';

    if (team.payment_proof_data) {
        const parsed = parseInlineProofData(team.payment_proof_data, mimeType);
        if (parsed) {
            fileBuf = parsed.fileBuf;
            mimeType = parsed.mimeType;
        }
    }

    if (!fileBuf) {
        if (isDbMongo()) {
            const orQuery = [{ team_id: team.team_id }];
            if (safeFilename) orQuery.push({ filename: safeFilename });
            const doc = await PaymentProofBlob.findOne({ $or: orQuery }).lean();
            if (doc && doc.data_base64) {
                fileBuf = Buffer.from(doc.data_base64, 'base64');
                mimeType = doc.mime_type || detectMimeFromBuffer(fileBuf, mimeType);
            }
        } else {
            const db = getSqliteDb();
            if (db) {
                const row = safeFilename
                    ? await db.get('SELECT mime_type, data_base64 FROM payment_proof_blobs WHERE team_id = ? OR filename = ?', [team.team_id, safeFilename])
                    : await db.get('SELECT mime_type, data_base64 FROM payment_proof_blobs WHERE team_id = ?', [team.team_id]);
                if (row && row.data_base64) {
                    fileBuf = Buffer.from(row.data_base64, 'base64');
                    mimeType = row.mime_type || detectMimeFromBuffer(fileBuf, mimeType);
                }
            }
        }
    }

    if (!fileBuf && safeFilename) {
        const diskPath = path.join(getPrivateUploadDir(), safeFilename);
        if (fs.existsSync(diskPath)) {
            fileBuf = fs.readFileSync(diskPath);
            mimeType = detectMimeFromBuffer(fileBuf, mimeType);
        }
    }

    if (!fileBuf) {
        return res.status(404).json({ error: 'Payment proof file not found for this team.' });
    }

    const safeTeamName = team.team_id.replace(/[^a-zA-Z0-9_-]/g, '');
    return sendProtectedProofBuffer(res, fileBuf, mimeType, `${safeTeamName}-proof${getExtFromMime(mimeType)}`);
}

module.exports = {
    getProtectedUpload,
    getAdminTeamPaymentProof
};
