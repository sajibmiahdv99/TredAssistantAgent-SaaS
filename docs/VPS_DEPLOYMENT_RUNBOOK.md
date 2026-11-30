# VPS Production Deployment Runbook

Step-by-step deployment of TredAssistantAgent-SaaS on a fresh VPS
(Ubuntu 22.04/24.04 assumed; any host with Docker Engine 24+ works).

> **Golden rule:** exactly ONE execution path may run against the database —
> the `worker` compose service (`worker/production-worker.ts`). The
> `worker_lease` table enforces this even if a second container is started
> by mistake. Never run `worker/execution-worker.ts` in production.

---

## 0. Prerequisites

- VPS with Docker Engine + Compose plugin:
  ```bash
  curl -fsSL https://get.docker.com | sh
  docker compose version
  ```
- A Supabase project (URL, publishable key, service-role key).
- DNS `A` record pointing at the VPS (for the Traefik/TLS path in
  `docker-compose.yml`) — or run behind your own reverse proxy using
  `docker-compose.production.yml` (app binds `127.0.0.1:3000`).

## 1. Clone and check out the release branch

```bash
mkdir -p /opt/tred && cd /opt/tred
git clone https://github.com/<org>/TredAssistantAgent-SaaS.git app
cd app
git checkout production-hardening   # or main after the PR merges
```

## 2. Prepare the database

Apply every migration to the production Supabase project:

```bash
# one-time: npm i -g supabase && supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

Verify in the Supabase SQL editor that the migration list matches
`supabase/migrations/`, including the latest:

- `20261127000000_worker_lease.sql` — creates `public.worker_lease`
  (single-worker execution guard). Without it the worker stays in standby
  by design (fail-closed) and jobs never run.

Take a snapshot/backup before continuing (checklist §6).

## 3. Configure environment

```bash
cp .env.example .env
chmod 600 .env
```

Fill in **all required** vars (the app and worker refuse to boot without
them — startup validation prints exactly what is missing):

| Variable | Notes |
| --- | --- |
| `SUPABASE_URL` / `VITE_SUPABASE_URL` | same project URL, `https://…` |
| `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | **secret** — server/worker only |
| `CRON_SECRET` | long random string; guards internal hooks |
| `PRICE_RELAY_SECRET` | long random string; guards price relay |
| `EXCHANGE_ENCRYPTION_KEY` | encrypts exchange API keys at rest. **Never rotate** after credentials are stored — rotation strands them |
| `TELEGRAM_SESSION_ENC_KEY` | encrypts MTProto session strings |
| `TELEGRAM_API_ID` / `TELEGRAM_API_HASH` | from https://my.telegram.org |
| `VITE_APP_URL` | public base URL, e.g. `https://tred.example.com` |

Optional but recommended: `RESEND_API_KEY` + `EMAIL_FROM` (auth emails),
`TRONGRID_API_KEY` (reliable TRC-20 confirms), billing path — Stripe keys
**or** `USDT_TRON_ADDRESS` / `BSC_USDT_ADDRESS`. Worker tuning vars
(`APP_INTERNAL_URL`, intervals) default correctly inside compose.

Generate strong secrets:

```bash
openssl rand -base64 32   # one per secret
```

## 4. Build and start

**Option A — with the bundled Traefik labels (public domain + auto TLS):**

```bash
docker compose build
docker compose up -d
```

**Option B — behind your own reverse proxy (recommended for most VPS):**

```bash
docker compose -f docker-compose.production.yml build
docker compose -f docker-compose.production.yml up -d
# point your nginx/caddy at http://127.0.0.1:3000
```

Startup validation runs before the port is bound. If the app or worker
exits immediately, read the log — it lists every missing/invalid variable:

```bash
docker compose logs app | grep '\[env\]'
docker compose logs worker | grep '\[env\]'
```

## 5. Health checks

```bash
docker compose ps                      # both services (healthy)
curl -fsS http://127.0.0.1:3000/api/public/health
docker compose logs --tail=50 worker   # expect: "lease acquired … — ACTIVE"
docker compose logs --tail=50 app
```

The worker healthcheck reads `/tmp/tred-worker-heartbeat` (refreshed every
~30s by the lease loop). A standby worker (someone scaled the service, or
an old container lingers) logs `lease held by another worker — standby` and
runs **no** jobs — that is the double-execution guard working.

## 6. Smoke test

1. Create a **paper** exchange account in the UI, link a test signal
   channel, and push one signal through: watch `queued → dispatched →
   filled` and confirm `order_events` rows appear.
2. Confirm the kill-switch: trigger `monitor-anomalies` (or admin
   kill-switch) and verify new orders stop.
3. Run the full `docs/PRE_RELEASE_CHECKLIST.md` before enabling live
   trading.

## 7. Routine operations

```bash
# logs (json-file driver, rotated at 10MB × 3 files per service)
docker compose logs -f app
docker compose logs -f worker

# update to a new release
cd /opt/tred/app
git fetch --all && git checkout <branch-or-tag>
docker compose build
docker compose up -d          # rolling recreate; worker drains via stop_grace_period

# verify only one worker is running
docker ps --filter name=worker --format '{{.Names}} {{.Status}}'
```

## 8. Rollback

Order placement is idempotent (unique `idempotency_key`, atomic
`queued → dispatched` claims), so a mid-flight rollback is safe — queued
orders are simply picked up by whichever version comes up.

```bash
cd /opt/tred/app
git checkout <previous-known-good-commit>
docker compose build
docker compose up -d
```

If a migration must be reverted, restore the Supabase snapshot taken in
step 2 first, then redeploy the matching code. Keep the previous Docker
image (`docker images`) for an instant `up -d` without rebuild.

## 9. Security notes

- `.env` is never baked into the image (`.dockerignore` excludes it; the
  Dockerfile copies no env file). Secrets reach containers only via
  `env_file`/environment at runtime.
- Both services run `no-new-privileges`, drop all capabilities, restart
  `unless-stopped`, and have CPU/memory limits + log rotation.
- The app binds `127.0.0.1:3000` in the production compose file — expose it
  only through a TLS-terminating proxy.
