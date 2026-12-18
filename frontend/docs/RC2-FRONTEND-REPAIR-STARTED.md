# LINKO RECEIPT — RC2 Frontend Repair Notes

## Source
Repair candidate based on `LINKO-RECEIPT-RC2-COMPREHENSIVE-REPAIR-CANDIDATE.zip`, which identifies the approved V1.RC2 Offline Hardening QA baseline. V1 Round 4 is excluded.


## Changes in this pass
- Customer transaction-detail view now surfaces receipt-print and receipt-image-share actions prominently near the top of the saved receipt.
- The printed saved transaction view includes business identity, receipt number/date, customer identity, item quantity/unit price/line total, totals, and payment history. Action controls remain screen-only.
- Mobile receipt-entry Line Total is forced visible and full width at phone widths with a visible label.
- WhatsApp fallback no longer launches a text-only WhatsApp message. When native image sharing is unavailable, the image is downloaded and the user is explicitly instructed to attach that image.
- Service worker cache bumped to v7, precaches the app routes/logo/icons, discovers Next static assets, and uses exact-route cached navigation fallback before Home fallback.
- Offline status only treats the v7 shell cache as ready; previous cache versions do not falsely report current-shell readiness.
- Local data writes are guarded against storage errors; receipt save and customer/payment/settings actions report failures instead of silently claiming success.
- App requests persistent browser storage where supported, to reduce browser storage eviction risk.

## Verification performed
- Service-worker syntax check: PASS (`node --check public/sw.js`).
- TypeScript/TSX transpilation syntax check: PASS, 11 files, 0 syntax errors.
- Full dependency installation: BLOCKED / TIMED OUT in this environment.
- Full Next production build and ESLint: NOT VERIFIED.
- Android offline/refresh/reopen/sync tests: NOT VERIFIED; must be performed on the installed phone.
- Native WhatsApp image attachment and printer dialog tests: NOT VERIFIED on device.

## Important limitations
- Persistent browser storage is requested but permission is not guaranteed. User-managed browser storage clearing, private browsing, device/browser data loss, and storage exhaustion can still cause loss; regular manual backup remains important.
- This frontend uses local browser storage and has no verified cloud synchronization/backup. This pass does not claim cloud sync.
- WhatsApp sharing attaches an image through native share where supported. Otherwise the image is downloaded; the user must attach it manually. It never falls back to sending receipt details as text-only chat.
- The generated receipt image uses a canvas-based branded receipt layout. Exact pixel identity with the HTML preview is not yet verified and requires visual review.

## Release status
Repair candidate only. Release certification requires production build, lint/type-check, device tests and regression checks.
