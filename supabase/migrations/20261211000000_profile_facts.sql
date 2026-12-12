-- Career "My details" (req5 C2) and the future user profile's fact layer (req6 R1): one row per fact.
--
-- A fact is one thing about you (a job, a project, a skill, your headline, your notice period, a saved answer), with
-- where it came from (resume, LinkedIn, GitHub, portfolio, you) and whether it is still current. Imports never edit a
-- row in place: a newer version supersedes the old row, so any import can be undone as a group (sourceRef).
--
-- data:    the whole fact as JSON (lib/career/types.ts → Fact): section, identity key, payload, source, status, times.
-- section: copied out of data for filtering. status: active | superseded | removed (removed rows stay, as tombstones,
--          so a delete reaches the user's other devices).
-- Clients merge per row: the newer data.updated wins (same as portal_notes).

create table public.profile_facts (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  section text not null check (section ~ '^[a-z]{2,20}$'),
  status text not null default 'active' check (status in ('active', 'superseded', 'removed')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index profile_facts_user_section_idx on public.profile_facts (user_id, section) where status = 'active';

alter table public.profile_facts enable row level security;
create policy "own facts" on public.profile_facts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.profile_facts from anon;
grant select, insert, update, delete on public.profile_facts to authenticated;
