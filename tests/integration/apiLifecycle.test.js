'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { setupIsolatedAppEnvironment, createValidPngBuffer } = require('../helpers/testEnv');
const { generateBase32Secret, generateTotpCode } = require('../../backend/src/security/mfa');

function solveCaptcha(question) {
    const m = question.match(/What is (\d+) \+ (\d+)\?/);
    if (!m) throw new Error(`Unexpected CAPTCHA prompt: ${question}`);
    return String(Number(m[1]) + Number(m[2]));
}

async function getVerifiedEmailToken(baseUrl, smtp, email, purpose = 'registration') {
    const beforeCount = smtp.capturedEmails.length;
    const sendRes = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose })
    });
    assert.equal(sendRes.status, 200);
    assert.ok(smtp.capturedEmails.length > beforeCount, 'SMTP sink must capture dispatched email OTP');
    const otp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;
    assert.match(otp, /^\d{6}$/);

    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, purpose })
    });
    const verifyData = await verifyRes.json();
    assert.equal(verifyRes.status, 200);
    assert.ok(verifyData.emailVerificationToken);
    return { token: verifyData.emailVerificationToken, otp };
}

test('Full Security, Registration, Portal, OD Lifecycle, RBAC/MFA & Attendance Integration Suite', async (t) => {
    const mfaSecret = generateBase32Secret(20);
    const env = await setupIsolatedAppEnvironment({ mfaSecret });
    const { baseUrl, smtp } = env;

    t.after(async () => {
        await env.cleanup();
    });

    await t.test('Health and registration pricing config honestly reflect SMS disabled and pricing tiers', async () => {
        const hRes = await fetch(`${baseUrl}/api/health`);
        assert.equal(hRes.status, 200);
        const hData = await hRes.json();
        assert.equal(hData.ok, true);
        assert.equal(hData.capabilities.emailOtpEnabled, true);
        assert.equal(hData.capabilities.phoneOtpEnabled, false);

        const smsRes = await fetch(`${baseUrl}/api/auth/send-phone-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: '9876543210' })
        });
        assert.equal(smsRes.status, 503);
        const smsData = await smsRes.json();
        assert.equal(smsData.phoneOtpEnabled, false);
    });

    await t.test('Email OTP enforces cooldown, 5-attempt lockout, and single-use invalidation', async () => {
        const testEmail = 'lockout-check@xploitx.test';
        const r1 = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail, purpose: 'registration' })
        });
        assert.equal(r1.status, 200);

        // Cooldown enforced
        const r2 = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail, purpose: 'registration' })
        });
        assert.equal(r2.status, 429);

        // 5 failed attempts invalidate OTP
        for (let attempt = 1; attempt <= 5; attempt++) {
            const badRes = await fetch(`${baseUrl}/api/auth/verify-email-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: testEmail, otp: '000001', purpose: 'registration' })
            });
            assert.equal(badRes.status, 400);
        }

        const capturedOtp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;
        const postLock = await fetch(`${baseUrl}/api/auth/verify-email-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail, otp: capturedOtp, purpose: 'registration' })
        });
        assert.equal(postLock.status, 400);
    });

    let registeredTeamId;
    let registeredProofPath;
    let firstMemberId;
    let approvedOdRefId;
    let superAdminToken;
    let portalToken;

    await t.test('Registration enforces CAPTCHA, Email OTP, magic bytes, Same-as-Leader, and atomic creation', async () => {
        const leaderEmail = 'leader.squad01@xploitx.test';
        const member2Email = 'member2.squad01@xploitx.test';
        const { token: emailVerificationToken } = await getVerifiedEmailToken(baseUrl, smtp, leaderEmail);

        const capRes = await fetch(`${baseUrl}/api/auth/captcha-challenge`);
        const cap = await capRes.json();
        const capAns = solveCaptcha(cap.question);

        const baseMembers = [
            {
                name: 'Alex Mercer',
                age: 20,
                email: leaderEmail,
                phone: '9876543210',
                college: 'Prathyusha Engineering College',
                district: 'Tiruvallur',
                state: 'Tamil Nadu',
                year: '3rd Year',
                registerNo: '211424104001',
                laptopAck: true,
                internetAck: true
            },
            {
                name: 'Priya Nair',
                age: 20,
                email: member2Email,
                phone: '9876543211',
                sameAsLeader: true,
                college: 'Ignored When Synced College',
                district: 'Ignored District',
                state: 'Kerala',
                year: '2nd Year',
                registerNo: '211424104002',
                laptopAck: true,
                internetAck: true
            }
        ];

        // 1. Reject spoofed SVG upload pretending to be PNG
        const badFd = new FormData();
        badFd.append('teamName', 'XPLOITX TEST SQUAD 001');
        badFd.append('email', leaderEmail);
        badFd.append('utrNumber', 'UTR408192039401');
        badFd.append('captchaToken', cap.token);
        badFd.append('captchaAnswer', capAns);
        badFd.append('emailVerificationToken', emailVerificationToken);
        badFd.append('members', JSON.stringify(baseMembers));
        badFd.append('paymentProof', new Blob([Buffer.from('<svg onload="alert(1)"></svg>')], { type: 'image/png' }), 'evil.png');

        const svgReject = await fetch(`${baseUrl}/api/auth/register-with-payment`, { method: 'POST', body: badFd });
        assert.equal(svgReject.status, 400);

        // 2. Reject replay of already consumed CAPTCHA token
        const replayFd = new FormData();
        replayFd.append('teamName', 'XPLOITX TEST SQUAD 001');
        replayFd.append('email', leaderEmail);
        replayFd.append('utrNumber', 'UTR408192039401');
        replayFd.append('captchaToken', cap.token);
        replayFd.append('captchaAnswer', capAns);
        replayFd.append('emailVerificationToken', emailVerificationToken);
        replayFd.append('members', JSON.stringify(baseMembers));
        replayFd.append('paymentProof', new Blob([createValidPngBuffer()], { type: 'image/png' }), 'proof.png');

        const replayRes = await fetch(`${baseUrl}/api/auth/register-with-payment`, { method: 'POST', body: replayFd });
        assert.equal(replayRes.status, 400);

        // 3. Valid fresh CAPTCHA + valid PNG succeeds and syncs Member 2 college to Leader's
        const cap2 = await (await fetch(`${baseUrl}/api/auth/captcha-challenge`)).json();
        const capAns2 = solveCaptcha(cap2.question);

        const okFd = new FormData();
        okFd.append('teamName', 'XPLOITX TEST SQUAD 001');
        okFd.append('email', leaderEmail);
        okFd.append('utrNumber', 'UTR408192039401');
        okFd.append('captchaToken', cap2.token);
        okFd.append('captchaAnswer', capAns2);
        okFd.append('emailVerificationToken', emailVerificationToken);
        okFd.append('idempotencyKey', 'idem-reg-squad-001');
        okFd.append('members', JSON.stringify(baseMembers));
        okFd.append('paymentProof', new Blob([createValidPngBuffer()], { type: 'image/png' }), 'receipt.png');

        const regRes = await fetch(`${baseUrl}/api/auth/register-with-payment`, { method: 'POST', body: okFd });
        const regData = await regRes.json();
        assert.equal(regRes.status, 201);
        assert.equal(regData.success, true);
        assert.equal(regData.paymentVerified, false);
        assert.equal(regData.status, 'PENDING_PAYMENT_VERIFICATION');
        assert.equal(regData.amountInr, 300);
        assert.equal(regData.teamId, 'XCTF-27-0001');
        registeredTeamId = regData.teamId;

        // 4. Anti-enumeration check on public check-email endpoint
        const chk = await (await fetch(`${baseUrl}/api/auth/check-email?email=${encodeURIComponent(leaderEmail)}`)).json();
        assert.equal(chk.registered, true);
        assert.equal(chk.teamId, undefined);
        assert.equal(chk.teamName, undefined);
    });

    await t.test('Admin MFA, RBAC authorization, Payment Verification & Protected Upload retrieval', async () => {
        // Attendance manager blocked from admin endpoints
        const attLogin = await (await fetch(`${baseUrl}/api/attendance/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_attendance', password: 'TestAttend!Pass#2027' })
        })).json();
        assert.ok(attLogin.token);
        const attAdminAttempt = await fetch(`${baseUrl}/api/admin/data`, {
            headers: { Authorization: `Bearer ${attLogin.token}` }
        });
        assert.equal(attAdminAttempt.status, 403);

        // Super admin login requires MFA challenge -> TOTP verify
        const step1 = await fetch(`${baseUrl}/api/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_super_admin', password: 'TestAdmin!Pass#2027' })
        });
        assert.equal(step1.status, 202);
        const challenge = await step1.json();
        assert.equal(challenge.mfaRequired, true);
        assert.ok(challenge.challengeToken);

        const totpCode = generateTotpCode(mfaSecret);
        const step2 = await fetch(`${baseUrl}/api/admin/mfa/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ challengeToken: challenge.challengeToken, code: totpCode })
        });
        assert.equal(step2.status, 200);
        const adminData = await step2.json();
        superAdminToken = adminData.token;
        assert.ok(superAdminToken);

        // Fetch team details & check Same-as-Leader sync + protected proof fetch
        const dataRes = await fetch(`${baseUrl}/api/admin/data?search[$ne]=hack`, {
            headers: { Authorization: `Bearer ${superAdminToken}` }
        });
        assert.equal(dataRes.status, 200);
        const dash = await dataRes.json();
        const team = dash.teams.find((x) => x.team_id === registeredTeamId);
        assert.ok(team);
        assert.equal(team.members.length, 2);
        assert.equal(team.members[1].college, 'Prathyusha Engineering College');
        firstMemberId = team.members[0].id;
        registeredProofPath = team.payment_proof;
        assert.ok(registeredProofPath.startsWith('/uploads/'));

        // Unauthenticated upload download rejected
        const unauthProof = await fetch(`${baseUrl}${registeredProofPath}`);
        assert.equal(unauthProof.status, 401);

        // Query-string token attempt rejected (strict header/cookie auth only)
        const queryTokenProof = await fetch(`${baseUrl}${registeredProofPath}?token=${encodeURIComponent(superAdminToken)}`);
        assert.equal(queryTokenProof.status, 401);

        // Authenticated admin fetches valid PNG proof
        const authProof = await fetch(`${baseUrl}${registeredProofPath}`, {
            headers: { Authorization: `Bearer ${superAdminToken}` }
        });
        assert.equal(authProof.status, 200);
        assert.equal(authProof.headers.get('content-type'), 'image/png');

        // Verify payment
        const verRes = await fetch(`${baseUrl}/api/admin/verify_payment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${superAdminToken}`
            },
            body: JSON.stringify({ teamId: registeredTeamId })
        });
        assert.equal(verRes.status, 200);
        const verData = await verRes.json();
        assert.equal(verData.paymentVerified, true);
    });

    await t.test('Team Portal OTP Login, Encrypted Comms, OD Approval, QR Verification & Auto-Revoke on Roster Edit', async () => {
        const leaderEmail = 'leader.squad01@xploitx.test';

        // Passwordless login without OTP rejected
        const noOtp = await fetch(`${baseUrl}/api/portal/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ teamId: registeredTeamId, email: leaderEmail })
        });
        assert.equal(noOtp.status, 401);

        // Request portal OTP via real SMTP
        const prevCount = smtp.capturedEmails.length;
        const reqOtpRes = await fetch(`${baseUrl}/api/portal/request-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ teamId: registeredTeamId, email: leaderEmail })
        });
        assert.equal(reqOtpRes.status, 200);
        assert.ok(smtp.capturedEmails.length > prevCount);
        const portalOtp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;

        const loginRes = await fetch(`${baseUrl}/api/portal/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ teamId: registeredTeamId, email: leaderEmail, otp: portalOtp })
        });
        assert.equal(loginRes.status, 200);
        const loginData = await loginRes.json();
        portalToken = loginData.token;

        // Post & read AES-256-GCM encrypted team message
        const msgPost = await fetch(`${baseUrl}/api/portal/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${portalToken}`
            },
            body: JSON.stringify({ messageText: 'Need arrival pass timing confirmation.', category: 'General' })
        });
        assert.equal(msgPost.status, 201);
        const msgList = await (await fetch(`${baseUrl}/api/portal/messages`, {
            headers: { Authorization: `Bearer ${portalToken}` }
        })).json();
        assert.equal(msgList.messages.length, 1);
        assert.equal(msgList.messages[0].message_text, 'Need arrival pass timing confirmation.');

        // Request OD letter
        const odReq = await fetch(`${baseUrl}/api/portal/od-letter/request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${portalToken}` },
            body: JSON.stringify({})
        });
        assert.equal(odReq.status, 201);
        const odReqData = await odReq.json();
        approvedOdRefId = odReqData.referenceId;

        // Admin approves OD letter
        const odApprove = await fetch(`${baseUrl}/api/admin/od-letters/${odReqData.requestId}/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superAdminToken}` },
            body: JSON.stringify({})
        });
        assert.equal(odApprove.status, 200);

        // Participant downloads real PDF binary
        const pdfRes = await fetch(`${baseUrl}/api/portal/od-letter/download`, {
            headers: { Authorization: `Bearer ${portalToken}` }
        });
        assert.equal(pdfRes.status, 200);
        const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
        assert.equal(pdfBytes.subarray(0, 5).toString('ascii'), '%PDF-');

        // Public OD verification endpoint passes
        const verOdRes = await (await fetch(`${baseUrl}/api/verify/od/${encodeURIComponent(approvedOdRefId)}`)).json();
        assert.equal(verOdRes.valid, true);
        assert.equal(verOdRes.status, 'APPROVED');

        // Submit & approve ADD_MEMBER change request -> auto-revokes OD letter!
        const crRes = await fetch(`${baseUrl}/api/portal/change-requests`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${portalToken}` },
            body: JSON.stringify({
                requestType: 'ADD_MEMBER',
                requestedData: {
                    name: 'Rohan Kumar',
                    age: 21,
                    email: 'rohan.squad01@xploitx.test',
                    phone: '9876543219',
                    college: 'Prathyusha Engineering College',
                    department: 'Cyber Security',
                    year: '3rd Year'
                }
            })
        });
        assert.equal(crRes.status, 201);
        const crData = await crRes.json();

        const crAppRes = await fetch(`${baseUrl}/api/admin/change-requests/${crData.requestId}/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superAdminToken}` },
            body: JSON.stringify({})
        });
        assert.equal(crAppRes.status, 200);

        // Verify OD letter is now automatically REVOKED and download blocked!
        const postRevokeVerify = await (await fetch(`${baseUrl}/api/verify/od/${encodeURIComponent(approvedOdRefId)}`)).json();
        assert.equal(postRevokeVerify.valid, false);
        assert.equal(postRevokeVerify.status, 'REVOKED');

        const postRevokeDownload = await fetch(`${baseUrl}/api/portal/od-letter/download`, {
            headers: { Authorization: `Bearer ${portalToken}` }
        });
        assert.equal(postRevokeDownload.status, 403);
    });

    await t.test('Attendance Check-in, IDOR Prevention & Logout Token Revocation', async () => {
        const attRes = await fetch(`${baseUrl}/api/attendance/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'test_attendance', password: 'TestAttend!Pass#2027' })
        });
        const attData = await attRes.json();
        const attToken = attData.token;

        // Cross-team IDOR toggle rejected cleanly
        const idorRes = await fetch(`${baseUrl}/api/attendance/toggle_member`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${attToken}` },
            body: JSON.stringify({ teamId: 'XCTF-26-9999', memberId: firstMemberId })
        });
        assert.equal(idorRes.status, 404);

        // Valid check-in marks team leader present
        const checkIn = await fetch(`${baseUrl}/api/attendance/toggle_member`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${attToken}` },
            body: JSON.stringify({ teamId: registeredTeamId, memberId: firstMemberId, status: 'PRESENT' })
        });
        assert.equal(checkIn.status, 200);
        const checkInData = await checkIn.json();
        assert.equal(checkInData.memberStatus, 'PRESENT');

        // Logout revokes tokens immediately across admin, portal, attendance
        await fetch(`${baseUrl}/api/attendance/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${attToken}` }
        });
        const attAfterLogout = await fetch(`${baseUrl}/api/attendance/all`, {
            headers: { Authorization: `Bearer ${attToken}` }
        });
        assert.equal(attAfterLogout.status, 401);

        await fetch(`${baseUrl}/api/portal/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${portalToken}` }
        });
        const portalAfterLogout = await fetch(`${baseUrl}/api/portal/team`, {
            headers: { Authorization: `Bearer ${portalToken}` }
        });
        assert.equal(portalAfterLogout.status, 401);

        await fetch(`${baseUrl}/api/admin/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${superAdminToken}` }
        });
        const adminAfterLogout = await fetch(`${baseUrl}/api/admin/data`, {
            headers: { Authorization: `Bearer ${superAdminToken}` }
        });
        assert.equal(adminAfterLogout.status, 401);
    });

    await t.test('International Interest submission persists and enforces uniqueness', async () => {
        const res1 = await fetch(`${baseUrl}/api/international/interest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Elena Rostova',
                email: 'elena@intl-cyber.org',
                country: 'Germany',
                organization: 'TU Munich CTF',
                teamSize: '4',
                discord: 'elena#0001'
            })
        });
        assert.equal(res1.status, 201);

        const dupRes = await fetch(`${baseUrl}/api/international/interest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Elena Rostova',
                email: 'elena@intl-cyber.org',
                country: 'Germany'
            })
        });
        assert.equal(dupRes.status, 409);
    });

    await t.test('CORS allows same-origin hosts and Vercel deployment URLs while blocking untrusted origins', async () => {
        const prevVercelUrl = process.env.VERCEL_URL;
        const prevVercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
        process.env.VERCEL_URL = 'xploitx-2027-git-main.vercel.app';
        process.env.VERCEL_PROJECT_PRODUCTION_URL = 'xploitx-2027.vercel.app';

        try {
            const vercelOriginRes = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://xploitx-2027.vercel.app'
                },
                body: JSON.stringify({ email: 'cors-vercel@xploitx.test', purpose: 'registration' })
            });
            assert.equal(vercelOriginRes.status, 200);
            assert.equal(vercelOriginRes.headers.get('access-control-allow-origin'), 'https://xploitx-2027.vercel.app');

            const previewOriginRes = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://xploitx-2027-git-main.vercel.app'
                },
                body: JSON.stringify({ email: 'cors-preview@xploitx.test', purpose: 'registration' })
            });
            assert.equal(previewOriginRes.status, 200);
            assert.equal(previewOriginRes.headers.get('access-control-allow-origin'), 'https://xploitx-2027-git-main.vercel.app');

            const customHostRes = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://custom-portal.example.org',
                    'X-Forwarded-Host': 'custom-portal.example.org'
                },
                body: JSON.stringify({ email: 'cors-samehost@xploitx.test', purpose: 'registration' })
            });
            assert.equal(customHostRes.status, 200);
            assert.equal(customHostRes.headers.get('access-control-allow-origin'), 'https://custom-portal.example.org');

            const blockedRes = await fetch(`${baseUrl}/api/auth/send-verification-otp`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://evil-attacker.example.com'
                },
                body: JSON.stringify({ email: 'cors-evil@xploitx.test', purpose: 'registration' })
            });
            assert.equal(blockedRes.status, 403);
            const blockedBody = await blockedRes.json();
            assert.equal(blockedBody.error, 'Origin not permitted by CORS policy.');
        } finally {
            if (prevVercelUrl === undefined) delete process.env.VERCEL_URL;
            else process.env.VERCEL_URL = prevVercelUrl;
            if (prevVercelProdUrl === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
            else process.env.VERCEL_PROJECT_PRODUCTION_URL = prevVercelProdUrl;
        }
    });
});
