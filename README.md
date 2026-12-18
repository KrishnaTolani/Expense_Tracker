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
- **Phase 4/5 (planned)** — React frontend: auth pages, dashboard with charts, expense management screens.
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

Run the backend test suite (uses an in-memory MongoDB, no local database needed):

```bash
npm test
```

REST API summary and architecture details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
