# SpendWise — Complete Project Document

This document is the full technical walkthrough of the SpendWise expense tracker. It follows the same arc as the README, in depth: the problem and its root cause, the solution approach, user workflows, architecture, database design, every API endpoint with request/response examples, validation and security rules, testing strategy and the phase-by-phase development log.

## 1. Problem statement

### 1.1 Context

Day-to-day spending happens everywhere: bank statements, UPI apps, cards and cash. Every transaction is technically recorded, but only inside systems built for payment processing, not for personal insight.

### 1.2 The core problem

No single source answers "where did my salary actually go this month?" Statements do not categorise transactions, so patterns stay hidden; they arrive after the month is over, too late to change anything; they are fragmented across instruments; and manual ledgers collapse under their own tedium. The missing artifact is a single private ledger with structure (category, date, amount) and instant feedback (totals, category shares, monthly trend).

### 1.3 How SpendWise solves it

SpendWise is that ledger, built as a focused MERN application. Recording an expense takes seconds (amount, category, date, optional note). Storage is a MongoDB `expenses` collection indexed by owner and date/category so every personal list, filter and analytics query is index-backed. Insight is computed where the data lives: aggregation pipelines return totals, category breakdowns and a six-month trend directly from the database to the dashboard. Validation runs client-side for immediacy and server-side for authority, ownership is enforced on every query so each ledger is strictly private, and integration tests lock the behaviour in. The result: register, log, glance at the dashboard — and course-correct the same day, not next cycle.

## 2. User workflows

1. **Onboarding** — visitor registers with name, email and password; the account is created, a JWT is issued and the user lands on the dashboard. Existing users sign in the same way.
2. **Recording an expense** — from the Expenses screen the user clicks "Add expense", enters amount (INR), category, date and an optional note; validation feedback is immediate (client) and authoritative (server).
3. **Reviewing habits** — the dashboard shows total spend, this month's total, average expense size, a six-month trend chart and a ranked category breakdown with share percentages.
4. **Managing records** — the Expenses screen lists paginated expenses; users filter by category, date range or note text, sort by date/amount/recency, edit any record through the same modal, or delete with a confirmation.
5. **Session end** — signing out clears the stored token client-side; guarded routes redirect unauthenticated visitors to the login screen.

## 3. Architecture

### 3.1 System shape

```
Browser (React SPA, Vite dev server :5173)
        │  HTTPS/JSON + Bearer JWT
        ▼
Express REST API (:5000)
        │  Mongoose ODM
        ▼
MongoDB (spendwise database)
```

The SPA is a pure API client — no server-side rendering, no sessions. All authorisation travels in the `Authorization: Bearer <jwt>` header; all state lives in MongoDB.

### 3.2 Repository layout

```
Expense_Tracker/
├── backend/
│   ├── scripts/cleanup-smoke.js      removes smoke-test accounts/data
│   ├── src/
│   │   ├── config/env.js             dotenv + validated env access
│   │   ├── config/db.js              Mongoose connection + logging
│   │   ├── models/User.js            schema, bcrypt helpers, safe serializer
│   │   ├── models/Expense.js         schema, category enum, JSON transform
│   │   ├── validators/auth.validators.js      register/login rules
│   │   ├── validators/expense.validators.js   create/update rules
│   │   ├── controllers/auth.controller.js      register/login/me
│   │   ├── controllers/expense.controller.js   list/get/create/update/delete/summary
│   │   ├── routes/auth.routes.js      mounts /api/auth
│   │   ├── routes/expense.routes.js   mounts /api/expenses (JWT-guarded)
│   │   ├── middleware/auth.js         requireAuth JWT guard
│   │   ├── middleware/validate.js    express-validator result collector
│   │   ├── middleware/errorHandler.js 404 envelope + centralised errors
│   │   ├── utils/apiError.js         ApiError class + factories
│   │   ├── app.js                    app factory (CORS, body limit, routes)
│   │   └── server.js                 connect DB, listen, graceful shutdown
│   └── tests/                        Jest + Supertest integration suites
├── frontend/
│   ├── index.html, vite.config.js, .env.example
│   └── src/
│       ├── api/client.js             Axios instance: JWT header + error mapping
│       ├── api/auth.js, api/expenses.js  endpoint wrappers
│       ├── context/AuthContext.jsx   session state + persistence
│       ├── components/               Navbar, ProtectedRoute, Field, StatCard,
│       │                             TrendChart, CategoryBreakdown, ExpenseForm
│       ├── pages/                    Login, Register, Dashboard, Expenses
│       ├── lib/format.js            INR currency + date helpers
│       ├── App.jsx                   route table with guards
│       └── styles.css               design tokens + component styles
├── docs/                            this document, ARCHITECTURE.md, screenshots/
└── package.json                      root convenience scripts
```

