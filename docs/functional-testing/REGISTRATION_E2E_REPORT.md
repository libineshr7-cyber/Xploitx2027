# End-to-End Registration Lifecycle Report (`REGISTRATION_E2E_REPORT.md`)

**Test Suites Executed:** `tests/e2e/run-functional.js`, `tests/e2e/run-e2e.js`, `tests/integration/apiLifecycle.test.js`  
**Isolated Test Harness:** Ephemeral loopback HTTP server + temporary SQLite DB + RFC 5321 local SMTP server (`tests/helpers/testEnv.js`).

---

## 1. End-to-End Registration Journey Results

| Test ID | Page / Flow | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REG-01 | `register-international.html` | `#intl-interest-form`, `#btn-submit-intl` | Submit International Online waitlist inquiry | Persist lead to DB via `POST /api/international/interest` (`201`) and display confirmation | Returned `201` and rendered `#intl-success-msg` cleanly | **PASS** |
| OTP-01..04 | `register-national.html` | `#btn-send-email-otp`, `#btn-verify-email-otp`, `.captcha-refresh-btn` | Send real email via Nodemailer -> enforce 30s cooldown -> wrong OTP decrements attempts -> valid OTP verifies & blocks reuse; refresh CAPTCHA | Real email OTP verified via HMAC-SHA256; single-use invalidated; CAPTCHA rotates | All OTP & CAPTCHA flows verified cleanly in Chromium | **PASS** |
| OTP-02 | `register-national.html` | `#phone-sms-unavailable-note`, `/api/auth/send-phone-otp` | Phone OTP behavior without external SMS credentials | Must NEVER fake SMS delivery; hide active SMS input and return `503` on API call | Banner displayed honestly; API returned `503` (`phoneOtpEnabled: false`) | **BLOCKED** |
| PAY-01..03 | `register-national.html` | `#paymentProof`, `#btn-remove-proof`, `#submit-btn` | Choose JPG -> Remove -> Replace PDF -> Backend blocks spoofed SVG -> Valid PNG + rapid double-click lock -> Stage 5 | Server computes `INR 150/300/450/600` fee, creates `XCTF-YY-NNNN`, renders Stage 5 only on `201` | Atomic record `XCTF-26-0001` created; single HTTP `201` despite rapid click; honest `"Pending Manual Payment Verification"` rendered | **PASS** |
| ADM-02 | Admin Console | `#verify-modal`, `#do-verify-btn` | Admin MFA sign-in -> open team payment receipt -> verify payment | Team `payment_verified` becomes `1` + confirmation email queued | DB updated to `1` and confirmation email captured on local SMTP | **PASS** |
| OD-01..04 | `portal.html` & `/verify-od/*` | `#od-request-btn`, Approve, `#od-download-btn`, Revoke | Request OD -> Approve -> Download valid `%PDF-` -> QR scan `VERIFIED OFFICIAL OD LETTER` -> Revoke -> `REVOKED` | Cryptographic HMAC verification & PDF streaming match DB state | All 4 OD lifecycle stages verified cleanly in Chromium | **PASS** |
| ATT-01..02 | `attendance.html` | `#manual-lookup-btn`, `CONFIRM SQUAD ATTENDANCE`, `#btn-export-csv` | Scan/lookup verified team -> mark present -> resubmit idempotently -> correct ABSENT/PRESENT -> CSV export | Idempotent per-member updates & valid CSV output | Verified in database table & CSV download | **PASS** |
