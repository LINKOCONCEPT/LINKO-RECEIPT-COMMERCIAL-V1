# LINKO RECEIPT — Production Corrections RC2 (offline shell hardening)

**Source:** `LINKO-RECEIPT-V1.2.1-PRODUCTION-CORRECTIONS-RC1-QA.zip`
**Status:** Release candidate / device and full-build QA still required. Not a production release.

## Confirmed source contents
- Receipt entry already has a live per-item Total (quantity × unit price), saved receipt rows show Amount, thermal preview shows Amount, and the WhatsApp image renderer calculates Amount per item.
- Saved receipt/thermal headers include the locally bundled LINKOCONCEPT master mark.
- WhatsApp image rendering attempts to fetch the bundled logo locally; no logo redesign or replacement was made.

## RC2 changes
- Service worker cache version advanced to `shell-v5` so prior cache state is not reused.
- Shell asset refresh now preserves last-known-good cached assets and retries individually instead of requiring an all-or-nothing install cache operation.
- Activation performs a best-effort shell refresh after claiming clients.
- Static assets are cache-first for immediate offline response; online requests refresh cached copies in the background.
- Cached navigation routes `/` and `/receipt` remain available offline with normalized trailing-slash handling and homepage fallback.
- Added a message-based shell refresh hook for future explicit refresh integration.

## Automated checks
- ZIP integrity check
- Service-worker syntax check
- TypeScript/TSX parser checks (when dependencies are available)
- Full build and lint (when dependencies are available)

## Required real-device release checks
- Install/update while online and allow initial shell cache warm-up.
- Disconnect and use app immediately; repeat after 2+ minutes and after extended offline period.
- Confirm master logo remains visible, LINKOCONCEPT wordmark/layout remains intact, navigation and Make Receipt remain interactive.
- Create/save receipt, reopen Receipt Book, verify persistence offline.
- Confirm item totals and summary values across entry, saved receipt, print/thermal preview and generated WhatsApp PNG.
- Confirm WhatsApp share attachment and printer output on actual devices.
- Regression-test every existing feature and the green preview button/nav behavior.

**Release gate:** Do not claim production readiness until full Next.js build/lint and real-device offline, sharing, printing, and regression QA are complete.
