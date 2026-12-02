# XPLOITX INTERNATIONAL 2027 — Repository Structure & Deduplication Report

## 1. Refactoring & Cleanup Summary

Comparing branch `feat/production-readiness` against `baseline` (`8610395`):
- **401 duplicate / dead / orphan files deleted**, removing multi-directory drift and redundant asset payloads.
- **Architectural separation enforced:** Static client presentation in `frontend/`, serverless-compatible Express API in `backend/src/`, cross-cutting domain rules in `shared/`, runtime environment loader/template in `config/`, automated test suites in `tests/`, and build/syntax gatekeeper scripts in `scripts/`.

### Removed Redundant Items
- Removed entire duplicated mirror directory `public/` (older HTML, CSS, JS, and duplicated images).
- Removed stale server script copies in `backend/assets/` (`register.js`, `script.js`) and redundant `backend/package.json` + `backend/package-lock.json` (single root `package.json` governs all runtime and serverless dependencies).
- Removed loose root duplicate images (`competition_*.png`, `PEC Logo.png`, `speaker_*.png`) and flat `frontend/*.{jpeg,png,jpg,css,js}` copies (`frontend/config.js`, `frontend/GLTFLoader.js`, etc.).
- Removed `frontend/pages/styles.css` (245 KB) and `frontend/pages/tailwind.css` (69 KB) unreferenced CSS duplicates, plus `frontend/pages/gallery/` duplicate photo tree and unused animation scripts (`cyber_arena_core.js`, `motion.js`, `motion_cyber.js`).
- Retired stale legacy docs (`docs/ARCHITECTURE.md`, `docs/API_REFERENCE.md`) superseded by the updated 11-file documentation suite.

---

## 2. Canonical Directory Structure

