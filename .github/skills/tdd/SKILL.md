---
name: tdd
description: Guardrails and checklists for the Incubyte TDD Kata - Event Ticket Booking System assessment (FastAPI, PostgreSQL, React + TypeScript, Tailwind, JWT, TDD red-green-refactor, AI co-author commits, README with My AI Usage, prompts folder, submission). Use whenever working on any part of this kata, including planning, tests, endpoints, business rules, React UI, commits, README, prompts folder or submission, and proactively to check that nothing in the assessment guidelines is missed.
---

# Incubyte Event Ticket Booking Kata - Complete Guide
## Part 1: Overview


Purpose: make sure nothing in the assessment brief is missed. Keep the hard rules in mind, use the detailed checklists in Part 2 and the architecture in Part 3, and before submitting run the final audit in Part 2 section 4.

## Hard rules (violations can mean immediate rejection)

1. **Fresh repository.** New repo for this kata; first commit dated AFTER the assessment was received. Never reuse/adapt older Incubyte katas (Sweet Shop, Car Dealership).
2. **No plagiarism.** No code copied from other repos/developers. AI help is fine, but must be disclosed.
3. **AI co-author on EVERY commit where AI was used** (trailer format below).
4. **`prompts/` folder at repo root** with full, unedited AI chat history for EVERY session (exactly as the tool exports: .md/.json/.jsonl/.txt, or public share links). Do not summarise, edit or convert. Redacting credentials, personal info and local file paths is allowed. If a tool can't export, paste the full conversation into a file and name the tool.
5. **In-memory DB is not sufficient.** Use PostgreSQL, MongoDB or SQLite (file-based). Tests may use a separate test DB, but the app must run on a real persistent DB.
6. **TDD with visible Red-Green-Refactor in git history**, especially backend logic. Tests are committed BEFORE the implementation that makes them pass.

## Stack and architecture (decided)

- Backend: Python **FastAPI**. Database: **PostgreSQL** (real, persistent; not in-memory). Frontend: **React + TypeScript** SPA with HTML5, CSS3 and **Tailwind**.
- Auth: register + login, JWT-protected endpoints, `user` and `admin` roles.
- Architecture: layered monolith (router -> service -> repository), single monorepo. Full details are in Part 3. Read it before scaffolding, designing the schema, or implementing booking/cancel logic.

## Core spec at a glance

Event fields: unique ID, **unique event code**, name, venue, category (concert/conference/sports/theatre...), date & time, ticket price, seats available.

Endpoints (all but auth are protected):
- `POST /api/auth/register`, `POST /api/auth/login`
- `POST /api/events` (admin), `GET /api/events` (upcoming only), `GET /api/events/search` (name, venue, category, date range, price range), `PUT /api/events/:id` (admin), `DELETE /api/events/:id` (admin)
- `POST /api/events/:id/book` body `{ "tickets": n }`, `POST /api/events/:id/add-seats` body `{ "seats": n }` (admin)
- `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`

Business rules (each needs tests for happy path AND rejection path):
- Duplicate event code rejected with clear error on BOTH create and update.
- Tickets must be a whole number >= 1 and <= seats available; invalid -> clear error and seats unchanged (test non-integers, 0, negatives, strings, missing, over capacity).
- Past events cannot be booked.
- Booking record stores: user, event, ticket count, total price (price AT TIME OF BOOKING x tickets - later price edits must not change it), booking datetime, status (confirmed/cancelled).
- Cancel: only the booking's owner, only before event starts, marks cancelled, returns tickets to seats, cannot cancel twice.
- Booking decrements seats; add-seats increments (validate positive whole number; admin only).
- Think about concurrency: two simultaneous bookings must not oversell (atomic update / transaction).

Frontend must have: register/login forms; dashboard of upcoming events; search + filters; Book button with ticket-quantity chooser, **disabled when sold out or event started**; My Bookings page with Cancel button only on cancellable bookings; admin UI to add/update/delete events and add seats; attractive, responsive, good UX.

## Commit format (AI co-author)

Message, then TWO empty lines, then trailer. Example:

```
git commit -m "feat: implement user registration endpoint

Used an AI assistant to generate the initial boilerplate for the
controller and service, then manually added validation logic.


Co-authored-by: Claude <noreply@anthropic.com>"
```

Use the actual AI tool name for each commit (Claude, Copilot, ChatGPT, Gemini...). Use conventional prefixes: `test:` (red), `feat:`/`fix:` (green), `refactor:`. Commit small and often; the history should narrate the journey. Suggest a commit message whenever the user finishes a step, and remind them to add the trailer if AI was involved. For the red-green-refactor flow, see Part 2.

## README.md must contain

1. Clear project explanation
2. Local setup/run instructions for BOTH backend and frontend (prereqs, env vars, DB setup/migrations/seed, admin creation, run, run tests)
3. Screenshots of the final app in action
4. Section titled exactly **"My AI Usage"**: which AI tools, how each was used, and a reflection on AI's impact on workflow
5. Test report (results of the test suite, ideally with coverage numbers)
6. (Optional bonus) link to live deployment (Vercel/Netlify/Heroku/AWS...)

