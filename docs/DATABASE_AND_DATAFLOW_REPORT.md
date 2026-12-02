# XPLOITX 2027 — Database & Data Flow Report (`DATABASE_AND_DATAFLOW_REPORT.md`)

**Files Audited:** [backend/src/config/database.js](../backend/src/config/database.js), [backend/src/models/mongooseModels.js](../backend/src/models/mongooseModels.js), [backend/src/models/sqliteSchema.js](../backend/src/models/sqliteSchema.js), [backend/src/services/dataAccess.js](../backend/src/services/dataAccess.js), [backend/src/utils/idGenerator.js](../backend/src/utils/idGenerator.js)  
**Detailed Schema Reference:** [DATABASE_SCHEMA_DOCUMENTATION.md](DATABASE_SCHEMA_DOCUMENTATION.md) & [backend-audit/MONGODB_CONNECTION_REPORT.md](backend-audit/MONGODB_CONNECTION_REPORT.md)

---

## 1. Database Connectivity, Resilience & Fixes

- **Serverless Connection Reuse & Timeouts:** Updated `backend/src/config/database.js` (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 8000`, `connectTimeoutMS: 10000`, `socketTimeoutMS: 45000`) plus `error`/`disconnected` listeners gated by `global.__xploitxMongoConnectedOnce`.
- **Windows / Local DNS SRV Resilience:** When `mongodb+srv://` fails with `querySrv` / `queryTxt` `ECONNREFUSED` (e.g., Windows local `127.0.0.1` stub resolver refusing SRV records), `database.js` automatically falls back to `dns.setServers(['1.1.1.1', '8.8.8.8'])` and reconnects cleanly (`XPLOITX 2027 server listening on http://localhost:3000/ (MongoDB)`).
- **Fail-Closed Production Guarantee:** In `NODE_ENV=production` or `VERCEL=1`, SQLite fallback is intentionally disabled; unreachable Atlas connections throw `503` without corrupting data into ephemeral storage.
- **Deprecation Fix:** Updated `Counter.findOneAndUpdate` in `idGenerator.js` from `{ new: true }` to `{ returnDocument: 'after' }`, eliminating Mongoose 9 deprecation warnings.

---

## 2. MongoDB Atlas Persistence & Hygiene Verification

| Verification Check | Details Verified | Outcome |
| :--- | :--- | :--- |
| **Live Atlas Connection (`xploitx_2027`)** | Connected via `backend/.env` `MONGODB_URI` (`readyState === 1`); 20 Mongoose collections & unique/TTL indexes active; all 6 operator accounts present in `adminusers` | **PASS** |
| **Atomic Multi-Collection Registration** | Submitted synthetic `XPLOITX BACKEND TEST 001` (`XCTF-26-0002`, INR 300) -> wrote across `teams`, `members`, `paymentproofblobs`, `technicalacknowledgements`, `attendances`, `counters` with rollback guard on failure | **PASS** |
| **Restart Persistence** | Updated member attendance -> closed HTTP server & `closeDatabases()` -> reinitialized fresh server & MongoDB connection -> read back persisted `attendance.status === 'PARTIAL'` | **PASS** |
| **Production Data Preservation & QA Cleanup** | Purged temporary QA team (`XCTF-26-0002`), test OTPs/CAPTCHAs/blobs/OD/tokens, and test logs cleanly while preserving the owner's registered participant team (`XCTF-26-0001` — `Cyber sentinels`, `teams: count=1`) untouched | **PASS** |
