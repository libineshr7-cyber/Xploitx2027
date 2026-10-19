# ⚡ XPLOITX 2027 — 24-Hour International Cybersecurity CTF & Hackathon

> **Official Cyberpunk HUD Platform for XPLOITX 2027**  
> Organized by the **Department of Computer Science & Engineering**, **Prathyusha Engineering College (Autonomous)**, Chennai, Tamil Nadu.

---

## 📑 Overview

**XPLOITX 2027** is a full-stack, cyberpunk-themed web application designed for managing a premier, high-stakes 24-hour international cybersecurity Capture The Flag (CTF) competition and international hackathon in February 2027. 

The platform provides a complete end-to-end event management experience—from cinematic user onboarding and secure squad registration with OTP email verification, to real-time payment screenshot verification, dynamic CAPTCHA validation, and live attendance tracking for staff and student coordinators.

---

## ⭐ Key Features

### 1. 🛡️ Hardened & State-Aware Registration Flow
- **Leader & Squad Management**: Dynamic team leader and multi-member registration supporting custom team sizing.
- **"Same as Leader" Synchronizer**: Instant one-click syncing of institution name and district from team leader to squad members with input locking (`readOnly`).
- **OTP Email Verification**: Serverless-compatible 6-digit OTP delivery powered by the **Brevo HTTPS REST API** with anti-spam cooldown timers.
- **Payment Dropzone**: Custom HUD drag-and-drop proof uploader with client-side mime-type filtering, file size constraints, and ellipsis truncation for long filenames on mobile viewports.
- **Dynamic Security Gate & CAPTCHA**: Section-level dynamic gating that automatically triggers automated robot checks and reveals CAPTCHA challenge inputs only after form completeness and proof upload.

### 2. 📊 Live Admin & Attendance Dashboard (`attendance.html`)
- Real-time team arrival marking with timestamp recording.
- Instant search and filtering by Team ID, Leader Name, or Institution.
- Payment proof inspection modal with verification state toggles (`VERIFIED` / `PENDING`).
- Real-time audit log monitor capturing administrative actions with Kolkata (IST) timestamps.

### 3. 🔒 100% Production Data Persistence & Safety Gate
- **Dual-Engine Persistence**: Primary cloud persistence via **MongoDB Atlas**, backed up locally by **SQLite3** (`hackathon.db`).
- **Non-Destructive Initialization**: Zero database drops or table truncations on boot or redeployment.
- **Production Guard (`checkProductionSafety`)**: High-risk operations (e.g., clearing audit logs) are blocked in `NODE_ENV=production` unless explicit approval flags are passed.

### 4. 🎨 High-Fidelity Cyberpunk Design System
- Custom CSS design system with glassmorphism, glowing HUD borders, neon accents (`#00ff66`, `#ffd700`, `#00f0ff`), and smooth micro-animations.
- Full viewport mobile drawer with 100vw backdrop-blur blur effects, safe touch targets (min 44px–48px), and 16px input font scaling to eliminate mobile keyboard auto-zoom.
- Responsive across all device breakpoints from **320px to 4K displays**.

---

## 🛠️ Technology Stack

| Layer | Technology Used |
| :--- | :--- |
| **Frontend** (`frontend/`) | HTML5, Vanilla CSS3 (Clean Swiss Light tokens), JavaScript (ES6+), Three.js 3D WebGL, Tailwind |
| **Backend** (`backend/`) | Node.js, Express.js, Body-Parser, Cors, Multer (Protected Uploads) |
| **Data & Storage** (`backend/data/`) | **MongoDB Atlas** (Primary Cloud), **SQLite3** (Local / Offline Fallback Engine) |
| **Serverless Gateway** (`api/`) | Vercel Serverless Function adapter (`api/index.js`) |
| **Documentation** (`docs/`) | Architecture reference, Vercel deployment guide, API catalog |
| **Security & Auth** | JSONWebTokens (JWT), Bcrypt, Helmet, Rate-Limiting, CORS Guards |
| **Deployment / CI/CD** | Vercel Platform (`vercel.json`), GitHub Actions (`ci-cd.yml`) |

---

## ⚡ Quick Start Guide (Local Development)

### 1. Prerequisites
- **Node.js**: v18.x or v20.x installed
- **Git**: Installed on your system

### 2. Installation & Running
Clone the repository and install dependencies:

```bash
# Clone the repository
git clone https://github.com/your-username/xploitx-2027.git
cd xploitx-2027

# Install dependencies
npm install

# Start development server
npm start
```

### 3. Environment Configuration
Create a `.env` file inside the `backend/` directory (or use `.env.example` as a template):

```env
PORT=3000
NODE_ENV=development

# Database Connection (MongoDB Atlas Cloud Storage)
MONGODB_URI=mongodb+srv://<db_user>:<db_password>@your-cluster-url.mongodb.net/?appName=Cluster0

# Authentication
JWT_SECRET=your_super_secret_jwt_key_2027

# Private API Access Key (Required for querying protected team endpoints like /api/team/:id)
API_KEY=your_private_secret_api_key_here

# Email Infrastructure (Brevo REST API)
BREVO_API_KEY=your_brevo_api_key_here
BREVO_SENDER_EMAIL=your_verified_sender@domain.com
BREVO_SENDER_NAME=XPLOITX 2027
```

### 4. Running the Application
Start the Node.js development server:

```bash
# Start backend server
npm start
```

Access the application in your browser at:  
`http://localhost:3000`

---

## 🚀 Production Deployment

The project is pre-configured for automated deployment to **Vercel**:

1. Push your code to the `main` branch on GitHub.
2. Vercel automatically detects `vercel.json` and builds both static frontend assets from `public/` and serverless API endpoints from `backend/server.js`.
3. Ensure environment variables (`MONGODB_URI`, `JWT_SECRET`, `BREVO_API_KEY`, `API_KEY`) are set in your Vercel Dashboard under **Project Settings → Environment Variables**.

For detailed disaster recovery policies and production safety rules, refer to [DEPLOYMENT.md](DEPLOYMENT.md).

---

## 👥 Organizing Committee & Coordinators

### Patrons & HOD
- **Mr. Jaganathan** — Chairman
- **Mrs. Anithalakshmi** — Head of Department

### Staff Coordinators
- **Mrs. Devi** — Staff Coordinator 
- **Mrs. Ramya** — Assistant Professor
- **Mrs. Rama Mathrasi** — Assistant Professor
- **Mrs. Aswini** — Assistant Professor

### Student Lead Coordinators
- **Ashish N**, **Madhumitha Narayanan** — Overall Coordinators
- **Amuthini K** — Overall CTF Tech Head
- **Niranjan M** — CTF Head
- **Jesin Milesh S** — Registration & Technical Head
- **Libinesh R U**, **Jeshwanth V** — Marketing Heads

---

## 📝 License

Developed for **XPLOITX 2027** — 24-Hour International Cybersecurity CTF & Hackathon @ Prathyusha Engineering College. All rights reserved.
