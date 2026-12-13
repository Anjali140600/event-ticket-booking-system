# Test Report

Recorded on 13 December 2026 (Asia/Calcutta) against PostgreSQL 17.

## Automated tests

Command: `npm test`

| Workspace | Test files | Tests | Result |
| --- | ---: | ---: | --- |
| Express API | 13 | 43 | Passed |
| React SPA | 3 | 12 | Passed |
| Total | 16 | 55 | Passed |

The API suite uses PostgreSQL rather than an in-memory substitute. It includes real concurrent requests competing for final ticket inventory and concurrent cancellation attempts restoring inventory only once.

## Static and production checks

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed for API and SPA |
| `npm run lint` | Passed for API and SPA |
| `npm run build` | Passed for API and SPA |
| `git diff --check` | Passed |

## Covered risk areas

- Registration normalization, duplicate email, password byte boundaries, and prevention of public administrator creation
- Login, JWT expiry/claim validation, authentication, administrator authorization, and booking ownership
- Unique canonical event codes and event/search validation
- Whole-number booking quantities, insufficient inventory, past-event rejection, and price snapshots
- Atomic overbooking prevention under concurrent requests
- Cancellation before event start, double-cancel rejection, and concurrent seat restoration
- Exact event-start rejection for both booking and cancellation using a controlled clock
- Stable validation/not-found responses for malformed or missing event mutations
- Customer authentication, event discovery/search/booking, booking history/cancellation, logout, and administrator event lifecycle UI
