# Vercel Serverless Backend Verification Report (`VERCEL_BACKEND_DEPLOYMENT_REPORT.md`)

**Files Audited:** [vercel.json](../../vercel.json), [api/index.js](../../api/index.js), [backend/src/app.js](../../backend/src/app.js), [backend/src/config/database.js](../../backend/src/config/database.js), [.github/workflows/ci-cd.yml](../../.github/workflows/ci-cd.yml)

---

## 1. Local Code & Routing Verification

- **Serverless Entry (`api/index.js`):** Exports `createApp()` cleanly; verified by `scripts/verify-build.js`.
- **Lazy Connection Caching (`app.js` + `database.js`):** Every `/api/*`, `/uploads/*`, and `/verify-od/*` request verifies connection state and calls `initialiseDatabase()` with `maxPoolSize: 10`, timeout guards, and fail-closed `503` in production if MongoDB is unreachable.
- **Routing (`vercel.json`):** Rewrites `/api/(.*)`, `/uploads/(.*)`, and `/verify-od/(.*)` to `/api/index.js`; enforces `cleanUrls: true`, HSTS, CSP, `X-Frame-Options: DENY`, and `no-store` cache headers on `/api/*` and `/uploads/*`.
- **Stateless Blob Uploads:** Payment receipts are saved to MongoDB `paymentproofblobs` in `uploadSecurity.js` and streamed cleanly by `uploadController.js` even across cold serverless invocations where `/tmp` does not hold earlier lambda uploads.

---

## 2. Vercel Verification Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| VCL-01 | `api/index.js` + `vercel.json` | Validate JSON syntax, export Express app & outbound `fetch` timeouts | Valid `vercel.json`, exports Express app, bounded external calls | Validated cleanly (`npm run build`) | Uses `PaymentProofBlob` & pooled Mongoose | Compatible serverless export | **PASS** | `npm run build` |
| VCL-02 | Live Vercel Project (`xploitx-2027-sepia.vercel.app`) | Verify live Vercel Dashboard Environment Variables & Preview deployment post-audit | Live Vercel preview serves audited code with rotated Atlas + Brevo env vars | Cannot inspect private Vercel Dashboard or push/deploy without owner approval & Vercel credentials; live URL still serves earlier pre-audit commit | External platform state outside workspace | `404` on `/api/health` in pre-audit live probe | **BLOCKED** | Owner approval & Vercel Dashboard deploy required |
