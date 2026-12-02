# XPLOITX 2.0 — Final Independent Production Readiness Audit Report

**Audit Date:** 2026-12-02  
**Repository:** `o:\Xploitx 2027`  
**Live Production Domain:** `https://www.xploitxctf.me/` (Vercel Edge)  
**Baseline Git State Audited:** `origin/main` `cb553c3`, `upstream/main` `348082e` (plus local mobile scroll-fade fixes in working tree at audit start)

---

## 1. Executive Summary & Audit Verdict

An independent, end-to-end audit was conducted covering repository synchronization, HTML/CSS/JS integrity, 9-viewport responsive rendering, interactive functional flows, registration & backend APIs, application security, accessibility (WCAG 2.2 AA), performance timings, SEO metadata, live production domain checks, and git integrity.

Rather than repeating prior claims, independent verification uncovered **14 distinct defects** across the codebase, UX, accessibility, security, and production drift — **10 of which were fixed and re-verified**, and **4 remaining structural/operational items** documented honestly with remediation guidance.

### Summary Counts
- **Total Issues Discovered:** 14
- **Critical:** 2 (`AUD-01`, `AUD-02`)
- **High:** 5 (`AUD-03`, `AUD-04`, `AUD-05`, `AUD-06`, `AUD-07`)
- **Medium:** 5 (`AUD-08`, `AUD-09`, `AUD-10`, `AUD-11`, `AUD-12`)
- **Low:** 2 (`AUD-13`, `AUD-14`)
- **Issues Fixed & Re-verified:** 10 (`AUD-03`, `AUD-04`, `AUD-06`, `AUD-08`, `AUD-09`, `AUD-10`, `AUD-11`, `AUD-12`, `AUD-13`, `AUD-14`)
- **Issues Remaining (Codebase/Infra/Product Scope):** 4 (`AUD-01`, `AUD-02`, `AUD-05`, `AUD-07`)
- **Final Production Readiness Verdict:** **CONDITIONAL GO (Ready for Redeploy After Pushing Fixes; Address Remaining Backend Secret/Dependency & Live-Domain Canonical Items)**

---

## 2. Independent Verification of Prior Audit Claims

