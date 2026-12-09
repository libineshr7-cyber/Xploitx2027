'use strict';

const crypto = require('crypto');
const QRCode = require('qrcode');
const { isEmailConfigured, isSmsConfigured } = require('../config/env');
const { isDbMongo, getSqliteDb } = require('../config/database');
const { verifyCaptchaChallenge } = require('../security/captcha');
const { validateVerifiedPaymentProof, storeVerifiedPaymentProof } = require('../security/uploadSecurity');
const { escapeHtml } = require('../security/sanitize');
const {
    verifyEmailVerificationToken,
    verifyPhoneVerificationToken,
    isEmailVerifiedPersistently,
    clearVerifiedEmailRecord
} = require('../services/otpService');
const { sendEmail, getEmailHeaderHtml, getEmailFooterHtml, wrapEmailHtml } = require('../services/emailService');
const {
    findTeamByName,
    findTeamByUTR,
    findRegistrationByEmail,
    findRegistrationByPhone,
    getDraft,
    saveDraft,
    deleteDraft,
    findTeamById,
    models
} = require('../services/dataAccess');
const { registrationPayloadSchema, internationalInterestSchema, validateUtrFormat } = require('../validators/schemas');
const { getNextTeamId } = require('../utils/idGenerator');
const { logActivity, sendTeamNotification } = require('../utils/logger');
const { extractClientIp } = require('../middleware/rateLimiters');
const { EVENT_INFO, NATIONAL_PACKAGE_PRICING, PAYMENT_STATUS, TEAM_LIMITS } = require('../../../shared/constants');
const { isValidPhone, normalizePhoneDigits, calculateExpectedFee } = require('../../../shared/validators');

if (!global.__xploitxRegIdempotency) {
    global.__xploitxRegIdempotency = new Map();
}

function getPricingConfig(req, res) {
    return res.json({
        success: true,
        currency: 'INR',
        perParticipantFee: 150,
        pricingTiers: NATIONAL_PACKAGE_PRICING,
        minTeamSize: TEAM_LIMITS.MIN_MEMBERS,
        maxTeamSize: TEAM_LIMITS.MAX_MEMBERS,
        termsVersion: EVENT_INFO.TERMS_VERSION,
        capabilities: {
            emailOtpEnabled: isEmailConfigured(),
            phoneOtpEnabled: isSmsConfigured(),
            captchaRequired: true,
            internationalRegistrationEnabled: process.env.ENABLE_INTERNATIONAL_REGISTRATION === 'true'
        }
    });
}

function getRegistrationTerms(req, res) {
    return res.json({
        success: true,
        termsVersion: EVENT_INFO.TERMS_VERSION,
        policyVersion: EVENT_INFO.TECH_POLICY_VERSION,
        title: 'XPLOITX 2027 – National Track Terms & Conditions',
        eventName: EVENT_INFO.NAME,
        dates: EVENT_INFO.DATES_DISPLAY,
        venue: 'Prathyusha Engineering College, Chennai',
        feePerParticipantInr: 150,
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
                content: 'Every registered team member must report physically to Prathyusha Engineering College, Chennai, on 10 February 2027 by 08:00 AM IST, carrying a valid institutional identity card. Physical on-campus entry check-in is mandatory. Official Anna University / Prathyusha Engineering College On-Duty (OD) letters are issued exclusively to participants who complete physical attendance check-in. Participants must follow the prescribed campus entry and verification procedures.'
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
        ],
        requirements: [
            'Each participant must provide accurate institutional and contact details.',
            'Every National Offline participant must individually acknowledge bringing a personal laptop and arranged internet backup.',
            'Payments via UPI are manually verified by organizers; uploading a screenshot is a payment claim subject to admin approval.',
            'Squad sizes are limited to 1 to 4 members (1 Team Leader + up to 3 Members).'
        ]
    });
}

async function generateQrEndpoint(req, res) {
    const rawText = String((req.query && (req.query.data || req.query.text)) || 'XPLOITX 2027').trim();
    if (!rawText || rawText.length > 500) {
        return res.status(400).json({ error: 'QR payload must be between 1 and 500 characters.' });
    }
    try {
        const buf = await QRCode.toBuffer(rawText, {
            errorCorrectionLevel: 'M',
            type: 'png',
            margin: 2,
            width: 360
        });
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'private, max-age=1800');
        return res.send(buf);
    } catch {
        return res.status(500).json({ error: 'Failed to generate QR code.' });
    }
}

