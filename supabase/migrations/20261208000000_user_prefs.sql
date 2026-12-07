-- User preferences, one row per preference key (see lib/prefs/registry.ts for the keys).
--
-- Before: every preference sat in one jsonb blob (profiles.settings) with a single updated_at, so whichever device
-- wrote last replaced all of them. Signing in on a browser that had just been reset by a sign-out could overwrite
-- the saved settings with defaults. Now each key has its own timestamp and is merged on its own.
--
-- value:   the preference as JSON; null = cleared back to its default.
-- version: the shape version of value. Clients migrate older versions and skip newer ones they do not understand.
-- Adding a preference needs no migration: a new key is just a new row.

create table public.user_prefs (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (key ~ '^[A-Za-z][A-Za-z0-9_.-]{0,63}$'),
  value jsonb,
  version smallint not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_prefs enable row level security;
create policy "own prefs" on public.user_prefs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.user_prefs from anon;
grant select, insert, update, delete on public.user_prefs to authenticated;

-- Carry every account's current settings across, one row per top-level key, dated by the old blob's timestamp.
insert into public.user_prefs (user_id, key, value, version, updated_at)
select p.id, s.key, s.value, 1, p.updated_at
from public.profiles p
cross join lateral jsonb_each(case when jsonb_typeof(p.settings) = 'object' then p.settings else '{}'::jsonb end) s
where s.key ~ '^[A-Za-z][A-Za-z0-9_.-]{0,63}$'
on conflict (user_id, key) do nothing;

comment on column public.profiles.settings is
  'Legacy (until 2026-12-08): preferences now live in user_prefs. No longer written by current clients.';
