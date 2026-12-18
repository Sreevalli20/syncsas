# SyncFlow API Documentation

Base URL: `/api` (same origin in production; proxied to `http://localhost:5000` in development)

All endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require a JWT.

**Authentication**: send header `Authorization: Bearer <token>`.

**Response envelope**: `{ "success": true, ... }` on success; `{ "success": false, "error": "...", "details"?: [...] }` on error.

---

## Health

### GET /api/health
No auth.

```json
{ "success": true, "status": "ok", "timestamp": "2026-12-18T00:00:00.000Z" }
```

## Auth

### POST /api/auth/register
No auth. Rate-limited.

Request:
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "secret123" }
```

Response `201`:
```json
{ "success": true, "token": "<jwt>", "user": { "id": "...", "name": "Jane Doe", "email": "jane@example.com", "createdAt": "..." } }
```

### POST /api/auth/login
No auth. Rate-limited.

Request: `{ "email": "jane@example.com", "password": "secret123" }`
Response `200`: same shape as register. `401` on bad credentials, `409`-style duplicate handled at register.

### GET /api/auth/me
Auth required.

Response `200`: `{ "success": true, "user": { ... } }`

## Tasks

### GET /api/tasks
Auth required. Query params:

| Param | Values |
|---|---|
| `status` | `todo`, `in_progress`, `completed` |
| `priority` | `low`, `medium`, `high`, `urgent` |
| `category` | string |
| `search` | free text (title/description/tags) |
| `due` | `overdue`, `today`, `upcoming`, `none` |
| `sort` | `createdAt`, `-createdAt`, `dueDate`, `-dueDate`, `priority`, `title` |
| `page`, `limit` | pagination (limit ≤ 200) |

Response `200`:
```json
{ "success": true, "tasks": [ { "id": "...", "title": "...", "description": "...", "priority": "high", "status": "todo", "category": "Work", "dueDate": "2026-12-20T00:00:00.000Z", "tags": ["work"], "createdAt": "...", "updatedAt": "..." } ], "total": 1, "page": 1, "limit": 100 }
```

### POST /api/tasks
Auth required.

Request:
```json
{ "title": "Write report", "description": "Q4 summary", "priority": "high", "status": "todo", "category": "Work", "dueDate": "2026-12-20", "tags": ["work", "q4"] }
```
Only `title` is required. `priority` ∈ low/medium/high/urgent, `status` ∈ todo/in_progress/completed.

Response `201`: `{ "success": true, "task": { ... } }`

### GET /api/tasks/:id
Auth required. `404` if not found or not owned by the caller.

### PUT /api/tasks/:id (also PATCH)
Auth required. Any subset of the create fields.

Response `200`: `{ "success": true, "task": { ... } }`

### DELETE /api/tasks/:id
Auth required. Response `200`: `{ "success": true, "message": "Task deleted" }`

## Dashboard

### GET /api/dashboard/stats
Auth required. All numbers computed from the caller's stored tasks.

Response `200`:
```json
{
  "success": true,
  "stats": {
    "total": 10, "completed": 4, "pending": 4, "inProgress": 2, "overdue": 1,
    "completionRate": 40,
    "weekly": [{ "date": "2026-12-12", "label": "Fri", "completed": 1, "created": 2 }],
    "byPriority": { "low": 1, "medium": 2, "high": 2, "urgent": 1 },
    "byStatus": { "todo": 4, "in_progress": 2, "completed": 4 },
    "byCategory": { "Work": 5, "Personal": 5 },
    "upcoming": [{ "id": "...", "title": "...", "priority": "high", "status": "todo", "dueDate": "...", "category": "Work" }],
    "recent": [{ "id": "...", "title": "...", "priority": "...", "status": "...", "dueDate": "...", "category": "...", "updatedAt": "..." }],
    "insights": [{ "type": "warning", "text": "You have 1 overdue task..." }]
  }
}
```

## Categories

### GET /api/categories
Auth required → `{ "success": true, "categories": [...] }`

### POST /api/categories
Auth required. `{ "name": "Side Project", "color": "#6366f1" }` → `201`. `409` on duplicate name.

### PUT /api/categories/:id
Auth required. `{ "name": "...", "color": "..." }` (partial ok) → `200`.

### DELETE /api/categories/:id
Auth required → `200`. Tasks in the category are reassigned to `General`.

## AI (local mock service)

All AI endpoints require auth, return `provider: "local-mock"`, and simulate realistic latency.
The service is rule-based — see `server/src/services/aiService.js`.

### POST /api/ai/generate-description
`{ "title": "Prepare board deck" }` →
```json
{ "success": true, "provider": "local-mock", "result": { "title": "...", "description": "...", "suggestedCategory": "Work", "tips": [...] } }
```

### POST /api/ai/breakdown-task
`{ "title": "Launch website", "description": "optional" }` → `result.subtasks[]` (4–8 items), `estimatedEffort`.

### POST /api/ai/suggest-priority
`{ "title": "...", "description": "...", "dueDate": "ISO|null" }` → `result.priority`, `priorityLabel`, `confidence`, `reasons[]`.

### POST /api/ai/daily-plan
`{ }` (optional `{ "date": "YYYY-MM-DD" }`) → `result.focus[]`, `laterThisWeek[]`, `backlog[]`, `tips[]`.

### POST /api/ai/insights
`{ }` → `result.recommendations[]`, `result.summary` — computed from real task stats.

## Error codes

| Code | Meaning |
|---|---|
| 400 | Validation failed (see `details[]`) |
| 401 | Missing/invalid/expired token, or bad credentials |
| 404 | Resource not found or not owned by caller |
| 409 | Duplicate resource (email, category) |
| 429 | Rate limit exceeded (auth endpoints) |
| 500 | Unexpected server error |
