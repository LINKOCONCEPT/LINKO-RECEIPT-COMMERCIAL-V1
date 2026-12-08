# Stages 030–041 implementation roadmap

| Stage | Scope | Exit condition |
|---|---|---|
| 030 | Application architecture, API contracts, module boundaries | Architecture and interfaces reviewed |
| 031 | PostgreSQL schema, migrations, audit and backup | Reviewed migrations and restore test |
| 032 | Authentication, sessions, roles and permissions | Auth + tenant isolation tests pass |
| 033 | Products, categories and inventory | Stock ledger and adjustment tests pass |
| 034 | Customers and order lifecycle | Order state and tenant tests pass |
| 035 | Payment adapters, verification and receipts | Sandbox + webhook + idempotency tests pass |
| 036 | Refund approvals and financial controls | Segregation-of-duties tests pass |
| 037 | Finance, settlements and reconciliation | Independent calculation reconciliation passes |
| 038 | Sales channels and external integrations | Adapter contracts and failure tests pass |
| 039 | Reporting and exports | Report totals reconcile to source records |
| 040 | QA, security and performance | Release gates and security review pass |
| 041 | Deployment and production release | Operational readiness and rollback approved |

Stages are not complete merely because folders or interfaces exist.
