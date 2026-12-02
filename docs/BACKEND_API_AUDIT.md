# XPLOITX 2027 — Backend & API Audit Report (`BACKEND_API_AUDIT.md`)

**Files Audited:** [backend/src/routes/index.js](../backend/src/routes/index.js), all 8 controllers (`backend/src/controllers/*.js`), middleware (`authMiddleware.js`, `rateLimiters.js`, `errorHandler.js`), validators (`schemas.js`), services (`backend/src/services/*.js`)  
**Companion Route Matrix:** [API_ENDPOINT_INVENTORY.md](API_ENDPOINT_INVENTORY.md) & [backend-audit/API_SECURITY_REPORT.md](backend-audit/API_SECURITY_REPORT.md)

---

## 1. Problems Discovered & Fixes Implemented

1. **Legacy Operator Env Keys Ignored (`backend/src/config/env.js`):** Added support for `ADMIN_PASS_ADMINISTRATOR`, `ADMIN_PASS_ASHISH`, `ADMIN_PASS_MADHU`, `ADMIN_PASS_JESIN`, `ADMIN_PASS_JESHWANTH`, and `ATTENDANCE_SECURITY_KEY` -> `attendance` using runtime bcrypt hashing.
2. **Announcement Audience & Category Schema Drift (`backend/src/validators/schemas.js`):** Updated `announcementSchema` to accept Admin UI categories & map `BOTH -> ALL`, `NATIONAL -> OFFLINE`, `INTERNATIONAL -> ONLINE`.
3. **Audit Log Payload Parity (`backend/src/controllers/adminController.js`):** `getActivityLogsAdmin` now returns both `logs` (structured array) and `log` (formatted log stream string).
4. **Timeout & Unused Dependencies (`emailService.js`, `smsService.js`, `package.json`):** Added `AbortSignal.timeout(10000)` to external provider `fetch` calls and removed unused `body-parser` & `express-mongo-sanitize` (`removed 8 packages`).
5. **Global Error & Process Hardening (`backend/server.js`, `errorHandler.js`):** Verified clean JSON 404/400/401/403/503 responses with zero stack traces or internal file paths, plus `unhandledRejection` safety handling.

---

## 2. Core API Verification Summary

| API Group | Auth / Rate Limit | Validation & DB Ops | Live Atlas / Automated Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/health`, `/api/registration/*` | Public (`apiGeneralLimiter`) | Server-authoritative fees & honest `emailOtpEnabled`/`phoneOtpEnabled` flags | Returns `200`, `"database": "mongodb"` | **PASS** |
| `POST /api/auth/send-otp`, `/verify-otp`, `/captcha-challenge` | Public + `otpRequestLimiter`/`otpVerifyLimiter` | Zod schemas, HMAC-hashed OTPs, 30s cooldown, 5 attempts, single-use CAPTCHA nonce | Real Brevo `"delivered"` + MongoDB single-use checks | **PASS** |
| `POST /api/auth/send-phone-otp`, `/verify-phone-otp` | Public + rate limiters | Zod validation; fails closed when SMS gateway absent | Returns honest `503` (`phoneOtpEnabled: false`) | **BLOCKED** |
| `POST /api/auth/register-with-payment`, `POST /api/international/interest` | Public (`registrationLimiter` + Multer memory) | Zod + magic bytes + duplicate team/email/UTR (`409`) + `XCTF-YY-NNNN` atomic write | Verified in Atlas (`201`) & SQLite integration tests | **PASS** |
| `/api/portal/*` | `verifyTeamAuth` + CSRF Origin + team scoping | Encrypted AES-256-GCM comms, OD requests, change requests | Verified OTP login, OD PDF stream & logout | **PASS** |
| `/api/admin/*`, `/uploads/:filename`, `/verify-od/:ref` | `verifyAdmin` + 6-role RBAC + MFA (`verify-od` public HMAC check) | Payment approve/reject, proof blob streaming, OD approve/revoke, broadcasts, logs | Verified against Atlas + Playwright | **PASS** |
| `/api/attendance/*` | `verifyAttendanceAuth` | Verified-payment gate, per-member check-in, team recompute, audit logging | Verified `PARTIAL`/`PRESENT` persistence across restart | **PASS** |
