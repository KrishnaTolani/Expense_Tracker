# SpendWise — Expense Tracker (MERN)

## Problem statement

Everyday spending is scattered: a UPI payment here, a card swipe there, some cash that vanishes without a trace. Each transaction is recorded somewhere, but only in places designed for banking, not for understanding.

## The core problem

None of those places answers the one question that changes behaviour — "where is my money actually going this month?" — because:

- statements list transactions but never **categorise** them, so patterns stay invisible;
- the data arrives too **late** (end-of-cycle statements) to correct course mid-month;
- everything is **fragmented** across apps, cards and cash, so no single view exists;
- keeping a manual ledger is tedious, so people abandon it within days.

The gap is not another payments app; it is a **structured, private ledger with instant feedback**: record an expense once, then immediately see totals, category shares and a monthly trend.

## Our solution

SpendWise is a full-stack MERN application that is exactly that ledger. Each user gets a private workspace: expenses are logged in seconds against category, date and amount (displayed in rupees), stored in MongoDB under ownership-scoped indexes, and reflected instantly on a dashboard that computes totals, per-category breakdowns and a six-month trend through aggregation pipelines running inside the database. Validation and error handling operate on both the client and the API so the ledger stays trustworthy, and the whole flow — register, record, review — needs no training to use.

## Features

- **Account management** — register and sign in with email/password (bcrypt-hashed, JWT-based sessions); invalid or expired tokens are rejected and signed-out state restored automatically.
- **Expense CRUD** — add, edit and delete expenses with amount, category, date and an optional note; every record is private to its owner.
- **Filtering and search** — narrow expenses by category, date range, note substring and sort by date, amount or creation time, with server-side pagination.
- **Dashboard analytics** — total spend, expense count, current-month total and average expense size, a ranked category breakdown with share percentages, and a monthly trend chart.
- **Validation everywhere** — client-side checks give instant feedback; the API independently validates payloads and answers with field-level error details, which the forms render inline.
- **Robust error handling** — centralised error middleware maps validation failures to 400, duplicates to 409, ownership violations to 404 and unknown routes to a JSON 404 envelope.
- **MongoDB data layer** — two collections (`users`, `expenses`) designed around ownership-scoped compound indexes (`{user, date}`, `{user, category}`, unique email) so list, filter and summary queries all hit index-backed paths; dashboard totals and category/monthly breakdowns are computed server-side in MongoDB via aggregation pipelines rather than in application code.
- **Testing** — integration tests (Jest + Supertest) cover auth, CRUD, filters, pagination, cross-user isolation and aggregation correctness.

## Technologies used

| Layer | Technology |
|---|---|
| Database | MongoDB (Mongoose ODM, aggregation pipelines) |
| Backend | Node.js, Express.js, JSON Web Tokens, bcryptjs, express-validator, morgan, CORS |
| Frontend | React 18 (Vite), React Router, Axios |
| Testing | Jest, Supertest, mongodb-memory-server |
| Tooling | Git (phase-by-phase commit history), ESLint-style conventions, npm scripts |

## Application architecture

```
Expense_Tracker/
├── backend/               Express REST API
│   ├── src/config/        validated env access + Mongo connection
│   ├── src/models/        Mongoose schemas (User, Expense) with schema-level rules
│   ├── src/validators/    express-validator chains per route group
│   ├── src/controllers/   auth + expense request handlers
│   ├── src/routes/        routers mounted under /api
│   ├── src/middleware/    JWT guard, validation collector, central error handler
│   ├── src/utils/         ApiError class
│   ├── src/app.js         app factory (CORS, body limit, routes, errors)
│   ├── src/server.js      bootstrap with graceful shutdown
│   └── tests/             API integration suites (in-memory MongoDB)
├── frontend/              React SPA
│   └── src/
│       ├── api/           Axios client (JWT header, error normalisation) + endpoint wrappers
│       ├── context/       AuthContext (session state, token persistence)
│       ├── components/    Navbar, ProtectedRoute, Field, StatCard, charts, ExpenseForm modal
│       ├── pages/         Login, Register, Dashboard, Expenses
│       └── lib/           formatting helpers
└── docs/                  architecture notes + screenshots
```

