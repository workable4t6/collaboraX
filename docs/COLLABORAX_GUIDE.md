# CollaboraX — Project Guide

CollaboraX is a **team task management and collaboration web app**. Users can sign up, manage tasks in multiple views, chat privately with teammates, track deadlines on a calendar, view analytics, and get AI-powered task suggestions.

This document explains **what each part of the code does** and **what each screen in the app does**, so anyone receiving the project can understand and demo it quickly.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Tailwind CSS v4, Framer Motion |
| Routing | React Router v7 |
| Icons | Lucide React |
| Charts | Chart.js (Analytics page) |
| Task graph | D3.js |
| Backend | Node.js + Express (`server.ts`) |
| Database | MongoDB + Mongoose |
| Authentication | JWT stored in httpOnly cookies + bcrypt password hashing |
| OAuth | Google Sign-In (optional) |
| AI | Google Gemini API (optional) |
| Validation | Zod |

---

## How to Run

```bash
npm install
cp .env.example .env   # then fill in MONGODB_URI and JWT_SECRET
npm run dev
```

Open **http://localhost:3000**

Minimum required in `.env`:
- `MONGODB_URI` — MongoDB connection string


Optional:
- `GOOGLE_CLIENT_ID` — enables Google login
- `GEMINI_API_KEY` — enables AI task analysis

---

## High-Level Architecture

```mermaid
flowchart LR
  Browser[React App in Browser]
  Express[Express Server server.ts]
  MongoDB[(MongoDB)]
  Gemini[Google Gemini API]

  Browser -->|fetch /api/* with cookies| Express
  Express --> MongoDB
  Express --> Gemini
  Express -->|serves built files in production| Browser
```

**How a request works:**
1. The React app calls REST APIs like `/api/tasks` with `credentials: 'include'` so the auth cookie is sent.
2. `server.ts` checks the JWT cookie, runs business logic, reads/writes MongoDB.
3. JSON is returned to the frontend, which updates the UI.

**Entry points:**
- `src/main.tsx` — mounts React, loads global CSS and theme
- `src/App.tsx` — routes, login state, protected pages
- `server.ts` — API routes, database models, file uploads, AI, background jobs

---

## Folder Structure

```
CollaboraX-final/
├── server.ts              # Main backend: API, auth, DB, AI, cron jobs
├── server/
│   ├── schemas.ts         # Zod validation for signup & task creation
│   └── pureLogic.ts       # Reusable server logic (file checks, chat rules, AI fallback)
├── src/
│   ├── App.tsx            # App shell: routes + auth guard
│   ├── main.tsx           # React bootstrap
│   ├── index.css          # Tailwind + global styles
│   ├── types/index.ts     # Shared TypeScript types (User, Task, filters, etc.)
│   ├── context/
│   │   └── ToastContext.tsx   # Toast notifications across the app
│   ├── hooks/
│   │   └── useTaskFilters.ts  # Hook wrapping filter/sort logic for Tasks page
│   ├── lib/
│   │   ├── applyTaskFilters.ts # Pure filter + sort logic for tasks
│   │   ├── taskUtils.ts        # Priority colors, assignee name helpers
│   │   ├── fileUpload.ts       # Client-side file validation for uploads
│   │   ├── theme.ts            # Accent color & display mode (localStorage)
│   │   └── utils.ts            # Small shared helpers (e.g. className merge)
│   ├── pages/             # One file per main screen (see below)
│   └── components/        # Reusable UI pieces (see below)
├── tests/                 # Vitest unit tests (white-box logic tests)
├── public/                # Static assets (favicon)
├── .env.example           # Environment variable template
├── vite.config.ts         # Vite build config
├── vitest.config.ts       # Test runner config
└── package.json           # Scripts: dev, build, start, test
```

---

## Backend — `server.ts`

This single file is the **heart of the backend**. It:

- Connects to MongoDB
- Defines Mongoose models (User, Task, Comment, TaskFile, ChatMessage, Notification)
- Registers all `/api/*` routes
- Serves the React app (Vite in dev, static `dist/` in production)
- Runs a **background job every 60 seconds** for task reminders and overdue alerts

### Database Models (what is stored)

| Model | Purpose |
|-------|---------|
| **User** | Name, email, password hash, role (admin/manager/user), avatar, plan, notification prefs, integrations |
| **Task** | Title, description, priority, due date, assignee, board column, dependencies, attachments, member submissions, admin ratings |
| **Comment** | Comments on a task |
| **TaskFile** | Extra files uploaded inside task collaboration |
| **ChatMessage** | Private 1-to-1 messages (text or file) between two users |
| **Notification** | In-app alerts (assignments, reminders, chat, overdue) |

### API Routes (grouped by feature)

