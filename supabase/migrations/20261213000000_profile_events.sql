-- req6 step A: the profile's evidence log and your per-facet decisions (docs/design/profile-portfolio/plan.md §3.9).
--
-- profile_events: evidence that isn't stored anywhere else (play answers, your corrections). Append-only from the
--   client's point of view; rows are deleted only by "Forget", "history kept" pruning, or "Delete everything".
--   data = the whole event (lib/profile/types.ts → ProfileEvent). at/source/facet are copied out for queries.
-- profile_facets: one row per facet you made a decision about (hidden, audience, forgotten, guess confirmed).
--   data = lib/profile/types.ts → FacetMark. Clients merge per row: the newer data.updated wins.

create table public.profile_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 200),
  at timestamptz not null,
  source text not null check (source ~ '^[a-z]{2,20}$'),
  facet text not null check (length(facet) between 3 and 300),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index profile_events_user_facet_idx on public.profile_events (user_id, facet);
create index profile_events_user_at_idx on public.profile_events (user_id, at desc);

create table public.profile_facets (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 3 and 300),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.profile_events enable row level security;
alter table public.profile_facets enable row level security;
create policy "own events" on public.profile_events for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own facet marks" on public.profile_facets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.profile_events from anon;
revoke all on public.profile_facets from anon;
grant select, insert, update, delete on public.profile_events to authenticated;
grant select, insert, update, delete on public.profile_facets to authenticated;