### 3.3 Backend request lifecycle

1. `server.js` connects MongoDB first; connection failure aborts startup with a clear error.
2. App middleware runs in order: CORS (origin allow-list from `CLIENT_ORIGIN`), `express.json` with a 100 kb body limit, request logging (morgan, silenced in tests).
3. Router-level validator chains run (`express-validator`); failures are collected by `middleware/validate.js` into a field → message map and fail fast with 400.
4. `requireAuth` verifies the JWT signature/expiry, loads the user and attaches it to `req.user`; anything wrong answers 401 without distinguishing causes.
5. Controllers build queries always scoped to `req.user._id`; ownership mismatches surface as 404, never 403, so record existence is not leaked.
6. Every error path funnels into `middleware/errorHandler.js` (mapping table in §6).

### 3.4 Frontend data flow

- `api/client.js` is the single Axios instance: attaches the stored JWT to every request, and a response interceptor converts failures into `Error` objects carrying `status` and the backend's `details` map, so any form can render field errors inline without knowing Axios internals.
- `AuthContext` owns session state: login/register store the token and user, logout clears them, and on first render a stored token is validated against `/api/auth/me` (invalid tokens are discarded rather than trusted).
- Route guards (`ProtectedRoute`) render a loading state while the token check runs, then either the page or a redirect to `/login`.
- Pages fetch through the `api/` wrappers only — no component calls Axios directly.

## 4. Database design (MongoDB)

### 4.1 Why MongoDB and how it is used

SpendWise's data is document-shaped: an expense is one self-contained document (amount, category, date, note, owner reference) with no joins against unrelated data and no multi-record transactions. That maps naturally onto MongoDB collections and lets the summary endpoint lean on the aggregation framework (`$match` / `$group` / `$sort`) instead of pulling raw documents into Node.js for reduction. Mongoose adds schema-level validation (types, bounds, enums), typed models and automatic index creation on top of the driver.

Two collections back the app: `users` and `expenses`. Databases and collections are created lazily by MongoDB on first write — the runbook's `spendwise` database needs no manual setup. The connection string (`MONGO_URI`) selects the instance: local Community Server or an Atlas cluster; nothing else in the codebase changes between the two.

### 4.2 Collections and schemas

**users**

| Field | Type | Rules |
|---|---|---|
| name | String | required, trimmed, 2–50 chars |
| email | String | required, unique, lowercased, regex-validated |
| passwordHash | String | bcrypt hash (cost 10); never serialised (toSafeObject) |
| timestamps | Date | createdAt / updatedAt |

**expenses**

| Field | Type | Rules |
|---|---|---|
| user | ObjectId ref User | required; indexed; removed from JSON responses |
| amount | Number | required; 0.01 ≤ amount ≤ 1,000,000 |
| category | String enum | Food, Transport, Housing, Utilities, Health, Entertainment, Shopping, Education, Other |
| date | Date | required |
| note | String | trimmed, ≤ 200 chars, default '' |

The owner link is a single ObjectId reference (not an embedded array on the user document), which keeps user documents tiny and lets each expense be written, updated and deleted in one document operation.

### 4.3 Indexing strategy

| Index | Queries it serves |
|---|---|
| `expenses { user: 1, date: -1 }` | default list sort (newest first) and the `from`/`to` date-range filter, both always scoped to one user |
| `expenses { user: 1, category: 1 }` | category filter and the per-category `$group` in the summary pipeline |
| `users { email: 1 }` (unique) | login lookup and duplicate-email prevention on register |

Every hot read path — list, filter, summary match stage — starts with a `user`-leading predicate, so these compound indexes match the query shapes instead of relying on collection scans.

