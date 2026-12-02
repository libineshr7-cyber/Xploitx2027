# CAPTCHA & Anti-Automation Security Report (`CAPTCHA_SECURITY_REPORT.md`)

**Modules Audited:** [backend/src/security/captcha.js](../../backend/src/security/captcha.js), [backend/src/controllers/otpController.js](../../backend/src/controllers/otpController.js), [backend/src/models/mongooseModels.js](../../backend/src/models/mongooseModels.js) (`UsedCaptcha`)

---

## 1. Security Architecture Summary

- Challenge generation uses Node `crypto.randomInt` + `crypto.randomBytes(12)` nonce + HMAC-SHA256 (`getCaptchaSecret()`).
- Tokens carry explicit 10-minute TTL (`CAPTCHA_TTL_MS`).
- Verification enforces `timingSafeEqualHex()` and atomically consumes each single-use nonce in MongoDB `usedcaptchas` (unique index on `nonce`, TTL expiry index) or SQLite `used_captchas` inside `verifyCaptchaChallenge()`.

---

## 2. CAPTCHA Verification Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CAP-01 | `otpController.js` | `GET /api/auth/captcha-challenge` twice sequentially | Returns distinct math prompt + signed base64 token | Distinct tokens & challenges issued cleanly | Stateless challenge until consumption | `200 OK` JSON `{ question, token, expiresInSeconds: 600 }` | **PASS** | `LIVE-06` + `tests/e2e/otp.spec.js` |
| CAP-02 | `security/captcha.js` | Wrong answer, empty answer, and expired/tampered token | All fail HMAC / TTL check and prevent submission | Rejected cleanly (`400` in controller, `false` in unit test) | Zero registration rows persisted | `400` JSON | **PASS** | `tests/unit/securityAndValidators.test.js` |
| CAP-03 | `security/captcha.js` | Replay exact valid `(captchaToken, captchaAnswer)` on second registration POST | Atomic nonce conflict (`usedcaptchas` duplicate key `11000`) rejects replay (`400`) | First POST consumed nonce (`201`); replay POST immediately failed (`400`) | `usedcaptchas` stored single-use nonce until cleanup | `400 {"error":"Security verification (CAPTCHA) failed or already used..."}` | **PASS** | Live test `LIVE-07` (`replayRes.status === 400`) |
