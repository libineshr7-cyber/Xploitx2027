'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { setupIsolatedAppEnvironment, createValidPngBuffer, findChromiumExecutable } = require('../helpers/testEnv');
const { generateBase32Secret } = require('../../backend/src/security/mfa');

const runHomepageSpec = require('./homepage.spec');
const runNavigationSpec = require('./navigation.spec');
const runValidationSpec = require('./validation.spec');
const runOtpSpec = require('./otp.spec');
const runPaymentSpec = require('./payment.spec');
const runLoginSpec = require('./login.spec');
const runAdminSpec = require('./admin.spec');
const runOdSpec = require('./od.spec');
const runAttendanceSpec = require('./attendance.spec');
const runResponsiveSpec = require('./responsive.spec');

async function runFunctionalSuite() {
    const execPath = findChromiumExecutable(chromium);
    const mfaSecret = generateBase32Secret(20);
    const env = await setupIsolatedAppEnvironment({ mfaSecret });
    const { baseUrl, smtp, tmpDir } = env;

    const browser = await chromium.launch({
        executablePath: execPath,
        headless: true,
        args: ['--no-sandbox', '--disable-gpu']
    });

    const results = [];
    const pageErrors = [];
    const serverErrors = [];
    const screenshotDir = path.resolve(__dirname, '../../test-results/functional');

    try {
        const context = await browser.newContext({
            viewport: { width: 1366, height: 900 },
            acceptDownloads: true
        });

        await context.route('**/*', (route) => {
            const url = route.request().url();
            if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:')) {
                return route.continue();
            }
            if (url.includes('fonts.googleapis.com') || url.includes('cdnjs.cloudflare.com') || url.includes('use.fontawesome.com')) {
                return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
            }
            if (url.includes('api.qrserver.com')) {
                return route.fulfill({ status: 200, contentType: 'image/png', body: createValidPngBuffer() });
            }
            return route.fulfill({ status: 200, contentType: 'text/plain', body: '' });
        });

        const page = await context.newPage();
        page.on('pageerror', (err) => pageErrors.push(err.message));
        page.on('response', (res) => {
            const url = res.url();
            if (url.startsWith(baseUrl) && res.status() >= 500) {
                // Deliberate negative test in otp.spec.js asserts 503 when SMS provider is unconfigured
                if (res.status() === 503 && url.endsWith('/api/auth/send-phone-otp')) return;
                serverErrors.push(`${res.status()} ${url}`);
            }
        });
        page.on('dialog', async (dialog) => {
            if (dialog.type() === 'prompt') await dialog.accept('Approved/Revoked in QA');
            else await dialog.accept();
        });

        const sharedCtx = { page, baseUrl, mfaSecret, smtp, tmpDir, results };
        try {
            await runHomepageSpec(sharedCtx);
            await runNavigationSpec(sharedCtx);
            await runValidationSpec(sharedCtx);
            await runOtpSpec(sharedCtx);
            const teamInfo = await runPaymentSpec(sharedCtx);
            await runLoginSpec({ ...sharedCtx, teamInfo });
            await runAdminSpec({ ...sharedCtx, teamInfo });
            await runOdSpec({ ...sharedCtx, teamInfo });
            await runAttendanceSpec({ ...sharedCtx, teamInfo });
            await runResponsiveSpec(sharedCtx);
        } catch (err) {
            fs.mkdirSync(screenshotDir, { recursive: true });
            const shot = path.join(screenshotDir, 'failure.png');
            await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
            console.error('Saved failure screenshot:', shot);
            throw err;
        }

        assert.equal(pageErrors.length, 0, `JS runtime errors observed: ${pageErrors.join(' | ')}`);
        assert.equal(serverErrors.length, 0, `HTTP 5xx errors observed: ${serverErrors.join(' | ')}`);

        console.log(JSON.stringify({
            ok: true,
            browser: path.basename(execPath),
            totalCasesPassed: results.length,
            pageErrors: pageErrors.length,
            serverErrors: serverErrors.length,
            results
        }, null, 2));
    } finally {
        await browser.close();
        await env.cleanup();
    }
}

runFunctionalSuite().catch((err) => {
    console.error('FUNCTIONAL SUITE FAILED:', err);
    process.exit(1);
});
