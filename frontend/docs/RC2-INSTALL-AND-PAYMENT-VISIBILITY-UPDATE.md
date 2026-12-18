# LINKO RECEIPT — RC2 Install & Payment Visibility Update

## Scope
This is a controlled frontend update against the recovered RC2 repair candidate. It preserves the existing receipt-entry, receipt-rendering, local-storage, payment-calculation, sharing, printing, and service-worker implementation.

## Changes in this update

### PWA installation invitation
- Added a visible `Install LINKO RECEIPT` invitation when the hosted app opens and is not already running as an installed app.
- Captures the browser's `beforeinstallprompt` event and invokes the native installation prompt only after the user taps `Install app` (the browser requires a user gesture).
- Detects the `appinstalled` event and standalone display mode so service-worker registration is not incorrectly treated as proof that the app is installed.
- Provides browser-menu instructions on browsers that do not expose the native prompt, and Safari `Add to Home Screen` instructions on iOS.
- The invitation can be dismissed. A dismissed invitation may reappear after a full reload; dismissal persistence is intentionally not represented as a permanent preference.

### Payment visibility in the Receipt Book
- Restyled the Payment history disclosure control so it is no longer an indistinct white/transparent text control.
- The disclosure control reflects the receipt's existing payment status: green for paid, amber for partial, and neutral gold for unpaid.
- Individual payment entries are labelled as Deposit, Part payment, Full payment, or Final payment based on the existing ordered payment ledger and cumulative paid amount.
- No payment amounts, timestamps, methods, receipt totals, or payment records are changed by this presentation logic.

## Offline and regression protection
- `src/lib/store.ts`, `public/sw.js`, `src/lib/receipt-sharing.ts`, and receipt generation/payment calculation logic were not changed in this update.
- The service worker cache remains `linko-receipt-shell-v7`; this update does not change the offline cache strategy or local data format.
- The offline status component continues to register the service worker and verify the cached shell. It now reports service-worker readiness separately from PWA installation state.
- Existing receipt data remains in the same local storage schema.

## Verification performed in this environment
- `node --check public/sw.js`: PASS.
- TypeScript/TSX transpilation syntax check for modified `OfflineSupport.tsx` and `HomeApp.tsx`: PASS (zero syntax diagnostics).
- ZIP integrity check: required before delivery.

## Verification not performed
- Full Next.js production build and ESLint: not run because project dependencies are not installed in this environment.
- Android Chrome native install prompt and installed-app launch: requires hosted HTTPS deployment and device test.
- iOS Safari Add to Home Screen: requires device test.
- Offline airplane-mode create/save/close/reopen/refresh and recovery/sync: requires device test. No offline pass is claimed from static inspection alone.
- Visual confirmation of deposit/full-payment markers on the user's phone: requires device review.

## Release status
Frontend correction candidate — not yet production-certified. Keep the previously installed RC2 package as the rollback baseline until the new package passes hosted build, installation, offline, and regression testing.
