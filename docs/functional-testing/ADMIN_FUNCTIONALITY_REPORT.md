# Admin Overwatch Console Functional Report (`ADMIN_FUNCTIONALITY_REPORT.md`)

**Test Suites Executed:** `tests/e2e/admin.spec.js`, `tests/e2e/od.spec.js`, `tests/integration/apiLifecycle.test.js`  

---

## 1. Critical Bugs Found & Fixed in Admin Console

1. **CSS `.hidden` Specificity Bug Breaking Desktop Tables (`frontend/css/styles.css`):**
   - `styles.css` contained `.hidden { display: none !important; }` without corresponding `@media (min-width: 640px/768px/1280px)` `!important` rules, causing `<div class="hidden md:block">` elements (including the Admin **Published Broadcast History Desktop Table**) to stay invisible at `1366px` and `1920px`. Added full responsive `sm:*`, `md:*`, `lg:*`, and `xl:*` overrides cleanly.
2. **Announcement Target Audience & Category Enum Mismatch (`backend/src/validators/schemas.js`):**
   - Admin Broadcast UI submitted `BOTH` / `NATIONAL` / `INTERNATIONAL` and categories (`Challenge Release`, `Rule Clarification`, `Technical Maintenance`), which backend `announcementSchema` rejected with HTTP `400`. Added enum support and clean normalization (`BOTH->ALL`, `NATIONAL->OFFLINE`, `INTERNATIONAL->ONLINE`).
3. **Unquoted `${a.id}` in Announcement Row Buttons (`a1109a6e...html`):**
   - Fixed unquoted `${a.id}` inside `openAnnouncementDetail(...)` and `deleteAdminAnnouncement(...)` (`onclick`) so string/MongoDB ObjectIds never fail with `SyntaxError`, and added `aria-label="Delete Announcement"`.
4. **Audit Log Feed Response Shape Mismatch (`adminController.js` & `a1109a6e...html`):**
   - `GET /api/admin/activity-log` returned `{ logs: [...] }` while Admin UI expected `data.log` string, leaving `#admin-activity-log-stream` stuck on `"Loading audit telemetry..."`. Aligned both sides so audit telemetry renders immediately.

---

## 2. Admin Controls Verification Matrix

| Test ID | Page | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ADM-01 | Admin Console | `#admin-search-input`, `#csv-modal` | Search by Team ID & open/close CSV export modal | Filter narrows table rows cleanly; modal toggles cleanly | Table filtered to squad; `#csv-modal` opened and closed | **PASS** |
| ADM-02 | Admin Console | `#verify-modal`, `#do-verify-btn` | Inspect team payment details & verify payment | Updates `payment_verified = 1`, persists DB, logs audit event | Confirmed verified in DB & modal closed cleanly | **PASS** |
| ADM-03 | Admin Console | `#admin-broadcast-form`, `deleteAdminAnnouncement` | Compose broadcast -> Preview modal -> Confirm & Broadcast -> Delete row | Table refreshes cleanly with newly published row & deletes on click | Row rendered in desktop table and deleted without JS errors | **PASS** |
| ADM-04 | Admin Console | `#admin-activity-log-stream` | Open Audit Logs tab | Displays timestamped security audit entries (`ADMIN LOGIN`, `PAYMENT VERIFIED`, etc.) | Feed loaded and displayed verification entries matching Team ID | **PASS** |
| OD-02 & OD-04 | Admin Console | `#od-table-body`, `#od-filter-issued` | Approve pending OD request; filter Approved/Issued; Revoke OD | DB status transitions `PENDING -> APPROVED -> REVOKED` | Approved (`Approve` removed row from Pending) & Revoked cleanly | **PASS** |
| ADM-05 | API (`apiLifecycle.test.js`) | `POST /api/admin/operators`, `backup-db`, `clear-activity-log` | RBAC check for `super_admin` vs `attendance_manager` | Non-privileged roles blocked `403` | Verified `403` isolation in integration suite; UI buttons not clicked separately in Playwright | **NOT TESTED** |
