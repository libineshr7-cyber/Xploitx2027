# XPLOITX INTERNATIONAL 2027 — Rollback, Incident Response & Recovery Guide

## 1. Git & Codebase Rollback

The repository preserves the clean pre-remediation snapshot on branch `baseline` (`8610395`) and all hardened updates on `feat/production-readiness`.

- **Revert a Specific Remediation Commit:**
  ```bash
  git revert <commit-sha>
  ```
- **Inspect Baseline Comparison:**
  ```bash
  git diff --stat baseline..feat/production-readiness
  ```
- **Warning:** Do **not** roll production live traffic back to `baseline` without ensuring all credentials are configured only via environment variables, because `baseline` lacked hard fail-closed production protections and modern upload/CAPTCHA/RBAC controls.

---

## 2. Vercel Instant Deployment Rollback

If a newly deployed build exhibits unexpected runtime regressions:
1. Open **Vercel Dashboard -> Deployments**.
2. Locate the previous healthy **Production** deployment.
3. Click **`...` -> Promote to Production** (or `Instant Rollback`).
4. Verify recovery immediately against `/api/health` and key public pages (`/`, `/register-national`, `/portal`).

---

## 3. Emergency Session & Credential Revocation

### Invalidate All Active Sessions Immediately
1. Rotate `JWT_SECRET` in **Vercel -> Settings -> Environment Variables**.
2. Trigger a **Redeploy** (all existing Admin, Attendance, Team Portal, and MFA Challenge JWTs signed with the old secret fail verification immediately).

### Lock or Disable a Compromised Operator Account
- Connect to MongoDB (`adminusers` collection) and set `is_active: false` (or rotate `password_hash` and `mfa_secret`) for the compromised `username_lower`.
- If an operator password was rotated in env vars after bootstrap, update `password_hash` directly in MongoDB (bootstrap seeding only inserts missing operators and never silently resets existing records).

---

## 4. OD Letter Compromise / Roster Change Recovery

- Individual issued On-Duty letters (`odletters` / `od_letters`) can be revoked immediately via the Admin Console (`POST /api/admin/od-letters/:id/revoke`), turning `/verify-od/:referenceId` status red (`REVOKED`) on any subsequent QR scan.
- Modifying team roster via `update_team` or `change-requests/:id/approve` automatically triggers `revokeApprovedOdLetters()`, preventing stale roster PDFs from remaining valid.

---

## 5. Database Backup & Recovery Safeguards

- **On-Demand Encrypted Export:** `super_admin` operators can export full database collections via `GET /api/admin/backup-db`. Store backups outside version control in access-restricted encrypted storage.
- **Payment Proof Recovery:** Every payment screenshot/PDF uploaded via `/api/auth/register-with-payment` or `/api/payment/upload` is persisted binary-safely inside MongoDB (`PaymentProofBlob` collection, base64 encoded with server-verified `mime_type`), ensuring proof accessibility via `/uploads/:filename` even after Vercel serverless instance recycling or `/tmp` eviction.
- **Destructive Action Guard:** Production guards (`checkProductionSafety`) reject destructive administrative actions (e.g., `clear-activity-log`) unless `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS=CONFIRMED_AND_APPROVED` is deliberately enabled. Always enable MongoDB Atlas Continuous Backups / Point-in-Time Recovery before event launch.
