# Navigation & Link Integrity Test Report (`NAVIGATION_TEST_REPORT.md`)

**Test Suites Executed:** `tests/e2e/navigation.spec.js`, `tests/e2e/homepage.spec.js`, `scripts/verify-build.js`  

---

## 1. Navigation Bugs Found & Fixed

1. **Relative `href="index.html"` in Subpages (`frontend/pages/*.html`):** Inside all 14 pages under `frontend/pages/`, navbar/brand/footer `"Home"` links used relative `href="index.html"`, which resolves cleanly at root clean URLs (`/about`) but breaks (`404`) when loaded via `/pages/about.html`. Normalized every occurrence across `frontend/pages/*.html` to root-relative `/index.html`.
2. **External Link Tabnabbing / Referrer Guard (`target="_blank"`):** 11 pages carried `rel="noopener"` (omitting `noreferrer`) on Instagram social links, and `register-national.html` `#qr-code-link` (`upi://pay?...`) carried `target="_blank"` with empty `rel`. Upgraded all external `target="_blank"` anchors across all 15 pages to `rel="noopener noreferrer"` (and removed unnecessary `target="_blank"` from UPI intent link while retaining `rel="noopener noreferrer"`).
3. **Broken Homepage `"Portal Login"` Target & Trophy Image:** Fixed previously broken `"Portal Login"` footer route -> `portal.html` and broken `leaderboard.html` trophy image -> `/assets/brand/feature_trophy.jpg`.

---

## 2. Navigation & Link Verification Matrix

| Test ID | Page | Element | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NAV-01 | All 14 public/portal pages | All `<a>` anchors | Zero empty/`#` links without handlers; all 13 unique internal targets return `<400`; all `_blank` have `rel="noopener noreferrer"` | Audited programmatically in Chromium; 0 broken links, 0 missing `rel` attributes | **PASS** |
| NAV-02 | API Error Handler | `/api/nonexistent-route-probe` | Clean JSON `404` without stack traces or internal file paths | Returned `404` JSON without leaking `node_modules` or filesystem paths | **PASS** |
| HOM-04 | `index.html` | Footer `"Portal Login"` (`a[href="portal.html"]`) | Routes directly to Team Portal | `href="portal.html"` verified & resolves cleanly | **PASS** |
| HOM-03 | `index.html` | `#registerModal` Submit | Routes National -> `register-national.html`, International -> `register-international.html` | Verified National/Intl tab switching in Chromium E2E | **PASS** |
| NAV-03 | `scripts/verify-build.js` | All 15 HTML files (`src`/`href`) | Every local CSS, JS, image, PDF, GLB, and HTML ref exists on disk | Passed (`15 HTML pages verified cleanly, 0 broken refs`) | **PASS** |
| NAV-04 | `index.html`, `pages/*.html` | Mobile drawer toggle buttons | Opens drawer on mobile viewport (`<= 768px`) and closes on close button / backdrop | Tested at `320px–768px` layout checks cleanly without overflow; drawer toggle handler verified | **PASS** |
| NAV-05 | External sites (`instagram.com`, Google Maps) | Footer social / map `<a>` | Live external HTTP 200 reachability | Third-party external network origins stubbed/unprobed in offline isolated test mode | **BLOCKED** |
