# Authentication, MFA & Session Authorization Report (`AUTHENTICATION_TEST_REPORT.md`)

**Test Suites Executed:** `tests/e2e/login.spec.js`, `tests/integration/apiLifecycle.test.js`, `tests/unit/securityAndValidators.test.js`  

---

## 1. Bugs Found & Fixed During Functional Testing

1. **Admin MFA Wrong-Code Retry Deadlock Fixed (`a1109a6e...html`):**
   - Previously, submitting an incorrect 6-digit MFA code in Stage 2 cleared `#admin-pass` (`passEl.value = ''`) while keeping `#admin-mfa-challenge-token`, causing the retry attempt with the corrected TOTP code to fail client-side validation (`"Please enter both username and passcode."`).
   - Fixed `checkAdmin()` to retain the active MFA challenge seamlessly without wiping the password or demanding password re-entry during an active `challengeToken`, and added explicit 6-digit format validation for `#admin-mfa-code`.
2. **`#admin-login-form` Missing `novalidate` Fixed (`a1109a6e...html`):**
   - Native HTML5 `required` blocked empty submissions silently without displaying `#admin-login-feedback`. Adding `novalidate` allows uniform accessible error banner feedback.

---

## 2. Authentication & Access Control Test Matrix

| Test ID | Page / Endpoint | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUTH-01 | Admin Console | `#admin-login-form`, `#admin-login-btn` | Submit empty fields & wrong passcode | Reject cleanly (`401`) and display `#admin-login-feedback` | Displayed `"Please enter both username and passcode."` / `"Invalid credentials."` | **PASS** |
| AUTH-02 | Admin Console | `#admin-mfa-box`, `POST /api/admin/logout` | Receive `202` challenge -> reject wrong TOTP -> accept valid TOTP -> logout -> probe `/api/admin/verify-session` | Token revoked in `revoked_tokens`; post-logout session call returns `401` | Wrong TOTP rejected `401`, valid TOTP succeeded, post-logout verified `401` | **PASS** |
| AUTH-03 | `attendance.html` | `#toggle-pwd-btn`, `#login-btn` | Toggle password visibility `password <-> text`; submit wrong passcode; login with valid operative creds | Error alert rendered on wrong key; `#terminal-content` unlocks on valid key | Input type toggled cleanly; failed alert acked; terminal unlocked | **PASS** |
| AUTH-04 | API AuthZ | `/uploads/*`, `/api/admin/data` | Unauthenticated / attendance operative requests protected upload & admin endpoints | Fail closed with HTTP `401` / `403` | Returned `401` for `/uploads/*` and `401`/`403` for admin API | **PASS** |
| AUTH-05 | `portal.html` | `#portal-send-otp-btn`, `#login-submit-btn`, Logout | Send 6-digit login OTP -> submit wrong `999999` OTP -> submit valid OTP -> probe `/api/admin/data` -> Logout | Wrong OTP increments attempts; participant blocked `401`/`403` from admin; Logout returns to `#login-section` | `"Invalid OTP code. 4 attempt(s) remaining."` shown; valid OTP unlocked; Logout verified | **PASS** |
| AUTH-06 | `apiLifecycle.test.js` | `verifyAdmin` + `authenticateOperator` | Repeated wrong password attempts (5x lockout) & cross-team IDOR | 5-attempt lockout triggered (`429`); cross-team requests rejected | Brute-force & IDOR checks verified in integration / unit suite | **PASS** |
| AUTH-07 | Login / Portal UI | "Forgot password" / "Remember me" | Check if platform relies on password reset / persistent remember-me | No public registration password or persistent "Remember me" exists (Portal uses passwordless 6-digit email OTP; Admin sessions stay in-memory + short HttpOnly cookie by security design) | Verified zero unsafe `localStorage` session token persistence | **NOT TESTED** |