### 4.4 Aggregation usage

`GET /api/expenses/summary` runs three pipelines in parallel against the same user match: overall totals (`$group` on `null`), per-category totals sorted descending, and month-bucketed totals using `$year`/`$month` bounded to the trailing six months by a `$gte` date match. Aggregation runs inside MongoDB, so summaries stay cheap as collections grow; the API returns small JSON aggregates rather than raw documents.

### 4.5 Connection lifecycle and operations

- `src/config/db.js` connects once at startup with `strictQuery` enabled; failures abort boot with a logged cause, and a SIGINT/SIGTERM path closes both the HTTP server and the Mongo connection for clean shutdown.
- Tests never touch a real deployment: `mongodb-memory-server` boots an isolated in-memory instance per run, and the suites drop the database between tests for deterministic state.
- `backend/scripts/cleanup-smoke.js` removes smoke-test accounts and their expenses from a live database — the documented one-off maintenance operation.
- Integrity notes: expenses are only reachable through ownership-scoped queries; there is no user-deletion endpoint, so no orphan-expense path exists in the current API surface.

## 5. REST API reference

Base URL: `http://localhost:5000`. All responses are JSON. Errors use the envelope `{"error":{"message":"…","details":{field:"msg"}}}`.

### 5.1 Health

`GET /api/health` → `{"status":"ok"}`

### 5.2 Auth

**Register** — `POST /api/auth/register`

```json
{ "name": "Alice", "email": "alice@example.com", "password": "Passw0rd123" }
```

201:

```json
{ "user": { "id": "6617…", "name": "Alice", "email": "alice@example.com" }, "token": "eyJhbGciOi…" }
```

400 with `details.email` when the email already exists or any field fails rules (password needs 8–72 chars, at least one letter and one digit).

**Login** — `POST /api/auth/login` with `{ email, password }` → 200 `{ user, token }`; 401 `"Invalid email or password"` on any mismatch (identical message for unknown email and wrong password).

**Current user** — `GET /api/auth/me` with Bearer token → 200 `{ user }`; 401 for missing/malformed/forged/expired tokens.

### 5.3 Expenses (all require the Bearer token)

**List** — `GET /api/expenses?category=Food&from=2026-11-01&to=2026-11-30&search=lunch&page=1&limit=10&sort=date`

200:

```json
{
  "data": [ { "id": "6617…", "amount": 42.5, "category": "Food", "date": "2026-12-18T10:00:00.000Z", "note": "Groceries", "createdAt": "…", "updatedAt": "…" } ],
  "pagination": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 }
}
```

`sort` accepts `date` (default, newest first), `amount` (highest first), `createdAt`. `limit` clamps to 1–100; `search` is a case-insensitive note substring with regex metacharacters escaped; unparseable `from`/`to` dates fail with 400.

**Summary** — `GET /api/expenses/summary`

```json
{
  "data": {
    "total": 180,
    "count": 3,
    "byCategory": [ { "category": "Food", "total": 150, "count": 2 }, { "category": "Transport", "total": 30, "count": 1 } ],
    "monthly": [ { "year": 2026, "month": 11, "total": 150 }, { "year": 2026, "month": 12, "total": 30 } ]
  }
}
```

Three aggregation pipelines run in parallel: overall `$group`, per-category `$group` sorted by total, and a month-bucketed `$group` restricted to the trailing six months.

**Categories** — `GET /api/expenses/categories` → `{"data":["Food","Transport",…]}` (used to populate dropdowns).

**Create** — `POST /api/expenses` with `{ amount, category, date, note? }` → 201 `{ data }`; schema and validator rules as in §4.2.

**Read one** — `GET /api/expenses/:id` → 200 `{ data }`; 404 for unknown ids or another user's record; 400 for malformed ObjectIds.

**Update** — `PUT /api/expenses/:id` with any subset of `{ amount, category, date, note }` → 200 `{ data }`. Unknown fields (e.g. `owner`) are rejected with 400 to keep the write surface explicit.

**Delete** — `DELETE /api/expenses/:id` → 200 `{ data }`; the delete query itself carries the user filter, so removal is atomic and ownership-safe.

## 6. Validation and error mapping

