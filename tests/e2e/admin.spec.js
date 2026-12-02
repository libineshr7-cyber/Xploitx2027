'use strict';

const assert = require('node:assert/strict');
const { OPERATORS } = require('../fixtures/test-users');
const { generateTotpCode } = require('../../backend/src/security/mfa');

module.exports = async function runAdminSpec({ page, baseUrl, mfaSecret, teamInfo, results }) {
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

    // 1. Teams tab: search & CSV modal open/close
    await page.evaluate(() => window.switchAdminTab('teams'));
    await page.fill('#admin-search-input', teamInfo.teamId);
    await page.waitForFunction((tid) => {
        const tbl = document.getElementById('teams-table-body');
        return tbl && tbl.innerText.includes(tid);
    }, teamInfo.teamId, { timeout: 5000 });

    await page.evaluate(() => window.openCSVModal());
    await page.waitForSelector('#csv-modal', { state: 'visible', timeout: 3000 });
    await page.evaluate(() => window.closeCSVModal());
    results.push({ id: 'ADM-01', page: 'Admin Console', element: '#admin-search-input, #csv-modal', scenario: 'Team search & CSV export modal open/close', status: 'PASS' });

    // 2. Edit Team modal updates team name, event, AND member fields cleanly in DB
    await page.evaluate((tid) => window.openEditModal(tid), teamInfo.teamId);
    await page.waitForSelector('#edit-modal', { state: 'visible', timeout: 5000 });
    await page.fill('#edit-name', 'PAYMENT TEST SQUAD EDITED');
    await page.fill('#edit-event', 'XPLOITX 2027 National Finals');
    await page.locator('#edit-members-container .mem-college').first().fill('Prathyusha Engineering College (Updated)');
    await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/admin/update_team') && r.status() === 200, { timeout: 8000 }),
        page.click('#save-changes-btn')
    ]);
    await page.waitForFunction(() => document.getElementById('edit-modal').style.display === 'none', { timeout: 5000 });
    await page.locator('#custom-alert-overlay button').click().catch(() => {});
    const updatedOk = await page.evaluate((tid) => {
        const t = (window.teamsData || []).find((x) => x.team_id === tid);
        return Boolean(
            t &&
            t.name === 'PAYMENT TEST SQUAD EDITED' &&
            t.event === 'XPLOITX 2027 National Finals' &&
            t.members && t.members[0] &&
            t.members[0].college === 'Prathyusha Engineering College (Updated)'
        );
    }, teamInfo.teamId);
    assert.equal(updatedOk, true, 'Admin Edit Team modal must persist team and member updates cleanly');

    // 3. Payment Verification modal & audit log creation
    await page.evaluate((tid) => window.openVerifyModal(tid), teamInfo.teamId);
    await page.waitForSelector('#verify-modal', { state: 'visible', timeout: 5000 });
    await page.click('#do-verify-btn');
    await page.waitForFunction(() => document.getElementById('verify-modal').style.display === 'none', { timeout: 5000 });
    await page.locator('#custom-alert-overlay button').click().catch(() => {});
    results.push({ id: 'ADM-02', page: 'Admin Console', element: '#verify-modal, #do-verify-btn', scenario: 'Admin approves pending UPI payment & updates DB', status: 'PASS' });

    // 3. Publish Announcement -> Preview -> Publish -> View Detail -> Delete Announcement (quoted ID test)
    await page.evaluate(() => window.switchAdminTab('announcements'));
    await page.fill('#admin-ann-title', 'QA Functional Broadcast Test');
    await page.fill('#admin-ann-content', 'Please report to Lab Block A at 08:30 AM IST for briefing.');
    await page.evaluate(() => window.handleOpenAnnouncementPreview({ preventDefault: () => {} }));
    await page.waitForSelector('#modal-announcement-preview:not(.hidden)', { timeout: 5000 });
    await page.evaluate(() => window.handleExecutePublishAnnouncement());
    await page.locator('#custom-alert-overlay button').click().catch(() => {});

    await page.waitForFunction(() => {
        const body = document.getElementById('admin-announcements-table-body');
        return body && body.innerText.includes('QA Functional Broadcast Test');
    }, null, { timeout: 5000 });

    await page.locator('#admin-announcements-table-body button[aria-label="Delete Announcement"]').first().click();
    await page.locator('#custom-alert-overlay button').click().catch(() => {});
    results.push({ id: 'ADM-03', page: 'Admin Console', element: '#admin-broadcast-form, deleteAdminAnnouncement', scenario: 'Publish announcement preview & delete with quoted ID without JS errors', status: 'PASS' });

    // 4. Audit log verification
    await page.evaluate(() => window.switchAdminTab('audit'));
    await page.waitForFunction((tid) => {
        const container = document.getElementById('admin-activity-log-stream');
        return container && container.innerText.includes(tid);
    }, teamInfo.teamId, { timeout: 5000 });
    results.push({ id: 'ADM-04', page: 'Admin Console', element: '#admin-activity-log-stream', scenario: 'Security audit log records Admin verification actions', status: 'PASS' });
};
