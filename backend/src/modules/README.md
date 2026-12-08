# Module implementation boundary

The following modules are reserved and should be implemented in dependency order. Each module must have route/schema/service/repository separation, tenant scoping, authorisation, audit events, validation and tests before release:

- auth, users, roles, permissions
- products, categories, inventory, stock movements
- customers, orders, order items
- payments, receipts, refunds
- finance, expenses, settlements, reconciliation
- notifications, sales channels, reporting

No business write endpoints are exposed in this foundation release.
