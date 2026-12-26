-- One row per document import: what it changed and what was there before, so that it can be taken back on any device.
create table if not exists public.note_imports (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.note_imports enable row level security;
drop policy if exists "own note imports" on public.note_imports;
create policy "own note imports" on public.note_imports for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.note_imports from anon;
grant select, insert, update, delete on public.note_imports to authenticated;
