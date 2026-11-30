# ⚡ XPLOITX 2027 — 24-Hour International Cybersecurity CTF & Hackathon

> **Official Cyberpunk HUD Platform for XPLOITX 2027**  
> Organized by the **Department of Cyber Security & CSE**, **Prathyusha Engineering College (Autonomous)**, Chennai, Tamil Nadu.

---

## 📑 Overview

**XPLOITX 2027** is a full-stack, cyberpunk-themed web platform built to power a premier, high-stakes 24-hour international cybersecurity Capture The Flag (CTF) competition and national hackathon in February 2027.

The platform provides a complete end-to-end event management experience—from cinematic user onboarding and squad registration with OTP verification, to automated **On-Duty (OD) permission letter issuance**, real-time payment verification, dynamic CAPTCHA validation, and live attendance tracking for coordinators.

---

## ⭐ Key Features

### 1. 🛡️ Hardened & State-Aware Registration Flow
- **Squad & Leader Management**: Dynamic team leader and multi-member registration supporting custom squad sizing.
- **"Same as Leader" Synchronizer**: Instant one-click syncing of institution name and district from team leader to squad members.
- **Dual OTP Verification**: Secure verification delivery for emails and phone numbers with anti-spam cooldown protection.
- **Payment Dropzone**: Custom HUD drag-and-drop proof uploader with client-side mime-type filtering, file size constraints, and ellipsis truncation for long filenames on mobile viewports.
- **Dynamic Security Gate & CAPTCHA**: Section-level dynamic gating that automatically triggers automated challenge checks only after form completeness and proof upload.

### 2. 📄 Official On-Duty (OD) Letter Engine
- **Automated OD Generation**: Generates institutional On-Duty Permission Letters in PDF format with official PEC letterhead and styling.
- **Cryptographic QR Pass & Reference**: Each OD document embeds a tamper-evident reference identifier and verification QR code.
- **Administrative Lifecycle**: Team leaders can request OD letters directly from the portal; organizers can review, approve, reject, or revoke letters in real time.
- **Auto-Revocation Safeguard**: Automatically revokes previously issued OD letters if a verified team's official squad roster is altered, requiring updated review.

### 3. 📊 Live Administrative & Attendance Verification
- Real-time team arrival marking with precise timestamp recording.
- Instant search and filtering by Team ID, Leader Name, or Institution.
- Payment proof inspection modal with verification state toggles (`VERIFIED` / `PENDING`).
- Real-time audit log monitor capturing administrative actions with Kolkata (IST) timestamps.

### 4. 🔒 Enterprise Data Persistence & Safety Gate
- **Cloud Database Engine**: Primary cloud persistence via **MongoDB Atlas** for registrations, squad rosters, OD letters, OTP codes, and attendance records.
- **Zero-Divergence Persistence**: Non-destructive database initialization with zero data loss on deployment or restart.
- **Production Guard (`checkProductionSafety`)**: High-risk operations (e.g., clearing audit logs) are blocked in `NODE_ENV=production` unless explicit approval flags are passed.

### 5. 🎨 High-Fidelity Cyberpunk Design System
- Custom CSS design system with glassmorphism, glowing HUD borders, neon accents (`#00ff66`, `#ffd700`, `#00f0ff`), and smooth micro-animations.
- Full viewport mobile drawer with 100vw backdrop-blur effects and safe touch targets.
- Responsive across all device breakpoints from **320px to 4K displays**.

---

## 🛠️ Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | HTML5, Modern CSS3, JavaScript (ES6+), Three.js 3D WebGL | High-performance Cyberpunk interface with 3D interactive core |
| **Backend** | Node.js, Express.js | Hardened REST APIs, authentication guards, and file handlers |
| **Database** | **MongoDB Atlas** | Primary high-availability cloud database for all event records |
| **Document Generation** | PDFKit & QRCode Engine | Dynamic high-resolution On-Duty (OD) letters and event entry passes |
| **Security & Auth** | JWT (HS256), Bcrypt, Helmet, Rate-Limiting | Role-based token security, session revocation, and security headers |
| **Deployment** | Vercel Platform & Serverless Functions | Automated edge CDN delivery and serverless API integration |

---

## ⚡ Quick Start Guide (Local Development)

### 1. Prerequisites
- **Node.js**: v18.x or v20+ installed
- **Git**: Installed on your system

### 2. Installation & Running
Clone the repository and install dependencies:

```bash
# Clone the repository
git clone https://github.com/ashish1207kh/Xploitx-2027.git
cd Xploitx-2027

# Install dependencies
npm install

# Start development server
npm start
```

### 3. Environment Configuration
Create a `.env` file in the root directory (or inside `backend/`):

```env
PORT=3000
NODE_ENV=development

# Database Connection (MongoDB Atlas Cloud Cluster)
MONGODB_URI=mongodb+srv://healthcare:Xploitx%402027@cluster0.fmufvxr.mongodb.net/xploitx_2027?retryWrites=true&w=majority&compressors=zlib

# Security & Authentication
JWT_SECRET=your_super_secret_jwt_key_2027
API_KEY=your_private_secret_api_key_here
OTP_SALT=your_otp_salt_key_here
MESSAGE_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef

# Email Delivery (Optional)
BREVO_API_KEY=your_brevo_api_key_here
BREVO_SENDER_EMAIL=your_verified_sender@domain.com
BREVO_SENDER_NAME=XPLOITX 2027
```

### 4. Running the Application
Start the Node.js server:

```bash
npm start
```

Access the application in your browser at:  
`http://localhost:3000`

---

## 🚀 Deployment

The project is pre-configured for automated deployment to **Vercel**:

1. Push your code to the `main` branch on GitHub.
2. Ensure environment variables (`MONGODB_URI`, `JWT_SECRET`, `API_KEY`) are set in your deployment dashboard under **Environment Variables**.
3. All static frontend assets and serverless API endpoints will deploy automatically.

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
