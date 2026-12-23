# Briefify AI — Project Clarity Workspace

> **From Simple Ideas to Complete Project Requirements.**

Briefify AI is a full-stack MERN hackathon platform that transforms incomplete, natural-language client messages into structured, **evidence-based**, and editable Project Requirements Documents (PRDs).

**Core Principle:** *Never invent or assume client requirements.*
Every requirement is strictly classified as:
- **Confirmed** — verified against an exact quotation from the original client request or recorded client answer.
- **Unclear** — mentioned in the request but lacking measurable or actionable detail.
- **Missing** — essential project decisions omitted entirely from the original request.

---

## Features

- **Authentication & Private Workspaces**: Register, login, logout, profile settings, JWT authentication, bcrypt password hashing, protected routes, strict per-user project ownership, and an honest Forgot Password demo-limitation page.
- **Create New Brief**: Natural-language client request intake preserving the exact original text untouched, with character counter, sample request loader, validation, and duplicate-submit protection.
- **AI Requirement Analysis (Google Gemini + Honest Fallback)**:
  - Uses `@google/genai` server-side with strict verbatim quotation verification.
  - When `GEMINI_API_KEY` is empty, transparently runs a conservative rule-based fallback analyzer and clearly labels the mode—never pretending Gemini succeeded.
  - Extracts Confirmed, Unclear, and Missing requirements, detects vague words in context (`modern`, `quickly`, `fast`, `ASAP`, `simple`, etc.), separates Deliverables (`Confirmed` / `To Be Confirmed` / `Suggested`), extracts explicit Responsibilities and Constraints.
- **Prioritized Clarification Questions**: High/Medium/Low priority questions generated strictly for Unclear and Missing items—edit, delete, add custom questions, mark answered, copy one or copy all.
- **Interactive Client Clarifications**: Record exact client answers as new evidence without altering the original request. Reclassify Unclear/Missing items to Confirmed *only* when explicitly confirmed by the user.
- **Editable Project Requirements Document (PRD)**: 10+ structured sections, separate non-confirmed Suggestions, custom notes, Sync from Evidence, Copy Brief, Print Brief, and Download PDF.
- **Deliverables Checklist**: Confirmed deliverables checklist linked to source quotes with completion toggles, plus separated `To Be Confirmed` and `Suggested` sections.
- **Revision Tracking**: Automatic version snapshots whenever requirements, answers, deliverables, or briefs change—with a Previous vs. Current diff view and immutable Approved snapshots.
- **Human-Reviewed Final Approval**: Requires explicit acknowledgement of unresolved Unclear/Missing items and pending questions before approving. Approval *never* converts Missing/Unclear items into Confirmed.
- **Branded PDF Export (jsPDF)**: Multi-page A4 PDF with Briefify AI branding, evidence tables, clarification questions, client answers, deliverables, headers, footers, and page numbers.
- **Honest Infrastructure Diagnostics**: Real MongoDB Atlas connection status and Gemini mode surfaced in terminal logs, `/api/health`, login/workspace banners, and Settings.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, React Router DOM 7, Axios, Lucide React |
| **Backend** | Node.js, Express 4, REST APIs, JWT, bcryptjs, express-validator, Helmet, CORS, express-rate-limit |
| **Database** | MongoDB Atlas, Mongoose 8 |
| **AI** | Google Gemini API (`@google/genai`), conservative rule-based fallback |
| **PDF & Docs** | jsPDF, jspdf-autotable, Clipboard API, Print CSS |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest |

---

## Folder Structure

```text
Briefify/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/       # AnalysisView, QuestionsPanel, ClarificationsPanel, BriefEditor, DeliverablesPanel, RevisionHistory, FinalReviewModal, UI helpers
│   │   ├── context/          # AuthContext, ToastContext
│   │   ├── hooks/            # useDebounce
│   │   ├── layouts/          # PublicLayout, DashboardLayout
│   │   ├── pages/            # Landing, Login, Register, ForgotPassword, Dashboard, CreateBrief, MyProjects, ProjectDetail, Clarifications, Reports, Settings
│   │   ├── services/         # api.js, authService.js, projectService.js
│   │   ├── styles/           # index.css (Tailwind v4 + brand theme)
│   │   ├── utils/            # constants.js, formatters.js, pdfGenerator.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/               # env.js, db.js
│   ├── controllers/          # auth, project, analysis, question, answer, brief, deliverable, revision
│   ├── middleware/           # auth, dbCheck, validate, rateLimiter, errorHandler
│   ├── models/               # User.js, Project.js, Revision.js
│   ├── routes/               # authRoutes, projectRoutes, analysisRoutes
│   ├── services/             # aiService.js, ruleBasedAnalyzer.js, briefBuilder.js
│   ├── tests/                # api.test.js
│   ├── utils/                # apiResponse.js, diffHelper.js, validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested with Node v26.3.1)
- **npm** v9+
- **MongoDB Atlas** free cluster (required for user accounts and saving projects)
- **Google Gemini API Key** *(optional — fallback rule-based analysis works immediately without it)*

---

## Installation & Environment Setup (Windows PowerShell)

### 1. Install Dependencies

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\Briefify"
npm run install:all
```

