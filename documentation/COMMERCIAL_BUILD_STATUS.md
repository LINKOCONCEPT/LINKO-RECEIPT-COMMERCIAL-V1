# LINKO CMS — Commercial Build Status

**Company:** LINKOCONCEPT LTD  
**Registration:** RC 10040021  
**Baseline:** Recovered LINKO CMS Complete Remaining Structure v1.0  
**Status:** Commercial foundation upgrade in progress; not approved for production deployment.

## Changes made in this candidate
- Replaced the generic text monogram with the exact supplied `linkoconcept-master-logo.webp` asset.
- Updated company naming and registration identity in the workspace shell.
- Replaced demo-environment language with an explicit controlled-release/API-disconnected status.
- Removed invented revenue and customer/order totals from the dashboard's headline metrics. Live values now remain unavailable until verified API data is connected.
- Added navigation entry points for Staff & Payroll, Company Profile, Integrations, and Audit & Security.
- Extended the Prisma data model with company profile, encrypted bank-account field storage, staff, payroll runs and lines, expenses, ledger entries, settlements, integration events and approval requests.
- Corrected the malformed root `dev` workspace script in `package.json`.
- Removed the remote Google Fonts import so the dashboard does not require that external font service to render.

## Important security and implementation boundaries
- The bank account field is named `accountNumberEncrypted`; encryption/decryption and key management are not implemented by this schema change alone. Do not store plaintext account numbers in that field.
- Role-based authorization, authentication, tenant-scoped API handlers, payroll approval execution, ledger posting, reconciliation, webhook verification and production integrations remain implementation gates.
- The existing Fastify service currently exposes the health endpoint only. Dashboard navigation is not evidence that a module's backend is operational.
- The dashboard's order list remains clearly identified as preview layout data and must not be treated as company records.
- No production credentials, bank secrets or live customer data are included.

## Verification performed
- Root `package.json` parsed successfully with Node.js.
- Exact logo asset copied into `frontend/public/linkoconcept-master-logo.webp`.
- Dependency installation was attempted but did not complete before the execution timeout. Consequently, no claim is made that frontend/backend builds, lint, Prisma validation, migrations or automated tests pass.

## Production acceptance still required
1. Complete authentication and session security, including MFA policy and account recovery.
2. Enforce tenant isolation and permission checks in every API handler and database access path.
3. Implement and test protected corporate profile and bank-account access with audited change approvals.
4. Implement staff records, payroll calculation, approvals, salary advances, payslips and payment reconciliation.
5. Implement double-entry ledger controls, immutable posting rules, idempotent payment events and settlement matching.
6. Implement product integration adapters with signature verification and replay protection.
7. Validate schema, create reviewed migrations, seed only approved company identity, and test backup/restore.
8. Complete dependency install, lint, unit/integration tests, production builds and responsive/security QA.
9. Configure deployment secrets and production infrastructure outside the source archive; conduct release approval.
