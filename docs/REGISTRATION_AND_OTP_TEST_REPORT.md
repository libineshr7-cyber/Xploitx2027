# XPLOITX 2027 — Registration & OTP Test Report (`REGISTRATION_AND_OTP_TEST_REPORT.md`)

**Test Suites Executed:** `verify_live_atlas_brevo.js` (live Atlas + live Brevo), `tests/e2e/validation.spec.js`, `tests/e2e/otp.spec.js`, `tests/e2e/payment.spec.js`, `tests/integration/apiLifecycle.test.js`

---

## 1. End-to-End Registration & OTP Test Matrix

| Scenario | Layer | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Empty Stage 1 / whitespace team / bad age (`14`, `66`) / invalid chars (`<script>`) | Frontend + Zod (`register.js`, `schemas.js`) | Reject inline (`aria-invalid="true"`) & server `400`; zero DB insertion | Rejected cleanly on both client & backend | **PASS** |
| Same-as-Leader live sync & decoupling (`SAL-01`) | `register-national.html` + `register.js` | Enabling syncs college/state/city live on leader edits; disabling unlocks without mutating leader; rejects `leaderAcceptedForAll` | Verified live sync to `Anna University CEG`, independent edit `MIT Chromepet`, & server rejection `400` | **PASS** |
| Email OTP send, 30s cooldown, wrong OTP, valid OTP, reuse & hijack | Brevo + MongoDB Atlas `otps` | Dispatches real email (`delivered`), enforces `429` cooldown, invalidates on success (`400` reuse), blocks cross-email token (`403`) | Confirmed `"event": "delivered"` via Brevo Events API & exact `200`/`429`/`400`/`403` sequence on Atlas | **PASS** |
| Phone SMS OTP | `otpController.js` + `smsService.js` | Real SMS if provider configured; honest `503` otherwise | SMS credentials absent -> UI hides active OTP input + API returns `503` (`phoneOtpEnabled: false`) | **BLOCKED** |
| Math CAPTCHA refresh, invalid answer & single-use replay | `captcha.js` + `usedcaptchas` | Rotates token; rejects invalid & replayed nonces (`400`); frontend refreshes consumed token on submit error | Replay rejected (`400`) on Atlas; frontend refreshed token automatically | **PASS** |
| Payment proof UX & binary magic bytes (`PAY-01`..`03`) | `register.js` + `uploadSecurity.js` | Reject `0B` & `.txt`, swap JPG/Remove/PDF, reject disguised SVG (`400`), double-click lock prevents duplicate POST | Single `201` (`INR 150` / `INR 300`), Stage 5 confirmation only on `201` | **PASS** |
| Duplicate team name, duplicate leader/member email, duplicate UTR | `registrationController.js` | Reject `400` (within squad) & `409` (global conflict) | Rejected cleanly with zero duplicate records saved | **PASS** |
| International Online Waitlist (`REG-01`) | `register-international.html` + `/api/international/interest` | Persist unique lead (`201`) & reject duplicates (`409`) | Verified in Playwright, integration suite & Atlas (`LIVE-10`) | **PASS** |
