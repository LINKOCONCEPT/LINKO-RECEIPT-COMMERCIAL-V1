# LINKO RECEIPT — Visual WhatsApp Sharing QA

## User outcome
A saved customer receipt must be shareable as the designed receipt itself, not only as a plain-text transaction summary or test message. This same visual sharing flow is used both immediately after generating a receipt and from the saved Receipt Book / transaction-detail actions.

## Implemented behaviour
1. The saved receipt is rendered synchronously in the browser into a branded, high-resolution PNG using the saved receipt record. The renderer is shared by both the newly generated receipt screen and the saved Receipt Book / transaction-detail actions.
2. Image rendering and file preparation happen inside the share action before the native share call, with no asynchronous wait before invoking the share sheet. This helps preserve mobile-browser user activation.
3. If the browser supports file sharing, LINKO passes the PNG to the native share sheet. The user chooses WhatsApp (or another compatible app) and confirms the recipient/send action.
4. If file sharing is unavailable, LINKO downloads the PNG and opens a WhatsApp caption where possible. The user attaches the downloaded image manually. The UI explains this fallback.
5. If the device is offline and native file sharing is unavailable, LINKO saves the image locally and tells the user to send it when connectivity returns.
6. The existing receipt print action remains available. The downloaded image can also be printed later from the device gallery/files app.

## Offline boundary
- Receipt creation, local saving, receipt image rendering, image download and browser printing are local operations and do not require internet, provided the installed PWA route and required app assets have been cached and the browser retains local data.
- WhatsApp message delivery requires a working internet or mobile-data connection and an active WhatsApp account.
- Offline localStorage is not a guaranteed backup. Browser storage can be cleared or evicted; the existing product hardening and backup limitations remain in force.

## Required device tests before release
| Test | Expected result |
|---|---|
| Android Chrome installed PWA, online | Native share sheet receives the actual receipt PNG; WhatsApp preview shows the receipt image |
| Android Chrome browser, online | Same native file-sharing flow where supported |
| Browser without file-share support | PNG downloads; WhatsApp caption opens where possible; user can manually attach PNG |
| Offline with native file-share support | Receipt image can be shared to an available local target; WhatsApp sending waits for connectivity |
| Offline without native file-share support | PNG downloads locally; app explains that sending must wait until online |
| Customer later opens saved image | Full receipt remains legible and printable |
| Offline PWA route reload | Previously visited `/receipt` route loads from service-worker cache |
| Long business/customer/item names | No important receipt values are clipped; inspect on narrow and wide devices |
| Share cancelled by user | Saved receipt remains unchanged; no duplicate receipt or sale is created |

## Verification status
Source-level checks and TypeScript/TSX syntax transpilation passed. The full dependency-backed Next.js build, ESLint run, real-device share-sheet handoff, WhatsApp recipient flow, offline PWA reload and physical printer output remain unverified because dependency installation timed out in this environment and physical devices are not available here. Do not mark this feature production-approved until those tests pass.
