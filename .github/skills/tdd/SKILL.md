---
name: tdd
description: Guardrail checklist for the Incubyte TDD Kata - Event Ticket Booking System assessment (full-stack React + Tailwind frontend, REST API with JWT, real database, TDD, AI co-author commits, README, prompts folder, submission). Use this skill whenever the user works on ANY part of this kata - planning, scaffolding, writing tests, implementing endpoints or business rules, building the React UI, making commits, writing the README, preparing the prompts folder, or submitting (GitHub link or git bundle) - even if they only ask a small question like what to commit next or whether the README is complete. Use it proactively to verify nothing in the assessment guidelines is missed.
---

# Incubyte Event Ticket Booking System - Kata Guardrails

Purpose: make sure nothing in the assessment brief is missed. Whenever helping with this project, (1) keep the hard rules below in mind, (2) check the relevant checklist in `references/checklist.md`, and (3) before the user submits, run the **Pre-submission audit** at the bottom.

## Hard rules (violations can mean immediate rejection)

1. **Fresh repository.** New repo for this kata; first commit dated AFTER the assessment was received. Never reuse/adapt older Incubyte katas (Sweet Shop, Car Dealership).
2. **No plagiarism.** No code copied from other repos/developers. AI help is fine, but must be disclosed.
3. **AI co-author on EVERY commit where AI was used** (trailer format below).
4. **`prompts/` folder at repo root** with full, unedited AI chat history for EVERY session (exactly as the tool exports: .md/.json/.jsonl/.txt, or public share links). Do not summarise, edit or convert. Redacting credentials, personal info and local file paths is allowed. If a tool can't export, paste the full conversation into a file and name the tool.
5. **In-memory DB is not sufficient.** Use PostgreSQL, MongoDB or SQLite (file-based). Tests may use a separate test DB, but the app must run on a real persistent DB.
6. **TDD with visible Red-Green-Refactor in git history**, especially backend logic. Tests are committed BEFORE the implementation that makes them pass.

## Stack constraints

- Backend: Python FastAPI.
- Frontend: SPA using HTML5, CSS3, **Tailwind**, and **React**.
- Auth: register + login, token-based (JWT) protecting endpoints; admin vs. normal user roles.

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

Use the actual AI tool name for each commit (Claude, Copilot, ChatGPT, Gemini...). Use conventional prefixes: `test:` (red), `feat:`/`fix:` (green), `refactor:`. Commit small and often; the history should narrate the journey. Suggest a commit message whenever the user finishes a step, and remind them to add the trailer if AI was involved. For the red-green-refactor flow, see `references/checklist.md`.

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

## Pre-submission audit

Before the user submits, walk through `references/checklist.md` section "Final audit" and report each item as done / missing. Also confirm the submission method:
- **Option 1:** public GitHub repo link.
- **Option 2:** `git bundle create <your-full-name>.bundle --all`, then `git bundle verify <your-full-name>.bundle` (must say okay), then upload at the provided link. Everything must be committed first.