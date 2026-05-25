-- ============================================================
-- Recovery Tracker — Supabase setup
-- Run ONCE in your Supabase project:
--   Dashboard -> SQL Editor -> New query -> paste all of this -> Run
-- Safe to run again; it uses "if not exists" / idempotent policy drops.
-- ============================================================

-- 1) One row per user holds the whole tracker state as JSON.
create table if not exists public.recovery_state (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2) Lock the table down with Row Level Security so each account
--    can only ever touch its OWN row. This is what makes the
--    public publishable key safe to ship in the app.
alter table public.recovery_state enable row level security;

drop policy if exists "own row - select" on public.recovery_state;
drop policy if exists "own row - insert" on public.recovery_state;
drop policy if exists "own row - update" on public.recovery_state;
drop policy if exists "own row - delete" on public.recovery_state;

create policy "own row - select" on public.recovery_state
  for select using (auth.uid() = user_id);

create policy "own row - insert" on public.recovery_state
  for insert with check (auth.uid() = user_id);

create policy "own row - update" on public.recovery_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own row - delete" on public.recovery_state
  for delete using (auth.uid() = user_id);

-- ============================================================
-- Optional but recommended for a private personal app:
-- In Dashboard -> Authentication -> Providers -> Email, you can
-- leave "Confirm email" ON (more secure) or turn it OFF for the
-- simplest sign-in. With it ON, you'll get a confirmation email
-- the first time you create the account.
-- ============================================================