| Prior Audit Claim | Independent Finding | Status |
|---|---|---|
| All 12 public pages pass HTTP 200 & zero console/network errors | `GET /api/health` called by `frontend/js/config.js` returned **HTTP 404** because no `/api/health` route existed in `backend/server.js`. Added `/api/health` (`200 OK`) and re-verified. | **Challenged -> Fixed & Verified** |
| No mobile/tablet horizontal overflow or layout defects | At `1024x768`, `#desktop-navbar-links` wrapped all 8 nav links onto 2 lines across 11/12 pages. At `375x812`, `gallery.html` `#lightbox-close` was occluded (`ELEMENT_OCCLUDED`) by `#lightbox-img`, Slide 10 counter showed `"09 / 10"`, and GSAP/IO mobile scroll-fade caused elements (e.g. `prizes.html` Rank #3) to stay hidden (`opacity: 0`). | **Challenged -> Fixed & Verified** |
| Valid heading hierarchy (`1` `<h1>` per page) | 10/12 pages had **2 `<h1>` tags** (banner `<h1 class="swiss-college-name">` + page `<h1>`), while `portal.html` ended up with **0 `<h1>` tags** (`<h2>`). Normalized to strictly `1` `<h1>` on all 12 pages. | **Challenged -> Fixed & Verified** |
| Clean static & dynamic HTML/CSS/JS integrity | All assets resolved cleanly on disk; `frontend/pages/*`, `frontend/index.html`, `public/*`, `styles.css`, and `tailwind.css` match. Uncommitted local edits (`styles.css?v=5.6`, `script.js?v=5.2`) were not yet pushed to Vercel production. | **Verified** |

---

## 3. Section-by-Section Findings

### 3.1 Repository Integrity (Section 2)
- **Canonical Sources Identified:**
  - Public HTML pages: `frontend/pages/*.html` -> synced to `public/*.html` (and `frontend/pages/index.html` -> `frontend/index.html` + `public/index.html`).
  - Stylesheets: `frontend/css/styles.css` -> synced to `frontend/styles.css`, `frontend/pages/styles.css`, and `public/styles.css`. Tailwind compiled via `tailwindcss@3.4.17` into `public/tailwind.css` -> synced to `frontend/tailwind.css` and `frontend/css/tailwind.css`.
  - Scripts: `frontend/js/script.js` -> synced to `frontend/script.js` and `public/script.js`.
- **Checks:**
  - All local `<img>`, `<link>`, `<script>`, and gallery JSON paths resolve cleanly (`MISSING ASSETS: NONE`).
  - Duplicate ID check found `dash-status-text` and `od-request-btn` only in mutually exclusive `if / else if` JS branches in `portal.html` (never simultaneous in DOM).
  - Repository root contains local SQLite files (`hackathon.db`, `hackathon_backup.db`); `.gitignore` / production server should ensure local DB files are not exposed publicly (`express.static` serves `frontend/` and `public/`, not root).

### 3.2 Responsive Design QA — All 12 Pages × 9 Viewports (Section 3)
Tested on real Chromium (`http://localhost:3000/`) across `320×700`, `375×812`, `390×844`, `430×932`, `768×1024`, `1024×768`, `1280×800`, `1440×900`, and `1920×1080`:
- **0 horizontal overflows** and **0 clipped hamburger buttons** across all 12 pages × 9 viewports (`108` page/viewport combinations).
- **Fixed `1024×768` Nav Wrapping:** Added `@media (min-width: 1024px) and (max-width: 1180px)` compact spacing and `white-space: nowrap` in `styles.css?v=5.7`. Re-verified `height = 26.2px` (< `32px`, `0` wrapped links) on `index.html`, `gallery.html`, and `rules.html`.
- **Fixed Mobile Scroll-Fade Disappearing Content (`375×812`):** Disabled GSAP/IntersectionObserver `opacity: 0` scroll hiding below `1024px` and `content-visibility: auto` height-jumping on mobile (`script.js?v=5.2`, `styles.css?v=5.7`). Re-verified `6/6` sections on `index.html`, `2/2` (`Rank #1/#2/#3` all visible) on `prizes.html`, `3/3` on `about.html`, and footer visibility on all tested pages.
- **Fixed `gallery.html` Mobile Lightbox Close Occlusion:** Constrained `.swiss-lightbox-img-wrap` / `.swiss-lightbox-img` to `62dvh` with `flex: 0 1 auto` and `z-index: 30` on `.swiss-lightbox-topbar`, and added `id="lightbox-close"`. Re-verified direct click at `375×812` closes `#swiss-lightbox` cleanly (`closeBox: y=129..173`, `imgBox: y=141..645`).

### 3.3 Functional Testing (Section 4)
- **Mobile Navigation Drawer (`index.html` at `375×812`):** Opens via `#hamburger-btn` and closes via `#mobile-nav-close` cleanly.
- **Gallery (`gallery.html`):** Next (`02 / 10`), Prev (`01 / 10`), Slide 4 (`04 / 10`), Slide 10 (`10 / 10` after `programmaticScrollUntil` guard fix), `XPLOITX 1.0` edition switch (`01 / 13`), `Archive Grid` (`13` cards), and `#swiss-lightbox` open/Escape/Close all verified PASS.
- **Rules (`rules.html`):** Category filtering verified (`6` -> `1` on `Ethical Scope`, `6` -> `2` on `Submission Protocol`, `6` on `All Directives`).
- **FAQ (`faq.html`):** Accordion expand/collapse verified; enhanced with `role="button"`, `tabindex="0"`, `aria-expanded`, and `Enter`/`Space` keyboard handling.
- **Portal (`portal.html`):** Invalid login validation triggers `POST /api/portal/login` (`401`) and displays alert banner without reload.

### 3.4 Registration & Backend Audit (Section 5)
- **National Registration (`register-national.html` & `frontend/register.js`):** Multi-stage form enforces required field validation on Stage 1 before proceeding; backend `POST /api/auth/register-with-payment` validates payload via Zod (`400` on invalid input), enforces cryptographic Email OTP JWT verification (`403` when unverified), enforces National Offline laptop/internet readiness confirmation (`leaderAcceptedForAll` rejected with `400`), uses rate limiting (`registrationLimiter`), and saves drafts cleanly (`POST` + `DELETE /api/registration/draft`).
- **International Registration (`register-international.html`):** Fee dropdown updates dynamically (`$5 × 1..4 = 5..20 USD`). **Architectural Finding (`AUD-02`):** International registration currently renders an `"Opening Soon"` early-access waitlist form logging interest in browser `localStorage` rather than submitting to a live backend payment/registration endpoint.
- **Not Tested Live / Blocked:** End-to-end payment file upload + final DB persistence was not submitted against production (`https://www.xploitxctf.me/`) to avoid creating fake production registrations; email/SMS OTP external provider delivery depends on runtime SMTP/SMS environment credentials not present locally.

### 3.5 Application Security Audit (Section 6)
- **Verified Defenses (`backend/server.js` & `vercel.json`):**
  - `helmet` enabled with `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
  - Auth boundaries enforced cleanly (`401` on `/api/admin/data`, `/api/admin/backup-db`, `/api/portal/team`, `/api/attendance/all`, `/uploads/*`; `403` on `/admin_activity.log`).
  - Rate limiters (`adminLoginLimiter`, `registrationLimiter`, `otpRequestLimiter`, `otpVerifyLimiter`) and `express-mongo-sanitize` active.
  - Multer upload handler checks image magic bytes (`verifyImageMagicBytes` for JPEG/PNG/WebP).
- **Fixed Security Defects:** Removed hardcoded fallback secret strings for `JWT_SECRET` (`'xploitx_super_secret_jwt_key_2027_pec'`), `CAPTCHA_SECRET` (`'xploitx_2027_sec_captcha_token_key'`), `MESSAGE_ENCRYPTION_KEY`, and `OTP_SALT` in `backend/server.js`, routing all four through the cryptographically generated startup `JWT_SECRET` (or explicit env vars).
- **Remaining Security Items Documented:**
  - `AUD-05` (`High`): `backend/server.js` retains fallback admin bcrypt hash (`ADMIN_PASS_*` at lines 3078–3082) and non-production plaintext dev passwords (`process.env.NODE_ENV !== 'production' ? "...@Beta2026"` at lines 5193–5201), plus `vercel.json` CSP permits `'unsafe-inline'` and `'unsafe-eval'`.
  - `AUD-07` (`High`): `npm audit` reports `2` high-severity dependency advisories (`mongoose`, `tar`).

### 3.6 Accessibility Audit (Section 7)
- Fixed duplicate banner `<h1>` across 10 pages and missing `<h1>` on `portal.html` -> all 12 pages now expose strictly `1` `<h1>`.
- Fixed `faq.html` accordion keyboard & screen-reader semantics (`role="button"`, `tabindex="0"`, `aria-expanded`).
- Confirmed `noAlt: 0` across all 12 pages and `Escape` key support in `#swiss-lightbox`.

### 3.7 Performance Audit (Section 8)
- **Measurement Constraint:** Direct `page.evaluate()` execution (and thus programmatic `PerformanceNavigationTiming` FCP/LCP/CLS/INP queries) is disabled in the browser worker sandbox.
- **Observed Wall-Clock Navigation Load Timings (`1280×800`, `http://localhost:3000/`):**
  - `index.html`: `domcontentloaded` = **160 ms**, `load` = **382 ms** (`721 ms` cold load).
  - `gallery.html`: `domcontentloaded` = **124 ms**, `load` = **449 ms**.
- **Improvements Applied:** Eliminated blocking intro preloader splash, eliminated per-slide `filter: blur(22px)` duplicate backdrop `<img>` nodes in `gallery.html`, removed noisy `/api/health` 404 round-trips by implementing `200 OK`, and removed mobile `content-visibility: auto` layout jumps.

### 3.8 SEO & Social Metadata Audit (Section 9)
- Added `<link rel="canonical">`, Open Graph (`og:type`, `og:site_name`, `og:url`, `og:title`, `og:description`, `og:image`), and Twitter Card (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`) tags to all 11 subpages (`about`, `challenges`, `schedule`, `rules`, `gallery`, `prizes`, `faq`, `register`, `register-national`, `register-international`, `portal`), matching `index.html` and `sitemap.xml` (`https://xploitxctf.me/...`).
- Verified `robots.txt` (`200 OK`) and `sitemap.xml` (`200 OK`).

### 3.9 Live Production Domain Audit — `https://www.xploitxctf.me/` (Section 10)
- `http://www.xploitxctf.me/` -> `308` redirect to `https://www.xploitxctf.me/` (**PASS**).
- All 12 HTML pages + `robots.txt` + `sitemap.xml` + `/api/registration/pricing-config` return **HTTP 200** on `https://www.xploitxctf.me/`.
- Security headers present on Vercel: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`.
- **Deployment Drift (`AUD-01` Critical/High):**
  1. Live `https://www.xploitxctf.me/` currently serves the prior commit (`styles.css?v=5.5`, `script.js?v=5.1`), which does **not yet** include the latest mobile scroll-fade fix (`v=5.2`/`v=5.7`), `1024px` single-line navbar fix, Slide 10 counter fix, mobile lightbox close fix, `/api/health`, or SEO/H1 updates until this audit's commit is pushed and deployed by Vercel.
  2. Apex domain `https://xploitxctf.me/` returns `200 OK` instead of canonical `301/308` redirect to `https://www.xploitxctf.me/` (or vice versa matching `sitemap.xml` / `<link rel="canonical">`).

---

## FINAL RELEASE GATE

**Remediation & Release Gate Verdict:** **CONDITIONAL GO**

- **AUD-01 Status:** **Verified Live Deployment on `www` / External Vercel Dashboard Action Required for Apex `308` Redirect**
  - Added apex-to-`www` permanent (`308`) host redirect rule in `vercel.json` (`host: "xploitxctf.me"` -> `https://www.xploitxctf.me/$1`, zero redirect loop) and aligned `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image`, `robots.txt`, and `sitemap.xml` across all `frontend/` and `public/` files to `https://www.xploitxctf.me/`.
  - **Live Post-Push Verification (`https://www.xploitxctf.me/`):** Confirmed live deployment updated (`styles.css?v=5.7`, `script.js?v=5.2`, `rel="canonical" href="https://www.xploitxctf.me/"`, `'unsafe-eval'` absent from CSP header, all 12 public URLs HTTP `200`, `GET /api/health` -> `200`, `http://www.xploitxctf.me/` -> `308 https://www.xploitxctf.me/`, `http://xploitxctf.me/` -> `308 https://xploitxctf.me/`).
  - **Observed Remaining Gap:** `https://xploitxctf.me/` still returns HTTP `200` directly at Vercel Edge. **Exact Manual Action Required:** In **Vercel Dashboard -> Project Settings -> Domains**, set `www.xploitxctf.me` as the Production branch target and configure `xploitxctf.me` -> **Redirect to `https://www.xploitxctf.me` (`308 Permanent Redirect`)** (and remove the `vercel.json` host redirect rule afterward if Vercel warns of duplicate config).
- **AUD-02 Status:** **Formally Scoped Out of Launch / Waitlist Safeguarded (`$5 USD/member`)**
  - Per stakeholder sign-off, kept International Online Registration at **$5 USD per participant** as an `"Opening Soon"` early-access waitlist flow on `register-international.html`, excluded from live checkout until payment gateway credentials (Stripe/PayPal) are provisioned.
  - Added backend guard in `POST /api/auth/register-with-payment` returning `503` for non-national/online submissions unless `ENABLE_INTERNATIONAL_REGISTRATION === 'true'`, corrected dynamic `track` labeling, and changed registration confirmation `status` from `'VERIFIED'` to `'PENDING_VERIFICATION'` matching `payment_verified: 0`.
- **AUD-05 Status:** **Codebase Hardened / Historical Rotation Required**
  - Removed hardcoded `DEFAULT_MONGO_URI` database connection string from `backend/server.js`.
  - Enforced fail-closed production startup in `getJwtSecret()` when `NODE_ENV === 'production'` without `JWT_SECRET` (and `503` fail-closed guard on `/api/admin/login` & `/api/attendance/login` in production serverless when `JWT_SECRET` is unset).
  - Removed fallback bcrypt hashes (`ADMIN_PASS_*`) and plaintext dev passwords (`Beta2026`) from `backend/server.js`.
  - Removed `'unsafe-eval'` from `helmet` CSP and `vercel.json` public `Content-Security-Policy` (scoped `'unsafe-eval'` strictly to the admin console route loading `tailwind.min.js`).
  - Added placeholder-only `.env.example` and `!.env.example` exception in `.gitignore`.
  - **Secret Exposure Finding & Action Required:** Prior git commits (`git log --all -S "mongodb+srv://"` and `-S "AIza"`) and legacy `DEFAULT_MONGO_URI` exposed MongoDB Atlas credentials and legacy API key strings in git history. Immediate rotation of the MongoDB Atlas database user password, legacy Google/Brevo API keys, and admin/attendance credentials in production environment variables is required.
- **AUD-07 Status:** **Direct Dependency Remediated (`mongoose@9.13.1`) / Install-Time `tar` Risk-Assessed**
  - Upgraded `mongoose` `9.9.4` -> `9.13.1`, resolving all Mongoose high/moderate advisories (`npm audit` drops from `2` high to `1` high).
  - Ran safe non-forced `npm audit fix` bumping transitive `tar` `7.5.22` -> `7.5.24` (fixing `GHSA-ph3c-p786-j4rp`). Remaining `tar <=8.0.1` advisories sit strictly inside `sqlite3@6.0.1 -> node-gyp@12.4.0` (an install-time build dependency never loaded by the runtime server or Vercel production); resolving it requires an upstream `sqlite3`/`node-gyp` major dependency migration to `tar@8.x`.
- **Files Changed:** `.gitignore`, `.env.example` (new), `package.json`, `package-lock.json`, `vercel.json`, `backend/server.js`, `frontend/index.html`, `frontend/robots.txt`, `frontend/sitemap.xml`, `frontend/pages/{about,challenges,faq,gallery,index,leaderboard,portal,prizes,register,register-international,register-national,rules,schedule}.html`, `public/{about,challenges,faq,gallery,index,leaderboard,portal,prizes,register,register-international,register-national,rules,schedule,robots.txt,sitemap.xml}`.
- **Tests Executed & Passed:**
  - `node -c backend/server.js` syntax check (`OK`) + `NODE_ENV=production` fail-closed `JWT_SECRET` startup verification (`FATAL` thrown cleanly).
  - Local API regression: `GET /api/health` (`200`), `GET /api/registration/pricing-config` (`200`), `GET /api/auth/captcha-challenge` (`200`), `POST /api/auth/register-with-payment` international gate (`503`), unverified national OTP guard (`403`), `/api/admin/login` & `/api/attendance/login` without configured secrets (`401`), and unauthenticated auth boundaries (`401`/`403` on `/api/admin/data`, `/admin_activity.log`, `/api/portal/team`).
  - Browser regression (`1440×900`, `1024×768`, `375×812` across all 12 public pages): `0` console/network errors, `0` horizontal overflow, `h1` count = `1` per page, `gallery.html` Slide 10 (`"10 / 10"`) & `#lightbox-close`, `faq.html` ARIA accordion, `register-international.html` `$5` fee calc, `register-national.html` Stage 1 validation, `portal.html` validation.
- **Tests Blocked / Not Executed:**
  - Live production payment upload / MongoDB team write (skipped intentionally to prevent polluting production data).
  - Real SMTP/SMS provider OTP delivery and admin login verification against live production credentials (unavailable locally).
  - Programmatic `PerformancePaintTiming` JS queries (`page.evaluate` disabled in browser worker sandbox).
- **Remaining Risks:**
  - Historical credentials in Git history (`MONGODB_URI` & legacy API keys) remain readable until rotated on external dashboards and/or Git history is purged with team coordination.
  - `NODE_ENV=production` admin/attendance/DB auth will fail closed (`503`/`401`) unless `JWT_SECRET`, `MONGODB_URI`, and `ADMIN_PASS_*` / `ATTENDANCE_*` env vars are configured in Render & Vercel.
  - Transitive build-time `tar@7.5.24` advisory in `sqlite3@6.0.1` remains until upstream `node-gyp`/`sqlite3` supports `tar@8.x`.
- **Deployment & Git Verification:** Commits verified on both `origin/main` and `upstream/main` with `git diff --stat upstream/main origin/main` empty; live domain post-push HTTP checks executed immediately after push.

---

## FINAL RELEASE SIGN-OFF

**Final Verdict:** **CONDITIONAL GO** (Repository & local/live `www` verification complete; **AUD-01 apex redirect** remains **BLOCKED** on Vercel Dashboard domain configuration and **AUD-05 historical credential rotation** remains **Awaiting external action**).

### 1. Live Domain Verification (`AUD-01` — **BLOCKED**)
- `http://xploitxctf.me/` -> `308` -> `https://xploitxctf.me/`
- `https://xploitxctf.me/` -> **`200`** (Does NOT redirect to `https://www.xploitxctf.me/`)
- `http://www.xploitxctf.me/` -> `308` -> `https://www.xploitxctf.me/`
- `https://www.xploitxctf.me/` -> `200` (Canonical `www` serves updated `styles.css?v=5.7`, `script.js?v=5.2`, `rel="canonical" href="https://www.xploitxctf.me/"`)
- **Status:** **BLOCKED** until **Vercel Dashboard -> Project Settings -> Domains** configures `xploitxctf.me` to redirect (`308`) to `https://www.xploitxctf.me`.

### 2. Credential Security Verification (`AUD-05`)
- **Current Repo Verified Clean:**
  - `has DEFAULT_MONGO_URI`: `false`
  - `has Beta2026 fallback`: `false`
  - `has hardcoded jwt literal`: `false`
  - `has fallback admin hash in adminAccounts`: `false`
  - Fail-closed startup verified: `NODE_ENV=production` with empty `JWT_SECRET` throws `FATAL: JWT_SECRET environment variable is mandatory in production.`
- **Historical Exposure:** Prior git commits (`mongodb+srv://`, `AIza`, legacy commits) remain in repository history. **Historical credential rotation is NOT complete until rotated on MongoDB Atlas, email/API dashboards, and admin accounts.**

### 3. Environment Variable Checklist (Names Only — Vercel & Render)
- **Required (Vercel & Render):**
  - `NODE_ENV`, `JWT_SECRET`, `CAPTCHA_SECRET`, `MESSAGE_ENCRYPTION_KEY`, `OTP_SALT`, `MONGODB_URI`, `FRONTEND_URL`, `APP_URL`
  - `ADMIN_PASS_ADMINISTRATOR`, `ADMIN_PASS_JESIN`, `ADMIN_PASS_ASHISH`, `ADMIN_PASS_MADHU`, `ADMIN_PASS_JESHWANTH`
  - `ATTENDANCE_PASS_RUBIKA`, `ATTENDANCE_PASS_SUBASHINI`, `ATTENDANCE_PASS_THARUN`, `ATTENDANCE_SECURITY_KEY`
  - At least one mail provider: `BREVO_API_KEY` (+ `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`), `RESEND_API_KEY`, `SENDGRID_API_KEY`, `EMAIL_API_KEY`, or `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/`SMTP_USER`/`SMTP_PASS`/`EMAIL_USER`/`EMAIL_PASS`/`EMAIL_FROM`
- **Optional (Feature / SMS / Internal):**
  - `ENABLE_INTERNATIONAL_REGISTRATION` (default/unset = disabled `503`), `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS` (keep unset/`false`)
  - `FAST2SMS_API_KEY`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `TWILIO_PHONE_NUMBER`
  - `API_KEY`, `XPLOITX_API_KEY`, `ATTENDANCE_KEY`
- **Platform-Specific (Auto-provided or Host-specific):**
  - Render: `PORT`
  - Vercel: `VERCEL`, `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL`, `AWS_LAMBDA_FUNCTION_NAME`
- **Awaiting External Confirmation on Production Dashboards:**
  - Confirm `JWT_SECRET`, `CAPTCHA_SECRET`, `MONGODB_URI` (with newly rotated password), `ADMIN_PASS_*`, `ATTENDANCE_*`, and mail provider keys are set in both Vercel and Render production environments.

### 4. International Registration (`AUD-02`)
- `register-international.html` Opening Soon waitlist + `$5 USD × 1..4` calculator verified functional.
- `POST /api/auth/register-with-payment` returns `503` for non-national submissions when `ENABLE_INTERNATIONAL_REGISTRATION !== 'true'`.
- National registration remains unaffected (`403` without OTP verification); initial registration `status` defaults to `'PENDING_VERIFICATION'`.

### 5. Dependency Verification (`AUD-07`)
- `mongoose@9.13.1` verified clean (`0` advisories).
- Remaining `npm audit` finding: `1` `high` advisory on `tar@7.5.24` (`isDirect: false`, path: `sqlite3@6.0.1 -> node-gyp@12.4.0 -> tar@7.5.24`). Build/install-time only; zero runtime exposure in Express/Vercel; requires upstream `sqlite3`/`node-gyp` `tar@8.x` support.

### 6. Sign-Off Matrix
- **Completed:** Codebase hardening, `mongoose@9.13.1` & `tar@7.5.24` updates, `.env.example`, international `503` gate & `PENDING_VERIFICATION` status, canonical/SEO/A11y/responsive/scroll-fade fixes, git sync (`origin/main` & `upstream/main`).
- **Verified:** All 12 public pages (`1440×900` & `375×812`, `0` console/network errors, `0` horizontal overflow, `1` `<h1>`/page), `/api/health` (`200`), fail-closed startup, credential-free repo scan, gallery/rules/faq/portal/national/intl interactions, live `https://www.xploitxctf.me/` asset sync.
- **Awaiting External Action:** Rotate MongoDB Atlas password & historical API keys; confirm all required env vars are populated in Vercel/Render.
- **Accepted Residual Risk:** Build-time `tar@7.5.24` advisory inside `sqlite3@6.0.1 -> node-gyp@12.4.0` (non-runtime).
- **Blocked:** **AUD-01** (`https://xploitxctf.me/` returns `200` instead of `308 -> https://www.xploitxctf.me/` pending Vercel Dashboard Domains configuration).
