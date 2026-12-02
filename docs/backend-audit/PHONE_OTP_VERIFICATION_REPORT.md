# Phone OTP & SMS Verification Report (`PHONE_OTP_VERIFICATION_REPORT.md`)

**Modules Audited:** [backend/src/services/smsService.js](../../backend/src/services/smsService.js), [backend/src/controllers/otpController.js](../../backend/src/controllers/otpController.js), [backend/src/services/otpService.js](../../backend/src/services/otpService.js), [backend/src/config/env.js](../../backend/src/config/env.js)

---

## 1. Provider Configuration Audit

- Inspected `backend/.env` variable names safely without exposing values:
  - `MSG91_AUTH_KEY`: **Absent**
  - `MSG91_TEMPLATE_ID`: **Absent**
  - `FAST2SMS_API_KEY`: **Absent**
  - `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER`: **Absent**
- `isSmsConfigured()` accurately returns **`false`**.
- `GET /api/health` honestly returns `"phoneOtpEnabled": false`.
- Added `AbortSignal.timeout(10000)` to all 3 SMS provider adapters (`MSG91`, `Fast2SMS`, `Twilio`) in `smsService.js` so configured HTTP requests cannot stall serverless execution.

---

## 2. Verification Matrix (Honest Degradation)

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SMS-01 | `otpController.js` | Request `POST /api/auth/send-phone-otp` without SMS provider credentials | Reject `503` cleanly (`phoneOtpEnabled: false`); never fake OTP or console-log fake codes | Returned `503` JSON cleanly; zero rows inserted in `phoneotps` | `phoneotps: count=0` | `503 {"phoneOtpEnabled":false,"error":"SMS gateway is not configured..."}` | **PASS** | Live test `LIVE-02` & `tests/e2e/otp.spec.js` |
| SMS-02 | `otpController.js` | Attempt `POST /api/auth/verify-phone-otp` without SMS provider configured | Reject `503` fail-closed; never auto-mark mobile verified | Returned `503` JSON fail-closed | No phone marked verified | `503` JSON | **PASS** | `otpController.js` lines 176–181 & unit checks |
| SMS-03 | `smsService.js` | Live external SMS delivery & inbox receipt via MSG91/Fast2SMS/Twilio | Real SMS delivered to synthetic test handset | Blocked due to absent SMS gateway API credentials in `backend/.env` | N/A | `503` (provider disabled) | **BLOCKED** | Missing `MSG91_*` / `FAST2SMS_API_KEY` / `TWILIO_*` |

---

## 3. Owner Action Required to Unblock Live SMS Delivery
If mobile SMS OTP is required for National registrations:
1. Provision one supported SMS provider (`MSG91`, `Fast2SMS`, or `Twilio`).
2. Add its credentials (`MSG91_AUTH_KEY` + `MSG91_TEMPLATE_ID`, `FAST2SMS_API_KEY`, or `TWILIO_ACCOUNT_SID` + `TWILIO_AUTH_TOKEN` + `TWILIO_FROM_NUMBER`) to `backend/.env` and Vercel **Environment Variables**.
3. Run a controlled SMS OTP test to an operator-owned mobile number (`phoneOtpEnabled: true` activates automatically across backend & frontend).
