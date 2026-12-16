-- req8 feature 7 (referrals): people who could refer you, typed by you or ticked from your own LinkedIn export.
-- data = Contact (lib/career/referrals.ts). Other people's details: only you can read them (RLS), deleting is real.

create table public.contacts (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.contacts enable row level security;
create policy "own contacts" on public.contacts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.contacts from anon;
grant select, insert, update, delete on public.contacts to authenticated;
