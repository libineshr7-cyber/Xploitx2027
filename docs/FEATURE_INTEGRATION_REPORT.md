# XPLOITX 2027 — Feature Integration Report (`FEATURE_INTEGRATION_REPORT.md`)

Evaluates end-to-end integration of core and newly repaired features across frontend UI, backend controllers, API routes, and MongoDB/SQLite storage.

| Feature Name | Files Involved | Frontend Status | Backend Status | Database Status | API Status | Testing Status | Required Fixes / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Root-Relative Register Navigation** | `frontend/index.html`, `frontend/pages/*.html`, `script.js`, `styles.css`, `vercel.json` | **PASS** | **PASS** | N/A | **PASS** | **PASS** | Fixed relative `href="register.html"` -> `href="/register.html"`, updated `verify-build.js`, set `"cleanUrls": false` in `vercel.json` |
| **5-Stage National Registration & Same-as-Leader** | `register-national.html`, `register.js`, `registrationController.js`, `schemas.js` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | Aligned Zod/JS regexes, age `15–65`, per-member tech acks, atomic `XCTF-YY-NNNN`, Remove/Replace receipt UX |
| **International Waitlist Track** | `register-international.html`, `registrationController.js`, `mongooseModels.js` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | Tested in `run-e2e.js`, `apiLifecycle.test.js`, and live Atlas `LIVE-10` |
| **Real Brevo Email OTP + CAPTCHA** | `otpController.js`, `otpService.js`, `emailService.js`, `captcha.js` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | Verified real `"delivered"` event on Brevo + single-use CAPTCHA nonce in Atlas |
| **Phone SMS OTP** | `otpController.js`, `smsService.js`, `register-national.html` | **PASS** (notice) | **PASS** (`503`) | **PASS** (`phoneotps` unused) | **BLOCKED** | **BLOCKED** | Unconfigured external SMS gateway (`MSG91_*` / `FAST2SMS_API_KEY` / `TWILIO_*` missing); honest `503` guard active |
| **Team Portal & Change Requests** | `portal.html`, `portalController.js`, `crypto.js` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | Fixed missing `filterRequestsList`, Escape key modal close, AES-256-GCM comms |
| **OD PDF Issuance & QR Verify/Revoke** | `odController.js`, `odService.js`, `portal.html`, Admin Console | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | Verified `%PDF-` stream, `/verify-od/*` valid state, Admin revoke & roster-edit auto-revocation |
| **Attendance Terminal & CSV/PDF Export** | `attendance.html`, `attendanceController.js` | **PASS** | **PASS** | **PASS** | **PASS** | **PARTIAL** | Manual ID lookup, `PRESENT`/`ABSENT` persistence across restart, & CSV export **PASS**; WebRTC camera QR scan **BLOCKED** in headless Chrome |
| **Admin Overwatch, Payment Proof & Broadcasts** | `a1109a6e...html`, `adminController.js`, `uploadController.js`, `styles.css` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | Fixed `.hidden` responsive override, broadcast audience enums, quoted delete IDs, audit log shape, MFA retry |
