-- req6 step B: usage and habits as daily totals (docs/design/profile-portfolio/plan.md §3.4.4). One row per day per
-- device: id = 'YYYY-MM-DD:<device>'; data = lib/profile/usage.ts → UsageDay. Written only while the user's
-- "Usage insights" setting is on. Never a click stream.
create table public.profile_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 10 and 40),
  day date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index profile_days_user_day_idx on public.profile_days (user_id, day desc);
alter table public.profile_days enable row level security;
create policy "own days" on public.profile_days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.profile_days from anon;
grant select, insert, update, delete on public.profile_days to authenticated;
