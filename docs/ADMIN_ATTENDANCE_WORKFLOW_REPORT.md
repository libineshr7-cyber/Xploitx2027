# XPLOITX 2027 — Admin, Attendance, Payment, OD & QR Workflow Report (`ADMIN_ATTENDANCE_WORKFLOW_REPORT.md`)

**Test Suites Executed:** `tests/e2e/admin.spec.js`, `tests/e2e/od.spec.js`, `tests/e2e/attendance.spec.js`, `tests/e2e/login.spec.js`, live Atlas `LIVE-08..10`

---

## 1. Workflow Verification Matrix

| Workflow Area | Scenario Tested | Database & API Verification | Browser Verification | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Authentication & MFA** | Password check, TOTP reject/accept (`AUTH-01`, `AUTH-02`), MFA retry preservation, logout revocation | Revoked JWT stored in `revokedtokens`; post-logout `/verify-session` returns `401` | Verified all flows in live Chromium & Atlas | **PASS** |
| **Admin RBAC Isolation** | Participant Portal & `attendance_manager` tokens probe `/api/admin/data` & `/uploads/*` | Blocked `401` / `403` cleanly | Verified in `AUTH-04`, `AUTH-05`, & `LIVE-09`/`LIVE-10` | **PASS** |
| **Payment Proof & Verification** | Protected `/uploads/:filename` unauth vs admin; verify payment (`ADM-02`, `LIVE-08`) | Blob fetched `200`; `teams.payment_verified` updated to `1`; confirmation email queued | Modal verify updates table & queue cleanly | **PASS** |
| **Broadcasts & Audit Telemetry** | Publish `BOTH` (`-> ALL`) announcement -> preview -> delete row -> inspect audit logs | Created (`201`), deleted (`200`), `{ logs, log }` returned cleanly | Desktop table renders (`md:block` CSS fix) & deletes cleanly | **PASS** |
| **OD Request, PDF & QR Verify/Revoke** | Verified leader requests OD -> Admin approves -> Portal downloads `%PDF-` -> `/verify-od/*` valid -> Admin revokes -> `REVOKED` + bogus ref fail-closed | `odletters`: `PENDING -> APPROVED -> REVOKED`; roster edit auto-revokes OD | Verified real `%PDF-` download & `/verify-od/*` HTML UI | **PASS** |
| **Attendance Manual Check-In & Export** | Lookup verified squad -> mark `PARTIAL`/`PRESENT`/`ABSENT` -> restart DB/server -> filter table -> download CSV | Persists across server/Atlas restart; unverified teams blocked `403`; cross-team IDOR blocked `404` | Lookup, check-in toggles & `#btn-export-csv` pass in Chromium | **PASS** |
| **Attendance WebRTC Camera QR Scanner** | `#btn-scan-mode` physical webcam video scan | Requires browser `MediaDevices.getUserMedia` camera stream | No physical webcam in headless CI/Chrome runner | **BLOCKED** |
