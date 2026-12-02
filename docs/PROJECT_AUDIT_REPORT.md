# XPLOITX INTERNATIONAL 2027 — Project & Codebase Audit Report

**Audit Scope:** Full-stack repository (`frontend/`, `backend/`, `api/`, `shared/`, `config/`, `scripts/`, `tests/`, `.github/`, root configuration)  
**Baseline Git Reference:** Branch `baseline` (`8610395`)  
**Remediation Branch:** `feat/production-readiness`  

---

## 1. Executive Summary

An exhaustive repository, frontend, backend, database, security, and deployment audit was conducted across the XPLOITX International 2027 platform. The baseline repository suffered from exposed production credentials in source/README files, a monolithic 4,300+ line `backend/server.js`, over 400 duplicated static asset and script copies across `public/`, `backend/assets/`, root PNGs, and flat `frontend/` folders, missing dual-mode database parity between MongoDB and SQLite, insecure direct object references, broken SMS/email capability reporting, unauthenticated payment-proof leakage vectors, and several broken frontend-backend API bindings.

All codebase defects have been systematically remediated in-place while preserving XPLOITX visual branding, pricing tiers (`INR 150 / 300 / 450 / 600`), event schedule (`15 - 16 February 2027`), and International Online waitlist behavior. External infrastructure secrets that existed prior to audit remediation still require credential rotation by the project owner (documented in Section 4).

---

## 2. Repository & Codebase Findings Matrix

| ID | File / Path | Issue Description | Severity | Impact | Remediation Status | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUD-01 | `README.md`, `backend/server.js` (baseline) | Hardcoded MongoDB Atlas credentials, plaintext password examples, and default admin bcrypt hashes shipped in repo | **Critical** | Unauthenticated DB takeover & admin compromise | **FIXED in Code** (removed hardcoded credentials, moved to env templates); **Owner Rotation Required** | `scripts/verify-build.js` secret scanner (`0 secret leaks`) |
| AUD-02 | `public/`, `backend/assets/`, `backend/package.json`, root `*.png`, `frontend/pages/styles.css`, `frontend/pages/tailwind.css`, `frontend/*.jpeg` | 401 duplicate/orphan static files and duplicate package manifest causing asset drift and broken relative links | **High** | Deployment bloat, mismatched styles/scripts between `public/` and `frontend/` | **FIXED** (removed duplicate directories/files; canonical paths `/css/`, `/js/`, `/assets/`) | `npm run build` asset integrity check (`15 HTML pages verified cleanly, 0 broken refs`) |
| AUD-03 | `backend/server.js` | Monolithic single-file backend mixing config, DB initialization, crypto, controllers, and routes | **High** | Hard to audit, test, or maintain across Vercel Serverless functions | **FIXED** (modularized into `backend/src/{config,controllers,middleware,models,routes,security,services,utils,validators}/app.js`) | `scripts/verify-syntax.js`, unit & integration test suites |
| AUD-04 | `backend/src/config/env.js` (`isEmailConfigured`) | Email capability check omitted unauthenticated local/relay `SMTP_HOST` configuration | **Medium** | `capabilities.emailOtpEnabled` inaccurately reported `false` under relay SMTP | **FIXED** (`isEmailConfigured()` checks `BREVO_API_KEY`, `RESEND_API_KEY`, `SENDGRID_API_KEY`, `SMTP_HOST`, or `EMAIL_USER+EMAIL_PASS`) | Unit/Integration tests with RFC 5321 local SMTP server |
| AUD-05 | `frontend/js/register.js` (`verifyEmailOtp`) | Checked `data.verificationToken` instead of backend response field `data.emailVerificationToken` | **Critical** | Stage 4 registration POST failed with HTTP `403` even after Stage 1 Email OTP verification succeeded | **FIXED** (`emailVerificationToken = data.emailVerificationToken || data.verificationToken || ''`) | Verified in headless Chromium Playwright E2E Stage 1 -> Stage 5 |
| AUD-06 | `frontend/pages/a1109a6e...html`, `frontend/pages/attendance.html` (`API_BASE_URL`) | Forced `http://localhost:3000` whenever served over localhost/LAN on any port != `3000` | **High** | Broken API calls behind reverse proxies, Vercel previews, custom dev ports, or automated test servers | **FIXED** (same-origin `''` over HTTP/HTTPS; `:3000` fallback restricted to `file:` and Live Server `5500/5501`) | Playwright E2E Admin & Attendance terminal login on ephemeral port |
| AUD-07 | `frontend/pages/a1109a6e...html` (`loadData`) | Assigned `{ success, teams, stats }` JSON wrapper directly to `window.teamsData` instead of extracting `payload.teams` | **Critical** | `window.teamsData.find is not a function` crash in Admin verification modal | **FIXED** (`Array.isArray(payload) ? payload : (payload.teams || [])`) | Playwright E2E Admin payment verification modal test |
| AUD-08 | `frontend/pages/portal.html` | Lacked 2-step email OTP UI (`#portal-send-otp-btn`), `?teamId=` query prefill, string-ID quoting in DOM `onclick`, and aligned announcement/requester properties | **High** | Broken Team Portal sign-in against hardened backend OTP gate and XSS/handler errors on UUID/ObjectId keys | **FIXED** (2-step OTP sign-in, `sessionStorage` + HttpOnly cookies, `markAnnouncementRead` alias, escaped IDs) | Playwright E2E Team Portal OTP sign-in & OD request flow |
| AUD-09 | `frontend/pages/register-national.html`, `frontend/js/register.js` | "Same as Leader" previously lacked explicit toggle discipline & unverified capability awareness; SMS absence needed honest UI | **High** | Silent failures or unintended overwriting of member institution fields | **FIXED** (capability fetch, explicit per-member `#member_${i}_same_as_leader` toggle, independent unlock when unchecked) | Playwright E2E sync & unlock assertions |
| AUD-10 | `frontend/pages/register-international.html` | Waitlist form previously used non-persisted / mock behavior | **Medium** | International interest leads lost instead of saved | **FIXED** (wired `handleInternationalInterest` -> `POST /api/international/interest`) | Playwright E2E International waitlist persistence check |
| AUD-11 | `frontend/index.html`, `frontend/js/script.js`, `frontend/pages/leaderboard.html`, `frontend/pages/attendance.html` | Dead `"Portal Login"` targets, `#registerModal` stub, broken leaderboard trophy asset, stray `</div>` and low contrast in `attendance.html`, missing `prefers-reduced-motion` guard | **Medium** | Navigation failures, contrast accessibility failure on white cards, motion accessibility gap | **FIXED** (`portal.html` links, track redirect, `feature_trophy.jpg`, high-contrast `#0F172A`, reduced-motion halt) | Playwright E2E homepage, `prefers-reduced-motion`, & 10-width responsiveness |
| AUD-12 | `backend/src/models/mongooseModels.js`, `sqliteSchema.js` | Incomplete Mongoose model coverage for secondary tables (`OdLetter`, `TeamMessage`, `Announcement`, `PaymentProofBlob`, `UsedCaptcha`, etc.) | **High** | Production MongoDB runtime crashes or silent split-brain behavior in serverless functions | **FIXED** (full 20-model Mongoose schema + 18-table SQLite parity) | Dual-mode schema audit & integration lifecycle tests |
| AUD-13 | `package.json`, `package-lock.json` | Outdated `mongoose` dependency flagged by vulnerability advisories | **High** | Known CVEs in database ODM layer | **FIXED** (upgraded `mongoose` to `^9.9.4`+ resolved in `package-lock.json`; `npm audit` -> `0 vulnerabilities`) | `npm audit` verification |
| AUD-14 | `vercel.json`, `.github/workflows/ci-cd.yml` | Outdated CSP references (`onrender.com`), missing `/verify-od/(.*)` serverless rewrite, legacy workflow paths | **Medium** | QR verification 404 on Vercel & stale CI checks | **FIXED** (`/verify-od/(.*)` rewrite -> `/api/index.js`, tightened CSP, CI executes `npm run build`, `npm test`, `npm audit --omit=dev --audit-level=high`) | Build verification + workflow review |

