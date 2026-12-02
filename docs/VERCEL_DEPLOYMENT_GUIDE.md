# XPLOITX INTERNATIONAL 2027 — Vercel Deployment Guide

## 1. Platform & Routing Architecture on Vercel

XPLOITX 2027 is structured for zero-friction deployment on **Vercel** using Edge Static Hosting for `frontend/` paired with a Node.js Serverless Function entry at [api/index.js](../api/index.js).

- **Root Manifests:** Only the root `package.json` and root `vercel.json` are used.
- **API & Dynamic Routes Rewritten to `/api/index.js`:**
  - `/api/(.*)` -> REST API & health/auth endpoints
  - `/uploads/(.*)` -> Access-controlled private payment proof streaming (reads `PaymentProofBlob` from MongoDB when local `/tmp` storage does not hold an older lambda instance's upload)
  - `/verify-od/(.*)` -> Public server-rendered HTML QR verification landing page for issued On-Duty letters
- **Static & Clean HTML Rewrites:** Configured in [vercel.json](../vercel.json) (`cleanUrls: true`, mapping `/`, `/register`, `/register-national`, `/register-international`, `/portal`, `/attendance`, `/about`, `/challenges`, `/schedule`, `/rules`, `/rulebook`, `/leaderboard`, `/gallery`, `/prizes`, `/faq`, and the obfuscated admin console path to `frontend/pages/...`).

---

## 2. Recommended Vercel Project Settings

In the Vercel Project Dashboard (`Settings` -> `General`):

| Setting | Recommended Value | Rationale |
| :--- | :--- | :--- |
| **Framework Preset** | `Other` | Static HTML/CSS/JS frontend + Express serverless API |
| **Root Directory** | `.` (Project Root) | Required so `vercel.json`, `api/index.js`, `backend/src/`, `shared/`, and `frontend/` resolve together |
| **Build Command** | `npm run build` | Validates JS syntax, JSON manifests, 15 HTML asset links, secret leak scan, and serverless module load |
| **Install Command** | `npm ci` (or `npm install`) | Installs single root dependency tree |
| **Output Directory** | *(Leave empty)* | Vercel serves static routes per `vercel.json` rewrites |

---

## 3. Mandatory External Prerequisites Before Deployment

Because Vercel serverless functions have ephemeral `/tmp` filesystems and production enforces fail-closed security (`isProduction()` is true when `VERCEL=1` or `NODE_ENV=production`):

1. **MongoDB Atlas Cluster:** Set `MONGODB_URI`. SQLite is **intentionally disabled in production** to guarantee data persistence across cold starts; if MongoDB is unreachable, API routes return `503`. Whitelist Vercel outbound access (`0.0.0.0/0` or Atlas Private Endpoint) with a rotated dedicated DB user.
2. **Cryptographic Secrets:** Configure unique 64-character hex strings for `JWT_SECRET`, `OTP_SALT`, `CAPTCHA_SECRET`, and `MESSAGE_ENCRYPTION_KEY`.
3. **Admin & Attendance Operators:** Configure `ADMIN_BOOTSTRAP_USERS_JSON` (with pre-computed `$2b$12$...` bcrypt hashes and TOTP secrets) or `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` and `ATTENDANCE_USERNAME` + `ATTENDANCE_PASSWORD_HASH`.
4. **Transactional Email Provider:** Set `BREVO_API_KEY` + verified `BREVO_SENDER_EMAIL` (recommended for HTTP delivery in serverless) or SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`).
5. **Domain & CORS Alignment:** Set `APP_URL`, `FRONTEND_URL`, and `ALLOWED_ORIGINS` to your exact Vercel/custom domains (including `https://xploitx-2027-sepia.vercel.app`) so QR verification URLs, email links, and cookie CSRF origin checks pass cleanly.

---

## 4. Pre-Deploy Local Gate & Post-Deploy Smoke Checks

Before merging to `main` or deploying to Vercel:
```bash
npm run build
npm test
npm run test:e2e
npm audit --omit=dev --audit-level=high
```

After deploying to Vercel (`https://<deployment-domain>`):
1. `GET /api/health` -> Confirm `200 OK`, `"database": "mongodb"`, `"emailOtpEnabled": true`.
2. `GET /` & `/register-national` -> Confirm homepage renders and pricing tiers / CAPTCHA load from server.
3. Verify Admin Console sign-in prompts MFA cleanly and `/verify-od/INVALID-REF` returns clean validation UI without leaking server stack traces.
4. Confirm direct access to `/uploads/<filename>` without an Admin or owning Team session returns HTTP `401`.
