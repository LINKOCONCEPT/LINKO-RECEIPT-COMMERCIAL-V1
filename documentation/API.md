# API conventions

- Prefix: `/api/v1`.
- JSON request/response bodies; ISO-8601 UTC timestamps.
- Stable machine-readable error shape: `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`.
- Validate every input at the API boundary; never trust client-supplied tenant or actor IDs.
- Use pagination for collections and idempotency keys for financial commands.
- The only endpoint implemented in this foundation is `GET /api/v1/health`.