| Condition | Status | Body |
|---|---|---|
| express-validator or Mongoose validation failure | 400 | message + `details` field map |
| Invalid ObjectId in a path param (`CastError`) | 400 | `Invalid value for _id` |
| Unknown route | 404 | `Route not found: METHOD /path` |
| Missing/invalid token, bad credentials | 401 | generic message |
| Duplicate email on register | 400/409 path | `details.email` message |
| Accessing another user's expense (any verb) | 404 | `Expense not found` |
| Unhandled server fault | 500 | message; stack only in development |

The frontend mirrors the same rules client-side (email format, password strength + confirmation, amount bounds, category membership, note length) so users get instant feedback, while the server remains the source of truth.

## 7. Security notes

- Passwords: bcrypt with cost 10; hashes never leave the backend (`toSafeObject` serializer).
- Sessions: signed JWTs (HS256) with configurable expiry (default 7 days); clients store the token in localStorage.
- Authorisation: every expense query includes `user: req.user._id`; there is no endpoint that enumerates other users' data.
- Input hardening: JSON body capped at 100 kb, note search regex-escaped, unknown update fields rejected, category enforced by enum.
- CORS restricted to the configured client origin list; secrets live only in `.env` (`.env.example` documents the keys; the real file is git-ignored).

## 8. Testing

Framework: Jest + Supertest, backed by `mongodb-memory-server` (a fresh in-memory MongoDB per run — no local database required).

| Suite | File | Coverage |
|---|---|---|
| Auth | `tests/auth.test.js` | register success/duplicate/weak input, login success/failure uniformity, `/me` token acceptance and three rejection modes, unknown-route 404 envelope |
| Expenses | `tests/expenses.test.js` | create (+validation details, unknown-field rejection), list isolation/pagination metadata, category + date-range + note-search filters with sorting, CRUD round-trip, cross-user ownership isolation (404 veil, record survives), malformed ObjectId vs unknown id, summary aggregation exact totals, empty summary, categories endpoint, unauthenticated access blocked, oversized-limit clamping |

Result: **2 suites, 22 tests, all passing** (last full run on this branch). Run with `npm test` inside `backend/`.

Bugs the suite caught and fixed during development: expense JSON leaked the internal owner `user` ObjectId (fixed in the model's `toJSON` transform before any frontend depended on the shape), and an initial monthly aggregation window was broader than the six-month dashboard requirement.

## 9. Development phases

| Phase | Commit theme | Delivered |
|---|---|---|
| 1 | `chore: scaffold repository structure…` | repo layout, gitignore, docs skeleton |
| 2 | `feat(backend): auth + expense REST API…` | full API: models, validators, controllers, routes, middleware, env/db config, live smoke test against local MongoDB |
| 3 | `test(backend): API integration suites…` | Jest/Supertest suites + in-memory Mongo wiring; user-ref leak fix |
| 4 | `feat(frontend): React scaffold with auth…` | Vite app, Axios client, AuthContext, guarded routes, login/register |
| 5 | `feat(frontend): dashboard with charts…` | dashboard stats + dependency-free charts, expenses screen with filters/pagination/modal CRUD |
| 6 | docs/test polish | final README, rupee formatting, MongoDB setup guide, pagination-clamping test, screenshots |

Each phase was pushed separately so the history shows incremental, reviewable progress.

## 10. Runbook (quick copy-paste)

```bash
# Backend
cd backend && npm install && cp .env.example .env
#   set MONGO_URI (local or Atlas) and JWT_SECRET, then:
npm run dev            # http://localhost:5000

# Frontend (second terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173

# Tests (no MongoDB needed)
cd backend && npm test
```

Environment variables (backend `.env`): `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN`. Frontend: `VITE_API_URL` (defaults to `http://localhost:5000`).

## 11. Scope and future work

The monthly trend window is fixed at six months; the aggregation can be parameterised for custom ranges. Category set is a shared enum — per-user custom categories would need a Category collection. Tokens are stateless JWTs, so logout is client-side only; adding refresh-token rotation or server-side revocation would close that gap. Frontend verification is currently build + manual walkthroughs; a small Vitest/React Testing Library suite for forms and filtering would round out coverage. Amounts are single-currency (INR display).
