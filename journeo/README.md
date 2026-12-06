# Journeo app

The Next.js 14 + MySQL trip planner that runs on the AWS stack in [`../terraform`](../terraform). The [project README](../README.md) covers the architecture, scaling and results.

## Run locally

One-step end-to-end check: start a throwaway MySQL server (`mysqld` on PATH), load the schema, start the app and run the smoke test:

```powershell
yarn install
powershell -ExecutionPolicy Bypass -File scripts/test-local.ps1
```

Develop against your own MySQL: load `database/01-tables.sql` then `database/02-routines.sql`, set the environment variables below, then run `yarn dev` and open http://localhost:3000.

| Variable | Purpose |
|---|---|
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_NAME` | Database location |
| `MYSQL_USER`, `MYSQL_PASS` | Database login (`SELECT, INSERT, UPDATE, DELETE, EXECUTE`) |
| `MYSQL_TLS` | `rds` to require TLS with the Amazon RDS certificates |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | JWT signing secrets |

## Scripts

| Command | What it does |
|---|---|
| `node scripts/smoke-local.mjs [--url URL]` | Registers, logs in, creates a trip and reads it back |
| `node scripts/seed-demo.mjs --url URL` | Adds demo travellers, public trips, likes and comments through the public API |
| `node scripts/scaling-demo.mjs [users] [minutes] --url URL` | Load test: users log in repeatedly; logs logins/s and p50/p95 latency to `scripts/results/` |

## Container

`docker build --platform linux/amd64 -t journeo:demo .` builds the standalone server on `node:22-bookworm-slim`. It runs as the `node` user on port 3000, and `/api/health` is the load-balancer health check.