## Working style when assisting

- Start by asking which phase the user is in; then work test-first: propose failing tests, then minimal implementation, then refactor.
- Keep code clean: SOLID, layered (routes/controllers -> services -> repositories), meaningful names, helpful comments, centralized error handling, input validation.
- Remind the user they must be able to explain all AI-generated code and their AI usage in the interview.
- Never write `prompts/` content for them or edit exported history; just remind them to save each session's export as they go.

## Pre-submission audit (see Part 2, section 4)

Before the user submits, walk through Part 2 section 4 (Final audit) and report each item as done / missing. Also confirm the submission method:
- **Option 1:** public GitHub repo link.
- **Option 2:** `git bundle create <your-full-name>.bundle --all`, then `git bundle verify <your-full-name>.bundle` (must say okay), then upload at the provided link. Everything must be committed first.

---

## Part 2: Detailed Checklists

## 0. Setup
- [ ] New repo created; first commit dated after receiving the assessment
- [ ] Backend stack chosen (Node/TS, Python, or Ruby) and DB chosen (not in-memory)
- [ ] `prompts/` folder created at repo root from day one
- [ ] .gitignore (node_modules, .env, DB files, coverage output as appropriate); `.env.example` committed
- [ ] Monorepo layout e.g. `backend/`, `frontend/`, `prompts/`, `README.md`

## 1. Backend TDD plan (write test first for each; commit red, then green, then refactor)
1. Auth: register (validation, duplicate email, password hashing), login (wrong creds, JWT issued), auth middleware (missing/invalid/expired token -> 401), admin guard (non-admin -> 403)
2. Events create: required fields, unique event code (409/400 clear error), admin only
3. Events list: only upcoming events, sorted by date
4. Events search: name, venue, category, date range, price range, combinations, empty results
5. Events update: admin only, 404, duplicate code on update rejected (but same event keeping its own code is OK)
6. Events delete: admin only, 404 (decide + document behaviour for events with bookings)
7. Book: success decrements seats; tickets validation (integer, >=1, <= available; seats unchanged on failure); past event rejected; sold out rejected; 404 event; booking record fields incl. total price snapshot and status confirmed
8. Add seats: admin only, positive integer, increments seats
9. My bookings: only the caller's bookings
10. Cancel: owner only (403 otherwise), before event start only, sets cancelled, returns seats, double cancel rejected, 404
11. Concurrency / no overselling
12. Integration (API-level) tests with supertest/pytest client etc. plus unit tests of services

Red-Green-Refactor commit pattern example:
- `test: add failing test for duplicate event code on create` (RED)
- `feat: reject duplicate event codes` (GREEN)
- `refactor: extract event code uniqueness check into service` (REFACTOR)
Each AI-assisted commit carries the Co-authored-by trailer.

## 2. Frontend checklist
- [ ] Register + login forms with validation and error display; token stored and sent with requests; logout; route guards
- [ ] Dashboard listing upcoming events (cards), loading/empty/error states
- [ ] Search & filters: name, venue, category, date range, price range
- [ ] Book button -> quantity chooser; disabled if sold out or started; show total price; handle server errors
- [ ] My Bookings page: details (event, tickets, total, booked at, status); Cancel only when confirmed and event not started
- [ ] Admin UI (only visible to admins): create/edit/delete events, add seats
- [ ] Tailwind styling, responsive (mobile/tablet/desktop), polished UX (toasts, confirmations, skeletons)
- [ ] Frontend tests where sensible (React Testing Library/Vitest)

## 3. Docs and evidence
- [ ] README: explanation, backend+frontend setup, env vars, seeding admin user, running tests
- [ ] Screenshots committed (e.g. `docs/screenshots/`) and embedded in README
- [ ] Test report: pasted output and/or coverage summary (and report file) in README
- [ ] "My AI Usage" section: tools, how used, reflection
- [ ] Optional: deployed URL in README

## 4. Final audit (run before submitting)
- [ ] Repo is fresh and not derived from earlier katas; no copied code
- [ ] Git log shows frequent, descriptive commits with visible red-green-refactor
- [ ] `git log --format=%B | grep -c "Co-authored-by"` roughly matches number of AI-assisted commits; none missing the trailer (trailer preceded by two blank lines)
- [ ] `prompts/` contains EVERY AI session, unedited, as exported (or public share links); only credentials/personal info/local paths redacted
- [ ] All tests pass locally from a clean clone using README instructions
- [ ] No secrets committed (.env, JWT secret, DB passwords)
- [ ] All endpoints and business rules in the brief are implemented and tested
- [ ] README complete (all six items from SKILL.md)
- [ ] Submission: public GitHub link OR bundle created, `git bundle verify` says OK, uploaded at the given link
- [ ] Prepared to discuss AI usage and every design decision in the interview

---

## Part 3: Chosen Architecture: Layered Monolith (FastAPI + PostgreSQL + React/TypeScript)

Decision: one backend API, one React SPA, one PostgreSQL database, in a single monorepo. No microservices or event-driven design; the brief rewards TDD history, clean code and the business rules.

