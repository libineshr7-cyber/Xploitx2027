# XPLOITX INTERNATIONAL 2027 — Cybersecurity CTF & Hackathon Platform

> **Official Event Platform for XPLOITX INTERNATIONAL 2027** (`15 - 16 February 2027`)  
> Hosted by the **Department of Cyber Security**, **Prathyusha Engineering College (Autonomous)**, Tiruvallur, Tamil Nadu, India.

---

## Architecture Overview

XPLOITX 2027 combines a static Swiss Light cybersecurity frontend (`frontend/`) with a modular Express 5 backend (`backend/src/`) designed for **Vercel Serverless Functions** (`api/index.js`) and local development (`backend/server.js`).

### Core Modules
- **`frontend/`**: Landing site, challenge tracks, schedule, rules, leaderboard, gallery, FAQ, National Offline 5-stage registration wizard (`register-national.html`), International Online waitlist (`register-international.html`), Participant Team Portal (`portal.html`), Attendance Terminal (`attendance.html`), and Administrative Overwatch Console.
- **`backend/src/`**: Separated into `config/`, `controllers/`, `middleware/`, `models/` (MongoDB + SQLite parity), `routes/`, `security/` (TOTP MFA, RBAC, AES-256-GCM, NoSQL/HTML/Regex sanitization, CSPRNG CAPTCHA, magic-byte upload inspection, JWT revocation), `services/`, `utils/`, and `validators/` (Zod).
- **`shared/`**: Single source of truth for pricing (`INR 150`–`600`), squad limits (`1`–`4`), roles, permissions, and file/phone validators.
- **`config/`**: Canonical `.env.example` template and environment bootstrapper (`runtime.js`).
- **`scripts/` & `tests/`**: Syntax checks, asset link verification, secret leak scanning, unit/integration test suite (`node --test`), and headless Chromium browser E2E verification (`playwright-core`).

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy [`config/.env.example`](config/.env.example) (or [`backend/.env.example`](backend/.env.example)) to `backend/.env` and populate secrets & operator bootstrap credentials. Never commit `.env`.
   *(When `MONGODB_URI` is omitted in non-production environments, SQLite initializes automatically under `backend/data/hackathon.db`.)*
3. **Start server:**
   ```bash
   npm start
   ```
4. **Run verification & test suites:**
   ```bash
   npm run build      # JS syntax, JSON, HTML asset/page integrity & secret leak scan
   npm test           # Unit & full API lifecycle security integration tests
   npm run test:e2e   # Playwright Chromium browser E2E + responsive viewport check
   ```

---

## Documentation Suite (`docs/`)

| Document | Scope |
| :--- | :--- |
| [Project Audit Report](docs/PROJECT_AUDIT_REPORT.md) | Full-stack repository findings, fixes & external actions |
| [Security Audit Report](docs/SECURITY_AUDIT_REPORT.md) | OWASP remediation matrix & security verification |
| [API Endpoint Inventory](docs/API_ENDPOINT_INVENTORY.md) | Complete REST, portal, admin, attendance & QR routes |
| [Database Schema Documentation](docs/DATABASE_SCHEMA_DOCUMENTATION.md) | Dual-engine MongoDB & SQLite schema parity reference |
| [Registration & E2E Test Report](docs/REGISTRATION_E2E_TEST_REPORT.md) | Static verification, `node --test`, and Playwright Chromium results |
| [Authentication & Authorization Report](docs/AUTHENTICATION_AUTHORIZATION_REPORT.md) | RBAC matrix, TOTP/Email MFA, HttpOnly cookies, CSRF & token revocation |
| [Repository Structure Report](docs/REPOSITORY_STRUCTURE_REPORT.md) | Deduplication summary & directory architecture |
| [Vercel Deployment Guide](docs/VERCEL_DEPLOYMENT_GUIDE.md) | Serverless config, prerequisites & post-deploy smoke checks |
| [Environment Variable Guide](docs/ENVIRONMENT_VARIABLE_GUIDE.md) | Detailed reference for every runtime, auth & provider variable |
| [Production Readiness Checklist](docs/PRODUCTION_READINESS_CHECKLIST.md) | Verified engineering controls vs mandatory pre-go-live operator tasks |
| [Rollback & Recovery Guide](docs/ROLLBACK_AND_RECOVERY_GUIDE.md) | Git/Vercel rollback, session invalidation, OD revocation & backups |
| [Final Functional Audit](docs/functional-testing/FINAL_FUNCTIONAL_AUDIT.md) | Live Chromium UI, validation, E2E & accessibility audit suite (37 assertions) |
| [Button Inventory](docs/functional-testing/BUTTON_INVENTORY.md) | Full 333-control interactive inventory across all 15 HTML pages |
| [Final Backend Readiness Report](docs/backend-audit/FINAL_BACKEND_READINESS_REPORT.md) | Complete backend architecture, MongoDB Atlas, Brevo Email OTP & RBAC verification |
| [Project Cleanup Report](docs/PROJECT_CLEANUP_REPORT.md) | Removed unused assets/dependencies, clean database verification & file retention log |
