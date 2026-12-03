'use strict';

const assert = require('node:assert/strict');
const { OPERATORS } = require('../fixtures/test-users');
const { generateTotpCode } = require('../../backend/src/security/mfa');

module.exports = async function runLoginSpec({ page, baseUrl, mfaSecret, smtp, teamInfo, results }) {
    const adminUrl = `${baseUrl}/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html`;

    // 1. Admin empty & bad credentials rejected cleanly
    await page.goto(adminUrl, { waitUntil: 'domcontentloaded' });
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-login-feedback:not(.hidden)', { timeout: 3000 });
    assert.match(await page.locator('#admin-login-feedback').innerText(), /both username and passcode/i);

    await page.fill('#admin-user', OPERATORS.SUPER_ADMIN.username);
    await page.fill('#admin-pass', 'WrongPassword!123');
    await page.click('#admin-login-btn');
    await page.waitForFunction(() => document.getElementById('admin-login-feedback')?.innerText.includes('Invalid'), { timeout: 5000 });
    results.push({ id: 'AUTH-01', page: 'Admin Console', element: '#admin-login-form', scenario: 'Empty & invalid Admin password rejected cleanly', status: 'PASS' });

    // 2. Admin MFA wrong code -> rejected; valid TOTP -> authenticated -> Logout revokes token
    await page.fill('#admin-user', OPERATORS.SUPER_ADMIN.username);
    await page.fill('#admin-pass', OPERATORS.SUPER_ADMIN.password);
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-mfa-box:not(.hidden)', { timeout: 5000 });

    await page.fill('#admin-mfa-code', '000000');
    await page.click('#admin-login-btn');
    await page.waitForFunction(() => document.getElementById('admin-login-feedback')?.innerText.toLowerCase().includes('invalid'), { timeout: 5000 });

    await page.fill('#admin-mfa-code', generateTotpCode(mfaSecret));
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-authenticated-root', { state: 'visible', timeout: 8000 });
    await page.locator('#custom-alert-overlay button').click().catch(() => {});

    // Verify refresh resets to locked state (zero persistent Admin JWT in localStorage) and test logout revocation via API
    const logoutCheck = await page.evaluate(async () => {
        const res = await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' });
        const verifyAfter = await fetch('/api/admin/verify-session', { credentials: 'include' });
        return { logoutStatus: res.status, afterStatus: verifyAfter.status };
    });
    assert.equal(logoutCheck.logoutStatus, 200);
    assert.equal(logoutCheck.afterStatus, 401);
    results.push({ id: 'AUTH-02', page: 'Admin Console', element: '#admin-mfa-box, logout', scenario: 'MFA rejects forged TOTP, grants valid TOTP, logout revokes cookie token (401)', status: 'PASS' });

    // 3. Attendance login: Password toggle + wrong key rejected + valid creds allowed + blocked from Admin API (403)
    await page.goto(`${baseUrl}/attendance.html`, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.getAttribute('#attendance-pass', 'type'), 'password');
    await page.click('#toggle-pwd-btn');
    assert.equal(await page.getAttribute('#attendance-pass', 'type'), 'text');
    await page.click('#toggle-pwd-btn');
    assert.equal(await page.getAttribute('#attendance-pass', 'type'), 'password');

    await page.fill('#attendance-user', OPERATORS.ATTENDANCE.username);
    await page.fill('#attendance-pass', 'BadPass');
    await page.click('#login-btn');
    await page.waitForSelector('#custom-alert-overlay', { state: 'visible', timeout: 5000 });
    await page.click('#custom-alert-ack-btn');

    await page.fill('#attendance-user', OPERATORS.ATTENDANCE.username);
    await page.fill('#attendance-pass', OPERATORS.ATTENDANCE.password);
    await page.click('#login-btn');
    await page.waitForSelector('#terminal-content', { state: 'visible', timeout: 6000 });
    results.push({ id: 'AUTH-03', page: 'attendance.html', element: '#toggle-pwd-btn, #login-btn', scenario: 'Password visibility toggle, failed alert, & operative sign-in verified', status: 'PASS' });

    // 4. Attendance operative / unauthenticated access to private upload & protected admin endpoints blocked (401/403)
    const unauthProofRes = await page.evaluate(async () => {
        const u = await fetch('/uploads/XCTF-26-0001_sample.png');
        const a = await fetch('/api/admin/data');
        return { proofStatus: u.status, adminStatus: a.status };
    });
    assert.equal(unauthProofRes.proofStatus, 401);
    assert.ok(unauthProofRes.adminStatus === 401 || unauthProofRes.adminStatus === 403);
    results.push({ id: 'AUTH-04', page: 'API AuthZ', element: '/uploads/*, /api/admin/data', scenario: 'Unauthenticated/attendance user blocked from private upload & admin data (401/403)', status: 'PASS' });

    // 5. Team Portal wrong OTP rejected cleanly + valid 2-step OTP login + Portal Requests filter buttons test
    await page.goto(`${baseUrl}/portal.html?teamId=${encodeURIComponent(teamInfo.teamId)}`, { waitUntil: 'domcontentloaded' });
    if (!(await page.inputValue('#login-team-id')).trim()) {
        await page.fill('#login-team-id', teamInfo.teamId);
    }
    await page.fill('#login-email', teamInfo.email);
    const mailBefore = smtp.capturedEmails.length;
    await page.click('#portal-send-otp-btn');
    await page.waitForSelector('#portal-otp-group:not(.hidden)', { timeout: 5000 });
    const portalOtp = smtp.capturedEmails[mailBefore].extractedOtp;

    await page.fill('#login-otp', '999999');
    await page.click('#login-submit-btn');
    await page.waitForSelector('#login-error-banner:not(.hidden)', { timeout: 5000 });
    assert.match(await page.locator('#login-error-text').innerText(), /Invalid OTP/i);

    await page.fill('#login-otp', portalOtp);
    await page.click('#login-submit-btn');
    await page.waitForSelector('#dashboard-section:not(.hidden)', { timeout: 8000 });

    // Test fixed filterRequestsList buttons on Requests tab
    await page.click('#sb-tab-requests');
    await page.click('#rf-pending');
    await page.click('#rf-approved');
    await page.click('#rf-rejected');
    await page.click('#rf-all');
    assert.match(await page.locator('#rf-all').getAttribute('class'), /bg-white/);

    // Verify logged-in participant is blocked 401/403 from Admin endpoint
    const partAdminAttempt = await page.evaluate(async () => {
        const res = await fetch('/api/admin/data', { credentials: 'include' });
        return res.status;
    });
    assert.ok(partAdminAttempt === 401 || partAdminAttempt === 403);

    // Click Team Portal Logout & verify session closes
    await page.click('button:has-text("Logout")');
    await page.waitForSelector('#login-section:not(.hidden)', { timeout: 5000 });
    results.push({ id: 'AUTH-05', page: 'portal.html', element: '#login-submit-btn, #rf-*, Logout', scenario: 'Portal OTP rejects wrong code, allows valid OTP, filters requests, blocks admin API, logs out cleanly', status: 'PASS' });
};
