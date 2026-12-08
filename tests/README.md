# Test strategy

- Unit: validation, permission decisions, money/currency calculations, state transitions.
- Integration: API + database, tenant isolation, transaction boundaries, webhook idempotency.
- End-to-end: sign-in, catalogue, inventory, order, verified payment, refund approval and reports.
- Security: unauthorised access, cross-tenant IDOR, privilege escalation, injection, rate-limit and secret leakage.
- Regression: preserve all approved workflows between releases.

Use synthetic fixtures only. The current foundation has API health and authorisation unit tests; business workflow suites are pending implementation.
