# Event Ticket Booking System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the complete assessment application with test-first backend business rules, a usable React SPA, and reproducible setup evidence.

**Architecture:** An npm-workspace modular monolith contains an Express API and React SPA. Feature services enforce rules while PostgreSQL constraints and short transactions protect inventory.

**Tech Stack:** TypeScript, Node.js, Express, React, Vite, Tailwind, PostgreSQL, Prisma, JWT, bcrypt, Zod, Vitest, Supertest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-12-event-ticket-booking-system-design.md`

## Global Constraints

- Never push without explicit user approval.
- Every behavior begins with a test that is observed failing for the intended reason.
- Commit RED and GREEN separately; refactor only while green and commit it only when meaningful.
- Every AI-assisted commit includes `Co-authored-by: OpenAI Codex <codex@openai.com>` and explains the assistance.
- Use real PostgreSQL for persistence and concurrency integration tests.
- Keep features limited to the assignment and design spec.

## Review Focus

- Two concurrent requests competing for the final seats must produce exactly one successful inventory outcome.
- Two cancellation requests must restore capacity only once.
- User and admin authorization must be enforced server-side on every protected operation.
- Event-code uniqueness must hold during create and update, including canonicalized case.
- Boundary time behavior must reject booking and cancellation at the event start instant.

---

### Task 1: Workspace and API health slice

**Files:** root workspace configuration; `apps/api/src/app.ts`; `apps/api/src/server.ts`; `apps/api/src/app.test.ts`.

**Interfaces:** Produces an importable Express `app` and root quality commands used by all later tasks.

- [ ] Establish the minimum TypeScript, Vitest, lint, and workspace configuration; verify type checking can run.
- [ ] RED: test `GET /api/health` returns 200 and `{ status: "ok" }`; run it and observe the missing route/app failure; commit.
- [ ] GREEN: create the importable Express app and separate listener; run focused and full tests; commit.

### Task 2: Persistence and user registration

**Files:** Prisma schema/migration/client; test database utilities; `apps/api/src/features/auth/*`.

**Interfaces:** Produces `User`, `Role`, normalized registration, shared error responses, and `POST /api/auth/register`.

- [ ] Add PostgreSQL test infrastructure and schema for users, events, and bookings with database constraints.
- [ ] RED/GREEN registration behaviors incrementally: valid registration; normalized unique email; invalid email; password byte boundaries; role injection ignored.
- [ ] Run integration suite and commit each meaningful RED/GREEN pair.

### Task 3: Login, JWT protection, and admin seed

**Files:** auth login/service/middleware tests and implementation; seed entrypoint.

**Interfaces:** Produces `POST /api/auth/login`, authenticated request identity, `requireAuth`, `requireAdmin`, and repeatable admin seeding.

- [ ] RED/GREEN login with valid and invalid credentials and one-hour token claims.
- [ ] RED/GREEN missing, malformed, expired, and regular-user authorization cases.
- [ ] RED/GREEN repeatable environment-configured admin creation.

### Task 4: Event creation, listing, and search

**Files:** `apps/api/src/features/events/*` and API integration tests.

**Interfaces:** Produces create/list/search endpoints and canonical event representations.

- [ ] RED/GREEN admin-only event creation and validation, including future UTC time, decimal price, seat count, and canonical unique code.
- [ ] RED/GREEN authenticated upcoming listing ordered by start time and including sold-out events.
- [ ] RED/GREEN AND-combined text/date/price search and invalid range errors.

### Task 5: Event administration

**Files:** event update/delete/add-seat tests and implementation.

**Interfaces:** Produces PUT/DELETE/add-seats endpoints without allowing ordinary updates to mutate availability.

- [ ] RED/GREEN event update, canonical uniqueness, and future-time validation.
- [ ] RED/GREEN deletion of unbooked events and conflict for any booking history.
- [ ] RED/GREEN positive-integer seat additions and admin authorization.

### Task 6: Booking and cancellation correctness

**Files:** `apps/api/src/features/bookings/*`, transaction helpers, API and concurrency tests.

**Interfaces:** Produces book, My Bookings, and cancel endpoints with atomic inventory behavior.

- [ ] RED/GREEN booking quantity, future-event, total-price snapshot, and insufficient-seat behavior.
- [ ] RED/GREEN real concurrent booking for the final inventory using an atomic conditional decrement.
- [ ] RED/GREEN authenticated booking history restricted to the current user.
- [ ] RED/GREEN owner-only pre-start cancellation, double-cancel protection, and concurrent cancellation restoring seats once.

### Task 7: React SPA

**Files:** Vite/Tailwind setup and feature-focused files under `apps/web/src` with component tests.

**Interfaces:** Consumes the REST API and produces auth, event discovery/booking, My Bookings, and admin workflows.

- [ ] RED/GREEN session-scoped registration/login and protected routing.
- [ ] RED/GREEN upcoming event cards, combined filters, sold-out/started controls, and booking interaction.
- [ ] RED/GREEN My Bookings cancellation controls and status display.
- [ ] RED/GREEN admin create/update/delete/add-seat forms hidden from regular users.
- [ ] Verify responsive production build and accessibility-critical interactions.

### Task 8: Submission readiness

**Files:** `README.md`, environment examples, test report, screenshots references, prompt-history instructions.

**Interfaces:** Produces reproducible assessor setup and transparent submission evidence.

- [ ] Document local PostgreSQL/API/SPA setup, seeding, tests, architecture assumptions, and My AI Usage.
- [ ] Generate a fresh test report from the full suite and build/type/lint checks.
- [ ] Record the requirement for the user to place exact exported AI sessions in `prompts/` without alteration.
- [ ] Review the entire diff against the PDF and run final verification.

## Final Verification

- [ ] `npm test` passes with no failures.
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.
- [ ] `npm run build` passes.
- [ ] Concurrency integration tests pass repeatedly against PostgreSQL.
- [ ] No secrets or generated AI-history summaries are committed.
