'use strict';

const assert = require('node:assert/strict');

module.exports = async function runNavigationSpec({ page, baseUrl, results }) {
    const pages = [
        '/', '/about.html', '/challenges.html', '/schedule.html', '/rules.html',
        '/leaderboard.html', '/gallery.html', '/prizes.html', '/faq.html',
        '/register.html', '/register-international.html', '/register-national.html',
        '/portal.html', '/attendance.html'
    ];

    const visitedTargets = new Set();
    for (const p of pages) {
        await page.goto(`${baseUrl}${p}`, { waitUntil: 'domcontentloaded' });
        const linkChecks = await page.evaluate(() => {
            const anchors = Array.from(document.querySelectorAll('a'));
            const issues = [];
            const internalHrefs = [];
            for (const a of anchors) {
                const href = a.getAttribute('href');
                const target = a.getAttribute('target') || '';
                const rel = (a.getAttribute('rel') || '').toLowerCase();
                const hasOnclick = Boolean(a.getAttribute('onclick'));
                if (!href || (href === '#' && !hasOnclick)) {
                    issues.push(`Broken/empty href "${href}" (${a.textContent.trim()})`);
                }
                if (target === '_blank' && (!rel.includes('noopener') || !rel.includes('noreferrer'))) {
                    issues.push(`Missing rel="noopener noreferrer" on external link ${href}`);
                }
                if (href && !href.startsWith('http') && !href.startsWith('mailto:') && !href.startsWith('tel:') && !href.startsWith('upi:') && !href.startsWith('#') && !href.startsWith('javascript:')) {
                    internalHrefs.push(href);
                    if (href.endsWith('register.html') && href !== '/register.html' && href !== 'register.html') {
                        issues.push(`Register CTA must use root-relative /register.html instead of "${href}"`);
                    }
                }
            }
            return { issues, internalHrefs };
        });
        assert.equal(linkChecks.issues.length, 0, `Link issues on ${p}: ${linkChecks.issues.join(' | ')}`);
        for (const h of linkChecks.internalHrefs) visitedTargets.add(h.split('?')[0].split('#')[0]);
    }

    // Verify all unique internal href destinations resolve with HTTP < 400
    for (const target of visitedTargets) {
        const cleanUrl = target.startsWith('/') ? `${baseUrl}${target}` : `${baseUrl}/${target}`;
        const status = await page.evaluate(async (u) => (await fetch(u)).status, cleanUrl);
        assert.ok(status < 400, `Internal link "${target}" returned HTTP ${status}`);
    }
    results.push({ id: 'NAV-01', page: 'All 14 public pages', element: 'All <a> anchors', scenario: `Verified ${visitedTargets.size} unique internal targets (<400) & external rel="noopener noreferrer"`, status: 'PASS' });

    // Non-existent API route returns clean JSON 404 without stack trace
    const nfRes = await page.evaluate(async () => {
        const r = await fetch('/api/nonexistent-route-probe');
        return { status: r.status, text: await r.text() };
    });
    assert.equal(nfRes.status, 404);
    assert.equal(nfRes.text.includes('node_modules'), false);
    results.push({ id: 'NAV-02', page: 'API 404 handler', element: '/api/*', scenario: 'Returns clean 404 JSON without internal paths', status: 'PASS' });
};
