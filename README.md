# 🎟️ Eventide: Event Ticket Booking System

A full-stack event ticket booking platform, built for the **Incubyte TDD Kata**. Users browse upcoming events, search and filter them, book tickets and cancel bookings. Admins create, edit and delete events and add seats. The backend is a REST API with JWT authentication; the frontend is a dark, cinematic React single-page app.

<p align="center">
  <img src="docs/screenshots/events-dashboard.png" alt="Eventide events dashboard" width="900" />
</p>

<!-- TODO: add the screenshots listed in the "Screenshots" section, then delete this comment. -->

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture](#architecture)
4. [Repository structure](#repository-structure)
5. [Getting started](#getting-started)
6. [Configuration](#configuration)
7. [API overview](#api-overview)
8. [Business rules](#business-rules)
9. [Requirement coverage](#requirement-coverage)
10. [Screenshots](#screenshots)
11. [Test-driven development](#test-driven-development)
12. [Test report](#test-report)
13. [My AI Usage](#my-ai-usage)
14. [Known limitations](#known-limitations)
15. [Deployment](#deployment)

Detailed guides: [Backend README](backend/README.md) · [Frontend README](frontend/README.md)

---

## Features

**For everyone (signed in)**
- Register and sign in with email and password (JWT sessions that expire and sign you out cleanly).
- Browse all **upcoming** events in a responsive grid with generated cover art, live seat counts and "only N left" urgency.
- **Search and filter** by name, venue, category, date range and price range. Filters live in the URL, so results are shareable.
- **Book tickets**: choose a quantity, see the live total, confirm. The **Book** button is disabled when an event is sold out or has already started, and it updates live while the page is open.
- **My Bookings**: ticket-style cards in Upcoming, Past and Cancelled tabs. The **Cancel** button appears only on bookings that can still be cancelled.

**For admins**
- Create, edit and delete events (unique event codes enforced).
- Add seats to an event.
- Events with bookings cannot be deleted, so booking history is never lost.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python, **FastAPI**, SQLAlchemy 2.0, Pydantic v2, PyJWT, bcrypt |
| Database | **PostgreSQL** (a real database for both the app and the tests) |
| Frontend | **React** + TypeScript (Vite), **Tailwind CSS**, React Router, TanStack Query, react-hook-form + zod, Radix UI |
| Testing | pytest, pytest-cov, httpx (backend) · Vitest, Testing Library (frontend) |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React + Tailwind SPA"]
  end
  subgraph API["FastAPI backend"]
    direction TB
    R["Routes<br/>(HTTP, auth guards)"] --> S["Services<br/>(business rules)"] --> Rp["Repositories<br/>(SQL only)"]
  end
  DB[("PostgreSQL")]
  SPA -- "JSON + JWT" --> R
  Rp --> DB
```

The backend is a **layered monolith**: routes only translate HTTP, **services** hold every business rule (and know nothing about FastAPI), and **repositories** are the only code that touches the database. This keeps the rules unit-testable with fake repositories and swappable behind interfaces.

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : makes
  EVENTS ||--o{ BOOKINGS : receives
  USERS {
    int id PK
    string name
    string email UK
    string password_hash
    enum role
    datetime created_at
  }
  EVENTS {
    int id PK
    string code UK
    string name
    string venue
    string category
    datetime starts_at
    datetime ends_at
    numeric price
    int seats_available
    datetime created_at
    datetime updated_at
  }
  BOOKINGS {
    int id PK
    int user_id FK
    int event_id FK
    int tickets
    numeric total_price
    enum status
    datetime booked_at
    datetime cancelled_at
  }
```

Key design decisions (details in the [backend README](backend/README.md#design-decisions)):

- **No overselling.** Seats are reserved with a single atomic `UPDATE ... WHERE seats_available >= n AND starts_at > now`, in the same transaction as the booking record. A multi-threaded test proves it.
- **Price snapshot.** A booking stores `total_price = price at booking time × tickets`; later price edits never change it.
- **No double cancellation.** Cancelling locks the booking row, so seats can never be returned twice.
- **Server is the authority.** The UI mirrors the rules (disabled buttons, validation) for a good experience, but every rule is enforced again by the API.

---

## Repository structure

```
.
├── backend/                 FastAPI application, migrations, tests   → backend/README.md
├── frontend/                React + Tailwind single-page app         → frontend/README.md
├── docs/
│   └── screenshots/         Images used in this README
├── prompts/                 Unedited AI chat history (see "My AI Usage")
├── .claude/skills/          Project skill used while working with Claude
└── README.md                You are here
```

---

## Getting started

### Prerequisites

- **Python** 3.11 or newer (developed on 3.14)
- **Node.js** 20.19+ or 22.12+ and npm
- **PostgreSQL** 14 or newer, running locally

### 1. Clone

```bash
git clone https://github.com/ronak187/TDD-Kata-Event-Ticket-Booking-System---Incubyte.git
cd TDD-Kata-Event-Ticket-Booking-System---Incubyte
```

### 2. Create the databases

Open `psql` as an administrator (on Windows, "SQL Shell (psql)"):

```sql
CREATE USER ticketing WITH PASSWORD 'ticketing';
CREATE DATABASE ticketing OWNER ticketing;
CREATE DATABASE ticketing_test OWNER ticketing;
```

`ticketing_test` is a separate database used only by the test suite, so tests never touch your data.

### 3. Run the backend

```bash
cd backend
python -m venv venv
# Windows (PowerShell):  venv\Scripts\Activate.ps1
# macOS / Linux:         source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # Windows: copy .env.example .env  (then edit JWT_SECRET)
alembic upgrade head            # create the tables
python -m scripts.create_admin "Admin" admin@example.com "StrongPass123"
python -m scripts.seed_events   # optional: demo events
uvicorn app.main:app --reload
```

The API is now on **http://localhost:8000**, with interactive docs at **http://localhost:8000/docs**.

### 4. Run the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env            # Windows: copy .env.example .env
npm run dev
```

Open **http://localhost:5173**, register an account (or sign in as the admin you created) and start booking.

> Admins cannot be created through the API on purpose, so nobody can grant themselves admin rights. Use the `create_admin` script.

### 5. Run the tests

```bash
# backend (from /backend, with the venv active)
python -m pytest -v
python -m pytest --cov=app --cov-report=term-missing

# frontend (from /frontend)
npm test
```

---

## Configuration

| Variable | Where | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | backend | none | SQLAlchemy URL of the app database |
| `TEST_DATABASE_URL` | backend | none | URL of the separate test database |
| `JWT_SECRET` | backend | none | Signing key for tokens (use a long random value) |
| `JWT_EXPIRE_MINUTES` | backend | `60` | Token lifetime |
| `CORS_ORIGINS` | backend | `http://localhost:5173` | Comma-separated list of allowed frontend origins |
| `VITE_API_URL` | frontend | `http://localhost:8000` | Where the SPA finds the API |
| `VITE_CURRENCY` | frontend | `INR` | Currency used to display prices |
| `VITE_LOCALE` | frontend | `en-IN` | Locale used for dates and numbers |

Real `.env` files are git-ignored; each app ships a `.env.example`.

---

## API overview

All `/api/events*` and `/api/bookings*` endpoints require a valid `Authorization: Bearer <token>` header. Full request and response details are in the [backend README](backend/README.md#api-reference); interactive docs are at `/docs`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Get a JWT and the user profile |
| POST | `/api/events` | **admin** | Create an event |
| GET | `/api/events` | user | List upcoming events |
| GET | `/api/events/search` | user | Search by name, venue, category, date range, price range |
| PUT | `/api/events/{id}` | **admin** | Update an event |
| DELETE | `/api/events/{id}` | **admin** | Delete an event (blocked if it has bookings) |
| POST | `/api/events/{id}/book` | user | Book tickets: `{ "tickets": 2 }` |
| POST | `/api/events/{id}/add-seats` | **admin** | Add seats: `{ "seats": 50 }` |
| GET | `/api/bookings/me` | user | The signed-in user's bookings |
| POST | `/api/bookings/{id}/cancel` | owner | Cancel your own booking |

Missing or invalid token → `401`. Signed in without the needed role → `403`.

---

## Business rules

| Rule | Behaviour |
|---|---|
| Unique event code | Creating or updating an event with a code that already exists is rejected with `409` and a clear message (codes are case-insensitive). |
| Ticket count | Must be a whole number ≥ 1 and ≤ seats available. Invalid requests are rejected and **seats available never change**. |
| No past events | An event whose start time has passed cannot be booked. |
| Booking record | Stores user, event, number of tickets, total price (price at booking time × tickets), booking date and time, and status (`confirmed` / `cancelled`). |
| Cancellation | Only the booking's owner, only before the event starts. It marks the booking `cancelled`, returns the tickets to the event, and cannot be done twice. |
| Add seats | Admin only; a whole number ≥ 1. |

---

## Requirement coverage

| Requirement from the brief | Where it lives |
|---|---|
| REST API with Python/FastAPI, real database | `backend/app`, PostgreSQL |
| Register and login, token auth, protected endpoints | `routes/auth.py`, `core/security.py`, `api/deps.py` |
| Admin-only create / update / delete / add-seats | `require_admin` dependency on those routes |
| Search by name, venue, category, date range, price range | `GET /api/events/search`, `event_repo.search` |
| Booking with `{ "tickets": n }`, seats decrease | `booking_service.book`, `event_repo.reserve_seats` |
| Booking record with price snapshot and status | `models/booking.py` |
| Cancellation rules | `booking_service.cancel` |
| React + Tailwind SPA, registration and login forms | `frontend/src/features/auth` |
| Dashboard of upcoming events, search and filters | `frontend/src/features/events` |
| Book button with quantity, disabled if sold out or started | `EventCard`, `BookingDialog`, `lib/eventStatus.ts` |
| My Bookings with Cancel on cancellable bookings | `frontend/src/features/bookings` |
| Admin forms: add, update, delete events, add seats | `frontend/src/features/admin` |
| Visually appealing, responsive, great UX | Dark premium / cinematic design system |
| TDD, clean code, Git history | See [Test-driven development](#test-driven-development) |
| AI co-author trailers, "My AI Usage", `prompts/` | See [My AI Usage](#my-ai-usage) |

---

## Screenshots

<!-- TODO: capture these (a 1440px desktop window plus 390px mobile), save them in docs/screenshots/ with these names. -->

<details>
<summary>Click to expand screenshots</summary>

<!-- paste your 48 <img> tags here -->
<img src="screenshots/Screenshot (67).png" alt="Screenshot (67)" width="600" />
<img src="screenshots/Screenshot (68).png" alt="Screenshot (68)" width="600" />
<img src="screenshots/Screenshot (69).png" alt="Screenshot (69)" width="600" />
<img src="screenshots/Screenshot (70).png" alt="Screenshot (70)" width="600" />
<img src="screenshots/Screenshot (71).png" alt="Screenshot (71)" width="600" />
<img src="screenshots/Screenshot (72).png" alt="Screenshot (72)" width="600" />
<img src="screenshots/Screenshot (73).png" alt="Screenshot (73)" width="600" />
<img src="screenshots/Screenshot (74).png" alt="Screenshot (74)" width="600" />
<img src="screenshots/Screenshot (75).png" alt="Screenshot (75)" width="600" />
<img src="screenshots/Screenshot (76).png" alt="Screenshot (76)" width="600" />
<img src="screenshots/Screenshot (77).png" alt="Screenshot (77)" width="600" />
<img src="screenshots/Screenshot (78).png" alt="Screenshot (78)" width="600" />
<img src="screenshots/Screenshot (79).png" alt="Screenshot (79)" width="600" />
<img src="screenshots/Screenshot (80).png" alt="Screenshot (80)" width="600" />
<img src="screenshots/Screenshot (81).png" alt="Screenshot (81)" width="600" />
<img src="screenshots/Screenshot (82).png" alt="Screenshot (82)" width="600" />
<img src="screenshots/Screenshot (83).png" alt="Screenshot (83)" width="600" />
<img src="screenshots/Screenshot (84).png" alt="Screenshot (84)" width="600" />
<img src="screenshots/Screenshot (85).png" alt="Screenshot (85)" width="600" />
<img src="screenshots/Screenshot (86).png" alt="Screenshot (86)" width="600" />
<img src="screenshots/Screenshot (87).png" alt="Screenshot (87)" width="600" />
<img src="screenshots/Screenshot (88).png" alt="Screenshot (88)" width="600" />
<img src="screenshots/Screenshot (89).png" alt="Screenshot (89)" width="600" />
<img src="screenshots/Screenshot (90).png" alt="Screenshot (90)" width="600" />
<img src="screenshots/Screenshot (91).png" alt="Screenshot (91)" width="600" />
<img src="screenshots/Screenshot (92).png" alt="Screenshot (92)" width="600" />
<img src="screenshots/Screenshot (93).png" alt="Screenshot (93)" width="600" />
<img src="screenshots/Screenshot (94).png" alt="Screenshot (94)" width="600" />
<img src="screenshots/Screenshot (95).png" alt="Screenshot (95)" width="600" />
<img src="screenshots/Screenshot (97).png" alt="Screenshot (97)" width="600" />
<img src="screenshots/Screenshot (98).png" alt="Screenshot (98)" width="600" />
<img src="screenshots/Screenshot (99).png" alt="Screenshot (99)" width="600" />
<img src="screenshots/Screenshot (100).png" alt="Screenshot (100)" width="600" />
<img src="screenshots/Screenshot (101).png" alt="Screenshot (101)" width="600" />
<img src="screenshots/Screenshot (102).png" alt="Screenshot (102)" width="600" />
<img src="screenshots/Screenshot (103).png" alt="Screenshot (103)" width="600" />
<img src="screenshots/Screenshot (104).png" alt="Screenshot (104)" width="600" />
<img src="screenshots/Screenshot (105).png" alt="Screenshot (105)" width="600" />
<img src="screenshots/Screenshot (106).png" alt="Screenshot (106)" width="600" />
<img src="screenshots/Screenshot (107).png" alt="Screenshot (107)" width="600" />
<img src="screenshots/Screenshot (108).png" alt="Screenshot (108)" width="600" />
<img src="screenshots/Screenshot (109).png" alt="Screenshot (109)" width="600" />
<img src="screenshots/Screenshot (110).png" alt="Screenshot (110)" width="600" />
<img src="screenshots/Screenshot (111).png" alt="Screenshot (111)" width="600" />
<img src="screenshots/Screenshot (112).png" alt="Screenshot (112)" width="600" />
<img src="screenshots/Screenshot (113).png" alt="Screenshot (113)" width="600" />
<img src="screenshots/Screenshot (114).png" alt="Screenshot (114)" width="600" />
<img src="screenshots/Screenshot (115).png" alt="Screenshot (115)" width="600" />

</details>

<!-- 
| Screen | Image |
|---|---|
| Sign in | ![Sign in](docs/screenshots/login.png) |
| Register (with password strength) | ![Register](docs/screenshots/register.png) |
| Events dashboard | ![Events](docs/screenshots/events-dashboard.png) |
| Search and filters | ![Filters](docs/screenshots/events-filters.png) |
| Booking dialog | ![Booking dialog](docs/screenshots/booking-dialog.png) |
| Booking confirmation | ![Booking confirmed](docs/screenshots/booking-success.png) |
| My Bookings | ![My bookings](docs/screenshots/my-bookings.png) |
| Cancel a booking | ![Cancel dialog](docs/screenshots/cancel-dialog.png) |
| Admin: events table | ![Admin table](docs/screenshots/admin-table.png) |
| Admin: create / edit event | ![Admin form](docs/screenshots/admin-form.png) |
| Mobile views | ![Mobile](docs/screenshots/mobile.png) |
 -->

---


## Test-driven development

The backend was built around tests that exercise the business rules at three levels:

1. **Unit tests**: services run against fake repositories and a controllable clock, so every rule (unique code, ticket count, past events, cancellation) is tested without a database.
2. **Integration tests**: repositories and every HTTP endpoint run against a real PostgreSQL test database, with each test rolled back afterwards. They cover status codes and access levels (401 / 403 / 404 / 409 / 422).
3. **Concurrency tests**: real threads book the last seats at the same time and cancel the same booking at the same time, proving there is no overselling and no double refund of seats.

**Commit history.** Commits follow Conventional Commits (`test:`, `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).

<!-- TODO: describe your real history here. Be specific and honest, for example:
     which modules were test-first (red commit, then green commit), and which were implemented first with tests added afterwards.
     Example of a true red-green pair: the "report only unique violations as duplicate event code" fix. -->

Every commit where an AI tool helped carries a `Co-authored-by:` trailer.

---

## Test report

<!-- TODO: run the commands below, then paste the real numbers and output. Do not leave the example values. -->

```bash
cd backend
python -m pytest -v --cov=app --cov-report=term-missing
cd ../frontend
npm test
npm run coverage
```

| Suite | Tests | Passed | Failed | Coverage |
|---|---|---|---|---|
| Backend: unit | _N_ | _N_ | 0 | _%_ |
| Backend: integration | _N_ | _N_ | 0 | _%_ |
| Backend: concurrency | _N_ | _N_ | 0 | n/a |
| Frontend | _N_ | _N_ | 0 | _%_ |

<details>
<summary>Latest backend run (paste the full output)</summary>

```
<paste the output of python -m pytest -v --cov=app --cov-report=term-missing>
```

</details>

<details>
<summary>Latest frontend run (paste the full output)</summary>

```
<paste the output of npm test>
```

</details>

---

## My AI Usage

I used AI tools throughout this project and was open about it: every AI-assisted commit has a `Co-authored-by:` trailer, and the complete, unedited chat history of every session is in the [`prompts/`](prompts/) folder.

### Tools used

<!-- TODO: confirm this list is complete and add any other tool you used (for example the lower-cost model for tests, Copilot, Gemini). -->

| Tool | Used for |
|---|---|
| **Claude** (Anthropic) | Planning and architecture, the project skill, backend implementation, tests, the whole frontend, commit messages and these READMEs |
| **ChatGPT** (OpenAI) | The initial health-check endpoint and its test |

### How I used them

- **Understanding the brief.** I gave Claude the assessment PDF and had it turn the requirements into a reusable project skill (`.claude/skills/`): a checklist of non-negotiables, the commit trailer format and a submission audit. I used it to make sure nothing in the brief was missed.
- **Choosing the architecture and stack.** I asked Claude to compare options (PostgreSQL vs MySQL vs SQLite, layered monolith vs alternatives). I made the final choices: FastAPI, PostgreSQL, React + Tailwind.
- **Project setup.** I did the base setup myself (virtual environment, PostgreSQL, folder structure). ChatGPT generated the first health endpoint and its test.
- **Backend features.** Claude generated the layered implementation for authentication, events, bookings, cancellation and add-seats, including the atomic seat reservation, the price snapshot and the row locking for cancellations.
- **Tests.** Claude wrote the unit, integration and concurrency tests and the shared fixtures, and later a test that exposed a real bug (any database integrity error was reported as a duplicate event code). I ran the suites myself.
- **Frontend.** I asked for a dark, premium, cinematic look with a professional tint. Claude planned the UI feature by feature and generated the design system and each page (auth, events, bookings and cancel flow, admin), one page at a time.
- **Git hygiene.** Claude drafted commit messages in the required format, including the co-author trailer.

### What I checked and fixed myself

- When the integration tests errored with `fixture 'client' not found`, I traced it to a missing `conftest.py` and added the shared fixtures.
- I corrected the co-author email in the trailers when the placeholder did not belong to the tool used.
- I reviewed generated code against the brief's business rules before committing.

<!-- TODO: add your own concrete examples here. Strong ones are specific: a bug the AI introduced, something you rewrote, a suggestion you rejected and why. -->

### Reflection

<!-- TODO: rewrite this in your own words. It is a draft, and the brief asks for YOUR reflection. -->

AI made me noticeably faster, especially on boilerplate and on thinking through edge cases I might have skipped: strict ticket validation, the oversell race condition, stale data in the UI, and password length measured in bytes. Having the requirements as a checklist skill kept me honest about the small rules in the brief.

It also needs supervision. Generated code can look finished while hiding problems, such as a catch-all error handler that mislabelled failures, and some modules arrived before their tests, which goes against the red-green-refactor discipline the kata is about. Running the tests myself and reading the failures taught me more than the generated code did. My takeaway is to use AI to widen the options and draft the first version, but to write the failing test first, review every rule against the brief, and stay able to explain each line.

---

## Known limitations

- **No payments.** Bookings are confirmed immediately and totals are informational.
- **Upcoming events only.** `GET /api/events` returns upcoming events, as the brief asks, so admins cannot see or manage events that have already started.
- **Tokens live in `localStorage`.** Simple and persistent, but readable by any script that runs on the page. A production system would prefer HttpOnly cookies.
- **No refresh tokens.** Sessions last `JWT_EXPIRE_MINUTES`, then the user signs in again.
- **No email notifications** and **one currency** for the whole app.

---

## Deployment

<!-- TODO (optional, brownie points): add the live URL, for example the SPA on Vercel or Netlify and the API on Render, Railway or AWS. -->

Live app: _not deployed yet_

---

## Author

**Ronak Parashar**

- GitHub: [ronak187](https://github.com/ronak187)
- LinkedIn: [ronak-parashar](https://www.linkedin.com/in/ronak-parashar/)
- Email: parasharronak95@gmail.com