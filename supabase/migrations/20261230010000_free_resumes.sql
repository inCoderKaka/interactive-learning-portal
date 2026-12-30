-- Free AI resumes (ADR 0008): three a month for each signed-in person, five dollars a month for everybody together.
-- The count lives here and not on the server, because every server instance must see the same one. Nobody can read or
-- write the table itself. Taking one is open to whoever is signed in and only ever uses up their own; giving one back,
-- or writing down what it cost, needs a secret only the server has (its hash is put in private.app_secrets by hand).
create schema if not exists private;
create table if not exists private.app_secrets (name text primary key, sha256 text not null);
revoke all on schema private from anon, authenticated;
revoke all on private.app_secrets from anon, authenticated;

create table public.free_resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  at timestamptz not null default now(),
  -- millionths of a dollar: a careful guess while it is being written, then what it really cost
  micros integer not null default 5000 check (micros >= 0)
);
create index free_resumes_at on public.free_resumes (at);
alter table public.free_resumes enable row level security;
revoke all on public.free_resumes from anon, authenticated;

create function public.free_resumes_left() returns integer
language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then 0
    when (select coalesce(sum(micros), 0) from public.free_resumes where at >= date_trunc('month', now())) + 5000 > 5000000 then 0
    else greatest(0, 3 - (select count(*) from public.free_resumes where user_id = auth.uid() and at >= date_trunc('month', now())))::integer
  end
$$;

create function public.take_free_resume() returns uuid
language plpgsql security definer set search_path = '' as $$
declare got uuid;
begin
  if auth.uid() is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('free_resumes')); -- two at once can't both take the last one
  if public.free_resumes_left() < 1 then return null; end if;
  insert into public.free_resumes (user_id) values (auth.uid()) returning id into got;
  return got;
end $$;

-- cost null: it didn't work, so it isn't counted
create function public.settle_free_resume(secret text, which uuid, cost integer) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.app_secrets where name = 'free-resumes' and sha256 = encode(extensions.digest(secret, 'sha256'), 'hex')) then return false; end if;
  if cost is null then delete from public.free_resumes where id = which; else update public.free_resumes set micros = greatest(0, cost) where id = which; end if;
  return found;
end $$;

revoke all on function public.free_resumes_left(), public.take_free_resume(), public.settle_free_resume(text, uuid, integer) from public, anon;
grant execute on function public.free_resumes_left(), public.take_free_resume(), public.settle_free_resume(text, uuid, integer) to authenticated;
