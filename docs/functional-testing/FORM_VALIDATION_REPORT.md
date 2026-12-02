# Form Validation & "Same as Leader" Test Report (`FORM_VALIDATION_REPORT.md`)

**Test Suites Executed:** `tests/e2e/validation.spec.js`, `tests/e2e/payment.spec.js`, `tests/integration/apiLifecycle.test.js`, `tests/unit/securityAndValidators.test.js`  
**Modules Audited:** [frontend/js/register.js](../../frontend/js/register.js), [frontend/pages/register-national.html](../../frontend/pages/register-national.html), [frontend/pages/register-international.html](../../frontend/pages/register-international.html), [shared/validators.js](../../shared/validators.js), [backend/src/validators/schemas.js](../../backend/src/validators/schemas.js)

---

## 1. Validation Bugs Found & Fixed During Audit

1. **Age Range Drift Fixed:** `register.js` and `register-national.html` allowed ages up to `90` while backend `TEAM_LIMITS.MAX_AGE` in `shared/constants.js` & `registrationMemberSchema` capped age at `65`. Aligned frontend HTML (`max="65"`) and `register.js` Stage 1 & Stage 3 checks cleanly to `15–65`.
2. **Character-Set Validation Parity Fixed:** `register.js` checked only length for Team Name (`2–50`) and Leader/Member names (`>=2`), whereas backend `registrationPayloadSchema` / `safeHumanName` rejects `<script>` / unsupported characters. Aligned `register.js` regex validation (`/^[a-zA-Z0-9 _.,'()-]+$/` for Team Name `2–64`, `/^[a-zA-Z0-9 .,'()/-]+$/` for human names `2–80`) so invalid strings highlight inline immediately on Stage 1/3.
3. **UTR Regex Parity Fixed:** Strengthened `utrNumber` frontend validation in `register.js` to `/^[A-Za-z0-9._-]{6,64}$/` rejecting placeholder strings (`FREE_ENTRY`, `FREE_PASS`, `NOT_PROVIDED`).
4. **Error-to-Field Accessibility Binding Added:** `setFieldError()` now sets `aria-invalid="true"` and `aria-describedby="err-<fieldId>"`, cleared in `clearFieldError()`.
5. **Single-Use CAPTCHA Auto-Refresh After Failed Submission:** Fixed `handleFinalSubmit()` in `register.js` to call `fetchCaptchaChallenge()` and reset `#captchaAnswer` after any failed `register-with-payment` response, because the backend atomically consumes the single-use CAPTCHA nonce on every submission attempt.

---

## 2. Field Validation & Same-as-Leader Matrix

| Test ID | Page | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| VAL-01 | `register-national.html` | `#btn-stage1-next` | Submit entirely empty Stage 1 form | Highlight all missing fields; zero API persistence | `#err-teamName.visible` & `aria-invalid="true"` set; Stage 1 retained | **PASS** |
| VAL-02 | `register-national.html` | Stage 1 inputs | Submit whitespace team (`"   "`), age `14`, bad email, alpha phone (`12345abcde`) | Reject cleanly inline on frontend | All 4 fields flagged with visible inline error messages | **PASS** |
| VAL-03 | `register-national.html` | `#teamName`, `#leaderAge` | Submit `<script>evil</script>` and age `66` | Match backend Zod rules cleanly client-side | `#err-teamName` ("unsupported characters") & `#err-leaderAge` (15–65) shown | **PASS** |
| VAL-04 | `register-national.html` | `#termsConsent` | Attempt Stage 2 -> 3 without scrolling & consenting | Checkbox remains disabled; alert blocks advance | Disabled prior to scroll; `#err-termsConsent.visible` shown on next | **PASS** |
| VAL-05 | `register-national.html` | `#member_2_email` | Enter Leader email on Member 2 | Reject duplicate squad email in Stage 3 & backend | `#err-member_2_email.visible` highlighted cleanly | **PASS** |
| VAL-06 | `register-international.html` | `#intl-interest-form` | Submit valid waitlist entry & check uniqueness | Persist waitlist record and enforce unique email | Verified persisted in SQLite (`apiLifecycle.test.js`) & `run-e2e.js` | **PASS** |
| VAL-07 | API (`schemas.js`) | `POST /api/auth/register-with-payment` | Submit duplicate team name, duplicate UTR, client-supplied `techAckTimestamp`, or `leaderAcceptedForAll` | Backend rejects `400`/`409` without saving | Verified `400`/`409` rejections in `registrationController.js` & unit/integration checks | **PASS** |
| SAL-01 | `register-national.html` | `#member_2_same_as_leader` | Enable -> update Leader College -> verify Member 2 updates live -> disable -> edit Member 2 independently | Syncs college/state/city cleanly; unchecking unlocks without mutating Leader | Verified live sync to `Anna University CEG`, unlock, and independent `MIT Chromepet` edit | **PASS** |
| PAY-03 | `register-national.html` | `#submit-btn` | Double-click submit rapidly & inspect DB persistence | Lock prevents duplicate POST; single `201` created; Stage 5 appears only after server OK | Single `201` (`INR 150`); Stage 5 rendered `"Pending Manual Payment Verification"` | **PASS** |
| VAL-08 | `register-national.html` | `#teamName` (>500 chars) | Dedicated automated Playwright stress test with 500-char payload | Backend `400` max length (`64`) enforces bound | Backend limit verified in unit test (`cleanNonEmptyString`); dedicated 500-char UI submit not run separately in browser | **PARTIAL** |
