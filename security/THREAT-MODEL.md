# Initial threat model

| Asset | Threat | Required control |
|---|---|---|
| Tenant data | Cross-tenant data exposure | Tenant-scoped repositories, tests and DB constraints |
| User accounts | Account takeover | Strong authentication, MFA option, rate limits, secure sessions |
| Payment status | Forged client confirmation | Server-side provider verification, signed webhooks, idempotency |
| Financial records | Unauthorised alteration | Permission separation, append-only audit/ledger design, approvals |
| Secrets | Source-control leakage | Secret scanning, push protection, secret manager, rotation |
| Availability | Abuse / traffic spikes | Rate limits, monitoring, backups, recovery plan |
| Personal data | Excessive access/retention | Data minimisation, least privilege, retention and access logs |

This is an initial working model, not a formal penetration-test report or compliance certification.
