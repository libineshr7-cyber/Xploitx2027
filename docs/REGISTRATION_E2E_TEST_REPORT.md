# XPLOITX INTERNATIONAL 2027 — Registration & End-to-End Verification Report

## 1. Test Methodology & Environment Conditions

To prevent mutations or test artifacts against live MongoDB production records while still testing authentic database persistence, Nodemailer SMTP transport, cryptographic signatures, and real Chromium browser behavior, automated tests execute in an isolated temporary test harness ([tests/helpers/testEnv.js](../tests/helpers/testEnv.js)):
- **Database Engine:** Isolated per-run temporary SQLite database (`WAL` mode + `PRAGMA foreign_keys = ON`) mirroring all Mongoose schemas.
- **Email Delivery:** Genuine RFC 5321 TCP SMTP capture server bound to `127.0.0.1` exercising unmodified Nodemailer dispatch in [emailService.js](../backend/src/services/emailService.js) (TLS cert bypass strictly scoped to `SMTP_ALLOW_SELF_SIGNED=true` in test harness).
- **SMS Capability:** External SMS provider keys (`MSG91_*`, `FAST2SMS_API_KEY`, `TWILIO_*`) are intentionally unset so tests verify honest `phoneOtpEnabled: false` / HTTP `503` degradation without faking SMS delivery.
- **Playwright Browser Harness:** Headless Chromium (`chrome.exe` via `playwright-core`) running against a live ephemeral loopback HTTP server. External third-party domains (`fonts.googleapis.com`, `cdnjs.cloudflare.com`, `use.fontawesome.com`, `api.qrserver.com`) are fulfilled locally inside the test context so offline verification never flakes on external CDN availability.

---

## 2. Automated Verification Results

### A. Static Build, Syntax, Asset Link & Secret Leak Verification (`npm run build`)
- **Result:** Passed (`exit 0`)
- **Scope:**
  - `45` JavaScript files syntax-checked cleanly via `node --check` ([scripts/verify-syntax.js](../scripts/verify-syntax.js))
  - `package.json` & `vercel.json` JSON validation passed
  - `15` HTML pages verified cleanly (`0` broken local asset or page links)
  - `0` forbidden hardcoded secret patterns detected across source files
  - `api/index.js` serverless entry loads cleanly

### B. Unit & API Integration Test Suite (`npm test`)
- **Runner:** Node.js built-in test runner (`node --test tests/unit/*.test.js tests/integration/*.test.js`)
- **Result:** **15 passed, 0 failed, 0 skipped** (`duration_ms ~1679ms`)

**Unit Tests (`tests/unit/securityAndValidators.test.js` — 7 tests):**
1. Shared validators validate emails, Indian/International phones, and fee authority (`150/300/450/600` offline, `0` online, `null` >4 members)
2. AES-256-GCM encryption/decryption round-trips cleanly and detects tampering
3. OTP cryptographic generation (`crypto.randomInt`) and HMAC purpose binding (`registration` != `portal_login`)
4. NoSQL sanitizer removes `$` operators, dot notation, and prototype pollution in place (`sanitizeNoSqlInPlace`), plus HTML/regex escaping
5. Upload magic-byte verifier allows valid PNG/PDF and blocks spoofed SVG/HTML/EXE/PDF-JS
6. CAPTCHA prevents wrong answers and single-use replay attacks
7. RFC 6238 TOTP MFA validates current window codes and rejects forged codes

**Integration Tests (`tests/integration/apiLifecycle.test.js` — 8 subtests inside suite):**
1. Health and registration pricing config honestly reflect SMS disabled and pricing tiers
2. Email OTP enforces cooldown, 5-attempt lockout, and single-use invalidation
3. Registration enforces CAPTCHA replay prevention, Email OTP verification, magic bytes (`400` on spoofed SVG), Same-as-Leader sync, and atomic creation (`201`, `XCTF-YY-NNNN`, `PENDING_PAYMENT_VERIFICATION`)
4. Admin MFA, RBAC authorization (`attendance_manager` blocked `403` from admin), Payment Verification & Protected Upload retrieval
5. Team Portal OTP Login, Encrypted Comms, OD Approval, QR Verification & Auto-Revoke on Roster Edit
6. Attendance Check-in, IDOR Prevention & Logout Token Revocation (`401` after logout)
7. International Interest submission persists and enforces uniqueness

### C. Playwright Chromium Browser E2E Suite (`npm run test:e2e`)
- **Browser:** `chrome.exe` (`playwright-core`)
- **Result:** `"ok": true`, `localNetworkFailures: []`, `pageErrors: []`
- **Coverage Verified:**
  1. All **14** public/portal HTML routes (`/`, `/about.html`, `/challenges.html`, `/schedule.html`, `/rules.html`, `/leaderboard.html`, `/gallery.html`, `/prizes.html`, `/faq.html`, `/register.html`, `/register-international.html`, `/register-national.html`, `/portal.html`, `/attendance.html`) loaded cleanly with `0` uncaught JS exceptions.
  2. Homepage footer `"Portal Login"` navigates cleanly to `portal.html`; `.animate-float-globe` halts (`animation-name: none`) under `prefers-reduced-motion: reduce`.
  3. All **10** responsive viewport widths (`320px`, `360px`, `375px`, `390px`, `414px`, `768px`, `1024px`, `1366px`, `1440px`, `1920px`) passed with `<= 2px` horizontal overflow across `/`, `/register-national.html`, and `/portal.html`.
  4. International Online waitlist submission persisted cleanly via `/api/international/interest`.
  5. Full 5-stage National Registration Wizard (`register-national.html`) validated Email OTP -> CAPTCHA -> Terms scroll -> Same-as-Leader toggle & independent unlock -> Individual Laptop/Internet declarations -> UTR + PNG multipart upload -> atomic team creation (`XCTF-26-0001`, status `"Pending Manual Payment Verification"`).
  6. Admin Console (`a1109a6e...html`) TOTP MFA challenge (`202` -> `#admin-mfa-box`) -> verification -> protected receipt modal & payment confirmation passed.
  7. Team Portal (`portal.html?teamId=...`) 2-step email OTP sign-in -> Resources tab -> On-Duty (OD) request submission passed.
  8. Admin Console OD approval -> Team Portal `%PDF-` binary download -> Public QR verification page (`/verify-od/...` displaying `VERIFIED OFFICIAL OD LETTER`) passed.
  9. Attendance Terminal (`attendance.html`) operative login -> team scan -> squad attendance confirmation passed.
