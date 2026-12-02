# Registration Validation Security Report (`REGISTRATION_VALIDATION_REPORT.md`)

**Modules Audited:** [backend/src/validators/schemas.js](../../backend/src/validators/schemas.js), [shared/validators.js](../../shared/validators.js), [backend/src/controllers/registrationController.js](../../backend/src/controllers/registrationController.js)

---

## 1. Validation & Anti-Tampering Controls Audited

1. **Strict Zod Schema Enforcement:** `registrationPayloadSchema`, `rawMemberSchema`, and `internationalInterestSchema` validate every team, leader, and squad member field on the backend independent of client JavaScript (`teamName` 2–64 chars safe charset, `safeHumanName`, `isValidEmail`, `isValidPhone`, age bounds `15–65`, `1–4` members, `participationType` enum).
2. **Server-Authoritative Sensitive Fields:** Fee (`INR 150/300/450/600`) is computed purely on the server via `calculateExpectedFee()`; initial `payment_verified` (`0`), `role` (`LEADER` / `MEMBER` index-enforced), `terms_accepted_at`, and `tech_ack_timestamp` cannot be forged by client payloads.
3. **Explicit `Same-as-Leader` Enforcement:** Client-supplied `leaderAcceptedForAll` is explicitly rejected (`400`); each member must individually provide `laptopAck: true` and `internetAck: true` for National Offline mode.
4. **NoSQL Injection & Mass-Assignment Defense:** `requestSanitizerMiddleware` strips `$` keys, dot-notation paths, and prototype-pollution vectors before validation; Zod picks explicit whitelisted properties before DB insertion.

---

## 2. Registration Validation Test Matrix

| Test ID | Module | Test case | Expected result | Actual result | Database verification | API response | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REGV-01 | `schemas.js` | Submit missing/undefined fields, invalid email, bad age (`14` / `66`), unsupported team chars (`<script>`) | Reject `400` cleanly before touching database | All malformed payloads rejected `400` (`Invalid input` / specific Zod message) | Zero records inserted into `teams` or `members` | `400 Bad Request` JSON | **PASS** | Live `LIVE-06` initial payload guard + `tests/unit/securityAndValidators.test.js` |
| REGV-02 | `registrationController.js` | Hijack verified `emailVerificationToken` for another email address | Reject `403` before registration persistence | Rejected cleanly (`Email verification expired or missing`) | Zero records inserted | `403 Forbidden` | **PASS** | Live test `LIVE-07` (`tokenHijackRes === 403`) |
| REGV-03 | `registrationController.js` | Duplicate `teamName`, duplicate squad email, duplicate global email, duplicate UTR | Reject duplicate squad (`400`) or global conflict (`409`) | Duplicate team name / leader email rejected cleanly | No duplicate team or member inserted | `409 Conflict` | **PASS** | Live test `LIVE-07` (`capDupRes === 409`) & SQLite integration tests |
| REGV-04 | `registrationController.js` | Attempt client `leaderAcceptedForAll` or forged `payment_verified: 1` | `leaderAcceptedForAll` -> `400`; `payment_verified` always `0` on `201` | Forged `payment_verified` ignored; server saved `0`; fee computed `INR 300` for 2 members | `teams.payment_verified === 0`, `amount_inr === 300` | `201 Created` (`paymentVerified: false`) | **PASS** | `LIVE-06` + `tests/integration/apiLifecycle.test.js` |
