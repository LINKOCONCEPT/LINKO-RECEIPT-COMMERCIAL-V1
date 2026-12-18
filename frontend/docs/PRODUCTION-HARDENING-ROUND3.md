# LINKO RECEIPT — Production Hardening Round 3

**Base:** `LINKO-RECEIPT-V1.2-CORRECTED-QA-ROUND2.zip` (approved QA baseline)
**Scope:** Additive PWA identity and offline-shell hardening. Existing receipt workflows were not intentionally changed.

## Implemented in this round
- PWA manifest upgraded with explicit 192px and 512px PNG icons, including maskable declaration.
- App icons and Apple touch icon generated from the exact supplied LINKOCONCEPT gold-ring master logo.
- Next.js metadata now advertises app icons and Apple touch icon.
- Service worker cache version advanced to `linko-receipt-shell-v2`.
- Pre-cache shell limited to root, manifest and approved icon assets. The old `/receipt` pre-cache was removed because this source pack has no dedicated `/receipt` route; a failed precache could prevent SW installation.
- Navigation caching uses network-first with cached root fallback. Static Next.js assets use cache-first. API and Next data paths are excluded from caching.
- Online/offline banner copy clarified to avoid implying that browser local storage is a guaranteed backup.

## Verification performed
- Source archive extracted and reviewed.
- Manifest JSON parses.
- Service worker and metadata reviewed for the intended cache paths.
- Logo source visually checked and identified as the approved ringed master image.
- Icon dimensions and output assets checked.

## Release blockers / not yet verified
- Dependency installation timed out in the execution environment; `next build`, ESLint and TypeScript checks could not be completed here.
- Real-device PWA install, offline reload, offline data entry, storage quota/eviction, printer output, WhatsApp sharing and accessibility checks remain pending.
- App data still uses browser `localStorage`; no durable IndexedDB migration, encryption, cloud backup, server-side receipt numbering, sync queue or Supabase Auth/backend connection is implemented in this package.
- Local storage is not a backup. Users must not rely on this version as their sole record for live business transactions until backup/recovery and production backend controls are implemented and tested.

## Release decision
This is an improved production-preparation build, **not a live production release or production-ready commercial approval**. Do not deploy for live customer records until the outstanding security, persistence, backend, QA and recovery gates are closed.


## Round 3 correction — brand header integration

The approved master logo is now wired into both the homepage header and receipt creation header. The former letter-L placeholder was removed from both UI locations. The logo image uses the bundled `public/linkoconcept-master-logo.webp` asset with contain sizing and a white backing for legibility.

## Customer receipt sharing and offline route correction
- Receipt sharing now prepares a branded, high-resolution PNG from the saved receipt data locally in the browser. It does not depend on an online PDF service or remote rendering API.
- Where the device supports file sharing, the app passes the actual receipt image to the native share sheet so the user can select WhatsApp or another compatible destination.
- Where file sharing is unavailable, the app downloads the receipt image and opens a WhatsApp message with a short receipt caption; the user is instructed to attach the downloaded image before sending. WhatsApp delivery itself still requires connectivity.
- Receipt creation, saved local records, image generation and printing remain available without internet, subject to the device retaining the app and its local data.
- The service-worker shell now includes the receipt route and master logo, caches successful visits to `/` and `/receipt`, and uses the exact cached route as the offline navigation fallback before falling back to the homepage.
- This remains a QA implementation. Native share-sheet behaviour, file attachment handoff, WhatsApp selection, PWA route reload and printing must be verified on representative Android, iOS and desktop browsers before release approval.
- The receipt image is prepared immediately after a receipt is saved, before the user taps Share. This preserves the browser's user-activation requirement for native file-sharing APIs on stricter mobile browsers.
- On offline devices without native file sharing, the image is saved locally and the UI explains that WhatsApp sending must wait until connectivity returns.
