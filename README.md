# GripSync v1

GripSync is a gym class booking system built as a backend-focused project to demonstrate clean API design, scalable architecture, and real-world problem solving.

This project prioritises clarity, correctness, and extensibility over unnecessary complexity. A fully functional React frontend is included to make the system usable end-to-end.

---

## 🛠 Running Locally

**Backend**
```bash
# Requires Go and a running Postgres instance
# Set DATABASE_URL and JWT_SECRET in a .env file
go run cmd/api/main.go
```

**Frontend**
```bash
cd web
npm install
npm run dev      # development server
# or
npm run build    # production build → web/dist/
```

---

## 🚀 Overview

GripSync allows users to:

- Register and authenticate securely
- Create or join gyms
- Define recurring class templates
- Generate schedules dynamically
- Book and manage class attendance

The system models a real-world gym environment with clear domain boundaries and relationships.

---

## 🧠 Design Philosophy

### 1. Domain-driven structure

Instead of grouping code by technical concern, the backend is organised by domain:

```
internal/
  auth/
  gym/
  classes/
  schedule/
  bookings/
  admin/
```

Each package owns its own logic, handlers, and database interactions. This keeps the system modular, readable, and scalable as features grow.

---

### 2. Clear separation of responsibilities

The system distinguishes between:

- **Class Templates** → recurring definitions (e.g. "BJJ Monday 18:00")
- **Class Sessions** → actual bookable instances
- **Bookings** → user attendance

This avoids common pitfalls like duplicating schedule logic or overloading a single table with multiple concerns.

---

### 3. "Generate on demand" scheduling

Instead of pre-generating infinite sessions or relying on background jobs, the system uses:

```go
EnsureSessions()
```

This runs when a schedule is requested and:

- Cleans up expired sessions
- Generates sessions up to +8 weeks ahead
- Relies on a database uniqueness constraint to prevent duplicates

```sql
UNIQUE (gym_id, start_datetime)
```

This approach keeps the system simple, deterministic, and stateless — no cron jobs required for MVP.

---

### 4. Database-first design (sqlc)

All queries are written in raw SQL and compiled using [sqlc](https://sqlc.dev/).

Benefits:
- Type-safe database access
- No ORM abstraction leaks
- Full control over queries and performance

```sql
-- name: GetSessionsByGymAndRange :many
SELECT ...
```

This enforces a clean contract between application logic and persistence.

---

### 5. Stateless authentication (JWT)

Authentication is handled via JWTs:

- Issued on login
- Contain user ID in `sub` claim
- Validated on each request via middleware

```go
AuthMiddleware(secret)(handler)
```

This allows clean route protection, no session storage, and horizontal scalability.

---

### 6. Context-based request flow

Authenticated user data is injected into request context:

```go
ctx := context.WithValue(...)
```

Handlers retrieve it via:

```go
auth.GetUserIDFromContext(ctx)
```

This avoids global state and keeps handlers composable.

---

### 7. RESTful API design

Routes are structured around resources:

```
POST   /auth/register
POST   /auth/login

POST   /gyms
POST   /gyms/{gym_id}/join

GET    /gyms/{gym_id}/schedule

POST   /sessions/{session_id}/book
DELETE /sessions/{session_id}/book

GET    /me/bookings
```

Key decisions:
- Booking is session-based, not gym-based
- `/me` is used for authenticated user resources
- Clear separation between creation and membership flows

---

### 8. Data integrity enforced at the database level

Instead of relying purely on application logic, constraints are enforced in Postgres:

- Unique user emails
- One owner per gym
- One booking per user per session

```sql
UNIQUE (user_id, session_id)
```

This ensures correctness even under concurrent access.

---

### 9. Incremental complexity (MVP-first)

The system intentionally avoids premature optimisation — no background workers, no caching layer, no microservices. Instead, it focuses on:

**Correctness → Simplicity → Extensibility**

This makes it easy to evolve into background session generation, race-safe booking transactions, waitlists, and real-time updates.

---

## 🖥 Frontend

The frontend is a single-page React application. It was not the primary focus of this project, but was built to a production-ready standard to demonstrate the full stack working end-to-end.

**Stack:** React 18, Vite, Tailwind CSS

**Key pages:**
- **Auth** — login and registration with JWT storage
- **Dashboard** — gym overview with owner/member context
- **Schedule** — 7-day calendar grid with per-class booking
- **Bookings** — member booking history with cancellation; owner view of all gym bookings
- **Class Templates** — owner-only CRUD for recurring class definitions

**Design decisions:**
- No routing library — page state is managed with a single `page` string in `App.jsx`, which is sufficient for an MVP and avoids unnecessary dependency overhead
- The `api.js` service layer centralises all fetch calls and token handling, keeping components free of HTTP concerns
- Owner and member views are conditionally rendered from shared page components based on `gym_role` stored in `localStorage`, reflecting the same role model enforced by the backend
- UI built around the API's domain model directly — no client-side state management library needed at this scale

---

## ⚙️ Key Technical Decisions

**Why not an ORM?**
Using sqlc keeps SQL explicit and avoids hidden behaviour, which is critical for correctness in relational systems.

**Why sessions instead of generating schedule on the fly?**
Because bookings require a stable entity to reference. Sessions act as the source of truth for attendance.

**Why not cron jobs for scheduling?**
For an MVP, "generate on read" avoids infrastructure complexity while still being reliable.

**Why JWT instead of sessions?**
Stateless authentication simplifies scaling and removes the need for server-side session storage.

**Why separate bookings into its own domain?**
Bookings represent a distinct concern — capacity, attendance, cancellations. Keeping it isolated avoids tight coupling with scheduling logic.

---

## 🧪 Current Limitations (Intentional)

- Booking is not yet fully race-condition safe
- No pagination on schedules
- No role-based access middleware (beyond simple checks)
- No refresh tokens (short-lived JWT only)

These were consciously deferred to keep the MVP focused.

---

## 📈 Future Improvements

- Transactional booking (`SELECT FOR UPDATE`)
- Background job for session generation
- Waitlist system
- Role-based permissions middleware
- Frontend state management improvements (if scope grows)

---

## 💡 What this project demonstrates

This project is less about features and more about:

- Structuring a backend system cleanly
- Modelling real-world relationships correctly
- Making pragmatic engineering decisions
- Writing maintainable, scalable code

---

## 🏁 Final Note

GripSync v1 is a deliberately scoped MVP designed to reflect how I approach backend engineering:

> Simple systems, built correctly, that can scale when needed.
