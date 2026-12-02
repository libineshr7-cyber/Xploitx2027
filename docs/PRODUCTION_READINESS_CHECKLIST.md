# XPLOITX INTERNATIONAL 2027 — Production Readiness Checklist

## A. Engineering & Security Controls Verified in Repository

- [x] **Version Control Safety:** Clean `baseline` branch (`8610395`) retained; all remediation committed cleanly on `feat/production-readiness`.
- [x] **Repository Deduplication:** Deleted `401` redundant/duplicate files (`public/`, `backend/assets/`, `backend/package*.json`, flat `frontend/` duplicates, unused motion scripts, orphan `frontend/pages/styles.css` & `tailwind.css`).
- [x] **No Hardcoded Secrets in Source:** Removed hardcoded MongoDB URI, default admin bcrypt hash, and plaintext password strings from tracked code/config/docs (`0` secret leaks flagged by `scripts/verify-build.js`).
- [x] **Dependency Hygiene:** Upgraded `mongoose`; `npm audit` clean (`0` vulnerabilities).
- [x] **Modular Serverless Architecture:** Separated `backend/src/{config,controllers,middleware,models,routes,security,services,utils,validators}/app.js` compatible with both `api/index.js` (Vercel Serverless) and `backend/server.js`.
- [x] **Dual-Engine Schema Parity:** Full 20-model Mongoose parity and 18-table SQLite schema (`WAL`, FKs, indexes); production fails closed (`503`) if MongoDB is unreachable.
- [x] **Registration Security & Fee Integrity:** Server-side fee calculation (`150/300/450/600` INR), Same-as-Leader explicit sync + independent editing, individual member Laptop/Internet declarations, CSPRNG single-use CAPTCHA, Email OTP gate, binary magic-byte file verification, and atomic `XCTF-YY-NNNN` IDs.
- [x] **RBAC, MFA & Session Revocation:** 6-role RBAC matrix, `bcrypt` cost 12, 5-attempt lockout, RFC 6238 TOTP & Email OTP MFA for admins, HttpOnly + SameSite + Origin CSRF guard, persistent `revoked_tokens` logout invalidation.
- [x] **End-to-End Frontend Integration & Accessibility:** All 14 public/portal HTML pages verified in headless Chromium across all 10 mandated widths (`320px`–`1920px`), `prefers-reduced-motion` compliant, zero `alert` XSS or `?token=` URL leaks.
- [x] **CI/CD Automation:** `.github/workflows/ci-cd.yml` runs `npm run build`, `npm test`, and `npm audit --omit=dev --audit-level=high` across Node `20.x`, `22.x`, `24.x`.

---

## B. Mandatory Operator Actions Before Public Cutover (Pending External Environment Setup)

- [ ] **Rotate Compromised Baseline Credentials:**
  - Change password / replace DB user on MongoDB Atlas (`healthcare` credential present on baseline branch).
  - Replace any prior admin passcode (`Beta2026` hash previously present in codebase history).
  - Rotate Brevo API keys / SMTP passwords if previously used outside local testing.
- [ ] **Populate Vercel Production Environment Variables (`Settings -> Environment Variables`):**
  - `NODE_ENV=production`
  - `MONGODB_URI` (rotated Atlas connection URI)
  - `JWT_SECRET`, `OTP_SALT`, `CAPTCHA_SECRET`, `MESSAGE_ENCRYPTION_KEY` (independent 64-char hex keys)
  - `APP_URL`, `FRONTEND_URL`, `ALLOWED_ORIGINS` (`https://xploitx-2027-sepia.vercel.app` and active custom domains)
  - `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` (or verified SMTP relay credentials)
  - `ADMIN_BOOTSTRAP_USERS_JSON` (or `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` + `ADMIN_MFA_REQUIRED=true` + TOTP/Email config) and `ATTENDANCE_USERNAME` + `ATTENDANCE_PASSWORD_HASH`
  - Keep `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS=false` and `DISABLE_RATE_LIMITS_FOR_TEST` unset
- [ ] **Optional SMS Gateway Provisioning:** Configure `MSG91_AUTH_KEY` + `MSG91_TEMPLATE_ID`, `FAST2SMS_API_KEY`, or `TWILIO_*` if mandatory SMS OTP should become active (`phoneOtpEnabled: true`).
- [ ] **Live Smoke Test Post-Deploy:** Confirm `GET /api/health` returns `"database": "mongodb"` and test 1 real registration -> Admin MFA login -> payment verification -> OD approval -> `/verify-od/...` scan.
