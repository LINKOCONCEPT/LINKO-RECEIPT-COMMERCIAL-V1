# Local operations

Start DB: `docker compose up -d db`  
Start apps: `npm run dev`  
Stop apps: Ctrl+C; stop DB: `docker compose down`  
Keep local volume data with `docker compose down`; remove it only with an explicit destructive reset after backup.

Production operations require managed PostgreSQL, encrypted backups, tested restore, TLS, centralised logs/metrics, uptime and error alerts, secret management, deployment rollback and an incident owner. Do not deploy this foundation to production as-is.
