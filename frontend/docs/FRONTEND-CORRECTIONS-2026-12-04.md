# LINKO RECEIPT — Frontend Correction Candidate

**Date:** 04 December 2026  
**Controlling source:** `LINKO-RECEIPT-FRONTEND-SUBSCRIPTION-UI-UPDATE-2026-12-01.zip` (user-confirmed official frontend package)  
**Status:** Source corrections applied; automated production build and runtime tests remain pending.

## Corrections applied in this candidate

1. **Customer identity:** New receipts carry the selected customer UUID (`customerId`). Customer matching uses name plus normalized phone rather than name alone. Legacy receipts without a customer ID continue to use a name/phone fallback for history.
2. **Optional customer address:** Added optional address to customer and receipt types, customer directory entry, receipt creation, preview/final receipt, and generated receipt image. Blank addresses remain omitted.
3. **Sales dashboard:** Added week-to-date and month-to-date summaries, five most recent receipts, and currency-separated aggregation. Customer account totals are also grouped by currency rather than adding unlike currencies.
4. **Per-receipt currency:** Added a currency selector to receipt creation. The selected currency is stored on that receipt; starting a new receipt resets to the Settings default.
5. **Payment choices:** New receipt/payment controls use Cash, Bank Transfer, Card, POS and Pay Later (Credit). Legacy `Other` and `Bank transfer` values remain representable in the data type so older records can still be read; they are not offered as new choices.
6. **Credit safety:** Pay Later (Credit) cannot be used to record a positive amount received. Zero-paid credit receipts remain unpaid and do not create a payment event.
7. **Payment method visibility:** Receipt output and image sharing identify the method used for a recorded payment (for example, “Amount paid via Card”).
8. **Date presentation:** Receipt date/time and due-date display use day-first `en-GB` formatting.
9. **Language toggle:** Removed duplicated `English | Pidgin · English/Pidgin` wording in the reviewed home and receipt controls.

## Verification performed

- ZIP archive opened and 73 original entries inventoried before edits.
- 18 TypeScript/TSX files parsed using the installed TypeScript transpiler: zero syntax diagnostics.
- `public/sw.js` passed Node syntax check.
- `package.json` parsed as valid JSON.
- Static checks confirmed the new-payment controls no longer offer `Other` or the old `Bank transfer` label, and the Pay Later guard and currency/address fields are present.
- Legacy data compatibility retained for optional address/customer ID fields and old payment method strings.

## Not verified / remaining release gates

- **Next.js build, ESLint and full typecheck:** not run successfully because this archive has no `package-lock.json` and no `node_modules`; required Next.js/React type packages are absent in the available environment. The attempted `tsc --noEmit` therefore reports missing dependencies and JSX type declarations.
- **Browser/mobile runtime:** not run.
- **Supabase Auth, RLS, cloud data persistence, server-side payment ledger, durable offline outbox/sync, subscription entitlement enforcement and Monnify webhook:** not implemented by these UI-only corrections and must not be represented as active.
- **Printer/thermal output and native WhatsApp sharing:** not device-tested.
- **Security and production approval:** not granted.

## Installation caution

This is a source correction candidate for review, not a production-approved release. Preserve the current installed build and export local records before testing a replacement. Install dependencies in a controlled environment, run `npm run lint` and `npm run build`, then complete the backend, security, offline, mobile and payment acceptance tests before deployment.
