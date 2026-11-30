# Pre-Release Checklist

Run through this before every production deploy. Items marked **[BLOCKER]**
must pass; the rest are strong recommendations. Items marked
**[MANUAL]** are operational checks that cannot be automated in CI — they
need a human on the production environment. The full deployment procedure
lives in `docs/VPS_DEPLOYMENT_RUNBOOK.md`.

## 1. Code health

- [ ] **[BLOCKER]** `npm run lint` — clean
- [ ] **[BLOCKER]** `npm run typecheck` — clean
- [ ] **[BLOCKER]** `npm run test` — all vitest suites pass
- [ ] **[BLOCKER]** `npm run build` — production build succeeds
- [ ] CI workflow (`.github/workflows/ci.yml`) is green on the release commit

## 2. Database

- [ ] **[BLOCKER]** **[MANUAL]** All migrations in `supabase/migrations/`
      applied to the production project (`supabase db push` / migration
      history matches) — including `20261127000000_worker_lease.sql`
      (single-worker guard; without it the worker stays standby by design)
- [ ] `orders` constraints present: `orders_side_check`, unique
      `idempotency_key`, `cancel_requested`, `client_order_id`,
      `last_event_at` columns
- [ ] `plans` table seeded with the intended prices
- [ ] **[MANUAL]** RLS spot-check: a non-admin user cannot read another
      user's orders, invoices, or exchange accounts

## 3. Secrets & environment

- [x] **[BLOCKER]** Every required var from `.env.example` is set on the
      server — **now enforced at boot**: `scripts/validate-env.mjs` runs in
      `serve.mjs` (app) and `worker/production-worker.ts`; any missing or
      malformed required var aborts startup with an explicit list
      (`docker compose logs app | grep '\[env\]'`)
- [ ] **[BLOCKER]** **[MANUAL]** `EXCHANGE_ENCRYPTION_KEY` matches the key
      that encrypted existing exchange credentials — rotating it strands
      every stored key
- [ ] Secrets are unique per environment (never reused across white-label
      instances)
- [ ] Payment config complete for the active billing path: Stripe keys
      **or** `USDT_TRON_ADDRESS` / `BSC_USDT_ADDRESS` (+ `TRONGRID_API_KEY`)
      (startup prints a warning when neither path is configured)

## 4. Execution path

- [x] **[BLOCKER]** Exactly ONE execution path runs scheduled jobs:
      `worker/production-worker.ts` now takes the `worker_lease` row before
      any job fires — extra replicas/containers stay in standby and cannot
      double-execute. **[MANUAL]**: still confirm `worker/execution-worker.ts`
      (legacy daemon, no lease support) is NOT running against the same
      database.
- [x] **[BLOCKER]** Timeout-after-accept order recovery works on **all five
      venues**: `fetchExchangeOrderByClientId` covers Binance
      (`origClientOrderId`), Bybit (`orderLinkId`), OKX (`clOrdId`), KuCoin
      futures (`GET /api/v1/orders/byClientOid?clientOid=…`) and MEXC futures
      (`GET /api/v1/private/order/external/{symbol}/{external_oid}`) — both
      endpoints verified against the official futures API docs/SDKs, with
      mocked-fetch unit tests for success / not-found / network-error paths
      (`src/lib/exchanges/executor.test.ts`)
- [ ] Worker heartbeat healthy: `/tmp/tred-worker-heartbeat` freshness
      (compose healthcheck) is green
- [ ] **[MANUAL]** Smoke test with a **paper** account end-to-end: signal →
      queued → dispatched → filled, order_events written
- [ ] **[MANUAL]** If live trading is enabled: place one minimum-size live
      order on a test account and confirm precision/min-notional
      normalisation and SL/TP attach (watch for `execution_warning` events)
- [ ] **[MANUAL]** Kill-switch works: trigger `monitor-anomalies` path or
      admin kill-switch and confirm new orders stop

## 5. Web & integrations

- [ ] Signup, login, password recovery emails arrive (Supabase auth hook +
      Resend configured)
- [ ] Telegram MTProto login + channel polling ingest a test signal
      (`last_processed_message_id` advances)
- [ ] `https://<domain>/api/public/health` returns OK
- [ ] `sitemap.xml` renders absolute URLs (`VITE_APP_URL` set)
- [ ] Stripe webhook / crypto auto-confirm verified end-to-end with a real
      small payment (or admin grant dry-run)

## 6. Rollback readiness

- [ ] Database backup/snapshot taken before migration
- [ ] Previous Docker image tag retained for instant rollback
- [ ] Rollback plan: `docker compose -f docker-compose.production.yml up -d`
      with the previous image; worker restarts pick up queued orders safely
      (idempotent claims)
