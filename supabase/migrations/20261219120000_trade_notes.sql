-- Trade journal: one user-written note per order. Kept in its own table
-- because public.orders is server-owned (authenticated UPDATE is revoked);
-- this table carries normal self-RLS so users manage their own notes.
create table if not exists public.trade_notes (
  order_id uuid primary key references public.orders (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A user's notes list newest-first alongside the history page.
create index if not exists trade_notes_user_idx on public.trade_notes (user_id);

alter table public.trade_notes enable row level security;

create policy "trade_notes_select_own"
  on public.trade_notes for select
  to authenticated using (auth.uid() = user_id);

create policy "trade_notes_insert_own"
  on public.trade_notes for insert
  to authenticated with check (auth.uid() = user_id);

create policy "trade_notes_update_own"
  on public.trade_notes for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "trade_notes_delete_own"
  on public.trade_notes for delete
  to authenticated using (auth.uid() = user_id);