Request lifecycle and the full REST endpoint table are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and a complete technical walkthrough — workflows, data model, endpoint-by-endpoint request/response reference, validation mapping, security notes, test inventory and phase log — lives in [docs/PROJECT.md](docs/PROJECT.md). In short: routes run validator chains, a JWT guard attaches the authenticated user, controllers scope every query to that user's id, and all errors funnel into one handler that emits a consistent `{ error: { message, details } }` envelope.

## Database (MongoDB)

The persistence layer is a first-class part of the design, not a detail hidden behind the API:

- **Storage model** — a `spendwise` database with `users` and `expenses` collections; expenses embed their fields (amount, category, date, note) and reference their owner by ObjectId. Collections and indexes are created by Mongoose on first write.
- **Indexes matched to queries** — `{ user: 1, date: -1 }` backs the default newest-first listing and date-range filters; `{ user: 1, category: 1 }` backs category filters and the summary's category grouping; a unique index on `users.email` backs login lookups and prevents duplicate registrations.
- **Aggregation for analytics** — the summary endpoint runs `$match`/`$group`/`$sort` pipelines inside MongoDB (overall totals, per-category totals, month-bucketed trend bounded to six months), so the API returns small aggregates instead of scanning documents into Node.js.
- **Connection handling** — one pooled Mongoose connection is opened at startup (failure aborts boot with a clear error) and closed on shutdown signals; tests swap the instance for `mongodb-memory-server` with a dropped database between suites.
- **Instance choice** — `MONGO_URI` alone selects local Community Server or a free Atlas cluster (setup steps in "Setting up MongoDB" above); no application code differs between them.

## Setting up MongoDB

The application needs one reachable MongoDB instance; pick either option below.

### Option A — local MongoDB Community Server

1. Download MongoDB Community Server for your OS from the official download centre (Windows/macOS/Linux installers are listed under "MongoDB Community Server").
2. Install it. On Windows the installer offers "Install MongoDB as a Service" — keep that checked; the service then starts automatically on port 27017. On macOS/Linux, follow the platform steps in the official installation docs.
3. Verify it is running:
   - Windows: open `services.msc` and check the `MongoDB Server` service, or run `Test-NetConnection 127.0.0.1 -Port 27017` in PowerShell (should print `True`).
   - Any OS: if you have MongoDB Compass or `mongosh` installed, connect to `mongodb://127.0.0.1:27017`.
4. Leave `MONGO_URI` in `backend/.env` as the default `mongodb://127.0.0.1:27017/spendwise`. Mongoose creates the `spendwise` database and collections automatically on first write; nothing to create by hand.

### Option B — MongoDB Atlas (free cluster, no local install)

1. Create a free account and build an M0 (free) cluster.
2. Under *Database Access*, create a database user and password.
3. Under *Network Access*, allow your current IP address (or 0.0.0.0/0 for a quick demo).
4. Click *Connect → Drivers*, copy the connection string (it looks like `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`), replace `<user>`/`<password>` with your database user credentials, and append the database name: `...mongodb.net/spendwise?retryWrites=true&w=majority`.
5. Put that full string into `MONGO_URI` in `backend/.env`.

Either way the API validates the connection at startup (`src/config/db.js`) and logs `[db] connected to ...`; if the URI is wrong the server exits with a clear startup error.

## Setup and installation

Requirements: Node.js >= 18, npm, and a MongoDB instance (local service or a free Atlas cluster).

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # set MONGO_URI and JWT_SECRET (any long random string)
npm run dev                 # API on http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # SPA on http://localhost:5173
```

The frontend calls `http://localhost:5000` by default; point `VITE_API_URL` elsewhere via `frontend/.env.local`. The backend allows browser calls from `http://localhost:5173` via `CLIENT_ORIGIN` in `backend/.env`.

