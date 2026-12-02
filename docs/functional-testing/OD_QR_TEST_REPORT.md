# Official OD Letter & QR Verification Report (`OD_QR_TEST_REPORT.md`)

**Test Suites Executed:** `tests/e2e/od.spec.js`, `tests/integration/apiLifecycle.test.js`  
**Modules Audited:** [frontend/pages/portal.html](../../frontend/pages/portal.html), [frontend/pages/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html](../../frontend/pages/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html), [backend/src/controllers/portalController.js](../../backend/src/controllers/portalController.js), [backend/src/controllers/adminController.js](../../backend/src/controllers/adminController.js), `backend/src/controllers/odVerificationController.js`

---

## 1. Workflow Tested

1. Payment-verified Team Leader authenticates into `portal.html` via 2-step email OTP.
2. Opens `#sb-tab-resources` -> `#res-toggle-od` -> clicks `#od-request-btn` and confirms state updates to `PENDING REVIEW`.
3. Super Admin logs into the Overwatch Console with password + TOTP MFA, navigates to Requests -> OD subtab (`#od-table-body`), and clicks `Approve` (generating cryptographic HMAC verification reference).
4. Team Leader refreshes Portal Resources -> clicks `#od-download-btn` -> downloads valid `%PDF-` document and opens `#od-dynamic-content a[href*="/verify-od/"]`.
5. Admin filters `#od-filter-issued` -> clicks `Revoke` -> verification URL immediately reflects `REVOKED`; bogus reference `/verify-od/NONEXISTENT-REF-999` fails closed.

---

## 2. OD & QR Verification Matrix

| Test ID | Page / Route | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| OD-01 | `portal.html` | `#sb-tab-resources`, `#res-toggle-od`, `#od-request-btn` | Payment-verified Team Leader submits official OD letter request | Request persists to DB and `#od-status-pill` displays `PENDING REVIEW` | Pill updated immediately to `PENDING REVIEW` | **PASS** |
| OD-02 | Admin Console | `switchReqSubTab('od')`, `#od-table-body button[Approve]` | Super Admin approves pending OD request | Approval issues verification hash & clears item from Pending queue | Approved cleanly with verification hash generated | **PASS** |
| OD-03 | `portal.html`, `/verify-od/*` | `#od-download-btn`, `#od-dynamic-content a[href*="/verify-od/"]` | Download official PDF & open QR verification link | Browser downloads valid `%PDF-` bytes; verification page shows `VERIFIED OFFICIAL OD LETTER` | Valid `%PDF-` header confirmed on downloaded file; `/verify-od/*` rendered verified banner | **PASS** |
| OD-04 | Admin Console, `/verify-od/*` | `#od-filter-issued`, `button[Revoke]`, `/verify-od/NONEXISTENT-REF-999` | Admin revokes issued OD; probe bogus reference ID | Revoked link reports `REVOKED`; bogus ref fails closed (`INVALID` / `NOT FOUND` / `UNVERIFIED`) | Verified `REVOKED` after revocation and fail-closed page on nonexistent ref | **PASS** |
| OD-05 | `portal.html` | `#od-request-btn` (unpaid team) | UI click test blocking OD request prior to `payment_verified = 1` | Backend & UI prevent OD issuance before Admin payment confirmation | Backend gating enforced in controller; dedicated pre-payment OD button click not executed in Playwright (`od.spec.js` runs post-payment approval) | **NOT TESTED** |
