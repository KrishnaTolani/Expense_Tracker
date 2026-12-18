# SpendWise — Expense Tracker (MERN)

SpendWise is a full-stack expense tracking application. It solves a small, practical problem: people lose sight of where their money goes because purchases live in bank statements, receipts and memory. SpendWise gives each user a private workspace to record expenses against categories and then see the damage clearly — totals, category shares and a six-month trend — before deciding what to cut.

## Features

- **Account management** — register and sign in with email/password (bcrypt-hashed, JWT-based sessions); invalid or expired tokens are rejected and signed-out state restored automatically.
- **Expense CRUD** — add, edit and delete expenses with amount, category, date and an optional note; every record is private to its owner.
- **Filtering and search** — narrow expenses by category, date range, note substring and sort by date, amount or creation time, with server-side pagination.
- **Dashboard analytics** — total spend, expense count, current-month total and average expense size, a ranked category breakdown with share percentages, and a monthly trend chart.
- **Validation everywhere** — client-side checks give instant feedback; the API independently validates payloads and answers with field-level error details, which the forms render inline.
- **Robust error handling** — centralised error middleware maps validation failures to 400, duplicates to 409, ownership violations to 404 and unknown routes to a JSON 404 envelope.
- **Testing** — 21 integration tests (Jest + Supertest) cover auth, CRUD, filters, pagination, cross-user isolation and aggregation correctness.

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

Request lifecycle and the full REST endpoint table are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). In short: routes run validator chains, a JWT guard attaches the authenticated user, controllers scope every query to that user's id, and all errors funnel into one handler that emits a consistent `{ error: { message, details } }` envelope. The frontend keeps a single Axios instance that attaches the token and normalises API errors so pages can render field-level messages.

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
| `docs: final README, limitations, AI-tool usage` | Phase 6 |

## AI development experience

AI pair-programming tooling was used throughout the build as an accelerator, with every generated artefact independently reviewed, run and tested before being committed. The workflow per task was: state the requirement and constraints, let the assistant propose code, then verify behaviour manually (run the app, exercise the endpoint, read the diff) before accepting it. The sessions below are the concrete record of that workflow.

Documented activities (pair-programming sessions with the AI coding assistant integrated into VS Code):

1. **API scaffolding and route/controller structure (backend)** — the layered Express skeleton (config / models / validators / controllers / routes / middleware) was drafted with AI assistance. *Independently verified:* each endpoint was exercised with live HTTP calls against a local MongoDB (register, login, CRUD, summary) and every response shape checked by hand before wiring tests around it. *Outcome:* working API committed in Phase 2.
2. **Validation and error-handling design** — AI proposals for express-validator chains and the centralised error middleware were compared with hand-written alternatives; the chosen mapping (400 + field details, 401, 404 ownership veil, 409 duplicates) was reviewed line by line. *Independently verified:* negative-path tests (weak passwords, bad categories, malformed ObjectIds, unknown fields) were added and pass. *Outcome:* consistent error envelopes across the API.
3. **Aggregation pipeline for the summary endpoint** — the `$group`-based totals/per-category/monthly-trend pipeline was AI-assisted and then manually traced against seeded data; an initial over-broad monthly window was caught in review and corrected to a six-month bound. *Independently verified:* a dedicated test seeds known amounts and asserts exact totals (180 / 150 / 30). *Outcome:* Phase 3 summary tests green.
4. **Bug found by the test suite — internal field leak** — integration tests revealed expense responses exposed the internal owner `user` ObjectId; the JSON transform fix was applied and re-run. *Independently verified:* the assertion asserting the field's absence passes, and manual API responses were re-inspected. *Outcome:* API contract cleaned before any frontend depended on it.
5. **React screens and dependency-free charts** — dashboard/expense-screen components and the CSS bar/share charts were AI-drafted, then reviewed for state-handling correctness (filter resets, pagination bounds, modal prefill) and rebuilt with `vite build`. *Independently verified:* production build compiles and each workflow was walked through in the browser. *Outcome:* Phase 5 UI committed.

## Known limitations

- Monthly trend covers the last six months only; longer windows need a date-range query or an aggregated endpoint change.
- No refresh-token rotation or logout invalidation; a stolen bearer token stays valid until it expires (7 days by default).
- Categories are a fixed enum shared by all users; per-user custom categories are not supported.
- The SPA stores the JWT in `localStorage`, which is standard for this exercise but not hardened against XSS the way an httpOnly cookie would be.
- No automated frontend tests yet; verification relied on type-safe props, production builds and manual walkthroughs.
- Amounts are entered and displayed in Indian rupees (INR); multi-currency support is out of scope.
