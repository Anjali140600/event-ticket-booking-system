# Event Ticket Booking System Design

## Intent

Build the Incubyte assessment as a maintainable full-stack modular monolith, with correctness under concurrent booking as the primary risk. The implementation must visibly follow test-first Red-Green-Refactor development.

## Scope

- React, TypeScript, Vite, and Tailwind SPA.
- Express and TypeScript REST API.
- PostgreSQL through Prisma.
- JWT bearer authentication and bcrypt password hashing.
- Zod boundary validation.
- Vitest, Supertest, React Testing Library, and PostgreSQL integration tests.

Non-goals include payments, assigned seating, refresh tokens, notifications, microservices, queues, and generic repository abstractions.

## Architecture

Use npm workspaces with `apps/api` and `apps/web`. Organize each application by feature (`auth`, `events`, `bookings`, `admin`) and keep shared infrastructure small. HTTP handlers validate and delegate; services own business rules; Prisma owns persistence and transactions.

## Domain decisions

- All event endpoints require authentication; mutations and seat additions require `ADMIN`.
- Public registration always creates `USER`. A repeatable environment-configured seed creates the initial administrator.
- Email is trimmed and lowercased; passwords are 8-72 bytes.
- JWTs expire after one hour and the SPA stores them in `sessionStorage`.
- Event codes are trimmed, uppercased, and unique. Categories are required free-form strings.
- Event start times are stored in UTC and must be in the future on create/update. At or after start, booking and cancellation are forbidden.
- Prices use PostgreSQL decimal values, not floating-point storage. Seats and ticket quantities are integers.
- Upcoming listings include sold-out events and sort by start time ascending.
- Search combines supplied filters with AND, uses case-insensitive partial text matching, inclusive ranges, and rejects reversed ranges.
- An event with any booking history cannot be deleted.
- Booking atomically decrements seats only when sufficient capacity remains, then creates the booking in the same transaction.
- Cancellation atomically changes a confirmed booking to cancelled and restores seats in the same transaction; it cannot happen twice.
- My Bookings includes confirmed and cancelled records, newest first.

## API conventions

Use the assignment's exact endpoint paths. Successful creation returns 201, validation returns 400, missing/invalid authentication 401, insufficient permission 403, missing resources 404, and state/uniqueness conflicts 409. Errors use `{ "error": { "code": string, "message": string, "details"?: unknown } }`.

## Approaches considered

- Selected: feature-oriented modular monolith, for cohesive slices with little ceremony.
- Rejected: global controller/service/repository folders, because related feature code becomes scattered.
- Rejected: clean/hexagonal architecture and microservices, because their abstraction cost is unjustified here.

