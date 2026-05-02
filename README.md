# Donation Management

## Overview

Take-home for every.org: a donation processor and internal staff tool. The backend exposes a JSON API at `/api/donations` for ingesting donations and updating their status. The dashboard at `/` lets staff view donations, filter by status and payment method, and transition donations through their lifecycle.

## Setup

```bash
npm install
echo 'DATABASE_URL="file:./dev.db"' > .env   # only if .env is missing
npx prisma migrate dev
npm run seed
npm run dev
```

Dashboard at http://localhost:3000. API at http://localhost:3000/donations.

Requires Node 20+.

## API Reference

All requests and responses are JSON. Amounts are integer cents. Dates are ISO 8601 strings. The valid status transitions are `new -> pending`, `pending -> success`, and `pending -> failure`. Nothing else.

The endpoints are exposed at both the spec-literal paths (`/donations/...`) and under `/api/donations/...`. The former are the routes named in the spec; the latter is the Next.js App Router native location. They go to the same handlers via a `rewrites()` rule in `next.config.ts`.

> Windows PowerShell note: PowerShell aliases `curl` to `Invoke-WebRequest`, which does not accept the flags below. Use `curl.exe` (real curl, ships with Windows 10+) or run from git-bash / WSL.

### POST /donations

Create a donation. `uuid` is client-provided.

```bash
curl -X POST http://localhost:3000/donations \
  -H "Content-Type: application/json" \
  -d '{"uuid":"99999999-9999-4999-8999-999999999999","amount":4200,"currency":"USD","paymentMethod":"cc","nonprofitId":"org1","donorId":"donor_99","status":"new","createdAt":"2026-05-02T12:00:00Z"}'
```

| Status | Meaning                                            |
|--------|----------------------------------------------------|
| 201    | Created                                            |
| 400    | Invalid payload (missing field, bad enum, etc.)    |
| 409    | A donation with this uuid already exists           |

### GET /donations

List donations. Optional query params: `status`, `paymentMethod`. Returns `{ donations: [...] }` ordered by `createdAt` desc.

```bash
curl "http://localhost:3000/donations?status=pending&paymentMethod=crypto"
```

| Status | Meaning                       |
|--------|-------------------------------|
| 200    | OK                            |
| 400    | Invalid query parameter value |

### GET /donations/:uuid

Fetch one donation.

```bash
curl http://localhost:3000/donations/354362d8-2080-4ca1-9ede-892e4c6d3a25
```

| Status | Meaning           |
|--------|-------------------|
| 200    | OK                |
| 404    | Not found         |

### PATCH /donations/:uuid/status

Update status. Body is `{ "status": "<new status>" }`. The transition rules listed above are enforced here.

```bash
curl -X PATCH http://localhost:3000/donations/4619db6e-5ddf-4900-9da2-17e55e400ca4/status \
  -H "Content-Type: application/json" \
  -d '{"status":"pending"}'
```

| Status | Meaning                                                       |
|--------|---------------------------------------------------------------|
| 200    | Updated                                                       |
| 400    | Invalid payload                                               |
| 404    | Donation not found                                            |
| 409    | Duplicate status update (target equals current)               |
| 422    | Invalid status transition (target not reachable from current) |

## Architecture decisions

- **Prisma + SQLite.** Zero external dependencies, typed client, reviewers clone and run with no Docker or service setup.
- **`status` and `paymentMethod` stored as `String` columns, validated by Zod enums.** Avoids Prisma enum migration ceremony. The single source of truth for valid values lives in `lib/schemas.ts`. The tradeoff is that the database does not enforce the enum at the column level. For a real production system I would use a Prisma enum or a SQL check constraint.
- **Transition rules centralized in `lib/transitions.ts`.** API routes call `canTransition()` to return 422. The UI calls `nextStatuses()` to decide which options to render in the status select. One source of truth, no drift between server and client.
- **API as the only mutation path.** The dashboard's status update calls `fetch` against `PATCH /api/donations/:uuid/status` rather than a Server Action. This makes the API the single point of validation, and the UI exercises the same surface external systems use.
- **Conservative pending state on status changes.** `useTransition` disables the select with a "saving..." indicator while the PATCH is in flight. The select is controlled by the server prop, so failed PATCHes naturally leave the UI on the prior value with an inline error.
- **Webhook events on terminal transitions.** When a PATCH moves a donation to `success` or `failure`, the API logs a structured event payload to stdout via `lib/webhooks.ts`. A real implementation would POST to subscriber URLs with retries, signature verification, and a dead-letter queue. The simulation lets reviewers see the event firing in their terminal without needing a public webhook receiver.

## Idempotency reasoning

The spec asked for an opinion here, so:

I implemented the minimum the spec requires: a PATCH where `target === current` returns 409 with `error: "duplicate status update"`. This catches the common operator-double-click case and prevents redundant downstream effects.

I interpreted "duplicate" narrowly to keep scope tight in the 2-hour budget. A fuller approach would require an `Idempotency-Key` header from the client, store seen keys with a TTL in a separate table, and return the original response on replay. That handles the harder case where a client retries a previously successful PATCH after a network blip. Without idempotency keys, the second request hits the "same status, 409" path even though from the client's perspective it should be a 200 replay.

For POST, duplicate `uuid` returns 409. Because uuids are client-provided, clients can safely retry creates with the same uuid and get a deterministic conflict response, which is enough for at-least-once delivery without server-side dedup state.

## Product decisions for the UI

- Terminal donations (`success`, `failure`) render a static badge with no transition controls. Operators cannot un-finalize a donation.
- The status select only offers valid next transitions. `new` shows `pending`. `pending` shows `success` and `failure`. Invalid transitions are never rendered as options, so the 422 error path is unreachable through the UI under normal use.
- Amounts are stored in integer cents and displayed in formatted dollars. If we ever accept dollar inputs from a form, the boundary will use `Math.round(dollars * 100)`.
- Filtering by status and payment method uses URL query params, not client state. URLs are shareable and bookmarkable, and the server component re-renders on navigation.
- API errors from inline status updates are surfaced as a small red message directly under the affected row, so the operator sees what failed without leaving context.
- No authentication. Out of scope for the time budget. A real version would have NextAuth (or similar) with role-based access for operator versus viewer.

## What I would add with more time

- Tests: Zod schemas, transition logic, API route handlers (Vitest plus a test client like Supertest or `next-test-api-route-handler`).
- Audit log table for every status change (who, when, from, to). Useful for both compliance and debugging.
- Real `Idempotency-Key` header handling for PATCH retries, with a small `idempotency_keys` table.
- Pagination, sorting, and total counts on `GET /donations`.
- Rate limiting on the public API (per IP and per donor).
- Real webhook delivery (HTTP POST to subscriber URLs, retries, signature verification, dead-letter queue). The current implementation logs to stdout, see `lib/webhooks.ts`.
- Optimistic UI on status changes. Render the new status immediately with `useOptimistic`, revert on API error. Considered for v1 but cut to keep the failure path obvious during the take-home.
- Role-based auth and corresponding UI gating.

## Tradeoffs accepted

Given the 2-hour budget I shipped minimal styling and skipped tests, picked the simplest idempotency interpretation that satisfies the spec, and left auth out entirely. Each of those is called out above and is a deliberate scope cut, not an oversight.
