# XPLOITX INTERNATIONAL 2027 — Database Schema Documentation

The platform supports dual-database parity via [backend/src/services/dataAccess.js](../backend/src/services/dataAccess.js):
- **Production (Vercel Serverless):** **MongoDB Atlas** (`mongoose` models in [backend/src/models/mongooseModels.js](../backend/src/models/mongooseModels.js)). Production startup fails closed (`503`) if MongoDB cannot connect.
- **Local Development / Isolated Automated Testing:** **SQLite** ([backend/src/models/sqliteSchema.js](../backend/src/models/sqliteSchema.js)) enabled only outside production (or when `ALLOW_SQLITE_IN_TEST=true`) if `MONGODB_URI` is unset. Uses `WAL` journal mode, `busy_timeout = 5000`, and foreign keys (`ON DELETE CASCADE`).

---

## 1. Complete Entity Inventory (20 Mongoose Models / 18 SQLite Tables)

| Entity | Mongoose Model | SQLite Table | Primary Purpose & Key Constraints |
| :--- | :--- | :--- | :--- |
| Teams | `Team` | `teams` | Master registration record (`team_id` unique `XCTF-YY-NNNN`, `name_lower` unique, `email_lower`, `transaction_id`, `payment_verified` enum `0`/`1`/`-1`, `amount_inr`, `terms_version`) |
| Squad Members | `Member` | `members` | Individual participant rows linked via `team_id` (Mongo) / `team_db_id` FK `ON DELETE CASCADE` (SQLite), `role` (`LEADER`/`MEMBER`), `attendance_status`, `laptop_ack`, `internet_ack`, `tech_ack_timestamp` |
| Technical Declarations | `TechnicalAcknowledgement` | `technical_acknowledgements` | Auditable per-participant hardware/internet acknowledgement ledger (`participant_id`, `team_id`, `accepted_at` server timestamp, `policy_version`) |
| Squad Attendance | `Attendance` | `attendance` | Summary check-in status (`ABSENT` / `PARTIAL` / `PRESENT`) derived from member check-ins (`team_id` unique, `marked_by`) |
| Email OTP Challenges | `Otp` | `otps` | Purpose-scoped HMAC-SHA256 email OTPs (`email`, `purpose`, `attempts`, `last_sent_at`, Mongo TTL index on `expires_at`) |
| Phone OTP Challenges | `PhoneOtp` | `phone_otps` | Purpose-scoped HMAC-SHA256 SMS OTPs (`phone`, `purpose`, `attempts`, `last_sent_at`, Mongo TTL index on `expires_at`) |
| Registration Drafts | `RegistrationDraft` | `registration_drafts` | Multi-step wizard draft snapshots (`draft_token` unique, `step`, JSON `draft_data`, Mongo TTL on `expires_at`) |
| Change Requests | `TeamChangeRequest` | `team_change_requests` | Leader-initiated squad edits (`ADD_MEMBER`, `REMOVE_MEMBER`, `UPDATE_MEMBER`, `UPDATE_TEAM_NAME`, `status`: `PENDING`/`APPROVED`/`REJECTED`, JSON `requested_data` & `current_data`) |
| Team Notifications | `TeamNotification` | `team_notifications` | Portal alert feed (`team_id`, `title`, `message`, `type`, `is_read`) |
| Team Portal Messages | `TeamMessage` | `team_messages` | Encrypted (`v1:<iv>:<tag>:<cipher>`) 1-on-1 chat between `TEAM` and `ADMIN`, sparse unique `idempotency_key` |
| Broadcast Announcements | `Announcement` | `announcements` | Division-targeted announcements (`target_audience`: `ALL`, `OFFLINE`, `ONLINE`, `VERIFIED`, `PENDING`), `is_urgent`, `idempotency_key` |
| Announcement Read Receipts | `AnnouncementRead` | `announcement_reads` | Compound unique `(announcement_id, team_id)` preventing duplicate read counts |
| On-Duty (OD) Letters | `OdLetter` | `od_letters` | Official OD lifecycle (`reference_id` unique, `status`: `PENDING`/`APPROVED`/`REJECTED`/`REVOKED`, `roster_snapshot` JSON, HMAC `verification_hash`, `download_count`) |
| Revoked Session Tokens | `RevokedToken` | `revoked_tokens` | SHA-256 token blocklist (`token_hash` unique) with automatic Mongo TTL expiry on `expires_at` |
| Security & Audit Logs | `ActivityLog` | `activity_logs` | Timestamped audit records (`actor`, `actor_role`, `ip`, `action`, `details`, `formatted`) |
| Atomic ID Sequences | `Counter` | `counters` | Concurrent-safe sequence generator (`seq`) guaranteeing zero Team ID collisions |
| Platform Operators | `AdminUser` | `admin_users` | RBAC accounts (`username_lower` unique, `role` enum, `password_hash`, `mfa_enabled`, `mfa_secret`, `failed_attempts`, `locked_until`) |
| Private Payment Proofs | `PaymentProofBlob` | `payment_proof_blobs` | Binary-safe base64 storage (`filename` unique, `team_id`, `mime_type`, `size_bytes`) ensuring receipt availability on stateless Vercel invocations |
| Used CAPTCHA Nonces | `UsedCaptcha` | `used_captchas` | Single-use anti-replay nonces (`nonce` unique, Mongo TTL on `expires_at`) |
| International Waitlist | `InternationalInterest` | `international_interests` | Global online waitlist leads (`email` unique, `name`, `country`, `organization`, `role_type`) |

---

## 2. Relational & Lifecycle Integrity

```
Team (1) ──< (1..4) Member (LEADER + MEMBERs)
  │           └──< TechnicalAcknowledgement (per-member policy & timestamp)
  ├──< PaymentProofBlob (server-verified MIME/magic-bytes, UUID filename)
  ├──< TeamChangeRequest (approval mutates Member/Team & triggers OD revocation)
  ├──< OdLetter (stores frozen roster_snapshot + HMAC verification_hash)
  ├──< TeamMessage (AES-256-GCM encrypted payload)
  ├──< TeamNotification
  ├──< AnnouncementRead >── Announcement
  └─── Attendance (derived from Member.attendance_status)
```

- **Cascading & Transaction Safety:** SQLite configures `PRAGMA foreign_keys = ON` with `ON DELETE CASCADE` on `members.team_db_id`. Team deletion cascades across members, attendance, notifications, change requests, messages, and OD records.
- **SQLite Performance Indexes:** Five explicit secondary indexes are created (`idx_members_team_db`, `idx_members_email`, `idx_team_messages_team_created`, `idx_team_notifications_team`, `idx_od_letters_team`) matching MongoDB field indexes.
