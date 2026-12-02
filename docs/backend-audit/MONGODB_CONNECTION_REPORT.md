# MongoDB Atlas Connection & Database Verification Report (`MONGODB_CONNECTION_REPORT.md`)

**Modules Audited:** [backend/src/config/database.js](../../backend/src/config/database.js), [backend/src/models/mongooseModels.js](../../backend/src/models/mongooseModels.js), [backend/src/services/dataAccess.js](../../backend/src/services/dataAccess.js), [backend/src/utils/idGenerator.js](../../backend/src/utils/idGenerator.js)

---

## 1. Connection & Resilience Improvements Made

1. **Pool & Timeout Tuning (`backend/src/config/database.js`):** Configured `mongoose.connect` with `maxPoolSize: 10`, `serverSelectionTimeoutMS: 8000`, `connectTimeoutMS: 10000`, and `socketTimeoutMS: 45000` plus one-time `error` / `disconnected` event listeners for Vercel serverless stability.
2. **Mongoose 9 Option Modernization (`backend/src/utils/idGenerator.js`):** Replaced deprecated `{ new: true }` with `{ returnDocument: 'after' }` on `Counter.findOneAndUpdate`, eliminating deprecation warnings cleanly.
3. **Production Fail-Closed Guarantee:** When `NODE_ENV=production` or `VERCEL=1`, SQLite fallback is intentionally disabled; failed MongoDB Atlas connections throw `503` rather than silently reverting to ephemeral storage.

---

## 2. Database & Persistence Verification Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| MDB-01 | `database.js` | Connect via `backend/.env` `MONGODB_URI` & inspect `xploitx_2027` collections | `readyState === 1`; all 20 Mongoose models & indexes initialized cleanly | Connected cleanly (`mongo: true, sqlite: false, readyState: 1`) | All 20 collections accessible; 6 bootstrap `adminusers` present | `/api/health` -> `"database": "mongodb"` | **PASS** | `check_atlas_readonly.js` & `LIVE-01` |
| MDB-02 | `idGenerator.js` + `registrationController.js` | Insert test team `XPLOITX BACKEND TEST 001` (2 members + proof blob + tech ack + attendance) | Atomic creation across 5 collections with monotonic `XCTF-26-0002` ID & rollback on error | Inserted team, 2 members, blob, tech acks, and `ABSENT` attendance row | Verified read-back via `/api/team/XCTF-26-0002` & `/uploads/...` | `201 Created` (`XCTF-26-0002`, INR 300) | **PASS** | Live run `LIVE-06` & `LIVE-08` |
| MDB-03 | `database.js` | Mark member attendance `PARTIAL`, close Express + Mongoose (`closeDatabases()`), re-init, and query again | Data persists cleanly across full server/connection restart | Post-restart `GET /api/attendance/scan_info/XCTF-26-0002` returned `attendance.status === 'PARTIAL'` | Verified Atlas persistence after disconnect & reconnect | `200 OK` (`PARTIAL`) | **PASS** | Live run `LIVE-10` |
| MDB-04 | `mongooseModels.js` | Cleanup all temporary QA test records while preserving real participant data | QA records removed cleanly; real registered participant team preserved untouched | Removed only `XPLOITX BACKEND TEST 001` (`XCTF-26-0002`) & test logs; preserved owner's real registered squad | Post-cleanup `teams: count=1`, `adminusers: count=6`, `otps: 0`, `revokedtokens: 0` | N/A | **PASS** | `task-1336` post-cleanup Atlas audit |
