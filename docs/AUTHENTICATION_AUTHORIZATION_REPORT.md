# XPLOITX INTERNATIONAL 2027 — Authentication, Session & RBAC Architecture Report

## 1. Centralized Authentication Topology

All three authenticated areas share a single hardened authentication & session infrastructure in `backend/src/security/secrets.js`, `backend/src/security/rbac.js`, `backend/src/security/mfa.js`, `backend/src/services/authService.js`, and `backend/src/middleware/authMiddleware.js`.

| Portal / Domain | Login Endpoint | Session Cookie Name | Default TTL | Primary Credential & Second Factor |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Overwatch** | `POST /api/admin/login`, `POST /api/admin/mfa/verify` | `xploitx_admin_session` | `2h` (configurable via `ADMIN_SESSION_TTL`, e.g., `1h`) | Username + `bcrypt` password hash + mandatory MFA (`totp` RFC 6238 or `email_otp` when enabled / `ADMIN_MFA_REQUIRED=true`) |
| **Attendance Terminal** | `POST /api/attendance/login` | `xploitx_attendance_session` | `2h` (`ATTENDANCE_SESSION_TTL`) | Operative username + `bcrypt` password hash (`requiredScope: 'attendance'`) |
| **Team Portal** | `POST /api/portal/request-otp` -> `POST /api/portal/login` | `xploitx_portal_session` | Configured in `PORTAL_SESSION_TTL` / controller | Team ID (`XCTF-...`) + registered member/leader email + single-use 6-digit Email OTP (`purpose: 'portal_login'`) |
| **Service API Key** | Header `x-api-key` or `x-token` | Stateless | N/A | Timing-safe comparison (`timingSafeEqualStr`) against `API_KEY` env var (`req.user.role = 'super_admin'`) |

---

## 2. Role-Based Access Control (RBAC) Matrix

Defined authoritatively in [shared/constants.js](../shared/constants.js) and enforced via `requireRole(...)` and `requirePermission(...)` in [backend/src/middleware/authMiddleware.js](../backend/src/middleware/authMiddleware.js):

| Role Constant | Value | Granted Permissions | Console Access Scope |
| :--- | :--- | :--- | :--- |
| `ROLES.SUPER_ADMIN` | `super_admin` | `*` (Full wildcard including operator creation, `delete_team`, `clear-activity-log`, `backup-db`) | Admin + Attendance |
| `ROLES.ADMIN` | `admin` | `teams:read`, `teams:update`, `payments:verify`, `payments:reject`, `payments:restore`, `od:read`, `od:approve`, `od:reject`, `od:revoke`, `od:download`, `change_requests:review`, `comms:read`, `comms:send`, `announcements:publish`, `attendance:read`, `attendance:write`, `logs:read`, `uploads:read` | Admin + Attendance |
| `ROLES.COORDINATOR` | `coordinator` | `teams:read`, `od:read`, `od:approve`, `od:reject`, `od:revoke`, `od:download`, `change_requests:review`, `comms:read`, `comms:send`, `announcements:publish`, `attendance:read`, `logs:read`, `uploads:read` | Admin (non-financial/non-destructive) + Attendance |
| `ROLES.REGISTRATION_MANAGER` | `registration_manager` | `teams:read`, `teams:update`, `payments:verify`, `payments:reject`, `payments:restore`, `od:read`, `change_requests:review`, `comms:read`, `comms:send`, `uploads:read` | Admin Registration Ops |
| `ROLES.ATTENDANCE_MANAGER` | `attendance_manager` (`attendance_operative` alias) | `attendance:read`, `attendance:write`, `teams:read_summary` | Attendance Terminal ONLY (explicitly blocked `403` from Admin Console) |
| `ROLES.PARTICIPANT` | `participant` | `portal:self_read`, `portal:self_request`, `portal:od_request`, `portal:od_download`, `portal:messages` | Team Portal ONLY (Team-scoped; Leader-restricted mutations) |

---

## 3. Password Security & Brute-Force Protection

1. **Hashing:** All operator passwords are hashed with `bcrypt` cost factor `12` (`createOperator`, `seedBootstrapOperators`).
2. **Timing Defense:** If an operator username does not exist or is inactive, `authenticateOperator` still executes `bcrypt.compare(password, DUMMY_BCRYPT_HASH)` before returning uniform `"Invalid credentials."` (`401`).
3. **Account Lockout:** Tracked persistently per operator (`failed_attempts`, `locked_until`). Reaching `MAX_FAILED_LOGINS = 5` locks the operator account for `15` minutes (`429`).
4. **Zero Hardcoded Credentials:** Bootstrap operators load strictly from `ADMIN_BOOTSTRAP_USERS_JSON`, `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH`, and `ATTENDANCE_USERNAME` + `ATTENDANCE_PASSWORD_HASH`.

---

## 4. Multi-Factor Authentication (Admin Console MFA)

Implemented in [backend/src/services/authService.js](../backend/src/services/authService.js) and [backend/src/security/mfa.js](../backend/src/security/mfa.js):
- When `op.mfa_enabled` or `ADMIN_MFA_REQUIRED === 'true'`, `POST /api/admin/login` validates password and, unless a valid inline `totpCode` was submitted, returns HTTP `202 Accepted` with `{ mfaRequired: true, mfaMethod, challengeToken }`.
- **TOTP Mode:** Uses RFC 6238 HMAC-SHA1 (`6` digits, `30s` period, `+/- 1` step drift window, constant-time `crypto.timingSafeEqual`). Operators can provision secrets via `POST /api/admin/mfa/setup` returning `otpauth://totp/...` URI.
- **Email OTP Fallback:** If no TOTP secret is set on an MFA-enabled operator with a configured email, a 6-digit HMAC-hashed OTP (`purpose: 'admin_mfa'`) is emailed via the active mail transport.
- **Single-Use Challenge Token:** Upon successful `/api/admin/mfa/verify`, the 10-minute `challengeToken` is immediately revoked in `revoked_tokens`.

---

## 5. Session Token Lifecycle, Cookie Flags & CSRF Guard

- **JWT Signing:** HS256 (`algorithm: 'HS256'`) with unique `jti` (`crypto.randomUUID()`).
- **Cookie Security:** `httpOnly: true`, `secure: isProduction() || sameSite === 'none'`, `sameSite` configurable via `COOKIE_SAME_SITE` (default `lax`), `path: '/'`.
- **Token Extraction:** Reads `Authorization: Bearer <token>` or corresponding HttpOnly cookie; `?token=` query-string authentication is completely disabled.
- **CSRF Origin Enforcement:** When authentication succeeds via cookie (`source === 'cookie'`) on mutating methods (`POST`, `PUT`, `PATCH`, `DELETE`), `validateCookieCsrfOrigin` rejects requests lacking a matching `Origin` or `Referer` against `getAllowedOrigins()` / localhost.
- **Persistent Logout Revocation:** `POST /api/admin/logout`, `POST /api/attendance/logout`, and `POST /api/portal/logout` compute `sha256Hex(token)` and insert into `revoked_tokens` (with TTL expiration in MongoDB). All auth guards reject revoked tokens immediately (`401`).
