# XPLOITX INTERNATIONAL 2027 — API Endpoint Inventory

All API routes are defined centrally in [backend/src/routes/index.js](../backend/src/routes/index.js), mounted via [backend/src/app.js](../backend/src/app.js), and exposed on Vercel through [api/index.js](../api/index.js) and [vercel.json](../vercel.json).

---

## 1. Frontend Page & Public Verification Routes

| Method | Route(s) | Target / Handler | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/`, `/index`, `/index.html`, `/home` | `frontend/index.html` | Public |
| `GET` | `/portal`, `/portal.html` | `frontend/pages/portal.html` | Public (shell) |
| `GET` | `/attendance`, `/attendance.html` | `frontend/pages/attendance.html` (also `/attendance-login` redirects -> `/attendance`) | Public (shell) |
| `GET` | `/register`, `/register.html` | `frontend/pages/register.html` | Public |
| `GET` | `/register-national`, `/register-national.html` | `frontend/pages/register-national.html` | Public |
| `GET` | `/register-international`, `/register-international.html` | `frontend/pages/register-international.html` | Public |
| `GET` | `/about`, `/challenges`, `/schedule`, `/rules`, `/rulebook`, `/leaderboard`, `/gallery`, `/prizes`, `/faq` (with optional `.html`) | `frontend/pages/*.html` | Public |
| `GET` | `/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d[.html]` | Admin Overwatch Console shell | Public shell; all data requires Admin JWT + MFA |
| `GET` | `/robots.txt`, `/sitemap.xml`, `/google055d25ee15558478[.html]` | `frontend/` SEO & verification assets | Public |
| `GET` | `/verify-od/:referenceId` | `odController.verifyOdHtmlPage` (QR scan landing page) | Public |
| `GET` | `/api/verify/od/:referenceId` | `odController.verifyOdJsonEndpoint` | Public |
| `GET` | `/uploads/:filename` | `uploadController.getProtectedUpload` | Admin OR owning Team Portal session |

---

## 2. Health, Configuration & Waitlist Endpoints

| Method | Endpoint | Handler | Auth / Rate Limiter | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | `healthController.getHealth` | Public (`apiGeneralLimiter`) | DB connectivity status & honest `emailOtpEnabled` / `phoneOtpEnabled` / `captchaRequired` flags |
| `GET` | `/api/qr` | `registrationController.generateQrEndpoint` | Public (`qrRateLimiter`) | Generates PNG QR code image (`?data=` or `?text=`, max 500 chars) |
| `GET` | `/api/registration/pricing-config` | `registrationController.getPricingConfig` | Public | Canonical pricing tiers (`1:150..4:600`), min/max team size, server OTP capabilities |
| `GET` | `/api/registration/terms` | `registrationController.getRegistrationTerms` | Public | Authoritative terms version & requirements |
| `POST` | `/api/registration/draft` | `registrationController.saveDraftHandler` | Public (`otpRequestLimiter`) | Persists partial multi-step wizard draft |
| `GET` | `/api/registration/draft/:token` | `registrationController.getDraftHandler` | Public | Retrieves unexpired registration draft |
| `DELETE` | `/api/registration/draft/:token` | `registrationController.deleteDraftHandler` | Public | Deletes draft by token |
| `POST` | `/api/international/interest` | `registrationController.registerInternationalInterest` | Public (`registrationLimiter`) | Persists International Online waitlist entry |

---

## 3. OTP, CAPTCHA & Registration Endpoints

| Method | Endpoint | Handler | Limiter | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/check-email` | `otpController.checkEmailAvailability` | `otpRequestLimiter` | Returns `{ registered, exists }` boolean only (anti-enumeration) |
| `GET` | `/api/auth/check-phone` | `otpController.checkPhoneAvailability` | `otpRequestLimiter` | Validates & checks Indian mobile uniqueness |
| `GET` | `/api/auth/captcha-challenge` | `otpController.getCaptchaChallenge` | `apiGeneralLimiter` | Issues CSPRNG math question & signed 10-min CAPTCHA token |
| `POST` | `/api/auth/send-verification-otp`, `/api/auth/send-otp` | `otpController.sendVerificationOtp` | `otpRequestLimiter` | Sends HMAC-hashed 6-digit Email OTP (30s cooldown, anti-enumeration uniform response) |
| `POST` | `/api/auth/verify-email-otp`, `/api/auth/verify-otp` | `otpController.verifyEmailOtpHandler` | `otpVerifyLimiter` | Verifies email OTP (5 attempts max) & issues signed `emailVerificationToken` |
| `POST` | `/api/auth/send-phone-otp` | `otpController.sendPhoneOtpHandler` | `otpRequestLimiter` | Dispatches SMS OTP via configured provider; returns `503` if SMS gateway absent |
| `POST` | `/api/auth/verify-phone-otp` | `otpController.verifyPhoneOtpHandler` | `otpVerifyLimiter` | Verifies SMS OTP & issues signed `phoneVerificationToken` |
| `POST` | `/api/auth/register-with-payment` | `registrationController.registerWithPayment` | `registrationLimiter` + `upload.single('paymentProof')` | Atomic squad creation (`XCTF-YY-NNNN`), CAPTCHA single-use check, Email OTP verification, magic-byte file proof storage, pending manual payment state (`0`) |
| `POST` | `/api/payment/upload` | `registrationController.uploadTeamPaymentProof` | `registrationLimiter` + `verifyTeamAuth` + `upload.single('paymentProof')` | Re-uploads payment proof for authenticated team |

---

## 4. Participant Team Portal Endpoints

All `/api/portal/*` routes except `request-otp` and `login` require `verifyTeamAuth` (HttpOnly cookie `xploitx_portal_session` or `Authorization: Bearer` with CSRF `Origin` check on cookies).

| Method | Endpoint | Handler | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/portal/request-otp` | `portalController.requestPortalOtp` | Dispatches 6-digit login OTP for Team ID + registered member email (`otpRequestLimiter`) |
| `POST` | `/api/portal/login` | `portalController.portalLogin` | Verifies Team ID + email + OTP and issues Team Portal JWT/cookie (`portalLoginLimiter`) |
| `POST` | `/api/portal/logout` | `portalController.portalLogout` | Revokes active token in `revoked_tokens` & clears session cookie |
| `GET` | `/api/portal/team` | `portalController.getPortalTeamDashboard` | Returns scoped team profile, members, notifications, and change requests |
| `POST` | `/api/portal/notifications/mark-read` | `portalController.markPortalNotificationsRead` | Marks team notifications as read |
| `POST` | `/api/portal/change-requests` | `portalController.submitChangeRequest` | Team Leader submits `ADD_MEMBER` / `REMOVE_MEMBER` / `UPDATE_MEMBER` / `UPDATE_TEAM_NAME` / etc. |
| `GET` | `/api/portal/messages` | `portalController.getPortalMessages` | Fetches decrypted 1-on-1 messages between team and organizers |
| `POST` | `/api/portal/messages` | `portalController.postPortalMessage` | Encrypts (AES-256-GCM) & sends team message (`idempotencyKey` dedupe) |
| `POST` | `/api/portal/messages/mark-read` | `portalController.markPortalMessagesRead` | Marks admin messages read by team |
| `GET` | `/api/portal/announcements` | `portalController.getPortalAnnouncements` | Lists announcements scoped to team division with read flags |
| `POST` | `/api/portal/announcements/:id/mark-read` | `portalController.markPortalAnnouncementRead` | Records read receipt in `announcement_reads` |
| `GET` | `/api/portal/od-letter/status` | `odController.getPortalOdStatus` | Computes OD eligibility, pending change request locks, and current letter state |
| `POST` | `/api/portal/od-letter/request` | `odController.submitPortalOdRequest` | Leader requests official OD letter (requires verified payment & zero pending change requests) |
| `GET` | `/api/portal/od-letter/download` | `odController.downloadPortalOdPdf` | Streams generated PDF Bonafide OD letter with verification QR (`APPROVED` status only) |

---

## 5. Administrative Overwatch & RBAC Endpoints

Protected endpoints require `verifyAdmin` plus explicit `requireRole(...)` or `requirePermission(...)`.

| Method | Endpoint | Authorization Guard | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Public (`adminLoginLimiter`) | Password auth -> either issues Admin JWT (`200`) or MFA `challengeToken` (`202`) |
| `POST` | `/api/admin/mfa/verify` | Public (`adminLoginLimiter`) | Validates TOTP or Email OTP against `challengeToken` (`200` + session) |
| `POST` | `/api/admin/mfa/setup` | `verifyAdmin` | Generates/enables TOTP secret for current operator |
| `POST` | `/api/admin/logout` | `verifyAdmin` | Revokes Admin JWT & clears `xploitx_admin_session` cookie |
| `GET` | `/api/admin/verify-session` | `verifyAdmin` | Returns `{ authenticated: true, user, role, permissions }` |
| `GET` | `/api/admin/operators` | `requireRole('super_admin')` | Lists admin/coordinator/attendance operators (hashes & secrets omitted) |
| `POST` | `/api/admin/operators` | `requireRole('super_admin')` | Creates new RBAC operator with bcrypt-hashed password |
| `GET` | `/api/admin/data` | `requirePermission('teams:read')` | Returns `{ success, teams, stats }` |
| `GET` | `/api/team/:id` | `requirePermission('teams:read')` | Detailed team dossier & squad roster |
| `GET` | `/api/registration/count` | `requirePermission('teams:read')` | Aggregate registration counts |
| `POST` | `/api/admin/update_team` & `/api/team/:id/update` | `requirePermission('teams:update')` | Updates team/member details; triggers `revokeApprovedOdLetters` if roster changed |
| `POST` | `/api/admin/verify_payment` | `requirePermission('payments:verify')` | Approves team payment (`payment_verified = 1`) & sends confirmation email |
| `POST` | `/api/admin/reject_payment` | `requirePermission('payments:reject')` | Rejects payment with audit reason (`payment_verified = -1`) |
| `POST` | `/api/admin/restore_payment` | `requirePermission('payments:restore')` | Restores rejected team back to pending (`0`) |
| `POST` | `/api/admin/resend_confirmation` | `requirePermission('payments:verify')` | Re-dispatches confirmation email for verified squad |
| `GET` | `/api/admin/od_letter/:teamId` | `requirePermission('od:download')` | Downloads official OD PDF by Team ID |
| `POST` | `/api/admin/delete_team` | `requireRole('super_admin')` | Deletes team record (protected by `checkProductionSafety` / audit logging) |
| `GET` | `/api/admin/change-requests` | `requirePermission('change_requests:review')` | Lists squad change requests |
| `POST` | `/api/admin/change-requests/:id/approve` | `requirePermission('change_requests:review')` | Executes transactional roster edit & revokes stale OD letters |
| `POST` | `/api/admin/change-requests/:id/reject` | `requirePermission('change_requests:review')` | Rejects change request with admin note |
| `GET` | `/api/admin/communications/teams` | `requirePermission('comms:read')` | Lists teams & unread message counts |
| `GET` | `/api/admin/communications/messages/:teamId` | `requirePermission('comms:read')` | Reads decrypted message thread with team |
| `POST` | `/api/admin/communications/message` | `requirePermission('comms:send')` | Sends AES-256-GCM encrypted message to team |
| `GET` | `/api/admin/communications/announcements` | `requirePermission('comms:read')` | Paginated announcement list & division counts |
| `GET` | `/api/admin/communications/announcement/:id` | `requirePermission('comms:read')` | Single announcement & read telemetry |
| `POST` | `/api/admin/communications/announcement` | `requirePermission('announcements:publish')` | Publishes broadcast announcement |
| `DELETE` | `/api/admin/communications/announcement/:id` | `requirePermission('announcements:publish')` | Deletes announcement & read records |
| `GET` | `/api/admin/od-letters` | `requirePermission('od:read')` | Lists OD requests (`PENDING`, `APPROVED`, `REJECTED`, `REVOKED`) |
| `POST` | `/api/admin/od-letters/:id/approve` | `requirePermission('od:approve')` | Issues OD letter with roster snapshot & HMAC verification hash |
| `POST` | `/api/admin/od-letters/:id/reject` | `requirePermission('od:reject')` | Rejects OD letter request |
| `POST` | `/api/admin/od-letters/:id/revoke` | `requirePermission('od:revoke')` | Revokes issued OD letter immediately |
| `GET` | `/api/admin/activity-log` | `requirePermission('logs:read')` | Returns formatted audit trail |
| `POST` | `/api/admin/clear-activity-log` | `requireRole('super_admin')` | Blocked in production unless `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS` approved |
| `GET` | `/api/admin/backup-db` | `requireRole('super_admin')` | Exports JSON snapshot of platform collections/tables |

---

## 6. Attendance Check-In Terminal Endpoints

| Method | Endpoint | Authorization Guard | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/attendance/login` | Public (`attendanceLoginLimiter`) | Authenticates `attendance_manager` or admin roles into `attendance` scope |
| `GET` | `/api/attendance/verify-session` | Session cookie / Bearer | Validates active attendance session |
| `POST` | `/api/attendance/logout` | Session cookie / Bearer | Revokes token in `revoked_tokens` & clears `xploitx_attendance_session` cookie |
| `GET` | `/api/attendance/scan_info/:teamId` | `verifyAttendanceAuth` | Retrieves team verification status & member list for check-in scan |
| `POST` | `/api/attendance/mark_members` | `verifyAttendanceAuth` | Updates per-member `PRESENT`/`ABSENT` state & recalculates team status |
| `POST` | `/api/attendance/toggle_member` | `verifyAttendanceAuth` | Toggles single member attendance state |
| `GET` | `/api/attendance/all` | `verifyAttendanceAuth` | Lists attendance summary across registered teams |
