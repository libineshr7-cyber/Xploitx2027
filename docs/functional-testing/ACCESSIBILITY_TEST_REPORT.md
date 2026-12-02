# Accessibility & Keyboard Navigation Report (`ACCESSIBILITY_TEST_REPORT.md`)

**Test Suites Executed:** `tests/e2e/homepage.spec.js`, `tests/e2e/validation.spec.js`, `tests/e2e/responsive.spec.js`  
**Modules Audited:** [frontend/index.html](../../frontend/index.html), [frontend/js/register.js](../../frontend/js/register.js), [frontend/pages/register-national.html](../../frontend/pages/register-national.html), [frontend/pages/faq.html](../../frontend/pages/faq.html), [frontend/pages/gallery.html](../../frontend/pages/gallery.html), [frontend/pages/portal.html](../../frontend/pages/portal.html), [frontend/pages/attendance.html](../../frontend/pages/attendance.html), [frontend/pages/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html](../../frontend/pages/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html)

---

## 1. Accessibility Defects Found & Fixed

1. **Non-Focusable Interactive Div Cards & Accordions:**
   - Added `role="button"`, `tabindex="0"`, `aria-expanded`, and `Enter`/`Space` keyboard activation handlers to FAQ `.swiss-accordion-header` items (`faq.html`), Gallery `.swiss-gallery-item[onclick]` tiles (`gallery.html`), Homepage track `.tilt-card[onclick]` cards (`index.html`), National Registration `#pkg-card-1..4` squad-size selectors (`register-national.html`), and Admin Broadcast `#aud-card-both/national/international` cards.
2. **Global `Escape` Key Modal Closure:**
   - Added `Escape` handlers to close `#trackModal` / `#registerModal` (`index.html`), member modals (`portal.html`), and `#swiss-lightbox` (`gallery.html`).
3. **Form Validation ARIA State Binding (`register.js`):**
   - `setFieldError()` / `clearFieldError()` now update `aria-invalid="true"` and `aria-describedby="err-<id>"` dynamically on validation errors.
4. **Unlabeled Inputs & Icon Buttons Fixed:**
   - Added descriptive `aria-label` attributes to close (`✕`) modal buttons (`portal.html`, `attendance.html`), Admin Delete Announcement action buttons, modal inputs, and search/filter fields.

---

## 2. Accessibility Verification Matrix

| Test ID | Page | Element | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| HOM-01 | `index.html` | `.animate-float-globe` | Emulate `prefers-reduced-motion: reduce` | Computed `animationName` halts (`none`) | Verified `getComputedStyle(...).animationName === 'none'` | **PASS** |
| HOM-02 | `index.html` | `.tilt-card[onclick]`, `#trackModal` | Focus card -> press `Enter` -> verify modal title -> press `Escape` | Opens track modal via keyboard and closes on `Escape` | `#trackModal` opened showing `"Web Exploitation"` and closed on `Escape` | **PASS** |
| VAL-01 | `register-national.html` | `#teamName`, `setFieldError` | Submit empty Stage 1 form | Invalid control announces `aria-invalid="true"` & `aria-describedby` | Verified `aria-invalid="true"` in DOM | **PASS** |
| ACC-01 | `faq.html` | `.swiss-accordion-header` | Focus accordion -> `Enter` -> `Space` | Expands & collapses cleanly while toggling `aria-expanded` (`true`/`false`) | `aria-expanded` verified `'true'` then `'false'` | **PASS** |
| ACC-02 | `gallery.html` | `.swiss-gallery-item[onclick]`, `#swiss-lightbox` | Focus photo -> `Enter` -> `ArrowRight` -> `Escape` | Opens lightbox, cycles slides, and closes via keyboard | `#swiss-lightbox.active` toggled open and closed cleanly | **PASS** |
| ACC-03 | All pages | Contrast ratios / Screen-reader tree (NVDA / axe-core) | Automated WCAG 2.1 AA contrast & landmark audit | Full WCAG AA compliance score | Focus rings, ARIA states, and `prefers-reduced-motion` fixed & verified; automated `axe-core` contrast sweep & live screen-reader session not executed | **NOT TESTED** |
