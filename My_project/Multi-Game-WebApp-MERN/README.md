# ENDGAME - Full-Stack MERN Gaming & Publishing Platform

> **Live Web App:** [https://endgame-web-production.up.railway.app](https://endgame-web-production.up.railway.app)  
> **Video Walkthrough:** [Watch on YouTube](https://www.youtube.com/watch?v=x1YNjpxUjss)  
> **Android App (APK):** [GitHub Releases](https://github.com/dhvanits20/UDP-Project/releases/latest)

A comprehensive, production-grade gaming portal, Android WebView app, and publishing platform built with MongoDB, Express 5, React 19, Node.js, and Kotlin.

---

## 🎮 Features & Highlights

- **Universal Multi-Format In-Browser Runner**:
  - **HTML5 Web Games**: Canvas, JavaScript, WebGL, Phaser, and Three.js engines.
  - **Java Desktop / Applets**: In-browser execution of `.jar` games via CheerpJ 4.2 WebAssembly.
  - **Python Games**: In-browser execution of `.py` games via Pyodide WebAssembly runtime.
  - **3D Model & Interactive Showcases**: Renders `.obj` + `.mtl` assets using Three.js with orbit controls, lighting, and wireframe options.
  - **Anti-Tamper Asset Protection**: Direct access and downloads of raw game archives (`.zip`, `.rar`, `.7z`, `.exe`) under `/uploads` are blocked with `403 Forbidden`. Games run solely within the client player sandbox.

- **Developer Studio & Real-time Notifications**:
  - Game submission portal supporting multi-format archives, descriptions, and thumbnails.
  - Instant notification feed with live 4-second polling:
    - Real-time approval alerts.
    - Rejection alerts with admin feedback.
    - Deletion alerts with admin justification.

- **Admin Super Control Center**:
  - Live telemetry dashboard tracking users, developers, games, and submissions.
  - **"🎮 Play & Review" Interactive Sandbox**: Admins can run and play submitted games directly within an interactive modal before approving or rejecting.
  - One-click deletion with reason prompt that notifies the game author immediately.
  - Automated PDF report generation with `jsPDF` and AutoTable.

- **Cross-Device Password Recovery**:
  - Automated password reset with secure 1-hour expiration tokens sent via SMTP email.
  - Discovers local area network (LAN) IPv4 address dynamically to supply both desktop `localhost` and mobile-friendly LAN URLs.

- **Security & RBAC**:
  - Granular role protection (User, Developer, Admin).
  - JWT authentication and Bcrypt password hashing.
  - Rate limiting on sensitive endpoints (auth, contact, chat).
  - Authenticated-only contact inquiry submission.

- **AI Game Recommender Chatbot**:
  - ENDGAME AI assistant powered by Google Gemini with smart local offline fallback.

- **Instant Dev Environment**:
  - Automatic In-Memory MongoDB fallback when no local MongoDB server is detected.
  - Pre-seeded categories, accounts, and sample games on first launch.

---

## 🔑 Default Credentials

| Role | Email | Password | Dashboard URL |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@endgame.com` | `password123` | `/admin/dashboard` |
| **Developer** | `developer@endgame.com` | `password123` | `/developer/dashboard` |
| **Player** | Register new or login | (your password) | `/user/dashboard` |

---

## 🚀 Running the Project

### 1. Backend Server
```bash
cd backend
npm install
node server.js
```
The backend API starts at `http://localhost:5000`.

### 2. Frontend Client
```bash
cd frontend
npm install
npm run dev
```
The React frontend starts at `http://localhost:5173`.

---

## 📁 Directory Structure

```
Multi-Game-WebApp-MERN/
├── backend/
│   ├── config/db.js              # Database connection & memory fallback
│   ├── controllers/              # Request handlers (admin, auth, dev, game, user, chat)
│   ├── middleware/               # Auth, role guards, and rate limiters
│   ├── models/                   # Schemas (User, Game, Submission, Notification, Score)
│   ├── routes/                   # Express routes
│   ├── utils/                    # Game extractor, email dispatcher, seeder
│   └── server.js                 # Server entry point
│
└── frontend/
    ├── src/
    │   ├── components/           # UI components (Header, Footer, Layout, ChatBot)
    │   ├── pages/
    │   │   ├── auth/             # Login, Register, ForgotPassword, ResetPassword
    │   │   ├── dashboards/       # Admin, Developer, and Player portals
    │   │   └── games/            # Chess, Tic-Tac-Toe, and Universal Player
    │   ├── utils/                # API helpers & formatters
    │   └── App.jsx               # Application routing
    └── package.json
```
