-- req8 feature 3 (Up next): postings worth a look, from company feeds, the extension clipper or a pasted link, before
-- they become jobs in Applications. data = Lead (lib/career/find/types.ts). Local-first; the newer data.updated wins.

create table public.job_leads (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.job_leads enable row level security;
create policy "own job leads" on public.job_leads for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.job_leads from anon;
grant select, insert, update, delete on public.job_leads to authenticated;