async function saveDraftHandler(req, res) {
    if (!isDbMongo() && !getSqliteDb()) return res.status(503).json({ error: 'Database unavailable.' });
    const body = req.body || {};
    const draftToken = (body.draftToken && String(body.draftToken).trim()) || crypto.randomUUID();
    const formData = body.formData && typeof body.formData === 'object' ? body.formData : body;

    const saved = await saveDraft({
        draftToken,
        track: body.track || body.participationType || 'offline',
        step: Number(body.step || 1),
        formData
    });
    return res.json({ success: true, ...saved });
}

async function getDraftHandler(req, res) {
    if (!isDbMongo() && !getSqliteDb()) return res.status(503).json({ error: 'Database unavailable.' });
    const draft = await getDraft(req.params.token);
    if (!draft) return res.status(404).json({ error: 'Registration draft not found.' });
    if (draft.expired) return res.status(410).json({ error: 'Registration draft expired.' });
    return res.json({ success: true, ...draft });
}

async function deleteDraftHandler(req, res) {
    if (!isDbMongo() && !getSqliteDb()) return res.status(503).json({ error: 'Database unavailable.' });
    await deleteDraft(req.params.token);
    return res.json({ success: true, message: 'Draft cleared.' });
}

async function registerInternationalInterest(req, res) {
    if (!isDbMongo() && !getSqliteDb()) return res.status(503).json({ error: 'Database unavailable.' });

    const parsed = internationalInterestSchema.safeParse(req.body || {});
    if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { name, email, country, organization, roleType } = parsed.data;

    if (isDbMongo()) {
        const existing = await models.InternationalInterest.findOne({ email }).lean();
        if (existing) {
            return res.status(409).json({ error: 'This email is already registered on the International Interest waitlist.' });
        }
        await models.InternationalInterest.create({
            name,
            email,
            country,
            organization,
            role_type: roleType,
            created_at: new Date()
        });
    } else {
        const db = getSqliteDb();
        const existing = await db.get('SELECT id FROM international_interests WHERE LOWER(email) = LOWER(?)', [email]);
        if (existing) {
            return res.status(409).json({ error: 'This email is already registered on the International Interest waitlist.' });
        }
        await db.run(
            `INSERT INTO international_interests (name, email, country, organization, role_type)
             VALUES (?, ?, ?, ?, ?)`,
            [name, email, country, organization, roleType]
        );
    }

    await logActivity('INTERNATIONAL INTEREST', `Waitlist registration by "${name}" (${country})`, { ip: extractClientIp(req) });
    return res.status(201).json({
        success: true,
        message: 'Interest registered! We will notify you when International Online registration opens.'
    });
}

