# LINKO RECEIPT — Frontend Production Candidate (30 November 2026)

This package is based on the recovered 29 November RC2 Next.js/PWA frontend. It preserves the existing receipt workflow and adds an initial Supabase Auth sign-in gate, account-scoped local storage keys, CTDV presentation corrections, and safer service-worker caching.

## Setup
1. Extract the ZIP.
2. Open the `frontend` directory.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the intended Supabase project. Never use a service-role key in this application.
5. Install dependencies with `npm ci` (or `npm install` if no lockfile is present).
6. Run `npm run lint`, `npm run build`, then `npm run dev`.

## Important
This is an implementation candidate, not a production-approved release. Supabase Auth routes and server-side page gating are added, but cloud business data, membership/RLS integration, refresh-token rotation, complete password-reset handling, and safe offline workspace support remain outstanding. The service worker intentionally does not cache authenticated receipt pages. Review `frontend/docs/PRODUCTION-IMPLEMENTATION-STATUS-2026-11-30.md` before installation or deployment.

The first authenticated account will use a separate local data namespace. Existing RC2 data stored under the previous unscoped key is not auto-migrated, to avoid cross-account data exposure. Export and preserve existing records before switching test accounts.

## Authentication entry-point investigation (1 Dec 2026)
The recovered 30 Nov candidate's server-rendered `/` page already calls `getAuthenticatedUser()` and redirects unauthenticated requests to `/login`. The source-level guard is present, so the reported direct-to-home installation is not reproduced by inspection of this ZIP. Most likely explanations are that the installed PWA is pointing at an older deployment/build, or the deployment does not match this candidate; these remain hypotheses until the exact installed URL and deployment are verified.

This correction updates the service worker to v9, checks for updates on registration, reloads once after a new worker takes control, and corrects the offline-status asset cache check to match the public-assets cache. Authenticated routes and user data remain network-only and are not cached.
Validation: service-worker syntax and archive integrity are checked in packaging; Next.js build/typecheck and live authentication/device tests remain unverified.


## 04 December 2026 correction candidate

See `docs/FRONTEND-CORRECTIONS-2026-12-04.md` for the exact source changes and verification boundary. This package remains a candidate, not a production-approved release. The subscription panel remains intentionally disabled until the backend entitlement and payment services are connected.