```text
Xploitx2027/
├── api/
│   └── index.js                     # Vercel Serverless Function entry (exports Express app)
├── backend/
│   ├── server.js                    # Local HTTP server entry (imports createApp & initialiseDatabase)
│   ├── data/                        # Git-ignored runtime SQLite / local log storage (.gitkeep preserved)
│   └── src/
│       ├── app.js                   # Express app factory, Helmet/CORS/sanitizers, static & API mounting
│       ├── config/
│       │   ├── database.js          # Cached MongoDB connector, local/test SQLite init, operator bootstrap
│       │   └── env.js               # Environment getters, secret fallbacks, capability flags, prod safety
│       ├── controllers/             # 8 route domain controllers:
│       │   ├── adminController.js
│       │   ├── attendanceController.js
│       │   ├── healthController.js
│       │   ├── odController.js
│       │   ├── otpController.js
│       │   ├── portalController.js
│       │   ├── registrationController.js
│       │   └── uploadController.js
│       ├── middleware/
│       │   ├── authMiddleware.js    # verifyAdmin, requireRole, requirePermission, verifyAttendanceAuth, verifyTeamAuth
│       │   ├── errorHandler.js      # Structured 404/error responses (zero stack/secret leakage)
│       │   └── rateLimiters.js      # Endpoint-specific rate limits & HONEYPOT_PATHS guard
│       ├── models/
│       │   ├── mongooseModels.js    # 20 Mongoose schemas/models with TTL & unique indexes
│       │   └── sqliteSchema.js      # 18 SQLite tables, WAL mode, FK cascades, 5 indexes
│       ├── routes/
│       │   └── index.js             # Unified HTML, public verification, upload, registration, portal, admin, attendance routes
│       ├── security/
│       │   ├── captcha.js           # CSPRNG math CAPTCHA + HMAC token + atomic single-use nonce consumption
│       │   ├── crypto.js            # AES-256-GCM message crypto, OTP HMAC, CSPRNG OTP, OD integrity hash
│       │   ├── mfa.js               # RFC 6238 TOTP generator/verifier + Base32 + otpauth URI
│       │   ├── rbac.js              # Role normalization & permission evaluation
│       │   ├── sanitize.js          # Express 5-safe NoSQL key sanitizer, HTML & regex escaping
│       │   ├── secrets.js           # JWT HS256 signing/verification, HttpOnly cookie helper, RevokedToken store
│       │   └── uploadSecurity.js    # Memory Multer + binary magic-byte inspection + DB PaymentProofBlob persistence
│       ├── services/
│       │   ├── authService.js       # Operator lookup, lockout, bcrypt timing mitigation, MFA challenge lifecycle
│       │   ├── dataAccess.js        # Dual-engine MongoDB / SQLite repository functions
│       │   ├── emailService.js      # Brevo v3 HTTP / SMTP Nodemailer transport (strict TLS default)
│       │   ├── odService.js         # PDFKit Bonafide OD generation (with QR pass) & auto-revocation
│       │   ├── otpService.js        # Cooldowns, attempt caps, hashed OTP persistence & verification tokens
│       │   └── smsService.js        # MSG91 / Fast2SMS / Twilio real delivery (zero fake fallback)
│       ├── utils/
│       │   ├── idGenerator.js       # Atomic XCTF-YY-NNNN team IDs & OD reference IDs
│       │   ├── logger.js            # Structured activity audit log & team notifications
│       │   └── time.js              # IST time formatting helpers
│       └── validators/
│           └── schemas.js           # Zod request schemas (login, MFA, OTP, registration, portal, admin)
├── config/
│   ├── .env.example                 # Canonical environment configuration template (aligned with root .env.example)
│   └── runtime.js                   # Deterministic dotenv loader (config/.env, .env, backend/.env)
├── docs/                            # 11 production audit, architecture, security & deployment documents
├── frontend/
│   ├── index.html                   # Main XPLOITX landing page
│   ├── google055d25ee15558478.html  # Search Console verification file
│   ├── robots.txt / sitemap.xml     # Crawler & sitemap manifests
│   ├── assets/
│   │   ├── brand/                   # Logos, favicon, 3D earth_globe.glb, background imagery
│   │   ├── docs/                    # Downloadable sponsor & sample OD PDF assets
│   │   ├── gallery/                 # Organized competition photography
│   │   ├── sponsors/                # Sponsor logos
│   │   ├── team/                    # Organizer & faculty photos
│   │   └── tracks/                  # CTF category visuals
│   ├── css/                         # styles.css, register.css, tailwind.css
│   ├── js/                          # script.js, register.js, GLTFLoader.js, three.min.js, tailwind.min.js, world_land.js, config.js
│   └── pages/                       # 14 clean HTML views (registration tracks, portal, attendance, admin, info pages)
├── scripts/
│   ├── verify-build.js              # Syntax + JSON + HTML asset link check + hardcoded secret scanner + app load check
│   └── verify-syntax.js             # `node --check` validator across all workspace JS files
├── shared/
│   ├── constants.js                 # Fixed pricing tiers, limits, roles, permissions, MIME/extension allowlists
│   └── validators.js                # Shared email, Indian/international phone, UTR & fee calculators
├── tests/
│   ├── e2e/run-e2e.js               # Playwright Chromium browser E2E suite (9 lifecycle flows, 14 pages, 10 viewports)
│   ├── helpers/testEnv.js           # Isolated SQLite + private upload temp dir + real RFC 5321 local SMTP server
│   ├── integration/apiLifecycle.test.js # HTTP integration & security exploit regression suite
│   └── unit/securityAndValidators.test.js # Pure unit tests for crypto, validators, uploads, CAPTCHA, TOTP
├── .github/workflows/ci-cd.yml      # GitHub Actions CI matrix (Node 20/22/24) + build + tests + audit
├── package.json / package-lock.json # Root dependency manifest (`0` audit vulnerabilities)
└── vercel.json                      # Vercel headers, cleanUrls, serverless rewrites
```