| Group | Endpoints | What they do |
|-------|-----------|--------------|
| **Auth** | `POST /api/auth/signup`, `login`, `google`, `forgot-password`, `logout` · `GET /api/auth/me` | Register, login, Google OAuth, session check |
| **Tasks** | `GET/POST /api/tasks` · `PATCH/DELETE /api/tasks/:id` · bulk update/delete | CRUD tasks, assign, set dependencies |
| **Task files** | attachment download, submit work, rate submission, comments, extra files | Admin assigns files; members submit work; admin rates quality |
| **Chat** | conversations, messages, mark-read, delete-for-me/everyone, file upload | Private messaging between team members |
| **Notifications** | list, mark read, delete | Bell icon dropdown in header |
| **Team** | list, invite, change role, remove member | Admin manages workspace members |
| **User settings** | profile, password, notifications, integrations | Settings page APIs |
| **Dashboard** | `GET /api/dashboard/stats` | Stats cards + recent activity |
| **AI** | `GET /api/ai/track` · `POST /api/ai/analyze` | Task progress snapshot + Gemini analysis |

### Supporting server files

| File | Role |
|------|------|
| `server/schemas.ts` | Validates signup (name, email, password) and task creation input with Zod |
| `server/pureLogic.ts` | File type/size checks, chat participant rules, notification prefs, local AI fallback when Gemini is unavailable |

---

## Frontend — Routing (`src/App.tsx`)

| URL | Page | Login required? |
|-----|------|-----------------|
| `/` | Landing page (marketing) | No |
| `/login`, `/signup` | Authentication | No (redirects if already logged in) |
| `/about`, `/privacy`, `/terms` | Static info pages | No |
| `/trial`, `/checkout` | Plan trial & checkout flow | No |
| `/dashboard` | Main home after login | Yes |
| `/tasks` | Task management | Yes |
| `/team` | Team members | Yes |
| `/chat` | Private messages | Yes |
| `/calendar` | Due dates calendar | Yes |
| `/analytics` | Charts & insights | Yes |
| `/settings` | Profile & preferences | Yes |

Protected routes use an `auth()` wrapper: if no user session, redirect to `/login`.

---

## Pages — What Each Screen Does

### Landing Page (`src/pages/LandingPage.tsx`)

Public homepage built from sections:

| Component | File | UI purpose |
|-----------|------|------------|
| Navbar | `components/Landing/Navbar.tsx` | Top navigation, login/signup links |
| Hero | `components/Landing/Hero.tsx` | Main headline and call-to-action |
| Features | `components/Landing/Features.tsx` | Feature highlights grid |
| Workflow | `components/Landing/Workflow.tsx` | “How it works” steps |
| Pricing | `components/Landing/Pricing.tsx` | Free / Pro / Business plans |
| Testimonials | `components/Landing/Testimonials.tsx` | User quotes |
| Footer | `components/Landing/Footer.tsx` | Links and copyright |

**Demo tip:** Start here to show the product story, then log in to show the app.

---

### Auth (`src/pages/AuthPage.tsx` + `components/Auth/AuthForm.tsx`)

- **Login** — email + password
- **Signup** — name, email, password (min 8 characters)
- **Forgot password** — sends reset flow message
- **Google login** — if `GOOGLE_CLIENT_ID` is configured

After success, user is redirected to `/dashboard`.

---

### Dashboard (`src/pages/Dashboard.tsx`)

The **home screen** after login.

**UI elements:**
- Personalized greeting (“Good morning, …”)
- **Stat cards:** Total tasks, Completed, Overdue, Team members
- **Progress bar:** % of tasks completed
- **Overdue alert** (if any) with link to Tasks
- **Quick Access** links to Tasks, Team, Chat, Calendar, Settings
- **Recent Activity** feed from notifications
- **Onboarding checklist** (`components/Onboarding.tsx`) — guides new users through profile, first task, and inviting team

**Data source:** `GET /api/dashboard/stats`

---

### Tasks (`src/pages/Tasks.tsx`) — Core feature

The largest page. Handles full task lifecycle.

**View modes** (switch via `TaskViewSwitcher`):

| Mode | Component | What user sees |
|------|-----------|----------------|
| List | Built into Tasks.tsx | Sortable/filterable task rows |
| Board | `TaskBoard.tsx` | Kanban: To Do → In Progress → Review → Done |
| Graph | `TaskGraph.tsx` | D3 force graph showing task dependencies |
| Timeline | `TaskTimeline.tsx` | Tasks on a horizontal timeline by due date |

**Task actions:**
- Create / edit / delete tasks
- Set priority (low, medium, high), due date, reminder
- Assign to a team member
- Add task dependencies (blocked-by relationships)
- Attach a file when creating (admin workflow)
- Bulk select → complete or delete multiple tasks
- Open **task detail modal** (`TaskDetailModal.tsx`) for full info
- Open **collaboration panel** (`TaskCollaboration.tsx`) for comments + file sharing on a task

