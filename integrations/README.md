# Integration boundary

All external providers must be implemented behind server-side adapters. Each adapter requires provider documentation review, webhook signature verification, idempotency, timeout/retry policy, structured logging with secret redaction, sandbox tests and reconciliation handling.

No payment provider has been selected or connected in this release. Do not add real API keys to source control or frontend environment variables.
