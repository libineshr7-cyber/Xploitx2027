# Attendance Backend Functional & Security Verification Report (`ATTENDANCE_FUNCTIONAL_REPORT.md`)

**Modules Audited:** [backend/src/controllers/attendanceController.js](../../backend/src/controllers/attendanceController.js), [backend/src/routes/index.js](../../backend/src/routes/index.js)

---

## 1. Security & Functional Guarantees Verified

- **Operative Authentication (`attendance`):** `ATTENDANCE_SECURITY_KEY` maps cleanly in `env.js` to role `attendance_manager` (username `attendance`). Bcrypt password verification + 5-failure lockout + `revoked_tokens` logout invalidation active.
- **Strict Role Isolation:** Authenticated `attendance_manager` tokens are explicitly rejected (`403 Forbidden`) by `verifyAdmin` endpoints (`/api/admin/data`, payment verification, operator creation).
- **Payment-Gated Check-In:** `markMembers` and `toggleMember` block `ABSENT -> PRESENT` updates (`403`) unless `payment_verified === 1`.
- **Idempotency, Ownership & Audit Trail:** Each member belongs strictly to `team_id`; `recomputeTeamAttendance()` calculates `ABSENT` / `PARTIAL` / `PRESENT`; every update writes a redacted entry to MongoDB `activitylogs` with IST timestamp.

---

## 2. Attendance Verification Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ATTB-01 | `attendanceController.js` | Sign in with real `attendance` + `ATTENDANCE_SECURITY_KEY` | Issues scoped `attendance` JWT (`200`) | Authenticated cleanly with scoped token | Verified against `adminusers` (`role: attendance_manager`) | `200 OK {"success":true,"role":"attendance_manager"}` | **PASS** | Live test `LIVE-10` |
| ATTB-02 | `authMiddleware.js` | Probe `GET /api/admin/data` using Attendance token | Reject `403` (zero admin privilege escalation) | Rejected cleanly with `403` | N/A | `403 Forbidden` | **PASS** | Live test `LIVE-10` & `AUTH-04` |
| ATTB-03 | `attendanceController.js` | Lookup `scan_info/XCTF-26-0002`, mark 1 of 2 members `PRESENT` (`mark_members`), restart DB/server, re-query | Saves `PARTIAL`, updates member & attendance rows, persists across full server restart | Returned `teamStatus: "PARTIAL"` and survived `closeDatabases()` + reconnect | Verified in Atlas `attendances` & `members` | `200 OK {"success":true,"teamStatus":"PARTIAL"}` | **PASS** | Live test `LIVE-10` & Playwright `ATT-01` |
| ATTB-04 | `attendanceController.js` | Lookup via `/api/attendance/all` & `toggle_member` cross-team IDOR probe | `/all` returns verified list (`200`); wrong `memberId` for team returns `404` | Validated in `tests/integration/apiLifecycle.test.js` & `tests/e2e/attendance.spec.js` | Verified per-team scoping | `200` / `404` | **PASS** | Integration & Playwright suites |
