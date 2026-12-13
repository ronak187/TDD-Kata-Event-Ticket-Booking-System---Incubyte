# Eventide Backend

REST API for the Eventide ticket booking system, built with **FastAPI**, **SQLAlchemy 2.0** and **PostgreSQL**, using JWT authentication and a layered architecture.

← [Project README](../README.md) · [Frontend README](../frontend/README.md)

---

## Table of contents

1. [Tech stack](#tech-stack)
2. [Setup](#setup)
3. [Running the API](#running-the-api)
4. [Project structure](#project-structure)
5. [Design decisions](#design-decisions)
6. [API reference](#api-reference)
7. [Business rules](#business-rules)
8. [Testing](#testing)
9. [Configuration](#configuration)
10. [Troubleshooting](#troubleshooting)

---

## Tech stack

| Purpose | Library |
|---|---|
| Web framework | FastAPI, Uvicorn |
| Database access | SQLAlchemy 2.0, psycopg 3 |
| Migrations | Alembic |
| Validation and settings | Pydantic v2, pydantic-settings, email-validator |
| Authentication | PyJWT (tokens), bcrypt (password hashing) |
| Testing | pytest, pytest-cov, httpx |

---

## Setup

### Prerequisites

- Python 3.11+ (developed on 3.14)
- PostgreSQL 14+ running locally

### 1. Create the databases

```sql
CREATE USER ticketing WITH PASSWORD 'ticketing';
CREATE DATABASE ticketing OWNER ticketing;
CREATE DATABASE ticketing_test OWNER ticketing;
```

Check the connection:

```bash
psql -U ticketing -d ticketing -h localhost -c "SELECT 1;"
```

### 2. Install dependencies

```bash
cd backend
python -m venv venv
# Windows (PowerShell):  venv\Scripts\Activate.ps1
# macOS / Linux:         source venv/bin/activate
pip install -r requirements.txt
```

### 3. Configure the environment

```bash
cp .env.example .env     # Windows: copy .env.example .env
```

```ini
DATABASE_URL=postgresql+psycopg://ticketing:ticketing@localhost:5432/ticketing
TEST_DATABASE_URL=postgresql+psycopg://ticketing:ticketing@localhost:5432/ticketing_test
JWT_SECRET=replace-with-a-long-random-string-of-at-least-32-characters
JWT_EXPIRE_MINUTES=60
CORS_ORIGINS=http://localhost:5173
```

Generate a secret with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. `.env` is git-ignored.

### 4. Create the tables

```bash
alembic upgrade head
```

### 5. Create an admin and demo data

The API deliberately cannot create admins, so nobody can grant themselves admin rights.

```bash
python -m scripts.create_admin "Admin" admin@example.com "StrongPass123"
python -m scripts.seed_events        # optional: demo events for the UI
```

---

## Running the API

```bash
uvicorn app.main:app --reload
```

| URL | What |
|---|---|
| http://localhost:8000/docs | Swagger UI (try endpoints, use the **Authorize** button with a token) |
| http://localhost:8000/redoc | ReDoc |
| http://localhost:8000/health | Health check |

Quick smoke test:

```bash
# register, then log in
curl -X POST localhost:8000/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Asha Rao","email":"asha@example.com","password":"StrongPass123"}'

curl -X POST localhost:8000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"asha@example.com","password":"StrongPass123"}'
```

Use the returned `access_token` as `Authorization: Bearer <token>`.

---

## Project structure

```
backend/
├── app/
│   ├── main.py                 App creation, CORS, error handler, routers
│   ├── core/
│   │   ├── config.py           Settings loaded from the environment
│   │   ├── database.py         Engine, session factory, get_db dependency
│   │   ├── security.py         Password hashing and JWT create/decode
│   │   └── errors.py           Domain errors, each mapped to an HTTP status
│   ├── models/                 SQLAlchemy models: User, Event, Booking
│   ├── schemas/                Pydantic request and response models
│   ├── repositories/           The only code that runs SQL
│   ├── services/               Business rules (no FastAPI imports)
│   └── api/
│       ├── deps.py             get_current_user, require_admin, service factories
│       └── routes/             auth.py, events.py, bookings.py
├── alembic/                    Database migrations
├── scripts/                    create_admin.py, seed_events.py
├── tests/
│   ├── unit/                   Services, schemas and security, with fakes
│   └── integrations/           Repositories, HTTP API, concurrency (real PostgreSQL)
├── .env.example
├── pytest.ini
└── requirements.txt
```

### Layers

| Layer | Responsibility | Depends on |
|---|---|---|
| **Routes** | Parse the request, call one service, shape the response, declare access (`get_current_user` / `require_admin`) | services, schemas |
| **Services** | Every business rule. Raise domain errors. Clock is injectable for tests. | repositories (by interface) |
| **Repositories** | SQL and transactions. Translate database errors into domain errors. | SQLAlchemy |
| **Core error handler** | Turns any `DomainError` into `{"detail": "..."}` with the right status | none |

Because services never import FastAPI and take their repositories as arguments, they can be unit-tested with in-memory fakes (Dependency Inversion), and the database can change without touching a business rule.

---

## Design decisions

**No overselling.** Reserving seats is one atomic statement:

```sql
UPDATE events SET seats_available = seats_available - :n
WHERE id = :id AND seats_available >= :n AND starts_at > :now
RETURNING price
```

If no row comes back, nothing was reserved. The booking row is inserted in the **same transaction**, so seats and booking succeed or fail together. A `CHECK (seats_available >= 0)` constraint is a last line of defence.

**Price snapshot.** The price comes from the same `UPDATE ... RETURNING`, so `total_price` is exactly the price in force at the moment seats were reserved. Editing the event price later does not change existing bookings.

**No double cancellation.** `cancel` loads the booking with `SELECT ... FOR UPDATE`. Two simultaneous cancels run one after the other; the second sees `cancelled` and fails, so seats are returned exactly once.

**Strict validation before any write.** `tickets` and `seats` must be real integers: `"2"`, `2.0`, `true` and `null` are rejected by the schema (422) and again by the service. Invalid requests never touch `seats_available`.

**Access control.** Every `/api/events*` and `/api/bookings*` route has the `get_current_user` dependency. Admin routes add `require_admin`. The role is read from the **database** on each request, never trusted from the token, so a demoted admin loses access immediately. Cancelling another user's booking returns `403`.

**Time.** All timestamps are timezone-aware UTC. Request datetimes must include a timezone offset.

**Errors.** Domain errors become `{"detail": "<message>"}`. Pydantic validation errors keep FastAPI's standard `422` shape (`detail` is a list of `{loc, msg}`).

**Database errors are translated precisely.** Only a PostgreSQL *unique violation* (SQLSTATE `23505`) becomes "duplicate event code"; a foreign-key violation becomes "event has bookings"; anything else is re-raised so real bugs are not disguised.

**Passwords.** bcrypt, with a 72-**byte** limit (bcrypt ignores the rest). Login returns the same error for an unknown email and a wrong password, so accounts cannot be probed.

---

## API reference

Base URL `http://localhost:8000`. Authenticated requests send `Authorization: Bearer <token>`.

### Auth

| Endpoint | Access | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | public | `201` user (no password) | `409` email exists · `422` invalid |
| `POST /api/auth/login` | public | `200` token and user | `401` wrong credentials · `422` invalid |

```jsonc
// POST /api/auth/register
{ "name": "Asha Rao", "email": "asha@example.com", "password": "StrongPass123" }

// POST /api/auth/login → 200
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": { "id": 1, "name": "Asha Rao", "email": "asha@example.com", "role": "user" }
}
```

New accounts are always `user`; a `role` sent in the body is ignored.

### Events

| Endpoint | Access | Success | Errors |
|---|---|---|---|
| `POST /api/events` | **admin** | `201` event | `401` · `403` · `409` duplicate code · `422` |
| `GET /api/events` | user | `200` upcoming events, soonest first | `401` |
| `GET /api/events/search` | user | `200` matching upcoming events | `400` inverted range · `401` · `422` |
| `PUT /api/events/{id}` | **admin** | `200` event | `401` · `403` · `404` · `409` · `422` |
| `DELETE /api/events/{id}` | **admin** | `204` | `401` · `403` · `404` · `409` has bookings |
| `POST /api/events/{id}/add-seats` | **admin** | `200` event | `401` · `403` · `404` · `422` |

```jsonc
// POST /api/events
{
  "code": "rock-2030",             // letters, digits, - and _; saved upper-case
  "name": "Rock Night",
  "venue": "City Arena",
  "category": "concert",           // saved lower-case
  "starts_at": "2030-05-01T18:00:00+05:30",   // must include a timezone
  "ends_at": null,                 // optional; must be after starts_at
  "price": 499.50,                 // >= 0, at most 2 decimals
  "seats_available": 100           // whole number >= 0
}
```

`PUT` is a partial update. Send only the fields to change; `"ends_at": null` clears the end time. Seats cannot be edited here: they change through bookings, cancellations and `add-seats`.

```jsonc
// POST /api/events/{id}/add-seats
{ "seats": 50 }
```

**Search** query parameters (all optional, combinable, AND logic):

| Parameter | Meaning |
|---|---|
| `name`, `venue` | Case-insensitive "contains" (`%` and `_` are treated literally) |
| `category` | Exact match, case-insensitive |
| `date_from`, `date_to` | `YYYY-MM-DD`, UTC, both inclusive (`date_to` covers the whole day) |
| `min_price`, `max_price` | Inclusive price range |

```
GET /api/events/search?category=concert&max_price=1500&date_from=2030-05-01
```

An inverted range (`date_from` after `date_to`, or `min_price` above `max_price`) returns `400`.

Event response:

```jsonc
{
  "id": 1, "code": "ROCK-2030", "name": "Rock Night", "venue": "City Arena",
  "category": "concert", "starts_at": "2030-05-01T12:30:00Z", "ends_at": null,
  "price": 499.5, "seats_available": 100,
  "created_at": "...", "updated_at": "..."
}
```

### Bookings

| Endpoint | Access | Success | Errors |
|---|---|---|---|
| `POST /api/events/{id}/book` | user | `201` booking | `401` · `404` · `409` sold out / not enough seats / event started · `422` invalid count |
| `GET /api/bookings/me` | user | `200` own bookings, newest first | `401` |
| `POST /api/bookings/{id}/cancel` | **owner only** | `200` cancelled booking | `401` · `403` not yours · `404` · `409` already cancelled / event started |

```jsonc
// POST /api/events/{id}/book
{ "tickets": 2 }

// → 201
{
  "id": 42, "user_id": 1, "tickets": 2, "total_price": 999.0,
  "status": "confirmed", "booked_at": "...", "cancelled_at": null,
  "can_cancel": true,
  "event": { "id": 1, "code": "ROCK-2030", "name": "Rock Night", "venue": "City Arena", "starts_at": "..." }
}
```

`can_cancel` is computed by the server (confirmed **and** the event has not started), so the UI never shows a Cancel button that would fail.

### Error examples

```jsonc
// 409
{ "detail": "Only 3 seat(s) available" }

// 422 (validation)
{ "detail": [ { "loc": ["body", "tickets"], "msg": "Input should be a valid integer", "type": "int_type" } ] }
```

---

## Business rules

| Rule | Enforced in |
|---|---|
| Event code is unique (create **and** update, case-insensitive) | `EventService`, plus a database `UNIQUE` constraint |
| Tickets are a whole number ≥ 1 and ≤ seats available; invalid requests leave seats unchanged | `BookRequest` schema, `BookingService.book`, atomic `reserve_seats` |
| Past or started events cannot be booked | `BookingService.book`, `reserve_seats` (`starts_at > now`) |
| Booking stores user, event, tickets, total price (price × tickets at booking time), booking time, status | `Booking` model, `BookingService.book` |
| Only the owner can cancel; only before the event starts; tickets return to the event; no double cancel | `BookingService.cancel` with a row lock |
| Admin-only create / update / delete / add-seats | `require_admin` dependency |
| Events with bookings cannot be deleted | `ON DELETE RESTRICT` foreign key, mapped to `409` |
| `ends_at` must be after `starts_at` | schema, service (on updates) and a `CHECK` constraint |

---

## Testing

Tests use a **real PostgreSQL database** (`TEST_DATABASE_URL`), never an in-memory one. The schema is created once per run. Each test then runs inside a transaction that is rolled back, so tests are isolated and fast.

```bash
python -m pytest -v                                         # everything
python -m pytest tests/unit -v                              # fast, no database
python -m pytest tests/integrations -v                      # repositories + HTTP API
python -m pytest --cov=app --cov-report=term-missing        # with coverage
python -m pytest --cov=app --cov-report=html                # HTML report in htmlcov/
```

<!-- TODO: keep this table in sync with the files that exist in your tests/ folder. -->

| Level | Files | What they prove |
|---|---|---|
| Unit | `test_security`, `test_auth_service`, `test_event_service`, `test_event_service_add_seats`, `test_booking_service`, `test_schemas` | Business rules with fake repositories and a controllable clock |
| Integration | `test_database`, `test_event_repository`, `test_event_repository_constraints`, `test_booking_repository` | Real SQL: search filters, atomic reservation, rollback, constraint handling |
| API | `test_auth_api`, `test_auth_dependencies`, `test_events_api`, `test_booking_api`, `test_cors` | Every endpoint, status code and access level (401 / 403 / 404 / 409 / 422) |
| Concurrency | `test_booking_concurrency` | Simultaneous bookings never oversell; simultaneous cancels return seats once |

The concurrency tests use real threads with their own committed sessions (so they cannot use the rollback fixture) and clean up the rows they create.

### Latest results

<!-- TODO: paste your real output. -->

```
<paste the pytest summary and coverage table here>
```

---

## Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | yes | none | App database, e.g. `postgresql+psycopg://user:pass@localhost:5432/ticketing` |
| `TEST_DATABASE_URL` | for tests | none | A **different** database used only by pytest |
| `JWT_SECRET` | yes | none | HMAC signing key, at least 32 characters |
| `JWT_EXPIRE_MINUTES` | no | `60` | Token lifetime |
| `CORS_ORIGINS` | no | `http://localhost:5173` | Comma-separated allowed browser origins |

---

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `password authentication failed` | The user or password in `DATABASE_URL` does not match the PostgreSQL user you created |
| `database "ticketing" does not exist` | Run the `CREATE DATABASE` statements from [Setup](#setup) |
| `connection refused` | PostgreSQL is not running, or the port in `.env` is wrong |
| `relation "users" does not exist` | Run `alembic upgrade head` (or, for tests, make sure `app/models/__init__.py` imports every model) |
| `fixture 'client' not found` | `tests/conftest.py` is missing or not in the `tests/` folder |
| The browser reports a CORS error | Add the frontend origin to `CORS_ORIGINS` and restart the API |
| `401` on every request | Token missing or expired: sign in again. Check the `Authorization: Bearer` header |
| Concurrency test hangs | A previous run left an open transaction on the test database. Restart PostgreSQL or terminate the stale connections |