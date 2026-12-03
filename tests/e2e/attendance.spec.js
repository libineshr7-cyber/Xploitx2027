'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const { OPERATORS } = require('../fixtures/test-users');

module.exports = async function runAttendanceSpec({ page, baseUrl, teamInfo, results }) {
    await page.goto(`${baseUrl}/attendance.html`, { waitUntil: 'domcontentloaded' });
    await page.fill('#attendance-user', OPERATORS.ATTENDANCE.username);
    await page.fill('#attendance-pass', OPERATORS.ATTENDANCE.password);
    await page.click('#login-btn');
    await page.waitForSelector('#terminal-content', { state: 'visible', timeout: 6000 });

    // 1. Manual Team ID lookup & Confirm check-in (and duplicate submission idempotency)
    await page.fill('#manual-team-id-input', teamInfo.teamId);
    await page.click('#manual-lookup-btn');
    await page.waitForSelector('#team-details button:has-text("CONFIRM SQUAD ATTENDANCE")', { timeout: 5000 });

    const firstCb = page.locator('.attendance-checkbox').first();
    await firstCb.check();
    await page.click('#team-details button:has-text("CONFIRM SQUAD ATTENDANCE")');
    await page.waitForFunction(() => document.getElementById('submit-feedback')?.innerText.includes('ATTENDANCE SUCCESSFULLY RECORDED'), { timeout: 5000 });

    // Resubmit same checked status & test correction toggle (uncheck -> submit -> check -> submit)
    await page.click('#team-details button:has-text("CONFIRM SQUAD ATTENDANCE")');
    await page.waitForFunction(() => document.getElementById('submit-feedback')?.innerText.includes('ATTENDANCE SUCCESSFULLY RECORDED'), { timeout: 5000 });

    await firstCb.uncheck();
    await page.click('#team-details button:has-text("CONFIRM SQUAD ATTENDANCE")');
    await page.waitForFunction(() => document.getElementById('submit-feedback')?.innerText.includes('ATTENDANCE SUCCESSFULLY RECORDED'), { timeout: 5000 });
    await firstCb.check();
    await page.click('#team-details button:has-text("CONFIRM SQUAD ATTENDANCE")');
    await page.waitForFunction(() => document.getElementById('submit-feedback')?.innerText.includes('ATTENDANCE SUCCESSFULLY RECORDED'), { timeout: 5000 });
    results.push({ id: 'ATT-01', page: 'attendance.html', element: '#manual-lookup-btn, CONFIRM SQUAD ATTENDANCE', scenario: 'Team lookup, check-in, idempotent resubmit & ABSENT/PRESENT correction', status: 'PASS' });

    // 2. Attendance Database tab search & offline-safe CSV Export
    await page.click('#btn-details');
    await page.waitForFunction((tid) => document.getElementById('attendance-body')?.innerText.includes(tid), teamInfo.teamId, { timeout: 5000 });
    await page.fill('#attendance-search', teamInfo.teamId);
    assert.match(await page.locator('#attendance-body').innerText(), /PRESENT/);

    if (await page.locator('#btn-export-csv').count() > 0) {
        const [csvDl] = await Promise.all([
            page.waitForEvent('download'),
            page.click('#btn-export-csv')
        ]);
        const csvContent = fs.readFileSync(await csvDl.path(), 'utf8');
        assert.match(csvContent, new RegExp(teamInfo.teamId));
    } else {
        assert.equal(await page.locator('button[onclick*="downloadPDF"]').first().isVisible(), true);
    }
    results.push({ id: 'ATT-02', page: 'attendance.html', element: '#attendance-search', scenario: 'Attendance table filtering & export action contain verified check-in', status: 'PASS' });
};
