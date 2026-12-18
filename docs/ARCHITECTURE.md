# SyncFlow — Architecture

## Overview

SyncFlow is a full-stack productivity app split into two deployable units:

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  client/  (React + Vite)    │  HTTP  │  server/  (Node + Express)   │
│  Tailwind, React Router,    │ ─────► │  JWT auth, REST API,         │
│  Recharts, Axios            │ /api   │  storage adapter, mock AI    │
└─────────────────────────────┘        └──────────────┬───────────────┘
                                                      │
                                          ┌───────────┴───────────┐
                                          │  Storage adapter       │
                                          │  ├─ MongoDB (mongoose) │
                                          │  └─ JSON file store     │
                                          └────────────────────────┘
```

In production the Express server also serves the built `client/dist` bundle and
handles SPA fallback, so a single process can host the whole app.

## Frontend (`client/src`)

- **`lib/api.js`** — Axios instance. Attaches `Authorization: Bearer <token>`
  from `localStorage`, unwraps `{ success, ... }` envelopes, normalizes errors.
- **`context/`** — React contexts:
  - `AuthContext` — login/register/logout, token persistence, `GET /auth/me` bootstrap.
  - `ThemeContext` — dark/light mode via `dark` class on `<html>`, persisted.
  - `ToastContext` — global toast notification system.
- **`components/`** — `Layout` (responsive sidebar + topbar + global search),
  `TaskManager` (shared task list used by all task pages: filtering, sorting,
  search, list/grid views, CRUD wiring), `TaskCard`, `TaskModal` (create/edit +
  inline AI actions), and `ui.jsx` primitives (badges, modal, confirm dialog,
  skeletons, empty states).
- **`pages/`** — Dashboard (Recharts analytics computed from `/dashboard/stats`),
  My Tasks / Today / Upcoming / Completed (thin wrappers over `TaskManager` with
  different fixed filters), AI Assistant (daily plan, insights, task tools),
  Categories, Profile, Settings, Login, Register.
- **`hooks/useResource.js`** — small fetch hook used for categories.

Routing is guarded by `ProtectedRoute`/`PublicRoute` in `App.jsx`.

## Backend (`server/src`)

```
src/
├── config/env.js          # env parsing (PORT, JWT_SECRET, MONGODB_URI, STORAGE_MODE…)
├── app.js                 # express app factory (helmet, cors, morgan, routes, static, errors)
├── index.js               # entrypoint: initDb() → listen
├── controllers/           # auth, tasks, categories, dashboard, ai
├── middleware/            # auth (JWT verify + user load), validate, errorHandler
├── routes/                # REST route definitions
├── services/aiService.js  # rule-based mock AI (see below)
├── storage/
│   ├── db.js              # adapter factory: picks mongo vs json
│   ├── jsonStore.js       # persistent JSON file store
│   └── mongoStore.js      # mongoose models + adapter with identical interface
└── utils/errors.js        # ApiError + asyncHandler
```

### Storage adapter

Both backends expose the same collection interface:
`find(query, {sort, limit})`, `findById`, `findOne`, `create`, `update`, `delete`.

- **`STORAGE_MODE=auto` (default)** — MongoDB is used when `MONGODB_URI` is set;
  if the connection fails or the variable is empty, it falls back to JSON storage
  (with a warning, never silently).
- **`STORAGE_MODE=json`** — forces the JSON store.
- **`STORAGE_MODE=mongo`** — forces MongoDB; fails fast without `MONGODB_URI`.

`jsonStore` keeps collections in memory and flushes atomically
(write-temp → rename) to `server/data/syncflow-db.json` on every mutation,
so data survives restarts with zero external dependencies. `SYNCFLOW_DATA_DIR`
overrides the location (used by tests).

> **Production note:** on hosts with ephemeral filesystems (e.g. Render free
> tier), the JSON file does not survive redeploys. Configure `MONGODB_URI`
> (MongoDB Atlas free tier) for durable production storage.

### Authentication

- Passwords hashed with `bcryptjs` (cost 10). Plain text is never stored.
- JWT (HS256) issued on register/login, 7-day expiry, sent as
  `Authorization: Bearer`. `authenticate` middleware verifies the token and
  loads the user on every protected request.
- Ownership checks: every task/category query is scoped by `userId`; object
  lookups return `404` for other users' resources.
- Auth endpoints are rate-limited (`express-rate-limit`, 50 req / 15 min).
- `helmet` sets security headers; CORS is restricted to `CLIENT_URL` in
  production (open in development for the Vite proxy).

### AI service (`services/aiService.js`)

**This is a local, rule-based mock — no external AI API is called and no API
key is required.** It implements:

- `generateDescription(title)` — template-based description + category hint
- `breakdownTask(title, description)` — keyword-driven subtask generation (4–8)
- `suggestPriority(title, description, dueDate)` — keyword scoring + deadline rules
- `dailyPlan(tasks)` — schedules overdue/due-today/high-priority open tasks
- `getInsights(stats)` — recommendations computed from real dashboard stats

All functions are `async` with simulated latency and return
`{ provider: 'local-mock', result }`. To integrate a real provider later,
replace the function bodies (or add a provider switch) — controllers and
routes stay unchanged.

## API

See [docs/API.md](API.md) for the full endpoint reference.

## Testing

`cd server && npm test` — node:test + supertest suite covering auth, CRUD,
ownership isolation, filtering, dashboard stats, categories, and AI endpoints
against the JSON store in a temp directory.