async function registerInternationalHandler(req, res) {
    if (process.env.ENABLE_INTERNATIONAL_REGISTRATION !== 'true') {
        return res.status(503).json({
            error: 'International Online Registration and payments are currently Opening Soon. Please join the early-access waitlist to be notified when registration opens.'
        });
    }
    if (!isDbMongo() && !getSqliteDb()) return res.status(503).json({ error: 'Database unavailable.' });

    const body = req.body || {};
    const teamName = String(body.teamName || '').trim().slice(0, 60);
    const leaderName = String(body.leaderName || '').trim().slice(0, 80);
    const country = String(body.country || '').trim().slice(0, 60);
    const email = String(body.email || '').trim().toLowerCase();
    const institution = String(body.institution || 'International Online Squad').trim().slice(0, 120);
    const discord = String(body.discord || 'International Online').trim().slice(0, 80);
    const paymentReference = String(body.paymentReference || '').trim().slice(0, 60);
    const teamSize = Math.min(Math.max(parseInt(body.teamSize, 10) || 1, 1), 4);
    const captchaToken = String(body.captchaToken || '').trim();
    const captchaAnswer = String(body.captchaAnswer || '').trim();

    if (!teamName || teamName.length < 2 || !leaderName || !country || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Please provide valid Team Name, Leader Name, Country, and Email.' });
    }
    if (!verifyCaptchaChallenge || !(await verifyCaptchaChallenge(captchaToken, captchaAnswer, { consume: true }))) {
        return res.status(400).json({ error: 'Anti-bot verification failed. Please refresh and solve the security question.' });
    }
    if (country.toLowerCase() === 'india') {
        return res.status(400).json({ error: 'Indian student squads must register through the National Offline Track.' });
    }
    if (await findTeamByName(teamName)) {
        return res.status(409).json({ error: 'Team Name is already taken. Please choose another name.' });
    }
    if (await findRegistrationByEmail(email)) {
        return res.status(409).json({ error: 'This email address is already registered with an existing team.' });
    }
    if (paymentReference && !/^INTL_PENDING/i.test(paymentReference) && paymentReference !== 'NOT_PROVIDED') {
        if (await findTeamByUTR(paymentReference)) {
            return res.status(409).json({ error: 'This payment reference ID has already been submitted.' });
        }
    }

    let proofDataUrl = '';
    const decoded = decodeBase64ProofIfProvided(body);
    if (decoded) {
        const verified = await validateVerifiedPaymentProof({
            buffer: decoded.buffer,
            originalname: `intl-proof.${decoded.ext}`,
            mimetype: decoded.mime
        });
        proofDataUrl = `data:${verified.mime};base64,${decoded.buffer.toString('base64')}`;
    }

    const feeUsd = teamSize * 5;
    const teamId = await getNextTeamId();
    const txRecord = paymentReference || `INTL_${teamId}`;
    const regStatus = paymentReference ? PAYMENT_STATUS.PENDING_VERIFICATION : 'REGISTERED_PENDING_CHECKOUT';
    const eventLabel = `XPLOITX 2027 International Online (${teamSize} Members - $${feeUsd} USD)`;
    const eventDay = '10 & 11 FEBRUARY 2027';

    if (isDbMongo()) {
        const createdTeam = await models.Team.create({
            team_id: teamId,
            name: teamName,
            name_lower: teamName.toLowerCase(),
            team_name: teamName,
            email,
            email_lower: email,
            event: eventLabel,
            participation_type: 'online',
            day: eventDay,
            transaction_id: txRecord,
            payment_proof: proofDataUrl ? 'INLINE_BASE64' : 'NOT_PROVIDED',
            payment_proof_data: proofDataUrl,
            payment_status: regStatus,
            payment_verified: 0,
            verified: 0,
            total_fee: feeUsd,
            team_size: teamSize,
            terms_accepted: true,
            terms_version: 'v2027.1',
            terms_accepted_at: new Date(),
            terms_accepted_ip: extractClientIp(req),
            email_verified: false,
            phone_verified: false
        });
        await models.Member.create({
            team_id: teamId,
            team_db_id: createdTeam._id,
            name: leaderName,
            email,
            phone: '',
            college: institution,
            department: discord,
            year: 'International',
            country,
            role: 'LEADER'
        });
    } else {
        const db = getSqliteDb();
        await db.run('BEGIN TRANSACTION');
        try {
            const ins = await db.run(
                `INSERT INTO teams (
                    team_id, name, email, event, transaction_id, payment_proof, payment_verified,
                    amount_inr, day, participation_type, terms_version, terms_accepted_at
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'online', 'v2027.1', ?)`,
                [
                    teamId, teamName, email, eventLabel,
                    txRecord, proofDataUrl ? 'INLINE_BASE64' : null, regStatus,
                    feeUsd, eventDay, new Date().toISOString()
                ]
            );
            await db.run(
                `INSERT INTO members (team_db_id, name, email, phone, college, department, year, country, role)
                 VALUES (?, ?, ?, '', ?, ?, 'International', ?, 'LEADER')`,
                [ins.lastID, leaderName, email, institution, discord, country]
            );
            await db.run('COMMIT');
        } catch (err) {
            await db.run('ROLLBACK').catch(() => {});
            throw err;
        }
    }

    let emailDispatched = false;
    if (isEmailConfigured()) {
        try {
            await sendEmail({
                to: email,
                subject: `XPLOITX 2027 International Registration Received — ${teamId}`,
                html: wrapEmailHtml(
                    `<h2 style="margin:0 0 12px;color:#0f172a;">International Squad Registered</h2>
                     <p>Team <strong>${escapeHtml(teamName)}</strong> (${escapeHtml(teamId)}) from <strong>${escapeHtml(country)}</strong> has been recorded for ${teamSize} member(s) ($${feeUsd} USD).</p>
                     <p>Status: <strong>${escapeHtml(regStatus)}</strong></p>`
                )
            });
            emailDispatched = true;
        } catch {}
    }

    await logActivity('INTERNATIONAL REGISTRATION', `Team ${teamId} ("${teamName}", ${country}) registered for $${feeUsd} USD`, { ip: extractClientIp(req) });
    return res.status(201).json({
        success: true,
        teamId,
        teamName,
        country,
        teamSize,
        feeUsd,
        status: regStatus,
        emailDispatched
    });
}

