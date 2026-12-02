# API Access Control & Security Audit Report (`API_SECURITY_REPORT.md`)

**Modules Audited:** [backend/src/routes/index.js](../../backend/src/routes/index.js), [backend/src/middleware/authMiddleware.js](../../backend/src/middleware/authMiddleware.js), [backend/src/security/](../../backend/src/security), [backend/src/middleware/rateLimiters.js](../../backend/src/middleware/rateLimiters.js)

---

## 1. Endpoint Classification Inventory

| Route Group | Classification | Auth / Security Control Verified |
| :--- | :--- | :--- |
| `GET /`, static HTML pages, `GET /api/health`, `GET /api/registration/pricing-config`, `GET /api/registration/terms`, `GET /api/auth/captcha-challenge` | **PUBLIC** | Safe public metadata / CSRF-free GETs; no internal secrets exposed; `apiGeneralLimiter` |
| `GET /api/auth/check-email`, `/check-phone`, `POST /api/auth/send-*`, `/verify-*`, `POST /api/auth/register-with-payment`, `POST /api/international/interest`, `GET /verify-od/:ref`, `GET /api/verify/od/:ref` | **PUBLIC (PROTECTED)** | Strict `otpRequestLimiter`/`otpVerifyLimiter`/`registrationLimiter`, anti-enumeration uniform responses, CAPTCHA single-use nonce, Zod schemas, binary magic-byte inspection |
| `POST /api/portal/request-otp`, `POST /api/portal/login`, `POST /api/admin/login`, `POST /api/admin/mfa/verify`, `POST /api/attendance/login` | **PUBLIC (AUTH ENTRY)** | Brute-force lockout (`5` failures -> 15 min lock), strict login rate limiters, timing-safe bcrypt comparison |
| `/api/portal/team`, `POST /api/payment/upload`, `/api/portal/messages`, `/api/portal/announcements`, `/api/portal/od-letter/*`, `GET /uploads/:filename` | **AUTHENTICATED** | `verifyTeamAuth` (`xploitx_portal_session` / Bearer JWT) + team ownership scoping (`req.teamUser.team_id`) + CSRF `Origin` validation on cookies + `RevokedToken` checks |
| `/api/attendance/scan_info/:teamId`, `/mark_members`, `/toggle_member`, `/all` | **AUTHENTICATED (STAFF)** | `verifyAttendanceAuth` (`attendance_manager`, `coordinator`, `admin`, `super_admin`) |
| `/api/admin/*`, `/api/team/:id*`, `/api/registration/count` | **ADMIN (RBAC)** | `verifyAdmin` + `requirePermission(...)` / `requireRole('super_admin')` across 6 RBAC roles (`ADMIN_MFA` where enabled) |
| Legacy internal helpers (`honeypotAndSystemFileGuard`, `initialiseDatabase`, `seedBootstrapOperators`, `checkProductionSafety`) | **INTERNAL** | Not mounted as HTTP endpoints; blocks `/.env`, `/.git`, `/wp-admin`, `*.db`, and destructive production operations unless `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS="CONFIRMED_AND_APPROVED"` |

---

## 2. Security & Access Control Test Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SEC-01 | `authMiddleware.js` | Access `/api/admin/data` unauthenticated, with Participant token, and with Attendance token | All rejected fail-closed (`401` or `403`) | Unauthenticated -> `401`; Participant & Attendance -> `403` | Zero records exposed | `401` / `403` | **PASS** | Live tests `LIVE-09`, `LIVE-10` & `AUTH-04` |
| SEC-02 | `uploadController.js` | Access `/uploads/:filename` unauthenticated vs non-owner vs Admin | Unauth/non-owner -> `401`; Admin -> streams image bytes (`200`) | Private proof blocked unauth (`401`) and served to authenticated Admin (`200`) | Reads disk or Atlas `paymentproofblobs` | `401` / `200` | **PASS** | Live test `LIVE-08` & `apiLifecycle.test.js` |
| SEC-03 | `rateLimiters.js` + `sanitize.js` | Probe `/.env` honeypot, NoSQL `$ne` payload, XSS HTML | Honeypot blocked `403`; `$`/`.` keys stripped; HTML escaped | Verified `403` on probe & unit sanitization | Zero DB injection | `403` / sanitized | **PASS** | `tests/unit/securityAndValidators.test.js` |
| SEC-04 | `secrets.js` | Logout Admin/Portal session and reuse previous JWT | Token hash persists in `revokedtokens` and blocks reuse (`401`) | Post-logout probe rejected `401` across server | `revokedtokens` persisted revocation | `401` | **PASS** | Live test `LIVE-10` & `AUTH-02` |
