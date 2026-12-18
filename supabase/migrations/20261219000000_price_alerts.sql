-- Price alerts: user-defined "notify me when SYMBOL crosses PRICE" rules.
-- Evaluated every minute by the check-price-alerts cron hook (service role);
-- a triggered rule flips to 'triggered' and produces a row in
-- public.notifications, which dispatch-notifications then delivers.

create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null,
  direction text not null check (direction in ('above', 'below')),
  price numeric not null check (price > 0),
  note text,
  status text not null default 'active' check (status in ('active', 'triggered', 'cancelled')),
  triggered_at timestamptz,
  triggered_price numeric,
  created_at timestamptz not null default now()
);

-- The hook scans active rules per symbol.
create index if not exists price_alerts_status_symbol_idx on public.price_alerts (status, symbol);
-- The UI lists a user's rules newest-first.
create index if not exists price_alerts_user_created_idx on public.price_alerts (user_id, created_at desc);

alter table public.price_alerts enable row level security;

-- Owners manage their own rules; the cron hook uses the service role.
create policy "price_alerts_select_own"
  on public.price_alerts for select
  to authenticated using (auth.uid() = user_id);

create policy "price_alerts_insert_own"
  on public.price_alerts for insert
  to authenticated with check (auth.uid() = user_id);

create policy "price_alerts_update_own"
  on public.price_alerts for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "price_alerts_delete_own"
  on public.price_alerts for delete
  to authenticated using (auth.uid() = user_id);