### 2. Configure `server/.env`

Copy `.env.example` if `server/.env` does not exist yet:

```powershell
Copy-Item ".\server\.env.example" ".\server\.env"
```

Open `server/.env` and configure:

```env
PORT=5000
MONGODB_URI=
JWT_SECRET=your_long_random_secret_here
GEMINI_API_KEY=
CLIENT_URL=http://localhost:5173
```

> **Important:**
> - `MONGODB_URI` is intentionally **empty** by default so no fake credentials are committed.
> - `GEMINI_API_KEY` is intentionally **empty** until you add your own key.
> - `.env` is ignored by `.gitignore`. Never commit secrets to GitHub.

### 3. MongoDB Atlas Setup

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free **M0 Cluster**.
3. Under **Database Access**, create a database user with a strong password.
4. Under **Network Access**, allow your IP address (or `0.0.0.0/0` temporarily for hackathon demos).
5. Click **Connect → Drivers → Node.js** and copy the connection string.
6. Paste it into `server/.env` as `MONGODB_URI` (replacing `<password>` and adding `/briefify` before `?`), e.g.:
   `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/briefify?retryWrites=true&w=majority`
7. Restart the backend — no code changes required!

### 4. Google Gemini API Setup (Optional)

1. Visit [Google AI Studio](https://aistudio.google.com/).
2. Generate an API key.
3. Paste it into `server/.env` as `GEMINI_API_KEY=...`.
4. Restart the backend. The UI automatically switches from **Rule-Based Fallback** to **Google Gemini AI**.

---

## Running Frontend & Backend Together

From the `Briefify` root folder:

```powershell
npm run dev
```

Or run them in two separate PowerShell terminals:

```powershell
# Terminal 1 - Backend (http://localhost:5000)
npm run dev:server

# Terminal 2 - Frontend (http://localhost:5173)
npm run dev:client
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/api/health

---

## Testing & Production Build

```powershell
# Run backend automated tests
npm test

# Build frontend production bundle
npm run build
```

---

## REST API Reference

### Health
- `GET /api/health` — Returns backend, database connection, and Gemini AI mode status.

### Authentication
- `POST /api/auth/register` — Register a new user (bcrypt + JWT).
- `POST /api/auth/login` — Log in with email and password.
- `GET /api/auth/me` — Get authenticated user profile *(protected)*.
- `PUT /api/auth/me` — Update display name *(protected)*.

### Projects *(all protected & user-owned)*
- `GET /api/projects/dashboard/stats` — Real MongoDB dashboard metrics, recent projects, and recent activity.
- `POST /api/projects` — Create a project (preserves exact `originalRequest`).
- `GET /api/projects?search=&status=&sort=newest|oldest` — List user's projects.
- `GET /api/projects/:id` — Fetch a single project.
- `PUT /api/projects/:id` — Update details or extracted analysis items (records revision).
- `DELETE /api/projects/:id` — Delete project and revision history.
- `POST /api/projects/:projectId/pdf-exported` — Increment PDF export count and timestamp.

### Analysis
- `POST /api/analysis/:projectId` — Run Gemini AI (or conservative rule-based fallback) analysis.

### Questions
- `GET /api/projects/:projectId/questions`
- `POST /api/projects/:projectId/questions`
- `PUT /api/projects/:projectId/questions/:questionId`
- `DELETE /api/projects/:projectId/questions/:questionId`

### Answers
- `POST /api/projects/:projectId/answers`
- `PUT /api/projects/:projectId/answers/:answerId`

### Brief & Approval
- `GET /api/projects/:projectId/brief`
- `PUT /api/projects/:projectId/brief`
- `POST /api/projects/:projectId/approve`

### Deliverables
- `PUT /api/projects/:projectId/deliverables`

### Revisions
- `GET /api/projects/:projectId/revisions`
- `POST /api/projects/:projectId/revisions`

---

## Deployment Guidance

- **Frontend (`client/`)**: Deploy to Vercel or Netlify. Build command: `npm run build`, output directory: `dist`. Set `VITE_API_URL` to your deployed backend URL (e.g., `https://your-api.onrender.com/api`).
- **Backend (`server/`)**: Deploy to Render, Railway, or Fly.io. Start command: `npm start`. Set `PORT`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `CLIENT_URL` in the host's environment variables.

---

## About

**Briefify AI** — From Simple Ideas to Complete Project Requirements.

