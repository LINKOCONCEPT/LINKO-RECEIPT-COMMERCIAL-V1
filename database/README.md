# Database foundation

PostgreSQL is the relational data store. `schema.prisma` defines an initial multi-tenant domain model for tenants, users, roles, permissions, products, inventory, customers, orders, payments, refunds and audit events.

Before production: review every relation and deletion policy; add tenant-safe foreign-key constraints where cross-tenant references could otherwise be formed; define immutable financial ledger and settlement models; define currency/rounding policy; add migration review and rollback procedures; test backup restoration. The present schema is a starting model, not a certified accounting ledger.

Create migrations locally with `npm run db:migrate`. Review generated SQL before applying anywhere shared. Never edit an applied production migration in place.
