# LINKO - RECEIPT V1.1 Development Checklist

## Preview acceptance
- [ ] Install dependencies on a clean machine.
- [ ] Confirm development server starts.
- [ ] Confirm business profile and currency persist after refresh.
- [ ] Create a receipt with one line.
- [ ] Add multiple lines and verify arithmetic.
- [ ] Verify discount, amount paid and balance.
- [ ] Confirm amount and quantity inputs can be cleared and replaced without a stuck zero.
- [ ] Verify PAID / PARTIAL / UNPAID status for full, partial and zero payment.
- [ ] Add subsequent payments from the receipt book modal.
- [ ] Verify each payment method, timestamp and note remains in payment history.
- [ ] Reject zero, negative and over-balance payment attempts.
- [ ] Verify optional due date display and receipt print output.
- [ ] Save receipt and confirm it appears in Receipt Book.
- [ ] Confirm customer record is retained.
- [ ] Confirm today's sales totals match saved receipts.
- [ ] Test WhatsApp sharing on Android and desktop.
- [ ] Test A4 and thermal printer/browser print settings.
- [ ] Test narrow mobile screen and desktop layout.

## Hosted release gates
- [ ] Implement Supabase Auth and account recovery.
- [ ] Connect UI to Supabase with RLS enforced.
- [ ] Apply and test migration 0002_receipt_payments.sql.
- [ ] Connect receipt creation and payment capture to authenticated server-side database operations.
- [ ] Verify payment idempotency, row locking and payment-history immutability.
- [ ] Move receipt numbering to a transaction-safe server function.
- [ ] Add business-scoped server-side validation.
- [ ] Add secure receipt PDF generation.
- [ ] Add backup/export and restore process.
- [ ] Add receipt void/refund workflow and audit history.
- [ ] Add privacy notice and retention/deletion controls.
- [ ] Perform RLS isolation tests with two separate accounts.
- [ ] Perform dependency, security and accessibility review.
- [ ] Complete production build and end-to-end test suite.

## Offline-first release gates

- [ ] Install the app while online and confirm homepage and receipt page are cached.
- [ ] Enable airplane mode; reload both cached routes and confirm navigation works.
- [ ] Create, save, reopen and print a receipt offline on supported target devices.
- [ ] Verify customer and receipt records persist after browser restart.
- [ ] Replace localStorage with IndexedDB before production and test quota/error handling.
- [ ] Implement durable sync outbox, idempotency keys, retry/backoff and conflict recovery.
- [ ] Verify server-side tenant isolation, authorization and backup/restore.
- [ ] Confirm Starter users can create receipts offline without a subscription or connection.
- [ ] Verify WhatsApp sharing and cloud sync clearly indicate when internet is required.
- [ ] On Android Chrome/PWA, share a saved receipt and confirm the generated PNG is attached in the native share sheet; select WhatsApp and verify the image preview before sending.
- [ ] On a browser without file-sharing support, confirm the PNG downloads, WhatsApp opens with the caption, and the user can manually attach the image.
- [ ] Repeat receipt generation, local save, image export and print while offline; confirm no transaction data is lost.
- [ ] Install the PWA, visit `/receipt` once while online, switch to airplane mode, relaunch the PWA and verify the receipt route loads from cache.
- [ ] Verify the native share sheet does not claim delivery; confirm the user sees the receipt image preview before sending.
- [ ] Verify the fallback flow does not lose the downloaded image when WhatsApp opens; user can find and attach the PNG from Downloads/Gallery.
