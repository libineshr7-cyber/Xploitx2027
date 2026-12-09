'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { setupIsolatedAppEnvironment, createValidPngBuffer } = require('../helpers/testEnv');
const { generateBase32Secret, generateTotpCode } = require('../../backend/src/security/mfa');
const { getSqliteDb } = require('../../backend/src/config/database');
const { isEmailVerifiedPersistently } = require('../../backend/src/services/otpService');

function solveCaptcha(question) {
    const m = question.match(/What is (\d+) \+ (\d+)\?/);
    if (!m) throw new Error(`Unexpected CAPTCHA prompt: ${question}`);
    return String(Number(m[1]) + Number(m[2]));
}

test('Regression Fixes: Persistent Email OTP Fallback & Admin Legacy Payment Proof Serving', async (t) => {
    const mfaSecret = generateBase32Secret(20);
    const env = await setupIsolatedAppEnvironment({ mfaSecret });
    const { baseUrl, smtp } = env;

    t.after(async () => {
        await env.cleanup();
    });

    const pngBuf = createValidPngBuffer();
    const pngDataUrl = `data:image/png;base64,${pngBuf.toString('base64')}`;
    let registeredTeamId = null;

    await t.test('Registration succeeds when email OTP was verified in DB even if client omits emailVerificationToken', async () => {
        const leaderEmail = 'otp.fallback@xploitx.test';

        const sendRes = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: leaderEmail, purpose: 'registration' })
        });
        assert.equal(sendRes.status, 200);
        const otp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;
        assert.match(otp, /^\d{6}$/);

        const verRes = await fetch(`${baseUrl}/api/auth/verify-email-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: leaderEmail, otp, purpose: 'registration' })
        });
        assert.equal(verRes.status, 200);
        assert.equal(await isEmailVerifiedPersistently(leaderEmail), true);

        const cap = await (await fetch(`${baseUrl}/api/auth/captcha-challenge`)).json();
        const capAns = solveCaptcha(cap.question);

        const unverifiedRes = await fetch(`${baseUrl}/api/auth/register-with-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                teamName: 'XPLOITX UNVERIFIED SQUAD',
                email: 'never.verified@xploitx.test',
                transactionId: 'UTR999888777666',
                paymentProof: pngDataUrl,
                captchaToken: cap.token,
                captchaAnswer: capAns,
                members: [
                    {
                        name: 'Unverified Leader',
                        role: 'LEADER',
                        email: 'never.verified@xploitx.test',
                        phone: '9876543210',
                        college: 'PEC Chennai',
                        district: 'Thiruvallur',
                        state: 'Tamil Nadu',
                        year: '3rd Year',
                        registerNo: '211424104099',
                        laptopAck: true,
                        internetAck: true
                    }
                ]
            })
        });
        assert.equal(unverifiedRes.status, 403);

        // Now submit for verified email WITHOUT sending emailVerificationToken header or body field
        const cap2 = await (await fetch(`${baseUrl}/api/auth/captcha-challenge`)).json();
        const regRes = await fetch(`${baseUrl}/api/auth/register-with-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                teamName: 'XPLOITX PERSIST SQUAD',
                email: leaderEmail,
                transactionId: 'UTR555444333222',
                paymentProof: pngDataUrl,
                captchaToken: cap2.token,
                captchaAnswer: solveCaptcha(cap2.question),
                members: [
                    {
                        name: 'Persist Leader',
                        role: 'LEADER',
                        email: leaderEmail,
                        phone: '9876543211',
                        college: 'Prathyusha Engineering College',
                        district: 'Thiruvallur',
                        state: 'Tamil Nadu',
                        year: '3rd Year',
                        registerNo: '211424104011',
                        laptopAck: true,
                        internetAck: true
                    }
                ]
            })
        });
        const regData = await regRes.json();
        assert.equal(regRes.status, 201);
        assert.equal(regData.success, true);
        registeredTeamId = regData.teamId;

        // Verified-email persistence record should be consumed upon successful registration
        assert.equal(await isEmailVerifiedPersistently(leaderEmail), false);
    });

    await t.test('Admin data & /api/admin/payment-proof/:teamId serve both legacy inline teams and newly uploaded proofs', async () => {
        const db = getSqliteDb();
        assert.ok(db);

        await db.run(
            `INSERT INTO teams (team_id, participation_type, name, email, event, transaction_id, amount_inr, payment_proof, payment_proof_data, payment_verified)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                'XPLX-LEG-DATA',
                'offline',
                'Legacy Inline Team',
                'legacy1@xploitx.test',
                'XPLOITX 2027',
                'UTRLEGACY111',
                150,
                'NOT_PROVIDED',
                pngDataUrl,
                0
            ]
        );

        await db.run(
            `INSERT INTO teams (team_id, participation_type, name, email, event, transaction_id, amount_inr, payment_proof, payment_proof_data, payment_verified)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                'XPLX-LEG-DISK',
                'offline',
                'Legacy Missing Disk Team',
                'legacy2@xploitx.test',
                'XPLOITX 2027',
                'UTRLEGACY222',
                150,
                '/uploads/legacy-missing-disk.png',
                pngBuf.toString('base64'),
                0
            ]
        );

        // Unauthenticated requests must be rejected
        const unauthRes = await fetch(`${baseUrl}/api/admin/payment-proof/XPLX-LEG-DATA`);
        assert.equal(unauthRes.status, 401);

        // Login as super admin + MFA
        const step1 = await fetch(`${baseUrl}/api/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_super_admin', password: 'TestAdmin!Pass#2027' })
        });
        assert.equal(step1.status, 202);
        const challenge = await step1.json();

        const step2 = await fetch(`${baseUrl}/api/admin/mfa/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ challengeToken: challenge.challengeToken, code: generateTotpCode(mfaSecret) })
        });
        assert.equal(step2.status, 200);
        const { token: adminToken } = await step2.json();

        const dataRes = await fetch(`${baseUrl}/api/admin/data`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.equal(dataRes.status, 200);
        const dash = await dataRes.json();

        const legData = dash.teams.find((x) => x.team_id === 'XPLX-LEG-DATA');
        assert.ok(legData);
        assert.equal(legData.has_payment_proof, true);
        assert.equal(legData.payment_proof, '/api/admin/payment-proof/XPLX-LEG-DATA');
        assert.equal(legData.payment_proof_data, undefined);

        const legDisk = dash.teams.find((x) => x.team_id === 'XPLX-LEG-DISK');
        assert.ok(legDisk);
        assert.equal(legDisk.has_payment_proof, true);
        assert.equal(legDisk.payment_proof, '/uploads/legacy-missing-disk.png');

        const newTeam = dash.teams.find((x) => x.team_id === registeredTeamId);
        assert.ok(newTeam);
        assert.equal(newTeam.has_payment_proof, true);
        assert.ok(newTeam.payment_proof.startsWith('/uploads/'));

        // Fetch legacy inline proof via /api/admin/payment-proof/:teamId
        const proof1Res = await fetch(`${baseUrl}${legData.payment_proof}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.equal(proof1Res.status, 200);
        assert.equal(proof1Res.headers.get('content-type'), 'image/png');
        const proof1Buf = Buffer.from(await proof1Res.arrayBuffer());
        assert.deepEqual(proof1Buf, pngBuf);

        // Fetch missing-disk legacy upload via /uploads/:filename fallback
        const proof2Res = await fetch(`${baseUrl}${legDisk.payment_proof}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.equal(proof2Res.status, 200);
        assert.equal(proof2Res.headers.get('content-type'), 'image/png');
        const proof2Buf = Buffer.from(await proof2Res.arrayBuffer());
        assert.deepEqual(proof2Buf, pngBuf);

        // Fetch new team proof via BOTH /uploads/... and /api/admin/payment-proof/:teamId
        const proof3Res = await fetch(`${baseUrl}/api/admin/payment-proof/${encodeURIComponent(registeredTeamId)}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.equal(proof3Res.status, 200);
        assert.equal(proof3Res.headers.get('content-type'), 'image/png');
    });

    await t.test('International registration & payments are gated as Opening Soon while waitlist stays open', async () => {
        delete process.env.ENABLE_INTERNATIONAL_REGISTRATION;

        const cfgRes = await fetch(`${baseUrl}/api/registration/pricing-config`);
        assert.equal(cfgRes.status, 200);
        const cfg = await cfgRes.json();
        assert.equal(cfg.capabilities.internationalRegistrationEnabled, false);

        const intlRes = await fetch(`${baseUrl}/api/auth/register-international`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                teamName: 'Blocked Intl Squad',
                leaderName: 'Bob Tester',
                country: 'Germany',
                email: 'bob@intl.test'
            })
        });
        assert.equal(intlRes.status, 503);
        const intlData = await intlRes.json();
        assert.match(intlData.error, /opening soon/i);

        const onlineRes = await fetch(`${baseUrl}/api/auth/register-with-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                teamName: 'Blocked Intl Payment',
                email: 'bob2@intl.test',
                participationType: 'online',
                event: 'XPLOITX 2027 International',
                transactionId: 'INTLBLOCK123',
                paymentProof: pngDataUrl,
                captchaToken: 'dummy',
                captchaAnswer: '1',
                members: [
                    {
                        name: 'Bob Tester',
                        role: 'LEADER',
                        email: 'bob2@intl.test',
                        phone: '+4915123456789',
                        college: 'TU Munich',
                        district: 'Munich',
                        state: 'Bavaria',
                        year: '3rd Year',
                        registerNo: 'INTL001',
                        laptopAck: true,
                        internetAck: true
                    }
                ]
            })
        });
        assert.equal(onlineRes.status, 503);
        const onlineData = await onlineRes.json();
        assert.match(onlineData.error, /opening soon/i);

        const waitlistRes = await fetch(`${baseUrl}/api/international/interest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Bob Waitlist',
                email: 'waitlist.intl@xploitx.test',
                country: 'Germany',
                organization: 'TU Munich',
                roleType: 'Student'
            })
        });
        assert.equal(waitlistRes.status, 201);
        const waitlistData = await waitlistRes.json();
        assert.equal(waitlistData.success, true);
    });
});
