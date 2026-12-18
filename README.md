# SyncFlow — AI-Powered Task & Productivity Management System

SyncFlow is a full-stack productivity application: register, create and organize
tasks, track analytics on a dashboard, and get help from a built-in AI
assistant — all running locally with no paid services or API keys.

**Organization:** [SyncSaS Technologies](https://github.com/SyncSaS-Technologies)

> **AI disclosure:** The AI productivity assistant currently uses a locally
> implemented rule-based/mock AI service. No external AI API key is required.
> The service is modular and can be integrated with a real AI provider in the
> future.

---

## Features

- **Authentication** — register/login with bcrypt-hashed passwords and JWT
  sessions; protected routes on both client and server.
- **Task management** — full CRUD with title, description, priority
  (Low/Medium/High/Urgent), status (To Do/In Progress/Completed), category,
  due date, and tags.
- **Views & filtering** — My Tasks, Today, Upcoming, Completed pages; global
  search; filters by status, priority, category, and deadline; sorting;
  list/grid toggle.
- **Dashboard analytics** — total/completed/pending/in-progress/overdue
  counts, completion rate, 7-day productivity chart, priority distribution,
  upcoming deadlines, recent tasks, and computed insights (all from real data).
- **AI assistant** — daily plan generation, productivity insights,
  description writer, task breakdown into subtasks, and priority suggestion.
- **Categories** — create, rename, recolor, and delete categories; deleting a
  category safely reassigns its tasks to "General".
- **UX polish** — light/dark mode, toast notifications, loading skeletons,
  empty states, confirmation dialogs for deletes, fully responsive layout.
- **Persistence** — works out of the box with a persistent JSON file store;
  switch to MongoDB by setting `MONGODB_URI`.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Recharts, Axios, Lucide icons |
| Backend | Node.js, Express, JWT, bcryptjs, express-validator, Helmet, CORS, rate limiting |
| Database | MongoDB/Mongoose **or** built-in persistent JSON file adapter (auto-selected) |
| AI | Local rule-based mock service (modular, swappable) |
| Tests | node:test + Supertest |

## Project structure

```
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Layout, TaskManager, TaskCard, TaskModal, UI kit
│       ├── context/         # Auth, Theme, Toast contexts
│       ├── hooks/           # useResource data hook
│       ├── lib/             # Axios API client
│       └── pages/           # Dashboard, Tasks, Assistant, etc.
├── server/                  # Express backend
│   └── src/
│       ├── config/          # env configuration
│       ├── controllers/     # Route handlers (auth, tasks, categories, dashboard, ai)
│       ├── middleware/      # JWT auth, validation, error handling
│       ├── routes/          # REST endpoints
│       ├── services/        # aiService.js — rule-based mock AI
│       ├── storage/         # db.js adapter, jsonStore.js, mongoStore.js
│       └── utils/           # ApiError, asyncHandler
│   └── test/                # API test suite
├── docs/
│   ├── API.md               # Full REST API reference
│   └── ARCHITECTURE.md      # System design documentation
├── render.yaml              # Render deployment blueprint
├── .env.example             # Environment variable template
└── package.json             # Root scripts (dev/build/start)
```

## Getting started

### Prerequisites

- Node.js 18+ and npm

### Install

```bash
git clone https://github.com/Sreevalli20/syncsas.git
cd syncsas
npm run install:all
```

### Development (two terminals)

```bash
npm run server   # API on http://localhost:5000
npm run client   # UI on http://localhost:5173 (proxies /api → :5000)
```

Or run both together: `npm run dev` (requires `npm install` at the root first
for `concurrently`).

Open http://localhost:5173 and **register a new account** — registration takes
seconds and works immediately with the built-in storage.

> **Note on the demo account:** a `demo@syncflow.app` / `demo123` account may
> exist in a previously-used local data directory. On a fresh clone, simply
> register your own account — no setup is required.

### Production build

```bash
npm run build      # builds client → client/dist
npm run start      # serves API + built frontend on $PORT (default 5000)
```

## Environment variables

Copy `.env.example` → `server/.env` (or set in your host's dashboard):

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | API port |
| `NODE_ENV` | `development` | `production` enables stricter CORS + static serving |
| `JWT_SECRET` | auto-generated | **Required in production.** Leave empty locally — the dev server generates a strong random secret at startup. Generate one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `MONGODB_URI` | empty | MongoDB URI. Empty → JSON file store |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin in production |
| `STORAGE_MODE` | `auto` | `auto` \| `json` \| `mongo` |

## Database

Two interchangeable backends behind one adapter interface
(`server/src/storage/`):

- **JSON file store** (default): collections persist to
  `server/data/syncflow-db.json`, flushed atomically on every write. No setup
  required; data survives restarts.
- **MongoDB**: activated automatically when `MONGODB_URI` is set
  (`STORAGE_MODE=auto`), or forced with `STORAGE_MODE=mongo`. Mongoose schemas
  live in `mongoStore.js`; the adapter translates IDs so controllers are
  storage-agnostic.

> On ephemeral hosting (e.g. Render free tier) the JSON file is lost on
> redeploy — use a free MongoDB Atlas cluster via `MONGODB_URI` for durable
> production data.

## API

Full reference with request/response examples: **[docs/API.md](docs/API.md)**

Highlights: `POST /api/auth/register|login`, `GET /api/auth/me`,
`GET|POST /api/tasks`, `GET|PUT|DELETE /api/tasks/:id`,
`GET /api/dashboard/stats`, `GET|POST|PUT|DELETE /api/categories`,
`POST /api/ai/*` (5 endpoints), `GET /api/health`.

## Authentication & security

- bcrypt (cost 10) password hashing — plaintext is never stored or logged.
- JWT bearer tokens, 7-day expiry, verified on every protected route.
- Per-user data isolation enforced server-side (ownership checks → 404).
- express-validator input validation, Helmet headers, CORS allowlist in
  production, rate limiting on auth endpoints, centralized error handler
  that never leaks stack traces in production.
- No secrets in frontend code; JWT secret lives only in server env.

## AI implementation

`server/src/services/aiService.js` is a **locally implemented rule-based/mock
service**. It uses keyword scoring, deadline math, and heuristic templates to
produce descriptions, subtask breakdowns, priority suggestions, daily plans,
and productivity insights — all computed from the user's real task data.

- No external AI API key is required; everything runs offline.
- Simulated latency + `provider: 'local-mock'` in responses keep the contract
  honest and UI-friendly.
- The interface is deliberately async and provider-agnostic: swapping in
  OpenAI/Anthropic later means editing one service file — routes and UI
  already treat AI output as editable suggestions.
- Users can edit every AI suggestion before saving (TaskModal and Assistant
  page both allow this).

## Deployment (Render)

`render.yaml` is included as a Render blueprint:

1. Push this repo to GitHub.
2. Render Dashboard → **New → Blueprint** → select the repo.
3. Set `JWT_SECRET` (auto-generated by the blueprint) and optionally
   `MONGODB_URI` for persistent data.
4. Deploy. The server builds `client/dist` and serves everything on one port.

Manual alternative: build the client, set env vars, run
`node server/src/index.js` behind any Node host (Railway, Fly.io, VPS, etc.).

## Testing

```bash
cd server
npm test        # node:test + supertest — 15 tests covering auth, CRUD,
                # ownership isolation, filtering, stats, categories, AI
```

## Screenshots

![Login](screenshots/01-login.png)
![Dashboard](screenshots/02-dashboard.png)
![Tasks](screenshots/03-tasks.png)
![AI Assistant](screenshots/04-assistant.png)
![AI Daily Plan](screenshots/05-assistant-plan.png)
![Categories](screenshots/06-categories.png)
![Dashboard — dark mode](screenshots/07-dashboard-dark.png)
![Tasks — mobile](screenshots/08-tasks-mobile.png)

## Future improvements

- Real AI provider integration (OpenAI/Anthropic) behind the existing service
  interface, with per-user API keys or a server-side key.
- Task subtasks as first-class entities, recurring tasks, due-time (not just
  date), attachments, and calendar view.
- WebSocket/real-time collaboration, teams and shared workspaces.
- Offline PWA support, data export (JSON/CSV), and E2E tests (Playwright).

## AI tools used

This project was developed with AI-assisted tooling (Devin, by Cognition).
The implementation was generated and reviewed iteratively; all code in this
repository is part of the submitted work.

## License

MIT — see [LICENSE](LICENSE) if present.
