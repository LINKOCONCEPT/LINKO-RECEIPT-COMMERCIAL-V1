# LINKO RECEIPT — Migration 0003 Security Implementation Gate

## Confirmed baseline from source review
- Migration `0001_linko_receipt_schema.sql` defines owner-owned businesses and owner-based RLS policies.
- Migration `0002_receipt_payments.sql` adds a payment ledger and an owner-authorized payment-recording function.
- The current baseline does not define the final Owner/Staff membership model, business/location entitlements, registered-device licensing, or the full subscription authorization layer.
- The older `0003_linko_backend_hardening.sql` in the separate backend foundation archive is not approved for execution or direct reuse. Its role and trigger/idempotency assumptions do not match the corrected Owner/Staff contract.

## Required architecture for a new 0003
1. Preserve existing business, customer, receipt, receipt-item, and payment records.
2. Introduce explicit business membership with Owner and Staff roles; do not introduce a third `admin` role.
3. Enforce tenant membership in database policies and trusted server-side operations. Never rely on frontend flags.
4. Add business/location subscription entitlements and per-user device activation records with configurable limits.
5. Make device replacement/revocation auditable and avoid using a raw device fingerprint as proof of identity.
6. Use transactional activation/limit checks to prevent concurrent activation races.
7. Preserve offline-created records and queued operations; authorization expiry must not erase local pending data.
8. Review and harden the existing payment RPC, including function privileges, `search_path`, caller authorization, receipt-scoped idempotency, concurrency, and duplicate-response semantics.
9. Keep receipt-payment records separate from subscription billing records.
10. Add audit events for membership, device, entitlement, and sensitive payment actions.

## Mandatory preconditions before writing or running SQL
- Obtain a read-only catalog snapshot of the actual Supabase project after the user's 0001 and 0002 execution: tables, columns, constraints, indexes, policies, functions, grants, and migration history.
- Compare the live catalog to the recovered SQL files; do not assume the project is identical to the ZIP.
- Build the new migration in a disposable Supabase project first.
- Test owner isolation, staff permissions, cross-business access denial, concurrent device activation, subscription expiry, payment idempotency, and offline sync reconciliation.
- Review the complete SQL and rollback/recovery plan before applying it to the user's active project.

## Explicit exclusions
- Do not execute the legacy backend `0003_linko_backend_hardening.sql`.
- Do not drop or rewrite existing receipt/payment data.
- Do not claim production security or subscription enforcement until the migration, RLS policies, trusted server operations, and tests are implemented and verified.
