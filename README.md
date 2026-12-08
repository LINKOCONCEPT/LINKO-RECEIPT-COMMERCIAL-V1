# LINKO CMS — Complete Development Foundation

**Release:** Commercial foundation candidate 0.2C  
**Includes:** Stage 02C preserved separately; updated dashboard shell, exact company logo, expanded database model foundation and commercial implementation gates.  
**Status:** Commercial foundation upgrade in progress. **Not production-ready software.**

## Product purpose
LINKO CMS is a modular corporate management platform for products, inventory, customers, orders, payments, receipts, refunds, finance, settlements, reconciliation, reporting, access control and approved sales channels.

It is independent of LUXECUTS SALON, the LINKOCONCEPT corporate website and Dony Joy Uche Seafood. Do not reuse their databases, credentials or customer data.

## Important implementation boundary
This pack completes the remaining repository structure and establishes a coordinated frontend/backend/database/security/testing foundation. It does **not** claim that every business module is implemented. Payment processing, live authentication, refunds, accounting, external integrations and production deployment remain gated implementation work. No live credentials or production customer data are included.

## Repository layout
- `frontend/` — Next.js App Router UI; Stage 02C dashboard carried forward.
- `backend/` — Fastify API service with versioned health endpoint and validation/security baseline.
- `database/` — Prisma schema, migration placeholder and seed guidance.
- `integrations/` — provider adapter contracts; no live provider credentials.
- `security/` — security controls, threat-model and release checklists.
- `tests/` — unit, integration and end-to-end test starting points.
- `documentation/` — architecture, API, database, operations and staged roadmap.
- `releases/Stage_02C/` — original three-file Stage 02C package, kept separate from Stage 030 onward.

## Prerequisites
- Node.js 20.11+ (or a currently supported LTS compatible with Next.js 15)
- npm 10+
- Docker Desktop / Docker Engine with Compose plugin (for local PostgreSQL)
- Git

Check versions: `node -v`, `npm -v`, `git --version`, `docker --version`.

## Local setup
1. Extract the ZIP into a new working folder. Do not overwrite an existing repository.
2. Copy `.env.example` to `.env` at the repository root. Use only local development values.
3. Install workspace dependencies: `npm install`.
4. Start PostgreSQL: `docker compose up -d db`.
5. Generate Prisma client and apply the development schema: `npm run db:generate && npm run db:migrate`.
6. Start both services: `npm run dev`.
7. Frontend: `http://localhost:3000`; backend health: `http://localhost:4000/api/v1/health`.

If any command fails, stop and record the exact error. Do not improvise credential or migration changes.

## Environment variables
See `.env.example`. Replace placeholders only in local `.env`; never commit `.env`, `.env.local`, real secrets or production credentials. The sample API key is deliberately blank.

## Workspace commands
- `npm run dev` — run frontend and backend concurrently.
- `npm run build` — build both applications.
- `npm run lint` — run configured lint checks.
- `npm run test` — run backend unit tests.
- `npm run db:generate` — generate Prisma client.
- `npm run db:migrate` — apply local development migration.
- `npm run db:studio` — open Prisma Studio locally.

## Stage boundaries
Stage 02C contains only `page.tsx`, `layout.tsx`, and `globals.css` plus its own README. Stages 030–041 are represented by the coordinated structure and documented implementation gates. The current backend exposes a health endpoint only; it does not yet expose customer, order, payment, finance, staff or payroll APIs. The dashboard explicitly marks the API as disconnected and must not be treated as a live operating system. See `documentation/COMMERCIAL_BUILD_STATUS.md` for implemented changes, security boundaries and remaining acceptance gates.

## Release acceptance
A release is accepted only after clean installation, build, tests, UI review at mobile/tablet/desktop widths, permission tests, database migration review, backup/restore exercise, security review and documentation review. ZIP integrity is not equivalent to application acceptance.

## First-run report
Record Node/npm/Git/Docker versions, install outcome, migration outcome, frontend/backend startup, current Git branch, and any errors. Never send passwords, tokens, private keys or `.env` contents.
