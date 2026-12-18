# Architecture

## High level

- **frontend/** — React SPA (Vite). Talks to the REST API over HTTP with Axios; a JWT is stored client-side and sent as a Bearer token.
- **backend/** — Express REST API. Layered structure: routes -> validators -> controllers -> models, with shared middleware (auth, centralised error handling).

## Backend layout

```
backend/
├── scripts/            one-off maintenance scripts (e.g. smoke-data cleanup)
├── src/
│   ├── config/         env.js (validated env access), db.js (Mongo connection)
│   ├── models/         Mongoose schemas (User, Expense) with schema-level validation
│   ├── validators/     express-validator rule chains per route group
│   ├── controllers/    request handlers (auth, expenses)
│   ├── routes/         Express routers, mounted under /api
│   ├── middleware/     requireAuth (JWT), validate (collector), errorHandler
│   ├── utils/          ApiError helper class
│   ├── app.js          Express app factory (CORS, JSON body limit, routes, errors)
│   └── server.js       bootstrap: connect DB, listen, graceful shutdown
└── tests/              API integration tests (Jest + Supertest)
```

## Request lifecycle

1. `server.js` connects to MongoDB, then starts the Express app.
2. CORS and `express.json` (100 kb limit) run first; requests are logged with morgan outside tests.
3. A route runs its validator chain; failures return `400` with a field -> message map.
4. `requireAuth` verifies the JWT (for `/api/expenses/*`) and attaches the user to `req.user`.
5. The controller queries Mongoose scoped to `req.user._id`, so users can only read or modify their own documents.
6. All errors funnel into the central error handler: CastError -> 400, ValidationError -> 400 with details, duplicate key -> 409, ApiError -> its status, anything else -> 500 (stack shown only in development).

## REST API

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | no | Liveness probe |
| POST | `/api/auth/register` | no | Create account, returns JWT |
| POST | `/api/auth/login` | no | Sign in, returns JWT |
| GET | `/api/auth/me` | JWT | Current user profile |
| GET | `/api/expenses` | JWT | List expenses (filters: category, from, to, search; pagination; sort) |
| GET | `/api/expenses/summary` | JWT | Totals, per-category and monthly aggregates |
| GET | `/api/expenses/categories` | JWT | Allowed category list |
| POST | `/api/expenses` | JWT | Create expense |
| GET | `/api/expenses/:id` | JWT | Fetch one expense |
| PUT | `/api/expenses/:id` | JWT | Update expense |
| DELETE | `/api/expenses/:id` | JWT | Delete expense |

## Data model

- **User**: name, unique lowercase email, bcrypt password hash (never returned by the API).
- **Expense**: user reference, amount (0.01–1,000,000), category (enum of 9), date, note (max 200 chars). Compound indexes on `{user, date}` and `{user, category}` back the list and summary queries.

## Frontend layout

```
frontend/src/
├── api/        client.js (Axios instance, JWT header, error normalisation)
│               auth.js, expenses.js (typed endpoint wrappers)
├── context/    AuthContext.jsx (session state, login/register/logout)
├── components/ Navbar, ProtectedRoute, Field, StatCard, TrendChart,
│               CategoryBreakdown, ExpenseForm (create/edit modal)
├── pages/      route-level views (Login, Register, Dashboard, Expenses)
├── lib/        currency/date formatting helpers
├── App.jsx     route table with auth guards
├── main.jsx    entry point wiring Router + AuthProvider
└── styles.css  shared design tokens and component styles
```

The frontend reads `VITE_API_URL` (see `frontend/.env.example`) and defaults to `http://localhost:5000`.
