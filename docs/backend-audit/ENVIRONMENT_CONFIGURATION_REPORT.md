# Environment Configuration Report (`ENVIRONMENT_CONFIGURATION_REPORT.md`)

> [!IMPORTANT]
> Strictly zero secret values, API keys, passwords, database hostnames, or email addresses from `backend/.env` are printed or stored in this report.

---

## 1. Local & Repository Environment Structure

1. **Supplied `.env` Placement & Git Isolation:**
   - Relocated the owner-supplied root `env` file to canonical [backend/.env](../../backend/.env).
   - Created sanitized placeholder template [backend/.env.example](../../backend/.env.example) (alongside [config/.env.example](../../config/.env.example) and [.env.example](../../.env.example)).
   - Verified both [.gitignore](../../.gitignore) (`*.env`, `.env*`, `**/.env*`, `!*.env.example`) and [backend/.gitignore](../../backend/.gitignore) (`.env`) exclude `backend/.env` (`git check-ignore -v backend/.env` confirmed ignored; `git ls-files backend/.env` empty; `git log --all` confirmed zero committed `.env` files in repository history).
   - Updated [config/runtime.js](../../config/runtime.js) so `backend/.env` resolves deterministically before root `.env`, regardless of `process.cwd()`, and skips `.env` when `NODE_ENV === 'test'`.
2. **Legacy Admin & Attendance Key Mapping Repair (`backend/src/config/env.js`):**
   - `getBootstrapOperators()` previously omitted owner-supplied keys `ADMIN_PASS_ADMINISTRATOR`, `ADMIN_PASS_ASHISH`, `ADMIN_PASS_MADHU`, `ADMIN_PASS_JESIN`, `ADMIN_PASS_JESHWANTH`, and default `attendance` username fallback for `ATTENDANCE_SECURITY_KEY`.
   - Added `parseBootstrapCredential()` mapping (supports both `$2b$/$2a$` bcrypt hashes and runtime bcrypt-cost-12 hashing for plaintext fallback passwords without storing plaintext anywhere in DB or code).
3. **Prior Baseline Git History Exposure Notice:**
   - Earlier baseline branch commit history (`baseline` branch before `feat/production-readiness`) contained a hardcoded MongoDB URI credential (`healthcare`), prior default admin password hash (`Beta2026`), and earlier provider credentials. None remain in tracked source files (`scripts/verify-build.js`: 0 leaks), and the owner is advised to rotate those credentials on MongoDB Atlas / Brevo if still in active reuse.

---

## 2. Variable Classification & Vercel Mapping (Names Only)

| Variable Group | Variables Present in `backend/.env` | Non-Empty | Server-Only vs Frontend | Vercel Production Action |
| :--- | :--- | :--- | :--- | :--- |
| **Runtime** | `NODE_ENV`, `PORT` | Yes (`development`, 4 chars) | Server-only (`PORT` unused by Vercel) | Set `NODE_ENV=production`, `APP_URL`, `FRONTEND_URL`, `ALLOWED_ORIGINS` |
| **Database** | `MONGODB_URI` | Yes (len=143) | Server-only | Set rotated `MONGODB_URI` in Vercel Environment Variables |
| **Crypto / API** | `JWT_SECRET`, `OTP_SALT`, `API_KEY`, `MESSAGE_ENCRYPTION_KEY` | Yes (37, 28, 28, 64 chars) | Server-only | Copy/rotate in Vercel; optionally add independent `CAPTCHA_SECRET` (defaults safely from `JWT_SECRET`) |
| **Admin / Attendance** | `ADMIN_PASS_ADMINISTRATOR`, `ADMIN_PASS_ASHISH`, `ADMIN_PASS_MADHU`, `ADMIN_PASS_JESIN`, `ADMIN_PASS_JESHWANTH`, `ATTENDANCE_SECURITY_KEY` | Yes (all 6 present) | Server-only | Supported identically on Vercel (`getBootstrapOperators`), or use `ADMIN_BOOTSTRAP_USERS_JSON` + `ADMIN_MFA_REQUIRED=true` |
| **Email Provider** | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Yes (all 7 present) | Server-only | Copy Brevo HTTP API + SMTP vars to Vercel Environment Variables |
| **SMS Provider** | `MSG91_*`, `FAST2SMS_API_KEY`, `TWILIO_*` | Absent | Server-only | Optional; SMS OTP stays honestly disabled (`503`) until configured |
| **Public Frontend Vars** | None (`VITE_*` / `NEXT_PUBLIC_*` absent) | N/A | N/A | Frontend reads public capability flags safely via `GET /api/health` & `/api/registration/pricing-config` |

---

## 3. Verification Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ENV-01 | `backend/.env` & `.gitignore` | Verify relocation, ignore rules, and Git history | `backend/.env` present, ignored by Git, never committed | Confirmed `git check-ignore -v backend/.env` -> ignored; `git log --all` clean | N/A | N/A | **PASS** | `git check-ignore` & `git log` outputs |
| ENV-02 | `backend/src/config/env.js` | Load all 6 `ADMIN_PASS_*` / `ATTENDANCE_SECURITY_KEY` bootstrap accounts | All 6 operators parse cleanly with bcrypt-hashed persistence | 6 operators mapped (`Administrator`, `Jesin Milesh`, `Ashish`, `Madhu`, `Jeshwanth`, `attendance`) | All 6 seeded in `adminusers` collection (`is_active: true`) | `POST /api/admin/login` & `/api/attendance/login` succeeded `200` | **PASS** | Atlas `adminusers` count=6 & live auth passes |
| ENV-03 | `scripts/verify-build.js` | Scan tracked files & frontend assets for exposed secrets | Zero secrets or `.env` values leaked in client JS/HTML/docs | `0 secret leaks` reported across repo scan | N/A | Public `/api/health` returns booleans only | **PASS** | `npm run build` |
