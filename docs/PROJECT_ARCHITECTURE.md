# XPLOITX 2027 — Project Architecture (`PROJECT_ARCHITECTURE.md`)

**Verified Entry Points:** [api/index.js](../api/index.js) (Vercel Serverless), [backend/server.js](../backend/server.js) (Local Node HTTP)

---

## 1. Inspected Stack & Directory Topology

Verified directly against repository source files:
- **Frontend:** Vanilla HTML5 (15 pages under `frontend/index.html` + `frontend/pages/`), CSS3 (`styles.css`, `register.css`, `tailwind.css` + `/js/tailwind.min.js`), ES6 JavaScript (`script.js`, `register.js`, `config.js`). *(Legacy Three.js globe scripts were retired prior to final production readiness in favor of `<picture>` WebP/PNG graphics for mobile stability and `prefers-reduced-motion` support.)*
- **Backend:** Node.js + Express `^5.2.1`, Helmet `^8.3.0`, `express-rate-limit`, Multer `^2.0.2`, Zod `^4.5.4`, JWT `^9.0.3`, `bcrypt` `^6.0.0`, PDFKit `^0.17.2`, QRCode `^1.5.4`, Nodemailer `^10.0.0` + Brevo HTTP v3 API.
- **Database Engines:** MongoDB Atlas via Mongoose `^9.9.4` (authoritative in production / when `MONGODB_URI` is set) with 20-model parity; local SQLite fallback strictly for local/isolated tests when `MONGODB_URI` is unset.

```text
Browser (frontend/)
  ├── Static Pages & Assets ──> Vercel CDN (outputDirectory: "frontend") / Express static
  ├── Registration & OTP ─────> /api/auth/* & /api/registration/* ──> controller + Zod + captcha + emailService (Brevo/SMTP)
  ├── Participant Portal ─────> /api/portal/* (JWT HttpOnly/Bearer) ──> Encrypted Messages / Change Requests / OD Letters
  ├── Attendance Terminal ────> /api/attendance/* (attendance_manager) ──> MongoDB members + attendances
  ├── Admin Overwatch ────────> /api/admin/* (6-role RBAC + TOTP MFA) ──> Payment Verify / OD Approve & Revoke / Broadcasts / Logs
  └── Private Proof & QR ─────> /uploads/:filename (authz) & /verify-od/:referenceId (HMAC public check)
```

---

## 2. Architecture Verification Results

| Check | Description | Outcome | Evidence |
| :--- | :--- | :--- | :--- |
| Serverless & Local Dual Entry | `api/index.js` and `backend/server.js` share `backend/src/app.js` with lazy per-request DB init | **PASS** | `npm run build`, live server restart tests |
| CWD-Independent Config | `config/runtime.js` resolves `../backend/.env` relative to source location and skips `.env` in `NODE_ENV=test` | **PASS** | `tests/` isolation + live Atlas startup |
| Data-Flow Validation | Browser -> Zod schemas -> sanitization middleware -> Mongoose/SQLite atomic writes -> JSON response | **PASS** | `tests/integration/apiLifecycle.test.js`, `LIVE-01..10` |
| Direct Vercel Routing | `vercel.json` sets `"outputDirectory": "frontend"`, `"cleanUrls": false`, and rewrites `/api/*`, `/uploads/*`, `/verify-od/*`, plus page routes | **PARTIAL** | Local verification **PASS**; live redeploy of latest commit awaits owner push/deploy |
