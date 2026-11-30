-- Single-worker lease: hard guarantee that only ONE production-worker
-- process runs scheduled jobs (process-orders, monitors, notifications,
-- crypto confirms) at a time, even if a second container/replica is
-- started by mistake.
--
-- The worker acquires the lease with an atomic UPDATE ... WHERE expires_at
-- < now() (or a first-boot INSERT), renews it every 30s, and releases it on
-- graceful shutdown. A dead worker's lease expires within 90s and a standby
-- takes over. See worker/production-worker.ts.

create table if not exists public.worker_lease (
  id text primary key,
  holder text not null,
  expires_at timestamptz not null
);

-- No client access: the lease is managed exclusively by the worker via the
-- service role (which bypasses RLS). Enabling RLS with zero policies denies
-- anon/authenticated reads and writes.
alter table public.worker_lease enable row level security;

revoke all on public.worker_lease from anon, authenticated;
