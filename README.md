# 🎮 ENDGAME - Universal Multi-Game Web Platform & Android App (MERN + Kotlin)

> **Live Web App:** [https://endgame-web-production.up.railway.app](https://endgame-web-production.up.railway.app)  
> **Demo Explainer Video:** [Watch on YouTube](https://www.youtube.com/watch?v=x1YNjpxUjss)  
> **Android App (APK):** [Download Latest Release (`ENDGAME-app-debug.apk`)](https://github.com/dhvanits20/UDP-Project/releases/latest)

<p align="center">
  <img src="./endgame_showcase_banner.jpg" alt="ENDGAME Multi-Game Platform Banner" width="100%" />
</p>

Welcome to **ENDGAME**, a full-featured, modern multi-game web & mobile gaming distribution platform built on the **MERN** stack (MongoDB, Express 5, React 19, Node.js) with a **Kotlin Android WebView companion app** (`ENDGAME-Android`).

ENDGAME empowers players to play a diverse library of games directly in their browser or Android phone without downloads, allows game developers to upload, publish, and track their games, and provides administrators with a robust control center featuring live telemetry, interactive sandbox preview, and automated PDF report generation.

---

## 🌟 Key Highlights & Features

### 1. 🕹️ Universal In-Browser Game Runner
- **Multi-Format In-Browser Execution**:
  - **HTML5 / Web Games**: Native support for HTML/JS/Canvas/Phaser/Three.js games.
  - **Java Desktop / Applet Games**: Runs `.jar` files in-browser via CheerpJ 4.2 WebAssembly.
  - **Python Games**: Runs `.py` scripts directly in the browser via the Pyodide WebAssembly runtime.
  - **3D Model & Interactive Showcases**: Renders `.obj` and `.mtl` assets via Three.js with full orbit controls, dynamic lighting, wireframe toggles, and auto-rotation.
- **Strict Anti-Tamper & Asset Protection**:
  - Direct downloads of raw archives (`.zip`, `.rar`, `.7z`, `.exe`) from `/uploads` are blocked with `403 Forbidden`.
  - All games run strictly inside an isolated in-browser player sandbox, preventing unauthorized redistribution of developer intellectual property.
- **Built-in Classics**:
  - **Full Chess Engine**: Powered by `chess.js` with AI opponent difficulty, move history, and responsive board.
  - **Tic-Tac-Toe**: Classic 3x3 strategy with local 2-Player and single-player AI modes.

### 2. 📬 Real-time Developer Notification System
- **Instant Event Notifications**: Developers receive live notifications when:
  - An uploaded game submission is **Approved** by an administrator.
  - An uploaded game is **Rejected** (with the administrator's specific feedback/reason).
  - An active game is **Deleted** or removed from the catalog by an administrator (with deletion justification).
- **Live Notification Feed**: Developer dashboard features real-time polling with color-coded severity badges and one-click dismissals.

### 3. 🔍 Super Admin "Play & Review" Sandbox
- **Interactive Review Modal**: Admins reviewing community game submissions can click **"🎮 Play & Review"** to run the submission directly in a safe sandbox iframe inside the dashboard.
- Admins can test gameplay, inspect assets, verify performance, and approve or reject with instant feedback.
- **Catalog Moderation**: Instant game visibility toggling, deletion with mandatory reason prompts, and category distributions.
- **PDF Report Generation**: Instant one-click export of system analytics, user growth, and submission summaries via `jsPDF` and AutoTable.

### 4. 🔐 Security, Authentication & Password Recovery
- **Dual-Device Password Reset**:
  - Secure time-limited tokens (1 hour) dispatched via SMTP email.
  - Intelligent local area network (LAN) IPv4 discovery (`os.networkInterfaces()`) generates dual reset links (Direct Desktop `localhost` link + Network IP link for mobile phones/tablets on the same Wi-Fi).
- **Role-Based Access Control (RBAC)**:
  - Granular permissions for **Player**, **Developer**, and **Admin** roles.
  - Protected API routes verified with JSON Web Tokens (JWT) and Bcrypt password encryption.
- **Authenticated Contact Us**:
  - Contact submissions require user authentication to eliminate spam, backed by rate limiting.

### 5. 🤖 AI Game Recommender & Chatbot (ENDGAME AI)
- Floating interactive AI assistant powered by Google Gemini (with smart offline heuristic fallback).
- Provides personalized game recommendations based on mood, genre, difficulty, and gameplay mechanics.

### 6. 🏆 Gamification & Leaderboards
- Player coin rewards, high-score leaderboards, and tiered achievements (Novice, Champion, Grandmaster).

### 7. 📱 Unified Android Companion App & Cloud Hosting
- **Single-UI Android Shell (`My_project/ENDGAME-Android`)**: Built in Kotlin + Jetpack Compose wrapping a tuned fullscreen WebView (`EndgameSingleWebShell`) pointing live at Railway (`https://endgame-web-production.up.railway.app`), so newly approved web games and UI updates appear automatically on mobile without rebuilding the APK.
- **Responsive Mobile Web UX**: Mobile navigation drawer, stacked leaderboard cards, compact filter pills, and touch-friendly boards.
- **Production Cloud Deployment**: Containerized multi-stage Docker build deployed on Railway with persistent MongoDB and `/app/backend/uploads` volumes, Gmail SMTP alerts, and Google Gemini AI integration.

---

## 👥 Default Demo Credentials

When running with the built-in database seeder (including the automatic In-Memory MongoDB fallback), the following accounts are pre-configured:

| Role | Email | Password | Dashboard URL |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@endgame.com` | `password123` | `/admin/dashboard` |
| **Developer** | `developer@endgame.com` | `password123` | `/developer/dashboard` |
| **Player** | Register new or login | (your password) | `/user/dashboard` |

---

## 🏗️ Project Architecture

```
UDP-Project/
├── Dockerfile                            # Production multi-stage Docker image (React + Node)
├── railway.json / .railwayignore         # Railway deployment configuration
├── Documentation.docx / .pdf             # Project specification documents
├── ENDGAME_Project_Explainer.mp4         # Project walkthrough & showcase video
├── endgame_showcase_banner.jpg           # Showcase banner artwork
├── postman/                              # Postman API test collection
├── run_project.bat                       # One-click startup script for both servers
└── My_project/
    ├── ENDGAME-Android/                  # Kotlin Android companion application
    └── Multi-Game-WebApp-MERN/
        ├── backend/                      # Node.js + Express REST API
        │   ├── config/                   # MongoDB connection & memory fallback
        │   ├── controllers/              # Request handlers (admin, auth, dev, game, user, chat)
        │   ├── middleware/               # Auth guards, role guards, and rate limiters
        │   ├── models/                   # Mongoose models (User, Game, Submission, Notification, etc.)
        │   ├── routes/                   # Express API endpoints
        │   ├── utils/                    # Game extractor, email dispatcher, seeder
        │   └── server.js                 # Server entry point
        │
        └── frontend/                     # Modern React 19 (Vite) Application
            ├── src/
            │   ├── components/           # Navbar, Header, Footer, ChatBot, Newsletter
            │   ├── pages/                # Home, Games, Reviews, Contact, News, Leaderboard
            │   │   ├── auth/             # Login, Register, ForgotPassword, ResetPassword
            │   │   ├── dashboards/       # Admin, Developer, Player dashboards
            │   │   └── games/            # Chess, Tic-Tac-Toe, Universal Game Player
            │   ├── utils/                # API helpers & formatters
            │   └── App.jsx               # Router & application setup
            └── package.json
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18.x or v20+ recommended)
- **npm** (v9+ or v10+)
- **MongoDB** (Local MongoDB instance or MongoDB Atlas; *an In-Memory MongoDB automatically starts as a fallback if no local Mongo instance is detected*).

---

### Option A: One-Click Startup (Windows)

Simply double-click or run from PowerShell:
```bat
.\run_project.bat
```
This automatically launches the MongoDB service, starts the Express backend on port `5000`, and starts the Vite frontend on port `5173`.

---

### Option B: Manual Setup

#### 1. Backend Setup

```bash
cd "My_project/Multi-Game-WebApp-MERN/backend"

# Install dependencies
npm install

# (Optional) Configure environment variables
copy .env.example .env

# Start backend server
node server.js
```
> The backend runs on `http://localhost:5000`.

#### Environment Configuration (`backend/.env`)
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/multi_game_db
JWT_SECRET=supersecretjwtkey_endgame_2026

# Email Dispatcher for Password Reset & Notifications (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password

# Gemini AI (Optional - uses offline fallback if omitted)
GEMINI_API_KEY=
CLIENT_URL=http://localhost:5173
```

#### 2. Frontend Setup

In a new terminal window:
```bash
cd "My_project/Multi-Game-WebApp-MERN/frontend"

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
> The frontend runs on `http://localhost:5173` (also accessible across LAN via local IP).

---

## 📡 REST API Endpoints

| Category | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Register player or developer account |
| **Auth** | `POST` | `/api/auth/login` | Public | Authenticate user & retrieve JWT token |
| **Auth** | `POST` | `/api/auth/forgot-password` | Public | Generate token and dispatch reset email |
| **Auth** | `POST` | `/api/auth/reset-password` | Public | Validate token and set new password |
| **Games** | `GET` | `/api/games` | Public | List all active catalog games |
| **Games** | `GET` | `/api/games/:id` | Public | Get game metadata & secure run URL |
| **Games** | `POST` | `/api/games/:id/rate` | User | Submit rating and feedback |
| **Developer**| `GET` | `/api/developer/dashboard` | Developer | View submissions, metrics & live notifications |
| **Developer**| `POST` | `/api/developer/submit` | Developer | Upload and submit new game archive |
| **Developer**| `PATCH`| `/api/developer/notifications/:id/read` | Developer | Mark notification as read |
| **Admin** | `GET` | `/api/admin/dashboard` | Admin | High-level system statistics & metrics |
| **Admin** | `GET` | `/api/admin/submissions` | Admin | List pending developer game submissions |
| **Admin** | `POST`| `/api/admin/submissions/:id/prepare` | Admin | Generate sandbox preview for interactive testing |
| **Admin** | `POST`| `/api/admin/submissions/:id/approve` | Admin | Approve game submission & notify developer |
| **Admin** | `POST`| `/api/admin/submissions/:id/reject` | Admin | Reject submission with feedback & notify developer |
| **Admin** | `DELETE`| `/api/admin/games/:id` | Admin | Delete game with reason & notify developer |
| **Admin** | `GET` | `/api/admin/reviews` | Admin | View user reviews |
| **Admin** | `DELETE`| `/api/admin/reviews/:id` | Admin | Moderate/delete inappropriate review |
| **Chat** | `POST` | `/api/chat` | Public | Query AI Game Recommender Chatbot |
| **Contact** | `POST` | `/api/contact` | User | Send verified contact message |

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite, React Router 7, Axios, jsPDF, AutoTable, Chess.js, Three.js, Pyodide, CheerpJ.
- **Backend**: Node.js, Express 5, Mongoose 9, Multer, Adm-Zip, Nodemailer, JSON Web Tokens (JWT), Bcrypt.js, CORS.
- **Database**: MongoDB / MongoMemoryServer (automatic development fallback).

---

## 📄 License
This project is developed as part of the UDP Capstone Project. All rights reserved.
