# Backend End-to-End Integration Report (`BACKEND_E2E_TEST_REPORT.md`)

**Suites Covered:**
1. Live Staging Run (`verify_live_atlas_brevo.js`): Executed directly against real MongoDB Atlas (`xploitx_2027`) + real Brevo Transactional Email API using `backend/.env`.
2. Automated Regression Suite (`npm test`): Isolated unit & SQLite/RFC-5321 SMTP lifecycle tests (`tests/unit/*.test.js`, `tests/integration/*.test.js`).
3. Automated Browser Suites (`npm run test:e2e`, `npm run test:functional`): Live Chromium UI + API verification across 14 pages and 37 functional checks.

---

## 1. Live MongoDB Atlas + Live Brevo Integration Matrix (`LIVE-01`..`LIVE-10`)

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| LIVE-01 | `healthController` | `GET /api/health` | `200`, `"database": "mongodb"`, `"emailOtpEnabled": true`, `"phoneOtpEnabled": false` | Exact capability payload returned | `readyState === 1` | `200 OK` | **PASS** | `task-1336` stdout |
| LIVE-02 | `otpController` | `POST /api/auth/send-phone-otp` | Fail closed `503` without SMS credentials | Returned `503` without fake OTP | `phoneotps: 0` | `503` JSON | **PASS** | `task-1336` stdout |
| LIVE-03 | `otpService` | Send Email OTP via real Brevo + immediate resend | Dispatches email, blocks resend `< 30s` with `429` | Dispatched & blocked repeat request `429` | `otps` HMAC record inserted | `200` then `429` | **PASS** | `task-1336` stdout |
| LIVE-04 | `otpController` | Wrong OTP -> valid OTP -> reuse OTP | `400` -> `200` + token -> `400` reuse blocked | Single-use invalidation enforced on Atlas | `otps` deleted on success | `400` -> `200` -> `400` | **PASS** | `task-1336` stdout |
| LIVE-05 | `emailService` | Poll Brevo Events API `/v3/smtp/statistics/events` | Confirm actual delivery event beyond API 201 | Verified **`"event": "delivered"`** (`19:53:30+05:30`) | N/A | `200 OK` (`delivered`) | **PASS** | Live Brevo event log |
| LIVE-06 | `registrationController` | Submit 2-member squad (`XPLOITX BACKEND TEST 001`) + valid PNG receipt | Atomic insertion (`INR 300`), `XCTF-26-0002`, pending status `0` | Inserted across 5 collections cleanly | Team, 2 members, blob, tech acks, attendance stored | `201 Created` | **PASS** | `task-1336` stdout |
| LIVE-07 | `captcha` + `registration` | CAPTCHA replay -> cross-email token hijack -> duplicate team | `400` replay, `403` token mismatch, `409` duplicate team | All 3 security boundaries held cleanly | Zero duplicate rows created | `400`, `403`, `409` | **PASS** | `task-1336` stdout |
| LIVE-08 | `adminController` + `upload` | `Administrator` login -> `/uploads/*` (unauth vs auth) -> `verify_payment` | Unauth `401`; Admin views proof `200`; verifies payment `200` | Payment updated to `payment_verified: 1` | Atlas `teams.payment_verified === 1` | `401` / `200` / `200` | **PASS** | `task-1336` stdout |
| LIVE-09 | `portal` + `odController` | Portal OTP login -> Admin block -> OD request -> Approve -> `%PDF-` -> QR check -> Revoke | `%PDF-` streamed; `/verify-od/*` switched `VERIFIED` -> `REVOKED` | Full lifecycle & RBAC passed cleanly | `odletters` created, approved & revoked | `200` / `201` / `%PDF-` | **PASS** | `task-1336` stdout |
| LIVE-10 | `attendance` + restart | Attendance check-in -> full DB/server restart -> Admin announcement CRUD/audit -> Int'l waitlist -> Logout | `PARTIAL` survives restart; broadcast CRUD & audit work; logout token rejected `401`; QA rows deleted preserving real team | Verified persistence & clean Atlas state (`teams: 1` owner squad preserved) | `teams: 1` (`Cyber sentinels`), `adminusers: 6`, `0` QA leftovers | `200` / `201` / `401` | **PASS** | `task-1336` & `check_atlas_meta.js` |
