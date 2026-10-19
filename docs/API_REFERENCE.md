# 🔌 XPLOITX 2027 — Backend API Reference

This document catalogs the primary API endpoints provided by [`backend/server.js`](file:///o:/Xploitx%202027/backend/server.js) and served via Vercel Serverless Function [`api/index.js`](file:///o:/Xploitx%202027/api/index.js).

---

## 👥 Public & Registration Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/send-otp` | Sends email verification OTP to team leader |
| `POST` | `/api/auth/verify-otp` | Verifies submitted OTP against session |
| `GET` | `/api/auth/check-email` | Validates if a leader/member email is already registered |
| `POST` | `/api/register` | Registers a new team with member details & uploaded payment/ID proofs |
| `GET` | `/api/qr` | Generates a dynamic QR code for team check-in and attendance |

---

## 🔐 Admin & Attendance Endpoints

*Requires `Authorization: Bearer <token>` or valid Admin session cookie.*

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Authenticates administrator credentials and returns JWT token |
| `GET` | `/api/admin/data` | Fetches all registered teams, payments, and member statistics |
| `GET` | `/api/team/:id` | Returns detailed registration dossier for a specific team |
| `POST` | `/api/admin/verify-payment` | Marks team payment as verified or rejected |
| `GET` | `/api/admin/od_letter/:teamId` | Generates official on-duty (OD) verification PDF |
| `GET` | `/api/admin/activity-log` | Returns real-time administrative security audit log |
| `GET` | `/api/attendance/scan_info/:teamId` | Reads attendance status for a team QR scan |
| `POST` | `/api/attendance/mark` | Marks team members as present or absent |
| `GET` | `/api/attendance/all` | Retrieves attendance roster for all teams |

---

## 🛡️ Security Core Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/core/system.js` | Dynamically served client runtime script with Cache-Control headers |
| `GET` | `/api/core/registration.js` | Dynamically served registration engine script |
| `GET` | `/uploads/:filename` | Protected access to uploaded ID cards (admin clearance required) |
