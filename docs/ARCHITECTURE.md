# 🏛️ XPLOITX 2027 — Professional Project Architecture

This document describes the modern, modular codebase architecture of **XPLOITX 2027**. The structure clearly separates concerns into **Frontend**, **Backend**, **API / Serverless Functions**, and **Documentation / Operations**.

---

## 📁 Directory Tree Overview

```text
o:/Xploitx 2027/
├── frontend/                          # 🎨 Modern Client-Side Web Application
│   ├── index.html                     # Canonical Homepage entry point
│   ├── pages/                         # HTML Views & Pages
│   │   ├── about.html                 # About the CTF competition
│   │   ├── attendance.html            # Event check-in & gate scanner
│   │   ├── challenges.html            # Real-time challenge releases
│   │   ├── faq.html                   # Frequently Asked Questions
│   │   ├── gallery.html               # Previous event photo showcase
│   │   ├── leaderboard.html           # Live scoring & rankings
│   │   ├── prizes.html                # Prize pool & sponsor awards
│   │   ├── register.html              # Multi-step team registration
│   │   ├── rules.html                 # Official CTF rulebook
│   │   ├── schedule.html              # 24-Hour event timeline
│   │   └── a1109a6e...html            # Classified High-Command Admin Portal
│   ├── css/                           # Stylesheets & Design Systems
│   │   ├── styles.css                 # Clean Swiss Light theme & Tailwind utilities
│   │   └── register.css               # Multi-step registration form styling
│   ├── js/                            # Client-Side Scripts & 3D WebGL
│   │   ├── script.js                  # Main interactive navigation, countdown, drawer
│   │   ├── register.js                # Registration form validation, OTP, submission
│   │   ├── config.js                  # Dynamic API base URL & endpoints config
│   │   ├── tailwind.min.js            # Standalone Tailwind CSS runtime
│   │   ├── three.min.js               # Three.js 3D WebGL engine
│   │   ├── GLTFLoader.js              # GLTF 3D model parser
│   │   └── world_land.js              # 3D globe coordinate mapping
│   └── assets/                        # Static Media Assets
│       ├── brand/                     # Official logos, badges, hero 3D globe & graphics
│       ├── gallery/                   # Event photos (0D4A0741.JPG - 0D4A1045.JPG)
│       ├── tracks/                    # CTF challenge category banners (crypto, web, pwn...)
│       ├── sponsors/                  # Partner and sponsor logos (K7, Rocheston, CyberDefenders...)
│       ├── team/                      # Faculty coordinators & student committee headshots
│       └── docs/                      # Downloadable PDFs (sponsors deck, official OD letter)
│
├── backend/                           # ⚙️ Node.js / Express Core Backend
│   ├── server.js                      # Central Express HTTP / API application
│   ├── assets/                        # Secured client scripts served via /api/core/*
│   │   ├── script.js
│   │   └── register.js
│   ├── data/                          # 🗄️ Database, Logs & Backups Storage
│   │   ├── .gitignore                 # Prevents committing runtime DB / logs
│   │   ├── hackathon.db               # SQLite operational database
│   │   ├── hackathon_backup.db        # SQLite database snapshot
│   │   ├── database_backup.json       # JSON export backup
│   │   ├── activity_log.txt           # General activity audit trail
│   │   └── admin_activity.log         # Security-critical admin actions audit
│   └── uploads/                       # Storage for uploaded student IDs & payment proofs
│
├── api/                               # ☁️ Vercel Serverless Function Adapter
│   └── index.js                       # Imports backend/server.js for cloud execution
│
├── docs/                              # 📚 Guides & Documentation
│   ├── ARCHITECTURE.md                # This directory & architecture reference
│   ├── VERCEL_DEPLOYMENT_GUIDE.md     # Production deployment instructions
│   └── API_REFERENCE.md               # Backend API endpoints documentation
│
├── vercel.json                        # Vercel CDN headers, cache policies, and rewrites
├── package.json                       # Project scripts and dependencies
└── README.md                          # Repository overview & quick start
```

---

## 🛠️ How to Work and Check

### 1. Working on Frontend
- **Editing Homepage**: Edit [`frontend/index.html`](file:///o:/Xploitx%202027/frontend/index.html).
- **Editing Pages**: Open [`frontend/pages/`](file:///o:/Xploitx%202027/frontend/pages/) to find any specific view (e.g. `register.html`, `rules.html`).
- **Styling**: Open [`frontend/css/styles.css`](file:///o:/Xploitx%202027/frontend/css/styles.css).
- **Client Logic**: Open [`frontend/js/script.js`](file:///o:/Xploitx%202027/frontend/js/script.js) or [`frontend/js/register.js`](file:///o:/Xploitx%202027/frontend/js/register.js).
- **Media & Images**: Check the categorized folders under [`frontend/assets/`](file:///o:/Xploitx%202027/frontend/assets/):
  - `brand/` for logos and 3D files.
  - `sponsors/` for sponsor cards.
  - `team/` for team photos.
  - `gallery/` for photo galleries.
  - `tracks/` for competition categories.

### 2. Working on Backend
- **Core Server & Endpoints**: [`backend/server.js`](file:///o:/Xploitx%202027/backend/server.js).
- **Database & Logs**: Stored neatly inside [`backend/data/`](file:///o:/Xploitx%202027/backend/data/) so they no longer clutter the root directory.
- **File Uploads**: Written to [`backend/uploads/`](file:///o:/Xploitx%202027/backend/uploads/).

### 3. Running Locally
Run the server with:
```bash
npm start
```
The server will start on `http://localhost:3000`. Clean URLs like `http://localhost:3000/about` and `http://localhost:3000/register` work automatically.

---

## 🛡️ Backward Compatibility & Safety Guarantee
- All existing URLs (`/about`, `/challenges`, `/register`, `/styles.css`, `/xploitx_logo.png`, etc.) continue to work without breaking.
- Express serves both modern paths (`/css/styles.css`, `/js/script.js`, `/pages/about.html`) and direct root paths (`/styles.css`, `/script.js`, `/about`).
- `vercel.json` maps incoming requests cleanly, ensuring production on Vercel runs identically to local development.
