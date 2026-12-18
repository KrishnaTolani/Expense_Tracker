# SpendWise — Expense Tracker (MERN)

A full-stack expense tracking application built with MongoDB, Express.js, React.js and Node.js.

SpendWise solves a practical problem: keeping day-to-day spending under control. Users register, sign in and record expenses against categories, then see where their money goes through totals, per-category breakdowns and a monthly trend.

## Repository layout

```
Expense_Tracker/
├── backend/    Node.js + Express.js REST API (MongoDB via Mongoose)
├── frontend/   React.js single-page application (Vite)
└── docs/       architecture notes
```

## Development progress

- **Phase 1 (done)** — repository scaffold, documentation skeleton.
- **Phase 2 (done)** — backend API: JWT auth (register/login/me), expense CRUD with filtering, pagination, sorting, aggregation-based summary, layered Express structure, validation and centralised error handling.
- **Phase 3 (done)** — backend integration tests: 21 Jest + Supertest cases over an in-memory MongoDB, covering auth (register/login/me, token rejection), expense CRUD, filtering, pagination metadata, ownership isolation between users, aggregation summary and error envelopes.
- **Phase 4 (done)** — React (Vite) frontend scaffold: Axios API client with JWT header and error normalisation, auth context with token persistence and profile bootstrap, protected routing, navbar, login and registration pages with client-side validation plus server field errors surfaced inline.
- **Phase 5 (done)** — dashboard and expense management UI: stat cards (total, this month, average), monthly trend bar chart, per-category share breakdown, recent-expenses table, and a full expenses screen with category/date-range/note-search filters, sorting, pagination, and a create/edit modal with delete confirmation. Charts are dependency-free CSS components.
- **Phase 6 (next)** — final documentation (features, architecture, AI-tool usage write-up, screenshots) and end-to-end verification.
- **Phase 6 (planned)** — final documentation, AI-tool usage write-up, screenshots.

The full feature list, setup instructions, screenshots and the AI development experience section are completed in the final phase of the README (see git history for the phase-by-phase build).

## Backend quick start

```bash
cd backend
npm install
cp .env.example .env      # adjust MONGO_URI / JWT_SECRET if needed
npm run dev               # http://localhost:5000
```

Requires Node.js >= 18 and a reachable MongoDB instance (local or Atlas).

Frontend quick start:

```bash
cd frontend
npm install
npm run dev           # http://localhost:5173
```

The SPA expects the backend on `http://localhost:5000`; override with `VITE_API_URL` in `frontend/.env.local`.

Run the backend test suite (uses an in-memory MongoDB, no local database needed):

```bash
npm test
```

REST API summary and architecture details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
