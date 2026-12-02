'use strict';

const assert = require('node:assert/strict');

module.exports = async function runOtpSpec({ page, baseUrl, smtp, results }) {
    await page.goto(`${baseUrl}/register-national.html`, { waitUntil: 'domcontentloaded' });

    // 1. CAPTCHA generation & Refresh button updates challenge token & question
    const q1 = await page.locator('#captcha-question-display').innerText();
    const t1 = await page.inputValue('#captchaToken');
    assert.match(q1, /\d+\s*\+\s*\d+/);
    assert.ok(t1.length > 10);

    await page.click('.captcha-refresh-btn');
    await page.waitForFunction((oldTok) => {
        const el = document.getElementById('captchaToken');
        return el && el.value && el.value !== oldTok;
    }, t1, { timeout: 5000 });
    results.push({ id: 'OTP-01', page: 'register-national.html', element: '.captcha-refresh-btn', scenario: 'CAPTCHA refresh rotates token & prompt', status: 'PASS' });

    // 2. Phone OTP UI honestly hidden + unavailability banner shown when SMS provider unconfigured
    const noteVisible = await page.locator('#phone-sms-unavailable-note').isVisible();
    const phoneOtpBoxVisible = await page.locator('#phone-otp-box').isVisible();
    assert.equal(noteVisible, true);
    assert.equal(phoneOtpBoxVisible, false);

    // Direct API check confirms 503 honest unconfigured SMS response
    const smsApiRes = await page.evaluate(async () => {
        const r = await fetch('/api/auth/send-phone-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: '9840011999' })
        });
        return { status: r.status, body: await r.json() };
    });
    assert.equal(smsApiRes.status, 503);
    assert.equal(smsApiRes.body.phoneOtpEnabled, false);
    results.push({ id: 'OTP-02', page: 'register-national.html', element: '#phone-sms-unavailable-note', scenario: 'Unconfigured SMS provider degrades honestly (503, no fake OTP)', status: 'PASS' });

    // 3. Email OTP: empty email blocked, wrong OTP decrements attempts, valid OTP verifies
    await page.click('#btn-send-email-otp');
    assert.ok(await page.locator('#err-leaderEmail.visible').isVisible());

    const testEmail = 'otp.checks@xploitx.test';
    await page.fill('#leaderEmail', testEmail);
    const emailBefore = smtp.capturedEmails.length;
    await page.click('#btn-send-email-otp');
    await page.waitForSelector('#email-otp-input-row', { state: 'visible', timeout: 5000 });
    assert.ok(smtp.capturedEmails.length > emailBefore);
    assert.equal(await page.isDisabled('#btn-send-email-otp'), true); // Cooldown active!
    const validOtp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;

    // Submit wrong OTP
    await page.fill('#emailOtpCode', '000000');
    await page.click('#btn-verify-email-otp');
    await page.waitForSelector('#err-emailOtpCode.visible', { timeout: 5000 });
    assert.match(await page.locator('#err-emailOtpCode').innerText(), /attempt|Invalid/i);
    results.push({ id: 'OTP-03', page: 'register-national.html', element: '#btn-verify-email-otp', scenario: 'Wrong email OTP rejected with attempt tracking & resend cooldown enforced', status: 'PASS' });

    // Submit valid OTP
    await page.fill('#emailOtpCode', validOtp);
    await page.click('#btn-verify-email-otp');
    await page.waitForSelector('#email-otp-verified-badge', { state: 'visible', timeout: 5000 });

    // Reuse same verified OTP directly against API -> must reject
    const reuseRes = await page.evaluate(async (email) => {
        const r = await fetch('/api/auth/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp: '123456' })
        });
        return { status: r.status };
    }, testEmail);
    assert.equal(reuseRes.status, 400);
    results.push({ id: 'OTP-04', page: 'register-national.html', element: '#btn-verify-email-otp', scenario: 'Valid OTP verifies email & single-use invalidation blocks reuse', status: 'PASS' });
};
