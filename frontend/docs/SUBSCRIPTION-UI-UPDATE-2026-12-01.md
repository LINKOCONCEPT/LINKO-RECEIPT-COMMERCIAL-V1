# LINKO RECEIPT Subscription & Payments UI update — 2026-12-01

## Baseline
The AUTH-ENTRYPOINT-CORRECTION 2026-12-01 frontend archive is the selected baseline. Existing receipt/customer/offline/auth files are preserved; only HomeApp settings UI, global stylesheet, and documentation are changed.

## Added
- Settings: Subscription & Payments panel with executive navy/gold presentation.
- LINKO ID display placeholder explaining automatic permanent ID assignment after backend account-service integration.
- Trial policy display: 7 days free.
- Reminder policy display: 3 days pre-expiry.
- Grace-period policy display: 3 days after expiry.
- Payment method cards for gateway checkout, bank transfer and payment history, each marked Not connected.
- Disabled renewal CTA labeled Coming soon to prevent false claims of payment activation.

## Not yet activated (backend dependency)
- Server-generated permanent LINKO ID.
- Trial start and expiry enforcement.
- Subscription state/entitlement API.
- Reminder scheduler and delivery tracking.
- Three-day grace logic and expired action enforcement.
- Gateway checkout, settlement configuration, secure webhook verification, idempotent renewal, payment history.

This update intentionally does not simulate subscription status or payments in browser storage. The UI status labels disclose that these integrations are pending.

## QA status
Source-level insertion and archive integrity checks performed. Automated Next.js build/lint has not been run in this environment; install dependencies and execute `npm run build` and `npm run lint` before deployment.