**Filters & search** (via `useTaskFilters` + `applyTaskFilters.ts`):
- Search by title/description
- Filter: all / active / completed
- Priority filter, date filter (due today, this week, etc.)
- Sort by due date, priority, status, created date

**AI Assistant** (`components/AIAssistant.tsx`):
- Floating panel on Tasks page
- Shows task progress, overdue items, reminders
- Calls `POST /api/ai/analyze` for Gemini-powered priority suggestions
- One-click apply suggested priority changes

---

### Team (`src/pages/Team.tsx`)

Manage workspace members.

**UI features:**
- Search members by name/email
- Role badges: Admin, Manager, Member
- **Invite modal** (admin): create account with name, email, password, role
- Change member role or remove member (admin only)
- Bulk delete selected members (admin)

**Roles:**
- **Admin** — full control: invite, remove, assign tasks, rate submissions
- **Manager** — elevated member (team management helpers)
- **User / Member** — works on assigned tasks, submits work, chats

**Note:** First registered user is `user` by default. Promote to `admin` in MongoDB to unlock admin features (see “First Admin Setup” below).

---

### Chat (`src/pages/Chat.tsx`)

**Private 1-to-1 messaging** between team members (not group chat).

**UI features:**
- Conversation list with unread counts
- Real-time-style polling (messages refresh on interval)
- Text messages with read receipts (✓ sent, ✓✓ read)
- File attachments (images preview inline, other files downloadable)
- Delete for me / delete for everyone
- Search conversations
- Opens from notification bell when message arrives

---

### Calendar (`src/pages/Calendar.tsx`)

Visualize tasks by **due date**.

**UI features:**
- **Month view** — grid calendar with colored dots per priority
- **Upcoming view** — list of next due tasks
- Click a day → side panel shows tasks due that day
- Overdue tasks highlighted
- Navigate previous/next month

---

### Analytics (`src/pages/Analytics.tsx`)

Data visualization dashboard.

**UI features:**
- Productivity score card
- **Doughnut chart** — completed vs pending vs overdue
- **Bar chart** — tasks by priority (high/medium/low)
- **Weekly bar chart** — tasks created per day (last 7 days)
- Team size and completion stats
- Insight cards with recommendations

Uses Chart.js loaded from CDN when the page opens.

---

### Settings (`src/pages/Settings.tsx`)

User account and app preferences.

| Tab | What user can do |
|-----|------------------|
| **Profile** | Change name, email, upload avatar photo |
| **Password** | Change password (current + new) |
| **Notifications** | Toggle: reminders, assignments, chat, team updates, digest, overdue |
| **Appearance** | Accent color theme, comfortable/compact display mode |
| **Integrations** | Slack webhook, GitHub username, Google Drive folder (optional hooks) |

Theme choices are saved in `localStorage` via `lib/theme.ts`.

---

### Trial & Checkout (`TrialPage.tsx`, `CheckoutPage.tsx`)

Marketing funnel for paid plans:
- Trial signup with plan query params
- Checkout UI for Pro/Business tiers
- Signup can receive `?plan=pro&trial=true` from pricing links

---

### Static Pages (`StaticPages.tsx`)

- About
- Privacy Policy
- Terms of Service

---

## Shared Components

| File | Purpose |
|------|---------|
| `DashboardLayout.tsx` | Sidebar navigation, header search, notification bell, mobile menu, logout |
| `UserAvatar.tsx` | Profile picture or initials avatar |
| `AIAssistant.tsx` | AI panel on Tasks page |
| `TaskBoard.tsx` | Kanban columns |
| `TaskGraph.tsx` | D3 dependency graph |
| `TaskTimeline.tsx` | Timeline view |
| `TaskCollaboration.tsx` | Comments + files on a single task |
| `TaskDetailModal.tsx` | Full task details popup |
| `TaskViewSwitcher.tsx` | Buttons to switch list/board/graph/timeline |
| `TaskDateFields.tsx` | Due date + reminder inputs in forms |
| `Onboarding.tsx` | Getting-started checklist on Dashboard |
| `ToastContext.tsx` | Success/error toast messages |

---

## Shared Libraries & Hooks

| File | Purpose |
|------|---------|
| `types/index.ts` | TypeScript interfaces: `User`, `Task`, `BoardStatus`, filter types |
| `lib/applyTaskFilters.ts` | Pure function: filter + sort task arrays |
| `hooks/useTaskFilters.ts` | React hook that memoizes filtered tasks |
| `lib/taskUtils.ts` | Priority badge colors, resolve assignee display name |
| `lib/fileUpload.ts` | Allowed file types and size validation (5 MB max) |
| `lib/theme.ts` | Apply and persist UI theme from localStorage |

