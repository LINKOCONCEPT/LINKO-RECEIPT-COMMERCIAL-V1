# LINKO RECEIPT — Comprehensive Repair Report (RC2)

**Repair baseline:** `LINKO-RECEIPT-V1.2.1-PRODUCTION-CORRECTIONS-RC2-OFFLINE-HARDENING-QA.zip`
**Baseline selection:** Approved V1.RC2 Correction. V1.Round 4 is explicitly excluded.
**Status:** Source repairs applied; production release verification is blocked by dependency installation timeout and real-device testing is outstanding.


## Source-level repairs applied

- Added a Print Selected Receipt action to the individual transaction detail view (Transaction History's existing Printer and WhatsApp actions remain unchanged).
- Added subtotal and discount to transaction-detail totals for transparency.
- Added manual local backup export (JSON) and guarded restore (format checks and replacement confirmation). This is a local/manual backup feature, not cloud backup.
- Service worker shell cache version advanced to v6; shell refresh caches Home, Receipt, manifest and bundled logo/icon assets, and discovers same-origin Next.js static assets referenced by cached pages.
- Offline-support banner now reports cached-shell readiness only when cache entries for Home, Receipt, logo and manifest are found; otherwise it reports cache not verified/preparing.
- Mobile header responsive rules added to allow wrapping and prevent logo/business-name area from forcing overflow.
- Logo image elements now hide failed image placeholders as graceful fallback; cache behavior still requires real-device validation.

## Automated/source checks

- ZIP baseline integrity: passed before repair.
- TypeScript/TSX transpile syntax check: 11 source files, 0 syntax errors.
- Service worker JavaScript syntax check (`node --check`): passed.
- Full production build / ESLint / full type-check: **not run** because `npm install --no-audit --no-fund --prefer-offline` timed out at 120 seconds; no `node_modules` installed.

## Not yet verified

- New Receipt flow in airplane mode on an installed phone.
- Cache readiness and offline navigation after fresh install/update.
- Logo persistence and responsive layout on device.
- Print-selected receipt output from modal, actual printer, and print dialog.
- WhatsApp share attachment on device.
- Backup export/import and recovery on-device.
- Database/cloud backup and restoration. This RC2 frontend is local browser-storage based; manual backup controls do not provide cloud backup.
- Production build and regression testing.

## Release position

This package is a **repair candidate**, not a production-certified release. Do not market it as fully offline, fully backed up, or production-ready until the blocked build and real-device checks are completed successfully.
