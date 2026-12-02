# XPLOITX INTERNATIONAL 2027 — Engineering Instructions

> Host: **Prathyusha Engineering College (Autonomous), Chennai** — Department of Cyber Security  
> Event: **XPLOITX INTERNATIONAL 2027** (15 - 16 February 2027)

## Repository Architecture
- `api/index.js`: Vercel serverless entry point exporting Express app from `backend/src/app.js`.
- `backend/server.js`: Local HTTP entry point wrapping `backend/src/app.js`.
- `backend/src/`: Modular Express 5 application (`config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `security/`, `services/`, `utils/`, `validators/`, `app.js`).
- `shared/`: Shared validation helpers (`validators.js`) and domain constants (`constants.js`).
- `config/`: Runtime env loader (`runtime.js`) and template (`.env.example`).
- `frontend/`: Canonical web frontend (`index.html`, `pages/`, `css/`, `js/`, `assets/`). Do NOT re-create `public/` or flat root duplicates.
- `tests/`: Automated unit (`tests/unit/`), integration (`tests/integration/`), and Playwright E2E (`tests/e2e/`) suites.
- `docs/`: Technical architecture, security audit, API inventory, database schema, E2E test report, and deployment runbooks.

## Security & Verification Rules
- Never hardcode credentials, MongoDB URIs, JWT/OTP/encryption keys, or fallback admin passwords in code or documentation.
- Run `npm run build` and `npm test` after every backend or frontend change.
- All authenticated sessions use Bearer tokens or `HttpOnly` cookies (never URL query parameters).
- Every squad roster change automatically revokes previously approved On-Duty (OD) letters to preserve institutional verification integrity.
