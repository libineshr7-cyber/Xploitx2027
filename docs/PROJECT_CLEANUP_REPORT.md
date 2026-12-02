# XPLOITX INTERNATIONAL 2027 — Project Cleanup & Preparation Report (`PROJECT_CLEANUP_REPORT.md`)

**Branch:** `feat/production-readiness`  
**Scope:** Complete Phase 20 dependency audit, dead frontend/backend file removal, local dev artifact purge, and Atlas QA database hygiene.

---

## 1. Summary of Deleted Files & Rationale

### A. Confirmed Dead Legacy Assets Removed in Phase 20 Cleanup
| Deleted Path | Original Purpose | Why Safe to Delete (Verified Zero References) |
| :--- | :--- | :--- |
| `frontend/js/three.min.js`, `GLTFLoader.js`, `world_land.js` | Legacy Three.js 3D hero globe engine | Replaced across all 15 HTML pages by lightweight `<picture>` WebP/PNG assets; `git grep` showed `0` active `<script>` tags |
| `frontend/assets/brand/earth_globe.glb` | Binary 3D globe model | Only consumed by removed Three.js loader; `0` references anywhere in `frontend/` or `backend/` |
| `frontend/assets/brand/cyber_core_art.{png,webp}`, `cyber_globe_art.jpg`, `Header(1st).jpeg`, `tag.png` | Superseded hero/header artwork | Superseded by `cyber_globe_art.{webp,png}` & `Header(2nd).jpeg`; `0` active references |
| `frontend/assets/docs/sponsors.pdf`, `XploitX 2.0 Beta final OD pdf.pdf` (& empty `assets/docs/` folder) | Old beta brochures/static OD template | Replaced by live `pdfkit` OD generation in `odService.js`; `0` anchor/code references |
| 31 unreferenced photos in `frontend/assets/gallery/xploitx_2_beta/` (`IMG_2954`, `2955`, `2957`–`2959`, `2979`, `2982`–`2986`, `2990`, `2992`–`2993`, `2996`–`3003`, `3013`–`3017`, `3020`–`3021`, `3025`–`3026`, `3031`, `3035`–`3037`) | Unused gallery batch photos | `frontend/pages/gallery.html` renders strictly the 18 curated referenced images (`IMG_2953`, `2956`, `2978`, `2980`, `2987`, `2991`, `3004`, `3005`, `3007`–`3009`, `3011`–`3012`, `3015`, `3018`, `3023`–`3024`, `3030`), all retained intact |
| `backend/data/admin_activity.log`, `hackathon.db`, `hackathon.db-shm`, `hackathon.db-wal` | Local dev/fallback SQLite & log scratch files | Non-production runtime scratch files already excluded by `.gitignore` (`backend/data/.gitkeep` & `.gitignore` preserved) |

### B. Prior Structural Deduplication (Baseline -> `feat/production-readiness`)
- Removed **401** redundant mirror files documented in [REPOSITORY_STRUCTURE_REPORT.md](REPOSITORY_STRUCTURE_REPORT.md) (`public/`, `backend/assets/`, `backend/package*.json`, `frontend/pages/gallery/` duplicate images, `frontend/pages/{styles,tailwind}.css`, `docs/{ARCHITECTURE,API_REFERENCE}.md`, loose root duplicate PNGs).

---

## 2. Files Moved & Retained

- **Moved Environment File:** Owner-supplied workspace `env` relocated safely to [backend/.env](../backend/.env) (excluded via `.gitignore` and `backend/.gitignore`; zero secret values committed).
- **Retained Required Files:** Single root [package.json](../package.json) & [package-lock.json](../package-lock.json), [vercel.json](../vercel.json), [api/index.js](../api/index.js), [backend/server.js](../backend/server.js), [config/runtime.js](../config/runtime.js), `.github/workflows/ci-cd.yml`, all 15 `frontend/` pages & active brand/sponsor/gallery assets, `shared/`, `tests/`, and `scripts/`.

---

## 3. Dependencies Removed

| Package | Type | Packages Removed (`package-lock.json`) | Rationale |
| :--- | :--- | :--- | :--- |
| `body-parser` | Dependency | Part of `removed 8 packages` | Redundant — Express 5 (`express@^5.2.1`) bundles `express.json()` and `express.urlencoded()`; `0` imports across repo |
| `express-mongo-sanitize` | Dependency | Part of `removed 8 packages` | Unused & incompatible with Express 5 read-only `req.query`; replaced by `requestSanitizerMiddleware` in `backend/src/security/sanitize.js` |

---

## 4. Import Path, Config & Security Improvements

- `config/runtime.js`: Prioritizes `../backend/.env` relative to source path regardless of CWD, and skips `.env` during `NODE_ENV=test`.
- `backend/src/config/env.js`: Maps owner credentials `ADMIN_PASS_{ADMINISTRATOR,JESIN,ASHISH,MADHU,JESHWANTH}` and `ATTENDANCE_SECURITY_KEY` -> `attendance`.
- `backend/src/config/database.js` & `idGenerator.js`: Added Mongoose connection pooling/timeouts + event listeners and migrated `{ new: true }` -> `{ returnDocument: 'after' }`.
- `backend/src/services/{email,sms}Service.js`: Added `AbortSignal.timeout(10000)` to all provider HTTP `fetch` calls.
- `backend/server.js`: Added `unhandledRejection` safety handler.
- **Database Cleanup Verification:** Removed temporary QA registration `XPLOITX BACKEND TEST 001` (`XCTF-26-0002`), QA waitlist lead, OTP/CAPTCHA/RevokedToken entries, and test activity logs after live Atlas verification while preserving the owner's registered participant team (`XCTF-26-0001` — `Cyber sentinels`) and all `6` admin/attendance operators untouched.

---

## 5. Verification Executed After Cleanup
- `npm run build` (`verify-build.js` + `verify-syntax.js`): Verified `58` JS files, `15` HTML pages (`0` broken asset links), and `0` leaked secret patterns.
- `npm test` (`node --test`): `15/15` unit & integration tests passed.
- `npm run test:e2e` & `npm run test:functional`: Verified live Chromium rendering across 14 pages, 10 viewports, and 37 functional checks.
- `npm audit`: `0 vulnerabilities`.
- **Remaining Blockers:** SMS OTP disabled (`503`) until SMS gateway credentials are configured; live Vercel Dashboard env setup & cutover awaits owner action.
