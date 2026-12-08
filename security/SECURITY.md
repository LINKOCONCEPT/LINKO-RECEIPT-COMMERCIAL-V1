# Security policy

- Private repository; protect `main`, prohibit force pushes and require reviewed changes where practical.
- Secrets belong in a managed secret store or untracked environment files. Rotate exposed secrets immediately.
- Authenticate and authorise every server-side operation; deny by default and scope every query to tenant.
- Keep provider/service credentials server-side; never expose database credentials or service-role keys to browsers.
- Validate input with schemas; enforce request-size limits, rate limits, secure headers and CORS allowlists.
- Use TLS in deployed environments; secure cookies, CSRF protections and session rotation must be added with authentication.
- Log security-relevant actions, but redact tokens, passwords, payment data and unnecessary personal data.
- Verify payment status directly with the provider; use idempotency and signed webhooks.
- Refunds and financial adjustments require explicit permissions, approval thresholds and immutable audit history.
- Establish retention, export, deletion, incident response and backup policies before onboarding real customers.
