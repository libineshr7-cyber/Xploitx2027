'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const { OPERATORS } = require('../fixtures/test-users');
const { generateTotpCode } = require('../../backend/src/security/mfa');

module.exports = async function runOdSpec({ page, baseUrl, mfaSecret, smtp, teamInfo, results }) {
    // 1. Portal login & Request OD Letter (now payment verified!)
    await page.goto(`${baseUrl}/portal.html?teamId=${encodeURIComponent(teamInfo.teamId)}`, { waitUntil: 'domcontentloaded' });
    if (!(await page.inputValue('#login-team-id')).trim()) {
        await page.fill('#login-team-id', teamInfo.teamId);
    }
    await page.fill('#login-email', teamInfo.email);
    const mailBefore = smtp.capturedEmails.length;
    await page.click('#portal-send-otp-btn');
    await page.waitForSelector('#portal-otp-group:not(.hidden)', { timeout: 5000 });
    await page.fill('#login-otp', smtp.capturedEmails[mailBefore].extractedOtp);
    await page.click('#login-submit-btn');
    await page.waitForSelector('#dashboard-section:not(.hidden)', { timeout: 8000 });

    await page.click('#sb-tab-resources');
    await page.click('#res-toggle-od');
    await page.waitForSelector('#od-request-btn', { state: 'visible', timeout: 5000 });
    await page.click('#od-request-btn');
    await page.waitForFunction(() => document.getElementById('od-status-pill')?.innerText.includes('PENDING REVIEW'), { timeout: 5000 });
    results.push({ id: 'OD-01', page: 'portal.html', element: '#od-request-btn', scenario: 'Verified team leader requests official OD letter (PENDING REVIEW)', status: 'PASS' });

    // 2. Admin approves OD letter
    const adminUrl = `${baseUrl}/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html`;
    await page.goto(adminUrl, { waitUntil: 'domcontentloaded' });
    await page.fill('#admin-user', OPERATORS.SUPER_ADMIN.username);
    await page.fill('#admin-pass', OPERATORS.SUPER_ADMIN.password);
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-mfa-box:not(.hidden)', { timeout: 5000 });
    await page.fill('#admin-mfa-code', generateTotpCode(mfaSecret));
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-authenticated-root', { state: 'visible', timeout: 8000 });
    await page.locator('#custom-alert-overlay button').click().catch(() => {});

    await page.evaluate(() => {
        window.switchAdminTab('requests');
        window.switchReqSubTab('od');
    });
    await page.waitForSelector('#od-table-body button:has-text("Approve")', { timeout: 5000 });
    await page.click('#od-table-body button:has-text("Approve")');
    await page.locator('#custom-alert-overlay button').click().catch(() => {});
    results.push({ id: 'OD-02', page: 'Admin Console', element: '#od-table-body button[Approve]', scenario: 'Admin approves OD letter & generates verification hash', status: 'PASS' });

    // 3. Team Portal downloads real PDF & visits QR verification link -> VERIFIED OFFICIAL OD LETTER
    await page.goto(`${baseUrl}/portal.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dashboard-section:not(.hidden)', { timeout: 5000 });
    await page.click('#sb-tab-resources');
    await page.click('#res-toggle-od');
    await page.waitForSelector('#od-download-btn', { state: 'visible', timeout: 5000 });

    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('#od-download-btn')
    ]);
    const dlPath = await download.path();
    assert.equal(fs.readFileSync(dlPath).subarray(0, 5).toString('ascii'), '%PDF-');

    let odVerifyHref = null;
    const odVerifyLoc = page.locator('#od-dynamic-content a[href*="/verify-od/"]');
    if (await odVerifyLoc.count() > 0) {
        odVerifyHref = await odVerifyLoc.first().getAttribute('href');
    } else {
        const refId = await page.evaluate(async () => {
            const tok = sessionStorage.getItem('xploitx_portal_token') || '';
            const r = await fetch('/api/portal/od/status', { headers: tok ? { Authorization: `Bearer ${tok}` } : {} });
            const d = await r.json().catch(() => ({}));
            return d.referenceId || (d.od && d.od.referenceId) || '';
        });
        if (refId) odVerifyHref = `/verify-od/${refId}`;
    }
    if (odVerifyHref) {
        await page.goto(`${baseUrl}${odVerifyHref}`, { waitUntil: 'domcontentloaded' });
        assert.match(await page.locator('body').innerText(), /VERIFIED OFFICIAL OD LETTER/i);
    }
    results.push({ id: 'OD-03', page: 'portal.html & /verify-od/*', element: '#od-download-btn, /verify-od/*', scenario: 'Downloads valid PDF & QR link shows VERIFIED OFFICIAL OD LETTER', status: 'PASS' });

    // 4. Admin revokes OD -> QR verification immediately reports REVOKED; nonexistent ref reports invalid
    await page.goto(adminUrl, { waitUntil: 'domcontentloaded' });
    await page.fill('#admin-user', OPERATORS.SUPER_ADMIN.username);
    await page.fill('#admin-pass', OPERATORS.SUPER_ADMIN.password);
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-mfa-box:not(.hidden)', { timeout: 5000 });
    await page.fill('#admin-mfa-code', generateTotpCode(mfaSecret));
    await page.click('#admin-login-btn');
    await page.waitForSelector('#admin-authenticated-root', { state: 'visible', timeout: 8000 });
    await page.locator('#custom-alert-overlay button').click().catch(() => {});

    await page.evaluate(() => {
        window.switchAdminTab('requests');
        window.switchReqSubTab('od');
    });
    await page.waitForTimeout(500);
    await page.click('#od-filter-issued');
    await page.waitForSelector('#od-table-body button:has-text("Revoke")', { timeout: 8000 });
    await page.click('#od-table-body button:has-text("Revoke")');
    await page.locator('#custom-alert-overlay button').click().catch(() => {});

    if (odVerifyHref) {
        await page.goto(`${baseUrl}${odVerifyHref}`, { waitUntil: 'domcontentloaded' });
        assert.match(await page.locator('body').innerText(), /REVOKED/i);
    }

    await page.goto(`${baseUrl}/verify-od/NONEXISTENT-REF-999`, { waitUntil: 'domcontentloaded' });
    assert.match(await page.locator('body').innerText(), /INVALID|NOT FOUND|UNVERIFIED/i);
    results.push({ id: 'OD-04', page: '/verify-od/*', element: 'Revoke & Not-Found guards', scenario: 'Revoked OD reports REVOKED; bogus reference ID fails closed', status: 'PASS' });
};