---

## User Roles & Permissions (Summary)

| Action | Admin | Manager | Member |
|--------|-------|---------|--------|
| Create tasks & assign others | ✅ | ✅ | Limited |
| Invite/remove team members | ✅ | ❌ | ❌ |
| Rate member submissions | ✅ | ❌ | ❌ |
| Submit work on assigned tasks | ✅ | ✅ | ✅ |
| Private chat | ✅ | ✅ | ✅ |
| Change own profile/settings | ✅ | ✅ | ✅ |

Team visibility is scoped: admins see members they created; members see their admin and peers in the same workspace.

---

## Important Data Flows

### 1. Login flow

```
AuthForm → POST /api/auth/login → server verifies password → JWT cookie set → App.tsx loads user via GET /api/auth/me → redirect /dashboard
```

### 2. Create task flow

```
Tasks page form → POST /api/tasks (JSON + optional base64 attachment) → Task saved in MongoDB → list refreshes → notification sent to assignee
```

### 3. Chat message flow

```
Chat page → POST /api/chat/messages → saved with two participant IDs → recipient sees unread count → GET /api/chat/messages?peerId=... loads thread
```

### 4. AI analysis flow

```
AIAssistant → POST /api/ai/analyze { tasks } → server builds tracking snapshot → Gemini analyzes priorities → suggestions returned → user can apply priority change via PATCH /api/tasks/:id
```

---

## Background Jobs

Inside `server.ts`, a timer runs every **60 seconds**:

1. **Reminders** — tasks with `reminderAt` in the past get a notification (once)
2. **Overdue alerts** — incomplete tasks past `dueDate` trigger overdue notification (once)

Notifications appear in the **bell icon** dropdown in `DashboardLayout`.

---

## Tests (`tests/`)

Vitest tests for core logic (no browser needed):

| Test file | What it covers |
|-----------|----------------|
| `applyTaskFilters.whitebox.test.ts` | Task filtering and sorting |
| `authSchemas.whitebox.test.ts` | Signup validation rules |
| `fileUpload.whitebox.test.ts` | File upload validation |
| `serverPureLogic.whitebox.test.ts` | Server pure logic helpers |
| `taskUtils.whitebox.test.ts` | Task utility functions |

Run: `npm test`

---

## First Admin Setup

After your first signup, the account role is `"user"`. To demo admin features (invite team, rate submissions):

1. Open MongoDB (Atlas or local)
2. Go to the `users` collection
3. Find your user document
4. Change `"role"` from `"user"` to `"admin"`
5. Refresh the app

---

## Demo Walkthrough (Suggested Order)

Use this order when presenting the app live:

1. **Landing page** — show Hero, Features, Pricing
2. **Sign up / Log in** — create account or use test credentials
3. **Dashboard** — stats, progress bar, onboarding, quick links
4. **Tasks** — create a task, switch views (List → Board → Graph → Timeline)
5. **AI Assistant** — open panel, run analysis, apply a suggestion
6. **Team** — show members, invite someone (as admin)
7. **Task collaboration** — open comments/files on a task
8. **Calendar** — click dates with due tasks
9. **Chat** — send a private message to a teammate
10. **Analytics** — show charts and productivity score
11. **Settings** — profile, notifications, theme
12. **Notifications** — bell icon, reminder/overdue alerts

---

## Quick Reference — “Which file do I open for…?”

| I want to understand… | Open this file |
|-------------------------|----------------|
| All API routes | `server.ts` |
| Page routing | `src/App.tsx` |
| Task list/board/graph UI | `src/pages/Tasks.tsx` |
| Kanban board | `src/components/TaskBoard.tsx` |
| Dependency graph | `src/components/TaskGraph.tsx` |
| AI feature | `src/components/AIAssistant.tsx` + AI routes in `server.ts` |
| Login/signup UI | `src/components/Auth/AuthForm.tsx` |
| Sidebar & notifications | `src/components/DashboardLayout.tsx` |
| Chat messaging | `src/pages/Chat.tsx` |
| Team invite/remove | `src/pages/Team.tsx` |
| Data types | `src/types/index.ts` |
| Task search/filter logic | `src/lib/applyTaskFilters.ts` |
| Input validation (server) | `server/schemas.ts` |

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Express + Vite) on port 3000 |
| `npm run build` | Build frontend to `dist/` |
| `npm start` | Production server (requires `npm run build` first) |
| `npm test` | Run unit tests |
| `npm run lint` | TypeScript type check |

---

*This guide describes the CollaboraX codebase and application behavior. For environment setup details, see `.env.example` and the root `README.md`.*
