-- Keyword targets (req5 C12): the roles and teams a user aims at, each with the job descriptions it was built from and
-- the user's own keyword edits. data = Target (lib/career/keywords/store.ts). Local-first; the newer data.updated wins.

create table public.keyword_targets (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.keyword_targets enable row level security;
create policy "own keyword targets" on public.keyword_targets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.keyword_targets from anon;
grant select, insert, update, delete on public.keyword_targets to authenticated;
