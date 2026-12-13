# Event Ticket Booking System

A full-stack event discovery and ticket booking application built for the Incubyte TDD assessment. Customers can register, search upcoming events, book available tickets, review their booking history, and cancel eligible bookings. Administrators can create and maintain events and increase capacity.

## Technology

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Node.js, Express, TypeScript, Zod
- Data: PostgreSQL, Prisma
- Security: bcrypt password hashing, one-hour Bearer JWTs, server-side role and ownership checks
- Testing: Vitest, Supertest, React Testing Library, real PostgreSQL integration tests

## Key engineering decisions

- PostgreSQL transactions and an atomic conditional seat decrement prevent concurrent requests from overbooking an event.
- Cancellation changes a booking's status and restores seats in one transaction. Repeated or concurrent cancellation cannot restore capacity twice.
- Public registration always creates a regular user. The administrator is seeded from environment variables.
- Events are deleted only when they have no booking history, including cancelled bookings.
- The API stores and compares timestamps in UTC. The browser displays event times in the user's local timezone.
- JWTs are stored in `sessionStorage`. They expire after one hour and are not refreshed, keeping the assessment flow small and explicit. This has the usual XSS exposure of browser-accessible token storage; a production system would normally use a hardened cookie/refresh-token design.
- Decoding the JWT in the frontend only controls presentation. Every protected operation is authorized again by the API.

## Prerequisites

- Node.js 22.12 or newer
- npm
- Docker Desktop, or another PostgreSQL 17 instance

## Local setup

1. Install dependencies from the repository root:

   ```bash
   npm install
   ```

2. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

3. Copy `apps/api/.env.example` to `apps/api/.env`. Replace `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` with local values. Do not commit this file.

4. Apply the database migration:

   ```bash
   npm exec --workspace @event-ticket/api prisma migrate deploy
   ```

5. Create or update the environment-configured administrator:

   ```bash
   npm run db:seed --workspace @event-ticket/api
   ```

6. Start the API in one terminal:

   ```bash
   npm run dev --workspace @event-ticket/api
   ```

7. Start the SPA in another terminal:

   ```bash
   npm run dev --workspace @event-ticket/web
   ```

8. Open `http://localhost:5173`. Register for a customer account or sign in with the administrator credentials from step 3.

The Vite development server proxies `/api` requests to `http://localhost:3000`. The supplied Docker database listens on host port `5433`.

## Quality commands

The integration suite requires the PostgreSQL service and `apps/api/.env` configuration.

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The latest recorded results are in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Functional scope

- Customer registration, login, logout, and session-scoped JWT authentication
- Upcoming-event listing, sold-out state, and combined name/venue/category/date/price search
- Atomic multi-ticket booking with a price snapshot
- User-specific booking history and owner-only pre-start cancellation
- Administrator-only event creation, update, deletion, and seat additions
- Responsive customer and administrator interfaces with accessible labels and status feedback

Deliberately excluded as outside the assignment: payments, seat maps, refresh tokens, email notifications, waitlists, analytics, and deployment automation.

## Screenshots

![Login screen](docs/screenshots/login.png)

![Customer event dashboard](docs/screenshots/events.png)

![Administrator event management](docs/screenshots/admin.png)

## Project structure

```text
apps/api/       Express API, Prisma schema/migrations, seed, integration tests
apps/web/       React SPA and component tests
docs/           Design notes, implementation plan, screenshots, and test report
prompts/        Exact, unedited AI session exports supplied by the repository owner
compose.yaml    Local PostgreSQL service
```

## My AI Usage

I used OpenAI ChatGPT/Codex with the Superpowers plugin throughout this assessment. I used it to analyze the assignment, compare technology choices, identify ambiguous business rules, brainstorm the design, and divide the work into small vertical slices. During implementation it helped formulate tests, suggest minimal implementations after each observed RED result, investigate failures, and run the verification checklist. Superpowers was used to maintain the Red-Green-Refactor discipline and incremental Git history.

I retained responsibility for the technical decisions: PostgreSQL transaction boundaries, the environment-seeded administrator, deletion policy, UTC boundary behavior, short-lived JWT/sessionStorage trade-off, and assignment scope. AI-assisted commits include the `Co-authored-by: OpenAI Codex <codex@openai.com>` trailer.

AI made the feedback loop faster, especially for enumerating concurrency and authorization failure cases. The most useful constraint was requiring tests to fail for the intended reason before production changes. I did not treat generated output as proof: focused tests, the full suite, type checking, linting, and production builds were run as independent verification. The main trade-off is that AI suggestions still require active review for scope, security, and hidden assumptions.

The assessment requires every AI session exactly as exported or saved. Those original exports must be placed in `prompts/` without summarizing, editing, or converting them; only credentials, personal information, and local paths may be redacted as permitted by the assignment.

## Submission notes

The optional hosted deployment is not part of this repository. Before submission, verify that the screenshots are current and that `prompts/` contains the exact exports for every AI session used.
