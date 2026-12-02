# XPLOITX 2.0 — Audit Changelog

All modifications made during the mobile scroll-fade fix and Final Independent Production Readiness Audit:

## 1. Backend & Deployment Configuration
- **[backend/server.js](file:///o:/Xploitx%202027/backend/server.js)**
  - Added `GET /api/health` returning `{ status: 'ok', service: 'xploitx-api', timestamp }` with `no-cache` headers so `frontend/js/config.js` warm pings succeed (`200`) instead of `404`.
  - Removed 5 hardcoded secret fallbacks (`'xploitx_super_secret_jwt_key_2027_pec'`, `'xploitx_2027_sec_captcha_token_key'`, `'xploitx_message_crypto_master_key_2027'`, `'xploitx_otp_secure_salt_2027'`) and unified signing/verification on runtime `JWT_SECRET` (`HS256`).
- **[vercel.json](file:///o:/Xploitx%202027/vercel.json)**
  - Added `{ "source": "/tailwind.css", "destination": "/frontend/css/tailwind.css" }` rewrite rule alongside `/styles.css`.

## 2. Stylesheets & Client Scripts
- **[frontend/js/script.js](file:///o:/Xploitx%202027/frontend/js/script.js)** (synced to `frontend/script.js`, `public/script.js`)
  - Updated `initScrollMotionGraphics()` to skip scroll-hide transitions below `1024px` (`window.innerWidth < 1024`), preventing sections/cards from disappearing on mobile scroll; switched desktop ScrollTrigger/IntersectionObserver reveals to `once: true` so scrolled content never re-hides.
- **[frontend/css/styles.css](file:///o:/Xploitx%202027/frontend/css/styles.css)** (synced to `frontend/styles.css`, `frontend/pages/styles.css`, `public/styles.css`)
  - Kept `.swiss-motion-fade` elements at `opacity: 1; visibility: visible` below `1024px` and scoped `content-visibility: auto` to `@media (min-width: 1024px)` to avoid mobile scroll jumps.
  - Added `@media (min-width: 1024px) and (max-width: 1180px)` rules with `white-space: nowrap` and tighter spacing on `#desktop-navbar-links` and header CTAs so all 8 nav links remain on one line at `1024×768`.

## 3. Public HTML Pages & Synchronization
- **All 12 Public Pages** (`frontend/pages/*.html`, `frontend/index.html`, and synced `public/*.html`):
  - Bumped asset query versions (`styles.css?v=5.7`, `script.js?v=5.2`) across all HTML pages so returning browsers load the latest mobile/tablet fixes.
  - Changed repeating top institutional banner `<h1 class="swiss-college-name">` to `<p class="swiss-college-name">` so pages do not emit multiple `<h1>` elements.
  - Added `<link rel="canonical">`, Open Graph (`og:*`), and Twitter Card (`twitter:*`) tags across all 11 subpages (`about`, `challenges`, `schedule`, `rules`, `gallery`, `prizes`, `faq`, `register`, `register-national`, `register-international`, `portal`) matching `index.html` and `sitemap.xml`.
- **[frontend/pages/portal.html](file:///o:/Xploitx%202027/frontend/pages/portal.html)** (synced to `public/portal.html`)
  - Promoted `"Team Portal"` heading from `<h2>` to `<h1>` so `portal.html` exposes strictly `1` `<h1>`.
- **[frontend/pages/gallery.html](file:///o:/Xploitx%202027/frontend/pages/gallery.html)** (synced to `public/gallery.html`)
  - Constrained `.swiss-lightbox-img-wrap` and `.swiss-lightbox-img` to `max-height: 62dvh` with `flex: 0 1 auto` and raised `.swiss-lightbox-topbar` to `z-index: 30; flex-shrink: 0` with `id="lightbox-close"` so the mobile lightbox close button is never occluded at `375×812`.
  - Fixed Slide 10 counter off-by-one (`"09 / 10"` -> `"10 / 10"`) by switching filmstrip `scrollIntoView` to `behavior: 'auto'`, adding `programmaticScrollUntil` scroll-sync guard, and clamping end-of-track index calculation.
- **[frontend/pages/faq.html](file:///o:/Xploitx%202027/frontend/pages/faq.html)** (synced to `public/faq.html`)
  - Added `role="button"`, `tabindex="0"`, synchronized `aria-expanded`, and `Enter`/`Space` keyboard handlers to `.swiss-accordion-header` elements.

## 4. Audit Deliverables Added
- **[AUDIT_REPORT.md](file:///o:/Xploitx%202027/AUDIT_REPORT.md)**
- **[ISSUES_AND_FIXES.md](file:///o:/Xploitx%202027/ISSUES_AND_FIXES.md)**
- **[PRODUCTION_READINESS.md](file:///o:/Xploitx%202027/PRODUCTION_READINESS.md)**
- **[CHANGELOG_AUDIT.md](file:///o:/Xploitx%202027/CHANGELOG_AUDIT.md)**