function decodeBase64ProofIfProvided(body) {
    const rawData =
        body.paymentProofData ||
        body.payment_proof_data ||
        (typeof body.paymentProof === 'string' && body.paymentProof.startsWith('data:') ? body.paymentProof : null);
    if (!rawData || typeof rawData !== 'string') return null;

    const match = rawData.match(/^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) {
        const err = new Error('Invalid base64 payment proof payload.');
        err.statusCode = 400;
        throw err;
    }
    const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const buf = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
    return { buffer: buf, mimetype: mime };
}

function normalizeSquadMembersWithSameAsLeader(rawMembers, parsedMembers, isNationalOffline) {
    const leader = rawMembers[0];
    const defaultCountry = isNationalOffline ? 'India' : (leader.country || 'International');
    const normalized = [];

    for (let idx = 0; idx < rawMembers.length; idx++) {
        const m = rawMembers[idx];
        const rawOriginal = Array.isArray(parsedMembers) ? parsedMembers[idx] : {};

        if (rawOriginal && (
            rawOriginal.techAckTimestamp !== undefined ||
            rawOriginal.tech_ack_timestamp !== undefined ||
            rawOriginal.acceptedAt !== undefined ||
            rawOriginal.policyVersion !== undefined ||
            rawOriginal.techPolicyVersion !== undefined ||
            rawOriginal.laptop_ack !== undefined ||
            rawOriginal.internet_ack !== undefined
        )) {
            const err = new Error('Client-supplied technical acknowledgement metadata is prohibited; server timestamps apply.');
            err.statusCode = 400;
            throw err;
        }

        const useLeaderCollege = idx > 0 && Boolean(m.sameAsLeader);
        const college = useLeaderCollege ? leader.college : m.college;
        const district = useLeaderCollege ? leader.district : (m.district || leader.district || 'Chennai');
        const state = useLeaderCollege ? (leader.state || 'Tamil Nadu') : (m.state || leader.state || 'Tamil Nadu');
        const country = useLeaderCollege ? (leader.country || defaultCountry) : (m.country || defaultCountry);

        if (!college || college.trim().length < 2) {
            const label = idx === 0 ? 'Team Leader' : `Squad Member ${idx + 1}`;
            const err = new Error(`Institution / College name is required for ${label}.`);
            err.statusCode = 400;
            throw err;
        }
        if (!district || district.trim().length < 2) {
            const label = idx === 0 ? 'Team Leader' : `Squad Member ${idx + 1}`;
            const err = new Error(`District / City is required for ${label}.`);
            err.statusCode = 400;
            throw err;
        }
        if (!isValidPhone(m.phone, country)) {
            const label = idx === 0 ? 'Team Leader' : `Squad Member ${idx + 1}`;
            const err = new Error(`Valid mobile phone number is required for ${label}.`);
            err.statusCode = 400;
            throw err;
        }

        if (isNationalOffline) {
            if (m.laptopAck !== true || m.internetAck !== true) {
                const label = idx === 0 ? 'Team Leader' : `Squad Member ${idx + 1} (${m.name})`;
                const err = new Error(`Both Personal Laptop and Internet Connectivity declarations are mandatory for ${label}.`);
                err.statusCode = 400;
                throw err;
            }
        }

        const normalizedPhone = normalizePhoneDigits(m.phone, { stripCountryCode91: true });
        const normalizedWhatsapp = m.whatsapp
            ? normalizePhoneDigits(m.whatsapp, { stripCountryCode91: true })
            : normalizedPhone;

        normalized.push({
            name: m.name,
            age: m.age || 20,
            email: m.email.toLowerCase(),
            phone: normalizedPhone,
            whatsapp: normalizedWhatsapp,
            college,
            district,
            state,
            department: m.department || 'Cyber Security',
            year: m.year || '3rd Year',
            register_no: m.registerNo || m.register_no || '',
            country,
            role: idx === 0 ? 'LEADER' : 'MEMBER',
            laptop_ack: Boolean(m.laptopAck),
            internet_ack: Boolean(m.internetAck)
        });
    }

    return normalized;
}

