# LINKO RECEIPT — Production Corrections RC1 (QA status)

**Working baseline:** `LINKO-RECEIPT-V1.2.1-VISUAL-WHATSAPP-SHARING-PWA-QA.zip`
**Status:** Correction candidate / device QA required. Not a production release.

## Changes implemented

- Receipt-entry item fields now display a live line **Total** calculated from quantity × unit price.
- Receipt saved-state and thermal preview headers now include the locally bundled LINKOCONCEPT master logo.
- Generated WhatsApp PNG receipt renderer asynchronously loads and draws the same bundled master logo; network is not required when the logo is available from the app shell cache.
- Service worker cache version bumped to `shell-v4`; installation retries shell asset caching, same-origin static resources are cache-first and runtime-cached, and navigation retains a cached route fallback.

## Checks completed

- ZIP input integrity checked.
- Service worker syntax check (`node --check`) passed.
- TS/TSX transpilation syntax check for 11 files passed with zero syntax diagnostics.
- Assets and source were inspected before changes.

## Checks NOT completed

- Full Next.js production build and lint: dependencies were not installed in this working session.
- Full TypeScript type-check with dependency resolution.
- Real phone/PWA install and offline test, including immediate disconnect and >2-minute disconnect.
- Receipt calculations and layout visual QA across screen sizes.
- WhatsApp native image attachment/share test on supported phone/browser.
- Physical/thermal printer test.
- Regression test of all existing features.

## Release gate

Do not label RC1 production-ready until the missing checks above pass. Offline core functions are intended to work after the online install/asset preparation; WhatsApp sending itself requires connectivity.
