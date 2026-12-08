# Architecture overview

```text
Browser
  -> Next.js frontend (frontend/)
      -> versioned HTTPS API (/api/v1)
          -> Fastify backend (backend/)
              -> domain services / repositories (future modules)
                  -> PostgreSQL (database/)
              -> server-side provider adapters (integrations/)
```

The frontend is presentation only. Business rules, authorisation, payment verification and financial calculations belong on the server. PostgreSQL is the source of truth. Provider callbacks must be verified and processed idempotently. Tenant identity must be derived from a verified server-side session, never trusted from arbitrary client input.