async function registerWithPayment(req, res) {
    if (!isDbMongo() && !getSqliteDb()) {
        return res.status(503).json({ error: 'Database service unavailable.' });
    }

    const body = req.body || {};
    const rawParticipation = String(body.participationType || '').trim().toLowerCase();
    const rawEvent = String(body.event || '').trim().toLowerCase();
    if ((rawParticipation === 'online' || rawEvent.includes('international')) && process.env.ENABLE_INTERNATIONAL_REGISTRATION !== 'true') {
        return res.status(503).json({
            error: 'International Online Registration is currently closed (Opening Soon) while payment gateway configuration is finalized.'
        });
    }

    let parsedMembers;
    try {
        parsedMembers = typeof body.members === 'string' ? JSON.parse(body.members) : body.members;
    } catch {
        return res.status(400).json({ error: 'Invalid members array payload.' });
    }

    const idempotencyKey = String(body.idempotencyKey || req.headers['x-idempotency-key'] || '').trim();
    if (idempotencyKey && global.__xploitxRegIdempotency.has(idempotencyKey)) {
        const cached = global.__xploitxRegIdempotency.get(idempotencyKey);
        return res.status(cached.statusCode).json(cached.body);
    }

    const validation = registrationPayloadSchema.safeParse({
        teamName: body.teamName,
        email: body.email,
        event: body.event,
        participationType: body.participationType,
        day: body.day,
        utrNumber: body.utrNumber || body.transactionId,
        captchaToken: body.captchaToken,
        captchaAnswer: body.captchaAnswer,
        emailVerificationToken: body.emailVerificationToken || req.headers['x-email-verification-token'],
        phoneVerificationToken: body.phoneVerificationToken || req.headers['x-phone-verification-token'],
        draftToken: body.draftToken,
        idempotencyKey,
        members: parsedMembers
    });

    if (!validation.success) {
        return res.status(400).json({ error: validation.error.issues[0].message });
    }

    const validData = validation.data;
    const isIntlPayload =
        String(validData.participationType || '').toLowerCase() === 'online' ||
        String(validData.event || '').toLowerCase().includes('international');
    if (isIntlPayload && process.env.ENABLE_INTERNATIONAL_REGISTRATION !== 'true') {
        return res.status(503).json({
            error: 'International Online Registration is currently closed (Opening Soon) while payment gateway configuration is finalized.'
        });
    }
    const isNationalOffline = validData.participationType !== 'online' &&
        !String(validData.event || '').toLowerCase().includes('international');

    // 1. Verify single-use CAPTCHA (mandatory)
    const captchaOk = await verifyCaptchaChallenge(validData.captchaToken, validData.captchaAnswer, { consume: true });
    if (!captchaOk) {
        return res.status(400).json({ error: 'Security verification (CAPTCHA) failed or already used. Please refresh and solve again.' });
    }

    // 2. Verify Leader Email OTP token OR persistent verified-email DB record
    const leaderEmail = (validData.email || validData.members[0].email).toLowerCase();
    const isEmailVerified = verifyEmailVerificationToken(validData.emailVerificationToken, leaderEmail) ||
        await isEmailVerifiedPersistently(leaderEmail);
    if (!isEmailVerified) {
        return res.status(403).json({ error: 'Email verification expired or missing. Please verify Leader email via OTP first.' });
    }

    // 3. Verify Phone OTP token when real SMS provider is active
    if (isSmsConfigured()) {
        const leaderPhone = validData.members[0].phone;
        if (!verifyPhoneVerificationToken(validData.phoneVerificationToken, leaderPhone)) {
            return res.status(403).json({ error: 'Mobile verification OTP expired or missing. Please verify Leader mobile number first.' });
        }
    }

    if (body.leaderAcceptedForAll !== undefined) {
        return res.status(400).json({ error: 'Team leader cannot sign technical declarations on behalf of other squad members.' });
    }

    // 4. Normalize Same-as-Leader and validate individual members
    let normalizedMembers;
    try {
        normalizedMembers = normalizeSquadMembersWithSameAsLeader(validData.members, parsedMembers, isNationalOffline);
    } catch (normErr) {
        return res.status(normErr.statusCode || 400).json({ error: normErr.message });
    }

    const leader = normalizedMembers[0];
    const expectedFee = calculateExpectedFee(normalizedMembers.length, isNationalOffline ? 'offline' : 'online');
    if (expectedFee === null) {
        return res.status(400).json({ error: 'Invalid squad size. Team must contain 1 to 4 members.' });
    }

    // 5. Squad internal & global duplicate checks
    const squadEmails = new Set();
    const squadPhones = new Set();
    for (const m of normalizedMembers) {
        if (squadEmails.has(m.email)) {
            return res.status(400).json({ error: `Duplicate email "${m.email}" detected within your squad.` });
        }
        squadEmails.add(m.email);

        if (squadPhones.has(m.phone)) {
            return res.status(400).json({ error: `Duplicate phone number detected within your squad.` });
        }
        squadPhones.add(m.phone);
    }

    if (await findTeamByName(validData.teamName)) {
        return res.status(409).json({ error: 'This Team Name is already registered.' });
    }

    for (const emailAddr of squadEmails) {
        if (await findRegistrationByEmail(emailAddr)) {
            return res.status(409).json({ error: `Email "${emailAddr}" is already registered with a team.` });
        }
    }

    for (const phoneNum of squadPhones) {
        if (await findRegistrationByPhone(phoneNum)) {
            return res.status(409).json({ error: `Phone number "${phoneNum}" is already associated with a registered squad.` });
        }
    }

    // 6. Payment & UTR validation
    const utr = validData.utrNumber;
    if (isNationalOffline) {
        if (!validateUtrFormat(utr, true)) {
            return res.status(400).json({ error: 'Valid UPI UTR / Transaction ID (minimum 6 alphanumeric characters) is required.' });
        }
        if (await findTeamByUTR(utr)) {
            return res.status(409).json({ error: 'This UTR / Transaction ID has already been submitted by another team.' });
        }
    }

    const proofSource = req.file
        ? { buffer: req.file.buffer, mimetype: req.file.mimetype }
        : decodeBase64ProofIfProvided(body);

    if (isNationalOffline && !proofSource) {
        return res.status(400).json({ error: 'Payment receipt screenshot (PNG/JPG/WebP/PDF) is mandatory for National Offline registration.' });
    }

    if (proofSource) {
        validateVerifiedPaymentProof({
            buffer: proofSource.buffer,
            declaredMime: proofSource.mimetype
        });
    }

    const teamId = await getNextTeamId();
    let storedProof = null;
    if (proofSource) {
        storedProof = await storeVerifiedPaymentProof({
            buffer: proofSource.buffer,
            teamId,
            declaredMime: proofSource.mimetype
        });
    }

    const serverNow = new Date();
    const ackIso = serverNow.toISOString();
    const termsVersion = EVENT_INFO.TERMS_VERSION;

    let createdTeamDbId = null;
    if (isDbMongo()) {
        try {
            const teamDoc = await models.Team.create({
                team_id: teamId,
                name: validData.teamName,
                name_lower: validData.teamName.toLowerCase(),
                email: leader.email,
                email_lower: leader.email,
                event: validData.event,
                participation_type: isNationalOffline ? 'offline' : 'online',
                day: validData.day,
                transaction_id: utr || '',
                payment_proof: storedProof ? storedProof.publicUrlPath : null,
                payment_proof_data: null,
                payment_verified: PAYMENT_STATUS.PENDING,
                amount_inr: expectedFee,
                terms_version: termsVersion,
                terms_accepted_at: serverNow,
                created_at: serverNow
            });
            createdTeamDbId = String(teamDoc._id);

            for (const m of normalizedMembers) {
                const memDoc = await models.Member.create({
                    team_id: teamId,
                    ...m,
                    tech_ack_timestamp: isNationalOffline ? serverNow : null,
                    tech_ack_policy_version: isNationalOffline ? EVENT_INFO.TECH_POLICY_VERSION : null
                });
                if (isNationalOffline) {
                    await models.TechnicalAcknowledgement.create({
                        participant_id: String(memDoc._id),
                        team_id: teamId,
                        member_email: m.email,
                        member_role: m.role,
                        laptop_acknowledged: true,
                        internet_acknowledged: true,
                        accepted_at: serverNow,
                        policy_version: EVENT_INFO.TECH_POLICY_VERSION
                    });
                }
            }

            await models.Attendance.create({
                team_id: teamId,
                team_name: validData.teamName,
                team_leader_name: leader.name,
                team_leader_phone: leader.phone,
                status: 'ABSENT'
            });
        } catch (mongoErr) {
            // Compensating rollback to ensure atomic team creation
            await models.Member.deleteMany({ team_id: teamId }).catch(() => {});
            await models.TechnicalAcknowledgement.deleteMany({ team_id: teamId }).catch(() => {});
            await models.Attendance.deleteOne({ team_id: teamId }).catch(() => {});
            await models.Team.deleteOne({ team_id: teamId }).catch(() => {});
            throw mongoErr;
        }
    } else {
        const db = getSqliteDb();
        await db.run('BEGIN IMMEDIATE TRANSACTION');
        try {
            const teamInsert = await db.run(
                `INSERT INTO teams (
                    team_id, name, email, event, transaction_id, payment_proof, payment_verified,
                    amount_inr, day, participation_type, terms_version, terms_accepted_at
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    teamId, validData.teamName, leader.email, validData.event, utr || '',
                    storedProof ? storedProof.publicUrlPath : null, PAYMENT_STATUS.PENDING,
                    expectedFee, validData.day, isNationalOffline ? 'offline' : 'online',
                    termsVersion, ackIso
                ]
            );
            createdTeamDbId = String(teamInsert.lastID);

            for (const m of normalizedMembers) {
                const memRes = await db.run(
                    `INSERT INTO members (
                        team_db_id, name, age, email, phone, whatsapp, college, district, state,
                        department, year, register_no, country, role, laptop_ack, internet_ack,
                        tech_ack_timestamp, tech_ack_policy_version
                     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        teamInsert.lastID, m.name, m.age, m.email, m.phone, m.whatsapp,
                        m.college, m.district, m.state, m.department, m.year, m.register_no,
                        m.country, m.role, m.laptop_ack ? 1 : 0, m.internet_ack ? 1 : 0,
                        isNationalOffline ? ackIso : null,
                        isNationalOffline ? EVENT_INFO.TECH_POLICY_VERSION : null
                    ]
                );
                if (isNationalOffline) {
                    await db.run(
                        `INSERT INTO technical_acknowledgements (
                            participant_id, team_id, member_email, member_role,
                            laptop_acknowledged, internet_acknowledged, accepted_at, policy_version
                         ) VALUES (?, ?, ?, ?, 1, 1, ?, ?)`,
                        [memRes.lastID, teamId, m.email, m.role, ackIso, EVENT_INFO.TECH_POLICY_VERSION]
                    );
                }
            }

            await db.run(
                `INSERT INTO attendance (team_id, team_name, team_leader_name, team_leader_phone, status)
                 VALUES (?, ?, ?, ?, 'ABSENT')`,
                [teamId, validData.teamName, leader.name, leader.phone]
            );
            await db.run('COMMIT');
        } catch (sqlErr) {
            await db.run('ROLLBACK').catch(() => {});
            throw sqlErr;
        }
    }

    if (validData.draftToken) {
        await deleteDraft(validData.draftToken).catch(() => {});
    }
    await clearVerifiedEmailRecord(leaderEmail).catch(() => {});

    await sendTeamNotification(
        teamId,
        'Registration Received',
        `Squad "${validData.teamName}" (${teamId}) registration was received with UTR "${utr}". Your payment screenshot is queued for manual administrator verification.`,
        'INFO'
    );

    await logActivity(
        'TEAM REGISTERED',
        `Team [${teamId}] "${validData.teamName}" registered (${normalizedMembers.length} member(s), ₹${expectedFee}, pending payment verification)`,
        { actor: leader.email, actorRole: 'participant', ip: extractClientIp(req) }
    );

    // Best-effort confirmation email (do not fail database-backed registration if SMTP fails, report status honestly)
    let emailDelivered = false;
    if (isEmailConfigured()) {
        const safeTeam = escapeHtml(validData.teamName);
        const safeUtr = escapeHtml(utr || 'N/A');
        const mailHtml = wrapEmailHtml(`
            ${getEmailHeaderHtml('REGISTRATION SUBMITTED')}
            <div style="background:#0f172a; border:1px solid #1e293b; border-radius:10px; padding:24px; color:#e2e8f0;">
                <h2 style="color:#00ff66; margin-top:0;">Registration Received (Pending Payment Verification)</h2>
                <p>Dear <strong>${escapeHtml(leader.name)}</strong>,</p>
                <p>Your registration for <strong>XPLOITX 2027</strong> has been saved in our registry.</p>
                <div style="background:#020617; border:1px solid #334155; border-radius:8px; padding:16px; margin:16px 0;">
                    <p style="margin:4px 0;"><strong>Team ID:</strong> <span style="color:#00ff66; font-family:monospace;">${teamId}</span></p>
                    <p style="margin:4px 0;"><strong>Team Name:</strong> ${safeTeam}</p>
                    <p style="margin:4px 0;"><strong>Squad Size:</strong> ${normalizedMembers.length}</p>
                    <p style="margin:4px 0;"><strong>Fee Expected:</strong> INR ${expectedFee}</p>
                    <p style="margin:4px 0;"><strong>Submitted UTR:</strong> ${safeUtr}</p>
                    <p style="margin:4px 0;"><strong>Status:</strong> PENDING MANUAL PAYMENT VERIFICATION</p>
                </div>
                <p style="font-size:13px; color:#94a3b8;">Once an administrator verifies your payment proof, you will receive your final confirmation and can access Team Portal services using your Team ID and OTP.</p>
            </div>
            ${getEmailFooterHtml(true)}
        `, `XPLOITX 2027 - Registration Received (${teamId})`);

        const emailRes = await sendEmail({
            to: leader.email,
            subject: `XPLOITX 2027 - Registration Submitted [${teamId}]`,
            text: `Team ${validData.teamName} (${teamId}) registered cleanly. Fee: INR ${expectedFee}. Status: Pending administrator payment verification.`,
            html: mailHtml
        }).catch(() => ({ success: false }));
        emailDelivered = Boolean(emailRes && emailRes.success);
    }

    const responseBody = {
        success: true,
        teamId,
        teamDbId: createdTeamDbId,
        teamName: validData.teamName,
        memberCount: normalizedMembers.length,
        amountInr: expectedFee,
        status: 'PENDING_PAYMENT_VERIFICATION',
        paymentVerified: false,
        emailDelivered,
        message: 'Registration saved successfully! Your payment proof is now pending administrator verification.'
    };

    if (idempotencyKey) {
        global.__xploitxRegIdempotency.set(idempotencyKey, { statusCode: 201, body: responseBody });
    }

    return res.status(201).json(responseBody);
}