Convenience from the repository root (see `package.json`):

```bash
npm run install:all    # installs backend + frontend dependencies
npm run dev:backend    # backend with nodemon
npm run dev:frontend   # Vite dev server
npm run test           # backend integration tests
```

## Running tests

```bash
cd backend
npm test                # Jest + Supertest against an in-memory MongoDB
```

No local MongoDB is needed for the suite; it boots its own instance per run.

## Screenshots / demonstration

Screenshots live in `docs/screenshots/` and are referenced here:

| View | Screenshot |
|---|---|
| Registration | `docs/screenshots/register.png` |
| Dashboard (stats, trend, category breakdown) | `docs/screenshots/dashboard.png` |
| Expenses screen (filters, pagination, edit modal) | `docs/screenshots/expenses.png` |

Capture them by running both dev servers, signing in and visiting each view (see commit messages for the phase in which the UI landed).

## Development approach and commit history

The application was built in documented phases, each pushed separately so the repository shows incremental progress rather than a single final dump:

| Commit theme | Phase |
|---|---|
| `chore: scaffold repository structure and documentation skeleton` | Phase 1 |
| `feat(backend): auth + expense REST API…` | Phase 2 |
| `test(backend): API integration suites…` | Phase 3 |
| `feat(frontend): React scaffold with auth…` | Phase 4 |
| `feat(frontend): dashboard with charts and expense management screens` | Phase 5 |
| `docs: final README with features, architecture, AI session notes` | Phase 6 |

## AI development experience

The Code0 AI coding assistant was used to support targeted improvements during the development of SpendWise. The interactions focused on code quality, maintainability, security review and test coverage. All suggested changes were reviewed against the existing application structure and requirements.


Documented activities (Code0 sessions):


1. **Controller structure review and refactoring (backend)** — the layered Express skeleton (config / models / validators / controllers / routes / middleware) was drafted with AI assistance, then the expense controller was refactored for readability and consistency (single filter-object construction, one shared sort map, reused validation chains) while preserving the API contract. *Independently verified:* each endpoint was exercised with live HTTP calls against a local MongoDB (register, login, CRUD, summary) and every response shape checked by hand before wiring tests around it. *Outcome:* working API committed in Phase 2.
2. **Security and error-handling review of the expense controller** — the controller was reviewed for security and correctness: user ownership validation on every read/write (so users only ever touch their own records), scoped queries, correct status codes and the centralised error middleware (400 + field details, 401, 404 ownership veil, 409 duplicates), compared line by line. *Independently verified:* negative-path tests (weak passwords, bad categories, malformed ObjectIds, unknown fields) and an additional pagination-clamping integration test were added and pass. *Outcome:* consistent, ownership-safe error envelopes across the API.
3. **Aggregation pipeline for the summary endpoint** — the `$group`-based totals/per-category/monthly-trend pipeline was AI-assisted and then manually traced against seeded data; an initial over-broad monthly window was caught in review and corrected to a six-month bound. *Independently verified:* a dedicated test seeds known amounts and asserts exact totals (180 / 150 / 30). *Outcome:* Phase 3 summary tests green.
4. **Bug found by the test suite — internal field leak** — integration tests revealed expense responses exposed the internal owner `user` ObjectId; the JSON transform fix was applied and re-run. *Independently verified:* the assertion asserting the field's absence passes, and manual API responses were re-inspected. *Outcome:* API contract cleaned before any frontend depended on it.
5. **React screens and dependency-free charts** — dashboard/expense-screen components and the CSS bar/share charts were AI-drafted, then reviewed for state-handling correctness (filter resets, pagination bounds, modal prefill) and rebuilt with `vite build`. *Independently verified:* production build compiles and each workflow was walked through in the browser. *Outcome:* Phase 5 UI committed.
