# XPLOITX INTERNATIONAL 2027 — Environment Variable Guide

Configuration is loaded safely via [config/runtime.js](../config/runtime.js) (first existing non-empty value wins: existing process env -> `config/.env` -> `.env` -> `backend/.env`) and interpreted in [backend/src/config/env.js](../backend/src/config/env.js). Templates live at [config/.env.example](../config/.env.example) and [.env.example](../.env.example).

> [!CAUTION]
> Never commit `.env` files or paste live URIs, passwords, or API keys into source code or markdown files. Generate fresh secrets prior to production deployment.

---

## 1. Secret Generation Helper

Run locally via Node.js to generate high-entropy hex keys and bcrypt hashes:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('bcrypt').hashSync('YOUR_STRONG_PASSWORD', 12))"
```

---

## 2. Variable Reference Matrix

### Runtime & CORS
| Variable | Required in Prod | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `production` | Activates production security middleware (HSTS, CSP, secure cookies, strict DB check) |
| `PORT` | Local only | `3000` | HTTP port for `backend/server.js` |
| `APP_URL` | Yes | `https://xploitx-2027-sepia.vercel.app` | Canonical public URL used inside OD QR codes & transactional email links |
| `FRONTEND_URL` | Recommended | `https://xploitx-2027-sepia.vercel.app` | Secondary origin allowlist & fallback app URL |
| `ALLOWED_ORIGINS` | Recommended | Comma-separated `https://...` origins | Additional origins allowed by CORS and cookie CSRF origin checks |

### Database
| Variable | Required in Prod | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | **Yes** | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/xploitx_2027?...` | Primary production database connection string |
| `SQLITE_DB_PATH` | Dev/Test only | `backend/data/hackathon.db` | Local SQLite file path when `MONGODB_URI` is unset outside production |
| `ALLOW_SQLITE_IN_TEST` | Test only | `false` | Permits SQLite usage during isolated automated test runs |

### Cryptographic Secrets
| Variable | Required in Prod | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `JWT_SECRET` | **Yes** | 64-char hex string | Signs HS256 Admin, Attendance, Portal, Verification & MFA Challenge JWTs |
| `OTP_SALT` | **Yes** | 64-char hex string | HMAC key for OTP hashing and OD verification integrity hashes |
| `CAPTCHA_SECRET` | **Yes** | 64-char hex string | HMAC key for signed single-use CAPTCHA tokens |
| `MESSAGE_ENCRYPTION_KEY` | **Yes** | 64-char hex string | Key material (SHA-256 derived) for AES-256-GCM Portal message encryption |
| `API_KEY` / `XPLOITX_API_KEY` | Optional | Strong random string | Server-to-server administrative automation bearer/header key |

### Session & Cookie Controls
| Variable | Required in Prod | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `COOKIE_SAME_SITE` | Recommended | `lax` (`strict`/`lax`/`none`) | Sets `SameSite` attribute on session cookies (`none` forces `Secure`) |
| `ADMIN_SESSION_TTL` | Optional | `2h` (template suggests `1h`) | JWT/cookie lifetime for Admin sessions |
| `PORTAL_SESSION_TTL` | Optional | `24h` | JWT lifetime for participant Team Portal sessions |
| `ATTENDANCE_SESSION_TTL` | Optional | `2h` | JWT/cookie lifetime for Attendance terminal operatives |

### Operator Bootstrap Accounts
| Variable | Required in Prod | Format / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `ADMIN_BOOTSTRAP_USERS_JSON` | Recommended | JSON array (`username`, `role`, `passwordHash`, `email`, `mfaEnabled`, `mfaSecret`) | Multi-role operator seeding (`super_admin`, `admin`, `coordinator`, `registration_manager`, `attendance_manager`) |
| `ADMIN_USERNAME` | Alternative | String | Single `super_admin` bootstrap username |
| `ADMIN_PASSWORD_HASH` | Alternative | Bcrypt hash (`$2b$12$...`) | Preferred hashed password for single bootstrap admin |
| `ADMIN_PASSWORD` | Dev only | Plaintext | Auto-hashed on bootstrap if hash omitted (avoid in prod env dashboards) |
| `ADMIN_EMAIL` | Recommended | Email | Enables Email OTP MFA fallback when `mfaSecret` is absent |
| `ADMIN_MFA_REQUIRED` | Recommended | `true` / `false` | Forces MFA across admin logins |
| `ADMIN_MFA_TOTP_SECRET` | Recommended | Base32 secret | TOTP secret seeded for `ADMIN_USERNAME` |
| `ATTENDANCE_USERNAME` | Recommended | String | Bootstrap `attendance_manager` username |
| `ATTENDANCE_PASSWORD_HASH` | Recommended | Bcrypt hash | Preferred hashed password for attendance terminal |
| `ATTENDANCE_SECURITY_KEY` | Alternative | String | Plaintext attendance fallback key (use hash in production) |

### Email & SMS Providers
| Variable | Required in Prod | Example | Purpose |
| :--- | :--- | :--- | :--- |
| `BREVO_API_KEY` | Recommended | `xkeysib-...` | Primary serverless transactional email API |
| `BREVO_SENDER_EMAIL` | With Brevo | Verified domain sender | From address for Brevo API |
| `BREVO_SENDER_NAME` | Optional | `XPLOITX 2027` | Display sender name |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL` | Fallback mail | `smtp-relay.brevo.com`, `587` | Nodemailer fallback transport (or Resend/SendGrid via `RESEND_API_KEY` / `SENDGRID_API_KEY`) |
| `SMTP_ALLOW_SELF_SIGNED` | Test only | `false` | Keep `false` in production so TLS certificates are strictly verified |
| `MSG91_AUTH_KEY` + `MSG91_TEMPLATE_ID` | Optional | Provider keys | Real SMS OTP delivery via MSG91 |
| `FAST2SMS_API_KEY` | Optional | Provider key | Alternative SMS OTP delivery via Fast2SMS |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Optional | Provider keys | Alternative SMS OTP delivery via Twilio |

### Uploads & Safety Guards
| Variable | Required in Prod | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `PRIVATE_UPLOAD_DIR` | Optional | `/tmp/xploitx_private_uploads` (serverless) / `backend/private_uploads` (local) | Private non-web-served proof storage directory |
| `MAX_PROOF_UPLOAD_BYTES` | Optional | `5242880` (5 MB) | Hard limit enforced by Multer |
| `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS` | **Keep `false`** | `false` | Blocks `clear-activity-log` and destructive prod actions unless set to `CONFIRMED_AND_APPROVED` |
| `DISABLE_RATE_LIMITS_FOR_TEST` | **Never in prod** | `false` | Disables rate limiters strictly inside isolated test runners |
