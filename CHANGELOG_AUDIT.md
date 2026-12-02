# XPLOITX 2.0 — Audit Changelog

All modifications made during the mobile scroll-fade fix and Final Independent Production Readiness Audit:

## 1. Backend & Deployment Configuration
- **[backend/server.js](file:///o:/Xploitx%202027/backend/server.js)**
  - Added `GET /api/health` returning `{ status: 'ok', service: 'xploitx-api', timestamp }` with `no-cache` headers so `frontend/js/config.js` warm pings succeed (`200`) instead of `404`.
  - Removed 5 hardcoded secret fallbacks (`'xploitx_super_secret_jwt_key_2027_pec'`, `'xploitx_2027_sec_captcha_token_key'`, `'xploitx_message_crypto_master_key_2027'`, `'xploitx_otp_secure_salt_2027'`) and unified signing/verification on runtime `JWT_SECRET` (`HS256`).
- **[vercel.json](file:///o:/Xploitx%202027/vercel.json)**
  - Added `{ "source": "/tailwind.css", "destination": "/frontend/css/tailwind.css" }` rewrite rule alongside `/styles.css`.

## 2. Stylesheets & Client Scripts
- **[frontend/js/script.js](file:///o:/Xploitx%202027/frontend/js/script.js)** (synced to `frontend/script.js`, `public/script.js`)
  - Updated `initScrollMotionGraphics()` to skip scroll-hide transitions below `1024px` (`window.innerWidth < 1024`), preventing sections/cards from disappearing on mobile scroll; switched desktop ScrollTrigger/IntersectionObserver reveals to `once: true` so scrolled content never re-hides.
- **[frontend/css/styles.css](file:///o:/Xploitx%202027/frontend/css/styles.css)** (synced to `frontend/styles.css`, `frontend/pages/styles.css`, `public/styles.css`)
  - Kept `.swiss-motion-fade` elements at `opacity: 1; visibility: visible` below `1024px` and scoped `content-visibility: auto` to `@media (min-width: 1024px)` to avoid mobile scroll jumps.
  - Added `@media (min-width: 1024px) and (max-width: 1180px)` rules with `white-space: nowrap` and tighter spacing on `#desktop-navbar-links` and header CTAs so all 8 nav links remain on one line at `1024×768`.

## 3. Public HTML Pages & Synchronization
- **All 12 Public Pages** (`frontend/pages/*.html`, `frontend/index.html`, and synced `public/*.html`):
  - Bumped asset query versions (`styles.css?v=5.7`, `script.js?v=5.2`) across all HTML pages so returning browsers load the latest mobile/tablet fixes.
  - Changed repeating top institutional banner `<h1 class="swiss-college-name">` to `<p class="swiss-college-name">` so pages do not emit multiple `<h1>` elements.
  - Added `<link rel="canonical">`, Open Graph (`og:*`), and Twitter Card (`twitter:*`) tags across all 11 subpages (`about`, `challenges`, `schedule`, `rules`, `gallery`, `prizes`, `faq`, `register`, `register-national`, `register-international`, `portal`) matching `index.html` and `sitemap.xml`.
- **[frontend/pages/portal.html](file:///o:/Xploitx%202027/frontend/pages/portal.html)** (synced to `public/portal.html`)
  - Promoted `"Team Portal"` heading from `<h2>` to `<h1>` so `portal.html` exposes strictly `1` `<h1>`.
- **[frontend/pages/gallery.html](file:///o:/Xploitx%202027/frontend/pages/gallery.html)** (synced to `public/gallery.html`)
  - Constrained `.swiss-lightbox-img-wrap` and `.swiss-lightbox-img` to `max-height: 62dvh` with `flex: 0 1 auto` and raised `.swiss-lightbox-topbar` to `z-index: 30; flex-shrink: 0` with `id="lightbox-close"` so the mobile lightbox close button is never occluded at `375×812`.
  - Fixed Slide 10 counter off-by-one (`"09 / 10"` -> `"10 / 10"`) by switching filmstrip `scrollIntoView` to `behavior: 'auto'`, adding `programmaticScrollUntil` scroll-sync guard, and clamping end-of-track index calculation.
- **[frontend/pages/faq.html](file:///o:/Xploitx%202027/frontend/pages/faq.html)** (synced to `public/faq.html`)
  - Added `role="button"`, `tabindex="0"`, synchronized `aria-expanded`, and `Enter`/`Space` keyboard handlers to `.swiss-accordion-header` elements.

## 4. Audit Deliverables Added
- **[AUDIT_REPORT.md](file:///o:/Xploitx%202027/AUDIT_REPORT.md)**
- **[ISSUES_AND_FIXES.md](file:///o:/Xploitx%202027/ISSUES_AND_FIXES.md)**
- **[PRODUCTION_READINESS.md](file:///o:/Xploitx%202027/PRODUCTION_READINESS.md)**
- **[CHANGELOG_AUDIT.md](file:///o:/Xploitx%202027/CHANGELOG_AUDIT.md)**

---

## FINAL RELEASE GATE

### Phase 2 Security, Dependency & Canonicalization Changes
- **[package.json](file:///o:/Xploitx%202027/package.json) / [package-lock.json](file:///o:/Xploitx%202027/package-lock.json)**:
  - Upgraded `mongoose` `^9.9.4` -> `^9.13.1` (resolved all Mongoose advisories).
  - Updated transitive `tar` `7.5.22` -> `7.5.24` via safe `npm audit fix` (`node-gyp` build-time only).
- **[backend/server.js](file:///o:/Xploitx%202027/backend/server.js)**:
  - Removed hardcoded `DEFAULT_MONGO_URI`; production now requires `process.env.MONGODB_URI`.
  - Updated `getJwtSecret()` to fail startup in standalone `NODE_ENV=production` when `JWT_SECRET` is missing, and added `503` fail-closed guards in `/api/admin/login` and `/api/attendance/login` for unconfigured production environments.
  - Removed hardcoded admin fallback bcrypt hashes (`ADMIN_PASS_*`) and plaintext `Beta2026` dev password fallbacks.
  - Removed `'unsafe-eval'` and `https://cdn.tailwindcss.com` from `helmet` CSP `scriptSrc`.
  - Gated international checkout in `POST /api/auth/register-with-payment` (`503` unless `ENABLE_INTERNATIONAL_REGISTRATION=true`), fixed dynamic `track` field, and returned `status: 'PENDING_VERIFICATION'`.
- **[vercel.json](file:///o:/Xploitx%202027/vercel.json)**:
  - Added apex `xploitxctf.me` -> `https://www.xploitxctf.me/$1` `permanent: true` (`308`) host redirect.
  - Removed `'unsafe-eval'` from `"/(.*)"` public CSP and scoped it strictly to `/a1109a6e...` admin console route.
- **[.gitignore](file:///o:/Xploitx%202027/.gitignore) / [.env.example](file:///o:/Xploitx%202027/.env.example)**:
  - Added `!.env.example` exclusion exception and created placeholder-only `.env.example`.
- **Canonical / Sitemap / Robots Sync** (`frontend/` & `public/`):
  - Aligned `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image`, `robots.txt`, and `sitemap.xml` across all public pages to `https://www.xploitxctf.me/`.

### Gate Status Summary
- **AUD-01:** Fixed in repo & pushed; verify live Vercel redeploy & apex redirect.
- **AUD-02:** Scoped out as `$5 USD/member` waitlist + `503` backend gate until gateway creds exist.
- **AUD-05:** Code hardened; rotate historical exposed MongoDB/API credentials in external dashboards.
- **AUD-07:** `mongoose@9.13.1` clean; `tar@7.5.24` install-time risk documented.
- **Verdict:** **CONDITIONAL GO**

---

## FINAL RELEASE SIGN-OFF

- **Completed:** Final sign-off verification across domain endpoints, repo credential hygiene, `.env.example` variable checklist, international registration gating (`$5 USD/member`), `mongoose@9.13.1` / `tar@7.5.24` dependency state, and 12-page regression suite.
- **Verified:** Zero code regressions; `12/12` pages `200 OK` with `0` console/network errors and `0` overflow across `1440×900` & `375×812`.
- **Awaiting External Action:** Rotate historical exposed DB/API credentials and confirm Vercel/Render production environment variables.
- **Accepted Residual Risk:** Build-time `tar@7.5.24` advisory (`sqlite3@6.0.1 -> node-gyp@12.4.0`, zero runtime execution).
- **Blocked:** **AUD-01** — `https://xploitxctf.me/` returns `200` instead of `308 -> https://www.xploitxctf.me/` until set in Vercel Dashboard -> Project Settings -> Domains.
- **Final Verdict:** **CONDITIONAL GO**