---

## 3. Codebase Improvements Summary

- **Frontend / Backend Separation:** Clean separation between static assets in `frontend/` and modular Express API in `backend/src/`, bridged for Vercel via `api/index.js` and locally via `backend/server.js`.
- **Single Source of Truth:** `shared/constants.js` and `shared/validators.js` enforce uniform pricing (`NATIONAL_PACKAGE_PRICING`), squad sizes (`MIN_MEMBERS: 1`, `MAX_MEMBERS: 4`), RBAC roles/permissions, file upload allowlists, and Indian/International phone regexes across both frontend expectations and backend Zod schemas.
- **Documentation Currency:** Legacy stale files (`docs/API_REFERENCE.md`, `docs/ARCHITECTURE.md`) were retired and replaced by this 11-document production documentation suite and updated root `README.md`.

---

## 4. External Actions Required Prior to Live Launch

The following items sit outside the Git repository and require operator execution in external dashboards:
1. **Rotate Previously Exposed Credentials:** Change MongoDB Atlas database user password (and optionally create a fresh least-privilege user), rotate any legacy admin passcode used on baseline (`Beta2026`), and rotate SMTP/Brevo keys if previously committed or shared.
2. **Configure Production Environment Variables in Vercel:** Supply `MONGODB_URI`, cryptographically random 64-hex `JWT_SECRET`, `OTP_SALT`, `CAPTCHA_SECRET`, `MESSAGE_ENCRYPTION_KEY`, hashed bootstrap operator credentials (`ADMIN_BOOTSTRAP_USERS_JSON` or `ADMIN_PASSWORD_HASH` / `ATTENDANCE_PASSWORD_HASH`), and `BREVO_API_KEY` + verified sender.
3. **Optional SMS Provider Provisioning:** Configure MSG91 (`MSG91_AUTH_KEY` + `MSG91_TEMPLATE_ID`), Fast2SMS (`FAST2SMS_API_KEY`), or Twilio credentials if mandatory Phone OTP verification is desired (otherwise Phone OTP remains cleanly disabled without faking success).
4. **Optional Git History Purge:** If the upstream GitHub repository contains baseline commits prior to `feat/production-readiness` and has not already invalidated those secrets, execute BFG / `git filter-repo` after rotating all credentials.
