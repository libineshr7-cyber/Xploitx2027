# XPLOITX INTERNATIONAL 2027 — Security Audit & Remediation Report

**Standards Evaluated Against:** OWASP Top 10 (2021), OWASP API Security Top 10 (2023), OWASP ASVS Level 2 controls  
**Audit Method:** Static code review, security unit verification, isolated HTTP exploitation/negative integration testing, and live browser testing  

---

## 1. Security Architecture Summary

| Domain | Security Control Implemented | Location |
| :--- | :--- | :--- |
| **HTTP Security Headers & CSP** | Helmet HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Frame-Options: DENY`, `nosniff`, strict `Referrer-Policy`, `Permissions-Policy`, production Content Security Policy + static Vercel header parity | `backend/src/app.js`, `vercel.json` |
| **Input Validation & Injection Defense** | Strict Zod schemas (`backend/src/validators/schemas.js`), shared validators, recursive Express-5-safe NoSQL operator (`$...`), dot-notation & prototype pollution sanitizer (`sanitizeNoSqlInPlace`), HTML escaping (`escapeHtml`), regex escaping (`escapeRegex`) | `backend/src/security/sanitize.js`, `backend/src/validators/schemas.js` |
| **Authentication & Sessions** | `bcrypt` cost 12 hashing, dummy bcrypt constant-time timing mitigation for unknown usernames, 5-attempt / 15-min operator lockout, HS256 JWT (`jsonwebtoken`), HttpOnly cookies + Bearer fallback, DB-backed token revocation on logout (`revoked_tokens`), RFC 6238 TOTP & Email OTP MFA | `backend/src/services/authService.js`, `backend/src/security/secrets.js`, `backend/src/security/mfa.js` |
| **CSRF & Cross-Origin Defense** | Origin allowlist CORS with credentials support; strict `Origin`/`Referer` enforcement (`validateCookieCsrfOrigin`) on state-changing requests authenticated via cookies | `backend/src/middleware/authMiddleware.js`, `backend/src/app.js` |
| **OTP & Anti-Enumeration** | CSPRNG 6-digit OTP generation (`crypto.randomInt`), purpose-bound HMAC-SHA256 storage (`hashOtp`), 10-min TTL, 30s resend cooldown, 5-attempt lockout, single-use invalidation, uniform response timing (`120-200ms`) preventing registration/portal email/phone enumeration | `backend/src/services/otpService.js`, `backend/src/controllers/otpController.js`, `backend/src/controllers/portalController.js` |
| **CAPTCHA Replay Defense** | CSPRNG math prompt, HMAC-SHA256 signed token with 10-min expiry, atomic single-use nonce consumption persisted in `used_captchas` (`UsedCaptcha` / SQLite) | `backend/src/security/captcha.js` |
| **File Upload Security** | `multer.memoryStorage()` (no untrusted raw disk landing), strict 5 MB & 1-file limit, MIME/extension allowlist (`.png`, `.jpg`, `.jpeg`, `.webp`, `.pdf`), binary magic-byte verification rejecting PE/ELF/shebang/HTML/SVG/onload/`/JavaScript` PDFs, random server-generated UUID filenames, private non-public storage + DB `PaymentProofBlob` fallback, authorized-only `/uploads/:filename` with CSP `default-src 'none'; sandbox` | `backend/src/security/uploadSecurity.js`, `backend/src/controllers/uploadController.js` |
| **OD Verification & Anti-Tampering** | Cryptographic reference ID (`generateUniqueOdReferenceId`), HMAC-SHA256 roster integrity hash (`buildOdVerificationHash`), public verification page (`/verify-od/:referenceId` with XSS escaping), automatic revocation (`revokeApprovedOdLetters`) upon squad roster modification | `backend/src/services/crypto.js`, `backend/src/controllers/odController.js`, `backend/src/services/odService.js` |
| **Data-at-Rest Protection** | AES-256-GCM authenticated encryption (`v1:<iv>:<tag>:<cipher>`) on Team Portal <-> Admin 1-on-1 messages (`encryptMessagePayload` / `decryptMessagePayload`) | `backend/src/security/crypto.js` |
| **Abuse & Destructive Operation Guards** | Endpoint-specific `express-rate-limit` limiters (login, OTP request/verify, registration, portal, QR, general API), honeypot scanner path blocking (`HONEYPOT_PATHS`), `checkProductionSafety` blocking destructive operations unless explicitly confirmed | `backend/src/middleware/rateLimiters.js`, `backend/src/config/env.js` |

---

## 2. Vulnerability Findings & Penetration Test Verification

| Test Case / Threat Vector | Attack Scenario Tested | Outcome / Defense Verified |
| :--- | :--- | :--- |
| **VULN-01: Spoofed File Upload (Stored XSS / Executable)** | Uploaded `<svg onload="alert(1)">` labeled `image/png`, PE `.exe` header, and PDF with embedded `/JavaScript` | **BLOCKED (HTTP 400):** `detectVerifiedFileType` rejected all three payloads in unit and integration tests |
| **VULN-02: CAPTCHA Token Replay** | Captured valid solved CAPTCHA token/answer and re-submitted in a second registration attempt | **BLOCKED (HTTP 400):** `consumeNonceIfUnused` persisted nonce in `used_captchas` and rejected replay |
| **VULN-03: Query-String Token Leakage (`?token=`)** | Checked frontend & backend routes for token-in-URL downloads | **REMEDIATED:** Admin PDF/proof retrieval switched to `fetch` + `Authorization: Bearer` header & `Blob` URLs; backend middleware reads only `Authorization` header or HttpOnly cookies |
| **VULN-04: Cross-Team IDOR** | Verified Team A Portal session attempting operations on Team B resources/uploads/members | **BLOCKED (HTTP 401/403/404):** `verifyTeamAuth` derives team scope from signed `team_id` & `team_db_id`; `authorizeUploadViewer` verifies `team.payment_proof` ownership; member updates check `targetMember` belongs to `req.teamUser.team_id` |
| **VULN-05: Privilege Escalation (`attendance_manager` -> Admin API)** | `attendance_manager` logged into `/api/attendance/login` and called `GET /api/admin/data` with valid JWT | **BLOCKED (HTTP 403):** `verifyAdmin` rejected `attendance_manager` scope/role |
| **VULN-06: Client-Supplied Fee or Tech Ack Forgery** | Registration payload supplying manipulated fee amounts or pre-set `techAckTimestamp` / `leaderAcceptedForAll` | **BLOCKED (HTTP 400):** Fee computed strictly server-side (`calculateExpectedFee`); client-supplied `techAckTimestamp` and `leaderAcceptedForAll` explicitly rejected with `400` |
| **VULN-07: Express 5 `req.query` Sanitizer Crash / NoSQL Injection** | Payload with `$where`, `$ne`, and dot-notation keys `a.b` | **MITIGATED:** `sanitizeNoSqlInPlace` safely strips keys in place without reassigning Express 5 read-only `req.query` getter |
| **VULN-08: Logout Session Reuse** | Used Bearer JWT after invoking `POST /api/attendance/logout` (and admin/portal logout) | **BLOCKED (HTTP 401):** Token hash persisted in `revoked_tokens`; subsequent API request rejected immediately |
| **VULN-09: Account Enumeration** | Queried `/api/auth/send-otp` and `/api/portal/request-otp` for registered vs non-registered emails | **MITIGATED:** Uniform HTTP `200` generic messages + CSPRNG response jitter (`120-200ms`); `/api/auth/check-email` returns only boolean `registered/exists` without leaking `teamId` or `teamName` |
| **VULN-10: SMS Simulation / Fake OTP Bypass** | Checked `/api/auth/send-phone-otp` when no real SMS provider configured | **MITIGATED (Honest Failure):** Returns HTTP `503` `{ phoneOtpEnabled: false }` and `/api/health` advertises `phoneOtpEnabled: false`; never logs fake SMS success |
| **VULN-11: TLS MitM in SMTP** | Inspected `emailService.js` Nodemailer transport defaults | **FIXED:** Certificate verification stays strict (`rejectUnauthorized: true`) unless `SMTP_ALLOW_SELF_SIGNED=true` is explicitly set (test-only) |
| **VULN-12: Vulnerable Third-Party Packages** | Audited dependency tree | **FIXED:** Upgraded `mongoose` to `^9.9.4`; `npm audit` -> `0 vulnerabilities` |

---

## 3. Residual Risk & Mandatory Key Rotation

1. **Exposed Baseline Secrets Must Be Rotated:** Prior to branch `feat/production-readiness`, a MongoDB Atlas URI and an admin bcrypt hash existed in repository history. **Action Required:** Immediately rotate the MongoDB Atlas password/user, SMTP/Brevo credentials, and admin passwords before considering the system locked down.
2. **Ephemeral In-Memory Fallback Warning:** In production (`VERCEL=1` or `NODE_ENV=production`), if `JWT_SECRET`, `OTP_SALT`, `CAPTCHA_SECRET`, or `MESSAGE_ENCRYPTION_KEY` are omitted, `env.js` generates per-instance ephemeral keys (causing cross-lambda session invalidation). Always set explicit 64-character hex secrets in Vercel Environment Variables.
3. **Production MongoDB Strictness:** Production mode forbids SQLite fallback (`allowSqlite` requires `!isProduction() || ALLOW_SQLITE_IN_TEST=true`) and returns `503` if MongoDB fails to connect, preventing silent ephemeral-disk data loss on Vercel.