async function uploadTeamPaymentProof(req, res) {
    if (!isDbMongo() && !getSqliteDb()) return res.status(503).json({ error: 'Database unavailable.' });
    const teamId = req.teamUser.team_id;
    const team = await findTeamById(teamId);
    if (!team) return res.status(404).json({ error: 'Team not found.' });

    if (team.payment_verified === PAYMENT_STATUS.VERIFIED) {
        return res.status(400).json({ error: 'Payment is already verified; new proof upload is locked.' });
    }

    const proofSource = req.file
        ? { buffer: req.file.buffer, mimetype: req.file.mimetype }
        : decodeBase64ProofIfProvided(req.body || {});
    if (!proofSource) {
        return res.status(400).json({ error: 'Payment proof file is required.' });
    }

    const utr = req.body && (req.body.utrNumber || req.body.transactionId)
        ? String(req.body.utrNumber || req.body.transactionId).trim()
        : team.transaction_id;

    if (!validateUtrFormat(utr, true)) {
        return res.status(400).json({ error: 'Valid UTR / Transaction ID is required.' });
    }

    const existingUtr = await findTeamByUTR(utr);
    if (existingUtr && existingUtr.team_id !== teamId) {
        return res.status(409).json({ error: 'This UTR / Transaction ID is already used by another team.' });
    }

    const stored = await storeVerifiedPaymentProof({
        buffer: proofSource.buffer,
        teamId,
        declaredMime: proofSource.mimetype
    });

    if (isDbMongo()) {
        await models.Team.updateOne(
            { team_id: teamId },
            { $set: { payment_proof: stored.publicUrlPath, transaction_id: utr, payment_verified: PAYMENT_STATUS.PENDING, rejection_reason: null } }
        );
    } else {
        const db = getSqliteDb();
        await db.run(
            `UPDATE teams SET payment_proof = ?, transaction_id = ?, payment_verified = ?, rejection_reason = NULL WHERE team_id = ?`,
            [stored.publicUrlPath, utr, PAYMENT_STATUS.PENDING, teamId]
        );
    }

    await logActivity('PAYMENT PROOF REUPLOADED', `Team [${teamId}] uploaded updated payment proof ${stored.filename}`, {
        actor: req.teamUser.email,
        actorRole: 'participant',
        ip: extractClientIp(req)
    });

    return res.json({
        success: true,
        paymentProof: stored.publicUrlPath,
        status: 'PENDING_PAYMENT_VERIFICATION',
        message: 'Updated payment proof uploaded for verification.'
    });
}

module.exports = {
    getPricingConfig,
    getRegistrationTerms,
    generateQrEndpoint,
    saveDraftHandler,
    getDraftHandler,
    deleteDraftHandler,
    registerInternationalInterest,
    registerInternationalHandler,
    registerWithPayment,
    uploadTeamPaymentProof
};
