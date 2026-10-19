# 🚀 Vercel Deployment & Configuration Guide

This guide ensures your **XPLOITX 2027** project deploys reliably to Vercel and serves the latest Clean Swiss Light design.

---

## ⚙️ Recommended Vercel Project Settings

In the **Vercel Project Dashboard** (`Settings` -> `General`):

| Setting | Value | Why |
| :--- | :--- | :--- |
| **Root Directory** | `.` (Leave empty / root) | The root `vercel.json` and `api/` directory route all static files and serverless endpoints. |
| **Framework Preset** | `Other` | Standard Node.js / Express + Static frontend (no Vite/Next.js build step needed). |
| **Build Command** | *Leave empty* | Pure Vanilla HTML5/CSS/JS frontend requires no build bundling. |
| **Output Directory** | *Leave empty* | Vercel serves static files directly based on `vercel.json` rewrites. |
| **Install Command** | `npm install` | Installs root Express dependencies for `/api/index.js`. |

> [!TIP]
> If your Vercel project previously had **Root Directory** set to `frontend`, you can either leave it as `frontend` or set it to `.`.
> Because `frontend/index.html` exists at the root of `frontend/`, and `vercel.json` handles rewrites at the root, both configurations are fully supported!

---

## 🔑 Environment Variables

Make sure the following environment variables are set in **Vercel** (`Settings` -> `Environment Variables`):

| Variable | Description |
| :--- | :--- |
| `NODE_ENV` | Set to `production` |
| `JWT_SECRET` | Strong cryptographic secret for admin session tokens |
| `ADMIN_USERNAME` | Administrator login username |
| `ADMIN_PASSWORD` | Administrator login password (or bcrypt hash) |
| `MONGODB_URI` | MongoDB Atlas connection string (for cloud persistence across serverless invocations) |
| `EMAIL_USER` | SMTP email address for team confirmation and OTP emails |
| `EMAIL_PASS` | SMTP email app password |

---

## 🧪 Deployment Verification Checklist

After deploying to Vercel:
1. Visit `https://<your-project>.vercel.app/` — verify the Clean Swiss Light design with the cyber globe renders.
2. Visit `https://<your-project>.vercel.app/register` — verify the team registration form loads and accepts inputs.
3. Visit `https://<your-project>.vercel.app/about` — verify the about page loads.
4. Visit `https://<your-project>.vercel.app/challenges` — verify challenge tracks are displayed.
5. Visit `https://<your-project>.vercel.app/rules` — verify the rulebook renders.
