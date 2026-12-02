# Payment Proof Upload & Security Verification Report (`PAYMENT_UPLOAD_TEST_REPORT.md`)

**Test Suites Executed:** `tests/e2e/payment.spec.js`, `tests/unit/securityAndValidators.test.js`, `tests/integration/apiLifecycle.test.js`  

---

## 1. Bugs Found & Improvements Made

1. **Missing Remove File UX (`register-national.html` & `register.js`):**
   - Added `#proof-file-actions` bar with `#btn-replace-proof` and `#btn-remove-proof` (`removePaymentProof()`) so users can clear or swap chosen receipt files cleanly before submission.
2. **Client Empty-File & Extension Parity (`register.js`):**
   - Updated `handlePaymentFileSelect()` to explicitly reject 0-byte empty files (`file.size <= 0`) and mismatching extensions alongside MIME and `> 5 MB` checks.

---

## 2. Upload & Payment Matrix

| Test ID | Page / Endpoint | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| PAY-01 | `register-national.html` | `#paymentProof`, `#btn-remove-proof`, `#btn-replace-proof` | Attach 0-byte file, `.txt` file, valid `.jpg`, click Remove, attach `.pdf` | 0-byte & `.txt` rejected inline; `.jpg` selected -> Remove resets dropzone -> `.pdf` accepted | Verified exact DOM dropzone & error transitions in Chromium | **PASS** |
| PAY-02 | `POST /api/auth/register-with-payment` | `#submit-btn` | Submit SVG payload (`<svg onload="alert(1)">`) renamed `.png` with `image/png` MIME | Backend magic-byte check (`detectVerifiedFileType`) rejects (`400`); no disk/DB storage | Returned HTTP `400` (`Active HTML/SVG/JavaScript payloads are strictly prohibited.`) | **PASS** |
| PAY-03 | `register-national.html` | `#submit-btn`, Stage 5 | Rapid double-click `#submit-btn` with valid PNG + valid UTR (`INR 150` solo) | In-flight JS lock (`isSubmittingRegistration`) prevents duplicate POST; DB creates single record | Single `201` POST fired; Stage 5 confirmed `amountInr: 150` & pending review | **PASS** |
| PAY-04 | Unit (`securityAndValidators.test.js`) | `detectVerifiedFileType` | Test PE `.exe` header, valid PNG, clean PDF, PDF with embedded `/JS` | Valid PNG/PDF pass; `.exe` & JS-PDF fail | All binary magic-byte unit assertions passed | **PASS** |
| AUTH-04 | `GET /uploads/:filename` | `uploadController.js` | Unauthenticated user attempts direct receipt retrieval | Fail closed (`401`) | Returned HTTP `401` cleanly | **PASS** |
| PAY-05 | `register-national.html` | `#paymentProof` (`> 5 MB`) | Multi-megabyte oversized upload boundary check in browser | Rejected `< 5 MB` (`getMaxProofBytes()` on backend, `5 * 1024 * 1024` client) | Logic verified in `register.js` line 1168 & Multer limits; dedicated `>5MB` synthetic buffer not uploaded in Playwright E2E | **NOT TESTED** |
