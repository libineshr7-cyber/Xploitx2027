'use strict';

const assert = require('node:assert/strict');

module.exports = async function runHomepageSpec({ page, baseUrl, results }) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });

    // 1. Reduced motion halts decorative float animation
    const globeAnim = await page.locator('.animate-float-globe').evaluate((el) => getComputedStyle(el).animationName);
    assert.equal(globeAnim, 'none');
    // Verify Event Date, Reporting Time & Live Countdown HUD on Homepage
    const hudText = await page.locator('#launch-countdown-hud').innerText();
    assert.match(hudText, /10 & 11 FEB 2027/i);
    assert.match(hudText, /8:00 AM/i);
    const cdDays = Number((await page.locator('#cd-days').innerText()).trim());
    assert.ok(Number.isFinite(cdDays) && cdDays >= 0, 'Countdown #cd-days must render numeric days');

    results.push({ id: 'HOM-01', page: 'index.html', element: '.animate-float-globe', scenario: 'Halts animation under prefers-reduced-motion: reduce', status: 'PASS' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // 2. Track card keyboard activation (Enter) opens #trackModal & Escape closes
    const firstCard = page.locator('.tilt-card[onclick]').first();
    await firstCard.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#trackModal:not(.hidden)', { timeout: 3000 });
    assert.match(await page.locator('#trackModalTitle').innerText(), /Web Exploitation/i);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#trackModal.hidden', { state: 'attached', timeout: 3000 });
    results.push({ id: 'HOM-02', page: 'index.html', element: '.tilt-card[onclick], #trackModal', scenario: 'Keyboard Enter opens track modal and Escape closes it', status: 'PASS' });

    // 3. Register modal track switcher & submit routing
    await page.evaluate(() => window.openModal('registerModal'));
    await page.waitForSelector('#registerModal:not(.hidden)', { timeout: 3000 });
    await page.click('#regTabIntl');
    assert.match(await page.locator('#regTabIntl').getAttribute('class'), /bg-white/);
    await page.click('#regTabNatl');
    assert.match(await page.locator('#regTabNatl').getAttribute('class'), /bg-white/);
    await page.keyboard.press('Escape');
    results.push({ id: 'HOM-03', page: 'index.html', element: '#registerModal', scenario: 'Registration modal track tabs switch cleanly', status: 'PASS' });

    // 4. Footer Portal Login & CRITICAL Register buttons route cleanly to /register.html & survive reload
    assert.equal(await page.locator('footer a:has-text("Portal Login")').getAttribute('href'), '/portal.html');
    const regSelectors = [
        'header a[href="/register.html"]',
        '#main-content a[href="/register.html"]',
        '#floating-reg-btn'
    ];
    for (const sel of regSelectors) {
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.click(sel);
        await page.waitForURL('**/register.html', { timeout: 5000 });
        assert.ok(page.url().endsWith('/register.html'), `Expected ${sel} to navigate to /register.html, got ${page.url()}`);
        await page.reload({ waitUntil: 'domcontentloaded' });
        assert.match(await page.locator('h1.reg-hero-title').innerText(), /CHOOSE YOUR COMPETITION TRACK/i);
    }
    results.push({ id: 'HOM-04', page: 'index.html', element: 'All Register buttons & Portal footer link', scenario: 'All homepage Register CTAs navigate to /register.html, survive reload & footer routes to /portal.html', status: 'PASS' });
};
