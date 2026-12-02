# Real Email OTP Delivery & Verification Report (`EMAIL_OTP_DELIVERY_REPORT.md`)

**Modules Audited:** [backend/src/services/emailService.js](../../backend/src/services/emailService.js), [backend/src/services/otpService.js](../../backend/src/services/otpService.js), [backend/src/controllers/otpController.js](../../backend/src/controllers/otpController.js)

---

## 1. Security & Delivery Architecture

- **Provider Configuration (`backend/.env`):** `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, and `SMTP_*` fallback credentials configured and loaded prior to route registration.
- **Cryptographic Generation & Storage:** Uses `crypto.randomInt` CSPRNG (`generateSecureOtp()`), stores HMAC-SHA256 hashes bound to `(email, otp, purpose)` with `getOtpSalt()` in MongoDB `otps` (TTL expiry `10` minutes), enforces `30s` resend cooldown and `5` max wrong attempts, and compares digests using constant-time `timingSafeEqualHex()`.
- **HTTP Timeout Hardening:** Added `AbortSignal.timeout(10000)` to Brevo/Resend/SendGrid API calls in `emailService.js`.

---

## 2. Live Email OTP Verification Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| EOTP-01 | `otpController.js` + `emailService.js` | `POST /api/auth/send-otp` for controlled operator email (`BREVO_SENDER_EMAIL`) | Stores hashed OTP in MongoDB `otps`, sends via live Brevo v3 HTTP API, never returns OTP in response | Accepted cleanly without returning raw OTP; `otps` stored hashed digest | `otps` document created with HMAC hash & `expires_at` | `200 OK {"success":true,"expiresInMinutes":10}` | **PASS** | Live test `LIVE-03` |
| EOTP-02 | Brevo Delivery API | Inspect Brevo `/v3/smtp/statistics/events` after `send-otp` dispatch | Inspect actual provider delivery event beyond API acceptance | Observed live **`requests`** (`19:53:28`) and **`delivered`** (`19:53:30`) events for real OTP email | Hash retained until verified | Brevo Events API `200 OK` (`event: "delivered"`) | **PASS** | Live test `LIVE-05` |
| EOTP-03 | `otpService.js` | Immediate duplicate `POST /api/auth/send-otp` within 30s | Enforces resend cooldown with `429` | Rejected immediately (`Please wait ...s`) | Existing `last_sent_at` enforced | `429 Too Many Requests` | **PASS** | Live test `LIVE-03` |
| EOTP-04 | `otpController.js` | Submit wrong code `000000` -> valid OTP -> replay used OTP -> hijack token for another email | Wrong fails (`400`); valid returns signed `emailVerificationToken` (`200`) & deletes record; reuse fails (`400`); cross-email use fails (`403`) | All 4 assertions passed identically on MongoDB Atlas | `otps` record incremented `attempts` then deleted cleanly upon success | `400` -> `200` -> `400` -> `403` | **PASS** | Live tests `LIVE-04`, `LIVE-07`, & `tests/integration/apiLifecycle.test.js` |
