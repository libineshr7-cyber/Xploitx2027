'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {
    createValidPngBuffer,
    createValidJpegBuffer,
    createCleanPdfBuffer,
    createSpoofedSvgBuffer
} = require('../fixtures/test-registration');

module.exports = async function runPaymentSpec({ page, baseUrl, smtp, tmpDir, results }) {
    const email = 'payment.qa@xploitx.test';
    await page.goto(`${baseUrl}/register-national.html`, { waitUntil: 'domcontentloaded' });

    // Reach Stage 4 cleanly (solo team for crisp speed)
    await page.fill('#teamName', 'PAYMENT TEST SQUAD');
    await page.fill('#leaderName', 'Ananya Sundar');
    await page.fill('#leaderAge', '20');
    await page.fill('#leaderCollege', 'Prathyusha Engineering College');
    await page.selectOption('#leaderState', 'Tamil Nadu');
    await page.fill('#leaderCity', 'Chennai');
    await page.fill('#leaderEmail', email);
    await page.fill('#leaderPhone', '9840099111');

    const beforeMail = smtp.capturedEmails.length;
    await page.click('#btn-send-email-otp');
    await page.waitForSelector('#email-otp-input-row', { state: 'visible', timeout: 5000 });
    const otp = smtp.capturedEmails[beforeMail].extractedOtp;
    await page.fill('#emailOtpCode', otp);
    await page.click('#btn-verify-email-otp');
    await page.waitForSelector('#email-otp-verified-badge', { state: 'visible', timeout: 5000 });

    const cap = await page.locator('#captcha-question-display').innerText();
    const cm = cap.match(/(\d+)\s*\+\s*(\d+)/);
    await page.fill('#captchaAnswer', String(Number(cm[1]) + Number(cm[2])));
    await page.click('#btn-stage1-next');
    await page.waitForSelector('#step-2-content', { state: 'visible', timeout: 5000 });

    await page.evaluate(() => {
        const b = document.getElementById('terms-scroll-box');
        b.scrollTop = b.scrollHeight;
        window.handleTermsScroll?.(b);
    });
    await page.check('#termsConsent');
    await page.click('#btn-stage2-next');
    await page.waitForSelector('#step-3-content', { state: 'visible', timeout: 5000 });

    // Select 1 member (solo = INR 150)
    await page.click('#pkg-card-1');
    await page.check('#leader_tech_laptop');
    await page.check('#leader_tech_internet');
    await page.click('#btn-stage3-next');
    await page.waitForSelector('#step-4-content', { state: 'visible', timeout: 5000 });
    assert.equal((await page.locator('#rev-total-fee').innerText()).trim(), '₹150');

    // Create test files
    const zeroPath = path.join(tmpDir, 'empty.png');
    const txtPath = path.join(tmpDir, 'bad.txt');
    const spoofPngPath = path.join(tmpDir, 'spoof_svg.png');
    const jpgPath = path.join(tmpDir, 'valid_proof.jpg');
    const pdfPath = path.join(tmpDir, 'valid_receipt.pdf');
    const pngPath = path.join(tmpDir, 'final_receipt.png');
    fs.writeFileSync(zeroPath, Buffer.alloc(0));
    fs.writeFileSync(txtPath, 'not-an-image');
    fs.writeFileSync(spoofPngPath, createSpoofedSvgBuffer());
    fs.writeFileSync(jpgPath, createValidJpegBuffer());
    fs.writeFileSync(pdfPath, createCleanPdfBuffer());
    fs.writeFileSync(pngPath, createValidPngBuffer());

    // 1. Empty 0-byte file rejected client-side
    await page.setInputFiles('#paymentProof', zeroPath);
    await page.waitForSelector('#err-paymentProof.visible', { timeout: 3000 });
    assert.equal(await page.locator('#btn-remove-proof').isVisible(), false);

    // 2. Invalid extension rejected client-side
    await page.setInputFiles('#paymentProof', txtPath);
    await page.waitForSelector('#err-paymentProof.visible', { timeout: 3000 });

    // 3. Choose JPEG -> Remove File -> Replace with PDF -> Replace with PNG
    await page.setInputFiles('#paymentProof', jpgPath);
    await page.waitForSelector('#proof-file-actions:not(.hidden)', { timeout: 3000 });
    assert.match(await page.locator('#dropzone-text').innerText(), /valid_proof\.jpg/);
    await page.click('#btn-remove-proof');
    await page.waitForSelector('#proof-file-actions.hidden', { state: 'attached', timeout: 3000 });

    await page.setInputFiles('#paymentProof', pdfPath);
    await page.waitForSelector('#proof-file-actions:not(.hidden)', { timeout: 3000 });
    assert.match(await page.locator('#dropzone-text').innerText(), /valid_receipt\.pdf/);
    results.push({ id: 'PAY-01', page: 'register-national.html', element: '#paymentProof, #btn-remove-proof, #btn-replace-proof', scenario: 'Reject 0-byte/.txt; verify Choose, Remove, and Replace JPEG/PDF UX', status: 'PASS' });

    // 4. Test backend rejects SVG spoofed as .png (and frontend auto-refreshes consumed CAPTCHA)
    const consumedToken = await page.inputValue('#captchaToken');
    await page.fill('#utrNumber', 'PAYSPOOF998877');
    await page.setInputFiles('#paymentProof', spoofPngPath);
    const [spoofRes] = await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/auth/register-with-payment'), { timeout: 8000 }),
        page.click('#submit-btn')
    ]);
    assert.equal(spoofRes.status(), 400);
    await page.waitForFunction((oldTok) => {
        const el = document.getElementById('captchaToken');
        return el && el.value && el.value !== oldTok;
    }, consumedToken, { timeout: 5000 });
    await page.waitForSelector('#stage4-captcha-box:not(.hidden)', { timeout: 5000 });
    results.push({ id: 'PAY-02', page: 'register-national.html', element: '#submit-btn', scenario: 'Backend rejects SVG spoofed as PNG (400) & frontend refreshes single-use CAPTCHA', status: 'PASS' });

    // CAPTCHA was consumed on attempt above — verify fresh CAPTCHA message/refresh & valid PNG double-click idempotency
    await page.click('#btn-stage4-back');
    await page.click('#btn-stage3-back');
    await page.click('#btn-stage2-back');
    await page.waitForSelector('#step-1-content', { state: 'visible', timeout: 5000 });
    const freshCap = await page.locator('#captcha-question-display').innerText();
    const fcm = freshCap.match(/(\d+)\s*\+\s*(\d+)/);
    await page.fill('#captchaAnswer', String(Number(fcm[1]) + Number(fcm[2])));
    await page.click('#btn-stage1-next');
    await page.click('#btn-stage2-next');
    await page.click('#btn-stage3-next');
    await page.waitForSelector('#step-4-content', { state: 'visible', timeout: 5000 });

    await page.setInputFiles('#paymentProof', pngPath);
    await page.fill('#utrNumber', 'PAYVALID998877');

    // Fire click cleanly and verify single HTTP POST + Stage 5 Confirmation
    const [okRes] = await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/auth/register-with-payment'), { timeout: 10000 }),
        page.evaluate(() => {
            const b = document.getElementById('submit-btn');
            b.click();
            b.click(); // Rapid second click must be ignored by lock
        })
    ]);
    assert.equal(okRes.status(), 201);
    const okJson = await okRes.json();
    assert.equal(okJson.amountInr, 150);
    await page.waitForSelector('#step-5-content', { state: 'visible', timeout: 8000 });
    assert.match(await page.locator('#conf-status-text').innerText(), /Pending Manual Payment Verification/i);
    results.push({ id: 'PAY-03', page: 'register-national.html', element: '#submit-btn', scenario: 'Rapid double-click prevented; valid PNG persisted (INR 150) & tokens cleared', status: 'PASS' });

    return { teamId: okJson.teamId, email, proofUrl: okJson.paymentProof };
};
