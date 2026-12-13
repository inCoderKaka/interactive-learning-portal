-- Career phase 4 (req5 C15–C19).
-- applications:     the small application log: company, role, link, the exact (frozen) resume version sent, status,
--                   interview date, notes. data = Application (lib/career/apply/store.ts).
-- online_profiles:  the user's current LinkedIn / Naukri / GitHub / portfolio text, as imported or pasted, so the
--                   profile checks can score it and suggest paste-ready fixes. One row per platform.
-- Both local-first; the newer data.updated wins.

create table public.applications (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.online_profiles (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id in ('linkedin', 'naukri', 'github', 'portfolio')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.applications enable row level security;
alter table public.online_profiles enable row level security;
create policy "own applications" on public.applications for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own online profiles" on public.online_profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.applications, public.online_profiles from anon;
grant select, insert, update, delete on public.applications, public.online_profiles to authenticated;
