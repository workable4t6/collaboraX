# CollaboraX — Production Ready v3

A modern, collaborative project and task management platform.
**Final Year Project — University of Lahore**

## Students
- Kashif Hassan (70136199) — 70136199@student.uol.edu.pk
- Nosheen Anayat (70135992) — 70135992@student.uol.edu.pk

**Supervisor:** Sir Abdul Ghaffar

---

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS v4, Framer Motion |
| Routing | React Router v7 |
| Icons | Lucide React |
| Charts | Chart.js (loaded via CDN in Analytics) |
| Graph View | D3.js |
| Backend | Node.js, Express |
| Database | MongoDB + Mongoose |
| Auth | JWT (httpOnly cookies) + bcryptjs |
| OAuth | Google Auth Library |
| AI | Google Gemini 2.0 Flash (@google/genai) |
| Validation | Zod |

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Fill in at minimum:
- `MONGODB_URI` — from MongoDB Atlas (free tier)
- `JWT_SECRET` — any long random string

Optional:
- `GOOGLE_CLIENT_ID` — enables Google OAuth login
- `GEMINI_API_KEY` — enables AI task suggestions (free at aistudio.google.com)

### 3. Run development server
```bash
npm run dev
```
Open http://localhost:3000

### 4. Build for production (local test)
```bash
npm run build
set NODE_ENV=production
npm start
```
On Linux/macOS: `NODE_ENV=production npm start`

Open http://localhost:3000 (or the port shown in the terminal).

---

## Deploy free (Render + MongoDB Atlas)

### Prerequisites
- Code pushed to GitHub (do **not** commit `.env`)
- MongoDB Atlas cluster with **Network Access** → allow `0.0.0.0/0` for demo
- Copy your Atlas connection string

### Render setup
1. [render.com](https://render.com) → **New Web Service** → connect your repo.
2. **Build command:** `npm install && npm run build`
3. **Start command:** `npm start`
4. **Environment variables:**

| Key | Value |
|-----|--------|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | your Atlas URI |
| `JWT_SECRET` | long random string |
| `APP_URL` | `https://YOUR-SERVICE.onrender.com` |
| `GEMINI_API_KEY` | optional |

5. Deploy and open your Render URL.

**Note:** Free tier sleeps when idle (slow first load). Uploaded files in `uploads/` may be lost on redeploy — OK for FYP demo.

---

## Features
- ✅ Landing page (Hero, Features, How it Works, Pricing, Testimonials, Footer)
- ✅ Auth: Email/password signup + login + forgot password + Google OAuth
- ✅ Dashboard: Live stats, progress bar, activity feed, onboarding checklist
- ✅ Tasks: List, Kanban board, Dependency graph views | Search, filter, sort, bulk actions
- ✅ AI Assistant: Gemini-powered task prioritization (on Tasks page)
- ✅ Team: Member list, roles, invite, role change, remove (admin only)
- ✅ Calendar: Month grid + upcoming view, overdue alerts, day panel
- ✅ Analytics: Charts (bar + doughnut), productivity score, insights
- ✅ Settings: Profile, password change, notification prefs, appearance
- ✅ Notifications: Bell icon, read/delete, 60s reminder job
- ✅ Pricing page: Free/Pro/Business/Enterprise tiers
- ✅ Static pages: Privacy Policy, Terms of Service, About
- ✅ Fully responsive: Mobile hamburger drawer, responsive grids

## First Admin User
After signup, go to MongoDB Atlas → your database → users collection → find your document → change `role` from `"user"` to `"admin"`. Then reload the app.