## Contents
1. Backend
2. PostgreSQL-specific points
3. Tables
4. Frontend
5. Decisions to make early
6. Build order

## 1. Backend (FastAPI)

Libraries
- SQLAlchemy 2.0 ORM + Alembic migrations; `psycopg` (v3) or `psycopg2-binary` driver
- Pydantic v2 schemas (validation, including the whole-number rule for tickets)
- `pyjwt` for tokens, `passlib[bcrypt]` for password hashing
- `pytest`, `pytest-cov`, `httpx`/FastAPI `TestClient`; `freezegun` or an injected clock for time-dependent rules
- PostgreSQL 16 via Docker Compose (`postgres:16` image, named volume, healthcheck)

Layout
```
backend/app/
  main.py
  core/          config, security (JWT, hashing), clock, exceptions
  db/            session, base, models/
  schemas/       pydantic DTOs
  repositories/  user, event, booking (DB access only)
  services/      auth, event, booking (ALL business rules live here)
  api/           routers + dependencies (current_user, require_admin)
backend/tests/   unit/ (services, mocked repos) and integration/ (API + test DB)
backend/alembic/
```
Flow: router -> service -> repository. Routers handle HTTP only; services hold every business rule; repositories hold queries only. Services receive repositories and the clock via FastAPI `Depends` (keeps them testable, satisfies SOLID).

## 2. PostgreSQL-specific points
- Default isolation is READ COMMITTED, so do not do read-then-write on seats without a lock or an atomic UPDATE.
- **Overselling:** inside one transaction, `SELECT ... FOR UPDATE` on the event row (`with_for_update()` in SQLAlchemy) then update seats; OR one atomic `UPDATE events SET seats_available = seats_available - :n WHERE id = :id AND seats_available >= :n` and reject if no row changed. Same approach on cancellation (return seats). Add a test firing concurrent bookings.
- **Money:** `NUMERIC(10,2)` (SQLAlchemy `Numeric(10, 2)`), never float. Keep Python values as `Decimal`.
- **Time:** use `TIMESTAMP WITH TIME ZONE` (`DateTime(timezone=True)`) for `starts_at`, `booked_at`, `cancelled_at`; compare against an injected clock returning timezone-aware UTC datetimes. Never mix naive and aware datetimes.
- **Constraints:** `UNIQUE` on `events.event_code` and `users.email`; also check in the service so users get a clear error rather than a raw DB error; `CHECK (seats_available >= 0)`.
- **Test DB:** a separate PostgreSQL database for tests (e.g. `ticketing_test`); create tables (or run Alembic) before the suite, roll back/truncate per test. Do NOT use SQLite for tests (locking, numeric and timezone behaviour differ from PostgreSQL).
- **Concurrency test:** use separate sessions/connections (threads) so row locks are actually exercised; assert seats never go below 0 and total booked tickets <= capacity.
- **Config:** `DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/ticketing` in `.env`, with `.env.example` committed.
- **Deployment bonus:** free hosted Postgres is easy (Neon, Supabase, Render); document the connection string setup in the README.

## 3. Tables
- `users`: id, name, email (unique), password_hash, role (`user`|`admin`), created_at
- `events`: id, event_code (unique), name, venue, category, starts_at, ticket_price, seats_available, created_at, updated_at
- `bookings`: id, user_id, event_id, tickets, unit_price, total_price, booked_at, status (`confirmed`|`cancelled`), cancelled_at

Store `unit_price` and `total_price` on the booking so later price edits never change old bookings.

## 4. Frontend (React + TypeScript)
- Vite, Tailwind, React Router, TanStack Query for server state; small Context for auth with token in `localStorage`.
- Typed API client layer; no component calls `fetch` directly.
```
frontend/src/
  api/         typed client + per-resource modules
  auth/        AuthContext, ProtectedRoute, AdminRoute
  pages/       Login, Register, Events, MyBookings, admin/
  components/  EventCard, SearchFilters, BookDialog, ...
  types/       interfaces mirroring backend schemas
```
- Optionally generate TS types from FastAPI's OpenAPI schema (`openapi-typescript`) so frontend and backend types cannot drift.
- Vitest + React Testing Library: Book button states, quantity validation, Cancel button visibility.

## 5. Decisions to make early (record each in the README)
1. Errors: one JSON shape everywhere, e.g. `{ "detail": "...", "code": "EVENT_CODE_EXISTS" }`; use 400, 401, 403, 404, 409 consistently.
2. Admin creation: seed from env vars or a script; registration only creates normal users.
3. Deleting an event that has bookings: block or cascade - choose and document.
4. Event list: page size and default sort (soonest first); filters live on `/api/events/search`.
5. CORS: allow the Vite dev origin only.

## 6. Build order (gives a clean red-green-refactor history)
1. Repo scaffold, Docker Compose, test setup, health endpoint test
2. Auth: register, login, JWT dependency, admin guard
3. Event create with unique event code rule
4. Event list (upcoming only), then search, update, delete
5. Booking with all ticket rules and seat decrement
6. Add seats, my bookings, cancel
7. Concurrency tests
8. Frontend, then README, screenshots, test report, `prompts/` folder