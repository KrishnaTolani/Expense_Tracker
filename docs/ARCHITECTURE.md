# Architecture (living document)

## High level

- **frontend/** — React SPA (Vite). Talks to the API over HTTP with Axios; JWT stored in localStorage and sent as a Bearer token.
- **backend/** — Express REST API. Layered structure: routes -> controllers -> models, with shared middleware (auth, validation, errors).

## Backend layout (planned)

```
backend/
├── src/
│   ├── config/        environment + Mongo connection
│   ├── models/        Mongoose schemas (User, Expense)
│   ├── controllers/   request handlers
│   ├── routes/        Express routers
│   ├── middleware/    auth guard, validation, centralised error handler
│   └── server.js      bootstrap (app + DB + listen)
└── tests/             API integration tests (Jest + Supertest)
```

This document is updated as phases land.
