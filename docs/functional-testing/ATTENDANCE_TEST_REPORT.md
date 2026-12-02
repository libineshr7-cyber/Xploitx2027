# Attendance Verification & Export Report (`ATTENDANCE_TEST_REPORT.md`)

**Test Suites Executed:** `tests/e2e/attendance.spec.js`, `tests/integration/apiLifecycle.test.js`  
**Modules Audited:** [frontend/pages/attendance.html](../../frontend/pages/attendance.html), [backend/src/controllers/attendanceController.js](../../backend/src/controllers/attendanceController.js)

---

## 1. Bugs Found & Fixed During Audit

1. **Missing CSV Export Control (`attendance.html`):**
   - Added `#btn-export-csv` (`[ EXPORT CSV ]`) wired to `exportAttendanceCSV()` so operators can export filtered check-in rosters offline without depending on CDN PDF generation.
2. **Stale Branding in PDF Export (`attendance.html`):**
   - Updated generated PDF report heading and filename from `"XPLOITX 2.0 BETA"` to `"XPLOITX 2027"`.
3. **Broken Subpage Home Link & Accessibility Labels (`attendance.html`):**
   - Normalized relative `href="index.html"` -> `href="/index.html"` and added missing `aria-label` attributes on lookup, filter, and search controls.

---

## 2. Attendance Terminal Verification Matrix

| Test ID | Page | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUTH-03 | `attendance.html` | `#toggle-pwd-btn`, `#login-btn` | Toggle password visibility; reject wrong passcode; sign in as `ATTENDANCE` operative | Wrong key shows modal alert; valid key unlocks `#terminal-content` | Input `type` toggled cleanly; failed alert acked; terminal unlocked | **PASS** |
| ATT-01 | `attendance.html` | `#manual-team-id-input`, `#manual-lookup-btn`, `.attendance-checkbox`, `CONFIRM SQUAD ATTENDANCE` | Lookup verified squad -> check member -> confirm -> resubmit idempotently -> toggle uncheck (`ABSENT`) -> re-check (`PRESENT`) | Server returns confirmation (`ATTENDANCE SUCCESSFULLY RECORDED`) without duplicate records; `ABSENT`/`PRESENT` toggles cleanly | All 4 sequential state updates confirmed with `#submit-feedback` | **PASS** |
| ATT-02 | `attendance.html` | `#btn-details`, `#attendance-search`, `#attendance-body`, `#btn-export-csv` | Switch to Attendance Database tab -> filter by Team ID -> verify `PRESENT` row -> download CSV | Table renders `PRESENT` row for checked-in squad; downloaded CSV includes verified Team ID | Filtered table matched & CSV file contained verified `teamId` | **PASS** |
| ATT-03 | `attendance.html` | `#btn-scan-mode` / WebRTC camera QR scanner | Live webcam QR scan in physical venue hardware | Camera permission prompts and decodes squad QR payload | Physical camera hardware / WebRTC video feed unavailable in headless Chromium test runner | **BLOCKED** |
| ATT-04 | `attendance.html` | PDF Report export button | End-to-end download assertion on jsPDF report | Browser downloads `"XPLOITX 2027"` PDF | Title/filename updated in source code; CDN jsPDF library stubbed in offline Playwright harness so PDF download not asserted in headless test | **NOT TESTED** |
