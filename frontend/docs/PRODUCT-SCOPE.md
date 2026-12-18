# Product scope — LINKO - RECEIPT V1

## Main experience
Two primary pages: Homepage dashboard and Receipt page. Customers, Today's Sales, Settings and Receipt Book are accessible as homepage panels to keep navigation simple.

## V1 preview capabilities
Business identity, customer details, Services / Products / Other portfolios, multi-line receipt entry, automatic totals, discounts, amount paid, balance, saved receipt book, customer directory, daily sales summary, currency selection, print and WhatsApp text sharing.

## Not in this preview
Online payments, inventory, accounting, tax filing, foreign-exchange conversion, staff roles, subscriptions and cloud synchronization.

## Confirmed product requirement: offline-first

Offline receipt creation, saving and viewing are core capabilities available on every plan, including Starter (Free). Cloud synchronization and managed cloud backup may be paid-plan benefits, but internet access must never be a prerequisite for issuing and retaining a receipt on the current device. The production architecture must use durable local persistence, a retryable synchronization outbox, unique receipt identifiers, idempotent server writes, visible sync status, and safe conflict/recovery handling.
