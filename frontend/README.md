# Eventide Frontend

A dark, cinematic single-page app for browsing events, booking tickets and managing events. Built with **React**, **TypeScript**, **Vite** and **Tailwind CSS**.

← [Project README](../README.md) · [Backend README](../backend/README.md)

---

## Table of contents

1. [Tech stack](#tech-stack)
2. [Setup](#setup)
3. [Scripts](#scripts)
4. [Routes and access](#routes-and-access)
5. [Features](#features)
6. [Design system](#design-system)
7. [Architecture](#architecture)
8. [Backend integration](#backend-integration)
9. [Accessibility and responsiveness](#accessibility-and-responsiveness)
10. [Testing](#testing)
11. [Project structure](#project-structure)
12. [Troubleshooting](#troubleshooting)

---

## Tech stack

| Purpose | Library |
|---|---|
| Framework and build | React, TypeScript, Vite |
| Styling | Tailwind CSS v4 with design tokens |
| Routing | React Router |
| Server state | TanStack Query |
| Forms and validation | react-hook-form, zod |
| Accessible primitives | Radix UI (dialog, dropdown menu, tabs) |
| Icons and toasts | lucide-react, sonner |
| Testing | Vitest, Testing Library, jsdom |

---

## Setup

**Prerequisites:** Node.js 20.19+ or 22.12+, and the [backend](../backend/README.md) running on port 8000.

```bash
cd frontend
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev
```

Open **http://localhost:5173**.

### Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the API |
| `VITE_CURRENCY` | `INR` | ISO currency code used to format prices (the API stores plain numbers) |
| `VITE_LOCALE` | `en-IN` | Locale used for dates and numbers |

Variables are read at build time, so restart `npm run dev` after changing `.env`.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run coverage` | Run tests with a coverage report |

---

## Routes and access

| Route | Page | Who can open it |
|---|---|---|
| `/login`, `/register` | Sign in, create account | Signed-out visitors (signed-in users are redirected on) |
| `/` | Events dashboard | Signed-in users |
| `/bookings` | My Bookings | Signed-in users |
| `/admin/events` | Manage events | **Admins only** (regular users see an "Admins only" screen) |
| anything else | 404 page | everyone |

A signed-out visitor who opens a protected page is sent to sign in and then returned to the page they wanted. The backend remains the real authority: hiding a button is a convenience, every endpoint checks the role again.

---

## Features

### Authentication
- **Register** with name, email, password and confirmation. A strength meter helps, and the 8 to 72 **byte** password rule mirrors the backend. A duplicate email shows its error under the email field.
- **Sign in** with clear errors. After a successful registration the user is signed in automatically.
- **Sessions** survive a page reload. The token's expiry is read, the user is signed out at that moment with a notice, and any `401` from the API signs the user out too. The query cache is cleared on sign-out so the next user never sees the previous user's data.
- An avatar menu shows name, email and role, with **Sign out**.

### Events dashboard
- A hero with a time-aware greeting and a search box.
- Cards with generated cover art (colour and icon derived from category and code), date badge, venue, time ("in 3 days"), price and a seat indicator: plenty of seats, amber and pulsing for "only N left", red for sold out.
- **Search and filters:** name, venue, category chips, date range and price range, plus sorting (soonest, price low to high, price high to low). Filters are **debounced**, validated before any request (for example, start date after end date), shown as removable chips, and **stored in the URL**.
- Skeleton loading, a friendly empty state, an error state with retry, and a dimmed grid while a new search loads.
- **Book now / Sold out / Event started:** the button state follows the same rules as the backend and updates live as the clock passes an event's start time.

### Booking flow
- A dialog with a quantity stepper capped at the seats left, a live total and a **Confirm booking** button with a loading state.
- Server answers are shown clearly: not enough seats, sold out, or event started. After any attempt, seat counts are re-read from the server.
- A ticket-style confirmation with the booking reference and total, linking to My Bookings.

### My Bookings
- **Upcoming / Past / Cancelled** tabs with counts (the tab is kept in the URL), summary tiles (upcoming events, tickets in hand, upcoming total) and ticket-style cards.
- The **Cancel booking** button appears only when the server says the booking can be cancelled **and** the event has not started according to the local clock.
- A confirmation dialog explains the effect. If the booking changed in the meantime (cancelled elsewhere, event started), the dialog shows why and disables the action. A success toast offers a **View** shortcut to the Cancelled tab.

### Admin
- Stats tiles, a filter box and an events table (cards on phones).
- **Create / edit drawer** with one shared form: code (saved in capitals), name, venue, category, start and end time, price and seats. Validation mirrors the backend; server errors land on the right field (for example a duplicate code under "Event code"). Editing sends only the fields that changed, and seats are read-only there.
- **Add seats** dialog with a live preview of the new total.
- **Delete** dialog. If the event has bookings, the backend's `409` is explained in the dialog and the event stays.

---

## Design system

The look is **Dark Premium / Cinematic with a professional tint**: near-black ink surfaces, a cool steel-blue glow, glass panels with hairline borders, and a restrained champagne-gold accent reserved for primary actions and key highlights.

| Element | Choice |
|---|---|
| Background | Near-black with layered spotlight gradients, a soft vignette and a very light film grain |
| Panels | "Glass": translucent surface, blur, hairline border, inner highlight |
| Brand colour | Steel blue (links, focus rings, secondary highlights) |
| Accent | Champagne gold (primary buttons, prices, avatar, active states) |
| Typography | **Sora** for headings, **Inter** for text |
| Motion | Staggered fade-up on cards, floating hero ticket, drawer slide-in, hover lift; all disabled under `prefers-reduced-motion` |
| Cover art | Generated per event from its category and code, since the API has no images |
| Ticket motif | Perforation notches, dashed dividers and a barcode on booking cards |

All colours, radii and shadows are **design tokens** in `src/index.css`. Components use semantic utilities (`bg-surface`, `text-muted`, `border-border`) instead of hard-coded colours, so restyling is a one-file change.

---

## Architecture

```
Page component → feature hook (TanStack Query) → api module → http client → backend
```

- **Components never call `fetch`.** Pages use feature hooks, hooks use `src/api/*.api.ts`, and everything goes through one `request()` function.
- **One error model.** The backend answers errors in two shapes: a string `detail` (domain errors) and a list (validation errors). `parseErrorBody` turns both into a single `ApiError` with an optional `fieldErrors` map, so forms can highlight fields and the rest can show a toast.
- **Auth.** `AuthProvider` holds the user, restores the session on load, schedules the expiry sign-out and registers a handler so any `401` signs the user out. Route guards (`RequireAuth`, `RequireAdmin`, `GuestOnly`) read from it. Redirect targets are checked so only same-site paths are allowed.
- **Server state.** TanStack Query caches `['events', ...]` and `['bookings', 'mine']`. Booking, cancelling and every admin change invalidate the affected keys, so seat counts and lists never go stale. Money and seat numbers are **not** updated optimistically: the UI waits for the server.
- **URL as state.** Event filters, sorting and the My Bookings tab live in the query string, so refresh, back and shared links behave.
- **Live clock.** `useNow` re-renders on an interval so "sold out", "started" and "starting soon" stay correct while a page is open.
- **Rules mirrored, not trusted.** `lib/eventStatus.ts` and `features/bookings/bookingGroups.ts` hold the booking and cancellation rules as pure functions; the API still enforces everything.
- **Dates.** Inputs use the viewer's local time and are sent as timezone-aware ISO strings. Display uses `Intl` in the configured locale.

---

## Backend integration

| UI | Endpoint |
|---|---|
| Register / sign in | `POST /api/auth/register`, `POST /api/auth/login` |
| Dashboard | `GET /api/events` (no filters) or `GET /api/events/search` (any filter) |
| Book | `POST /api/events/{id}/book` |
| My Bookings | `GET /api/bookings/me` |
| Cancel | `POST /api/bookings/{id}/cancel` |
| Admin create / edit / delete | `POST /api/events`, `PUT /api/events/{id}`, `DELETE /api/events/{id}` |
| Add seats | `POST /api/events/{id}/add-seats` |

The backend must allow the frontend's origin through `CORS_ORIGINS` (default `http://localhost:5173`).

---

## Accessibility and responsiveness

- Semantic landmarks, labelled form fields, errors announced with `role="alert"`, and live regions for counts and seat changes.
- Modals and the admin drawer trap focus, close with Escape and restore focus. Menus and tabs are keyboard-operable (Radix primitives).
- Visible focus rings, icon-only buttons have accessible names, and disabled booking buttons carry an explanation as a tooltip.
- Mobile first and checked from 360 px upwards: the admin table becomes cards, filters wrap, the booking tickets stack, and dialogs scroll inside the screen.
- `prefers-reduced-motion` turns animations off.

---

## Testing

```bash
npm test               # run once
npm run test:watch
npm run coverage
```

<!-- TODO: update this list to match the test files that exist in your repo. -->

Tests run with **Vitest**, **Testing Library** and **jsdom**. Coverage so far:

- API layer: error parsing for both backend error shapes, request building, token handling, 401 handling, network failures
- Helpers: money, date and relative-time formatting, initials, password strength, redirect safety, JWT expiry
- Auth: form schemas, the auth provider (restore, login, register, logout, expiry), route guards and the login and register flows
- Components: `Button` states

Planned next: page-level tests for events, bookings and admin, using the same approach.

### Latest results

<!-- TODO: paste your real output. -->

```
<paste the npm test summary here>
```

---

## Project structure

```
frontend/
├── index.html
├── vite.config.ts
├── .env.example
└── src/
    ├── main.tsx                     Entry point
    ├── index.css                    Tailwind import and design tokens
    ├── app/
    │   ├── providers.tsx            Query client, auth provider, toaster
    │   ├── router.tsx               Route table with guards
    │   ├── NotFoundPage.tsx
    │   └── layouts/                 AppLayout (navbar), AuthLayout (split screen)
    ├── api/                         http.ts, errors.ts, session.ts, types.ts, *.api.ts
    ├── components/
    │   ├── ui/                      Button, Input, TextField, Select, Dialog, Drawer, ...
    │   └── decor/                   SpotlightBackdrop
    ├── features/
    │   ├── auth/                    Provider, guards, login, register, user menu
    │   ├── events/                  Dashboard, cards, filters, hooks
    │   ├── booking/                 Booking dialog, stepper, confirmation
    │   ├── bookings/                My Bookings, ticket cards, cancel dialog
    │   └── admin/                   Table, form drawer, add seats, delete
    ├── lib/                         cn, format, datetime, eventStatus, coverArt, hooks, ...
    └── test/                        Test setup and helpers
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Network or CORS errors in the browser console | Start the backend, check `VITE_API_URL`, and make sure `CORS_ORIGINS` on the backend includes `http://localhost:5173` |
| "Cannot reach the server" toast | The API is not running or `VITE_API_URL` is wrong |
| Redirected to sign in again and again | The token expired or is invalid; sign in again. Clear `localStorage` if it persists |
| An event is missing from the dashboard | The API only returns **upcoming** events; events that already started are hidden |
| "Admins only" screen | Sign in with an admin account created by `python -m scripts.create_admin` |
| Changed `.env` but nothing happened | Restart `npm run dev` |
| Fonts look different offline | Fonts load from Google Fonts; the app falls back to system fonts |