# Backend Architecture Audit Report (`BACKEND_ARCHITECTURE_REPORT.md`)

**Modules Audited:** [api/index.js](../../api/index.js), [backend/server.js](../../backend/server.js), [backend/src/app.js](../../backend/src/app.js), [backend/src/routes/index.js](../../backend/src/routes/index.js), [backend/src/config/database.js](../../backend/src/config/database.js), [backend/src/middleware/errorHandler.js](../../backend/src/middleware/errorHandler.js)

---

## 1. Architecture & Startup Sequence

1. **Configuration Bootstrap (`config/runtime.js` -> `backend/src/config/env.js`):** Loads `backend/.env` using a path relative to `config/runtime.js` (`path.resolve(__dirname, '../backend/.env')`), independent of `process.cwd()`. Skips `.env` automatically when `NODE_ENV === 'test'` or `XPLOITX_SKIP_DOTENV === 'true'` so automated tests remain strictly isolated.
2. **Database Layer (`backend/src/config/database.js`):** Cached singleton `mongoose.connect` (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 8000`, `connectTimeoutMS: 10000`, `socketTimeoutMS: 45000`) with connection error/close listeners. In non-production mode without `MONGODB_URI`, falls back to SQLite (`WAL` + foreign keys). In production/Vercel (`NODE_ENV=production` or `VERCEL=1`), SQLite is disabled and unreachable MongoDB fails closed with `503`.
3. **Express App Factory (`backend/src/app.js`):** Registers HTTPS redirect (prod), `helmet` security headers & CSP, strict CORS allowlist, `express.json({ limit: '6mb' })`, `express.urlencoded`, Express 5-safe `requestSanitizerMiddleware`, `honeypotAndSystemFileGuard`, general rate limiter, lazy DB initialization middleware for serverless cold starts, unified router (`backend/src/routes/index.js`), and safe `notFoundApiHandler` / `globalErrorHandler`.
4. **Dual Entry Points:**
   - **Local HTTP:** [backend/server.js](../../backend/server.js) attaches `unhandledRejection` safety handling, calls `initialiseDatabase()`, and starts `http.createServer(app)`.
   - **Vercel Serverless:** [api/index.js](../../api/index.js) exports the configured Express `app` directly with lazy per-request DB init.

---

## 2. Architecture Verification Table

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ARCH-01 | `config/runtime.js` + `backend/server.js` | Load backend outside repo root (`process.cwd()` independent) | Resolves `backend/.env` relative to source directory before DB/email init | Loaded all configured `backend/.env` keys identically regardless of CWD | Connected cleanly to `xploitx_2027` on Atlas | Server initialized without startup errors | **PASS** | `initialiseDatabase()` returned `{ mongo: true, sqlite: false }` |
| ARCH-02 | `api/index.js` + `scripts/verify-build.js` | Export valid Express app compatible with Vercel Serverless | Exports Express function cleanly with zero syntax/secret errors | Exported `function` verified cleanly across 58 JS files | Lazy DB init middleware mounted on `/api`, `/uploads`, `/verify-od` | `200 OK` on `/api/health` | **PASS** | `npm run build` (`Syntax check passed across 58 JavaScript files`) |
| ARCH-03 | `middleware/errorHandler.js` | Trigger 404 API probe, malformed JSON, Multer limit & CORS rejection | Clean safe JSON errors; zero stack traces or internal file paths exposed | Returned structured JSON (`404`, `400`, `403`) cleanly | No spurious DB writes on rejected payloads | `404 {"error":"API endpoint not found."}` | **PASS** | `tests/e2e/navigation.spec.js` & unit checks |
| ARCH-04 | `emailService.js` + `smsService.js` | Bound outbound HTTP provider calls (`fetch`) | Every third-party HTTP call enforces `AbortSignal.timeout(10000)` | Added explicit 10s abort timeout to Brevo, Resend, SendGrid, MSG91, Fast2SMS, Twilio calls | N/A | Prevents serverless Lambda hangs | **PASS** | [emailService.js](../../backend/src/services/emailService.js), [smsService.js](../../backend/src/services/smsService.js) |
