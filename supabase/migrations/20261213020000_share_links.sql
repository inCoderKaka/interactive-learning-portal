-- req6 step C (R4, P8, P9): share links for portfolios, and the one function visitors use to read a shared portfolio.
--
-- share_links: one row per link. token = 128-bit random, URL-safe (made in the browser with crypto.getRandomValues).
--   The owner reads and edits their own rows; the password is only ever set through set_share_password (bcrypt via
--   pgcrypto), so plain passwords never reach a table.
-- public_portfolio(token, password): the ONLY way anyone else reads a portfolio. It returns the portfolio's published
--   version (documents.data.activeVersion, else the newest version), never the draft and never the owner's id.
--   Every failure (unknown token, disabled, expired, deleted, links switched off) returns null, so a link can't be
--   probed. A password-protected link returns {locked:true} until the right password is given.

create extension if not exists pgcrypto with schema extensions;

create table public.share_links (
  id text primary key check (length(id) between 8 and 64),
  user_id uuid not null references auth.users (id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{20,64}$'),
  document_id text not null,
  visibility text not null default 'unlisted' check (visibility in ('unlisted', 'public')),
  password_hash text,
  expires_at timestamptz,
  disabled boolean not null default false,
  label text check (label is null or length(label) <= 80),
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index share_links_user_idx on public.share_links (user_id);

alter table public.share_links enable row level security;
create policy "own links" on public.share_links for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.share_links from anon;
grant select, insert, update, delete on public.share_links to authenticated;
-- the hash is written only by set_share_password
revoke update (password_hash) on public.share_links from authenticated;

create or replace function public.set_share_password(p_id text, p_password text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  update public.share_links
     set password_hash = case when p_password is null or p_password = '' then null else crypt(p_password, gen_salt('bf', 10)) end,
         updated_at = now()
   where id = p_id and user_id = auth.uid();
end $$;
revoke all on function public.set_share_password(text, text) from public, anon;
grant execute on function public.set_share_password(text, text) to authenticated;

create or replace function public.public_portfolio(p_token text, p_password text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  l public.share_links%rowtype;
  d jsonb;
  c jsonb;
  v_updated timestamptz;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{20,64}$' then return null; end if;
  select * into l from public.share_links where token = p_token;
  if not found or l.disabled or (l.expires_at is not null and l.expires_at <= now()) then return null; end if;
  select data into d from public.documents where user_id = l.user_id and id = l.document_id and kind = 'portfolio';
  if d is null or d ? 'deleted' or coalesce((d->>'linksOff')::boolean, false) then return null; end if;
  if l.password_hash is not null then
    if p_password is null or p_password = '' then return jsonb_build_object('locked', true); end if;
    if crypt(p_password, l.password_hash) <> l.password_hash then return jsonb_build_object('locked', true, 'wrong', true); end if;
  end if;
  select v.data->'content', v.updated_at into c, v_updated from public.document_versions v
   where v.user_id = l.user_id and v.document_id = l.document_id and v.id = d->>'activeVersion';
  if c is null then
    select v.data->'content', v.updated_at into c, v_updated from public.document_versions v
     where v.user_id = l.user_id and v.document_id = l.document_id
     order by (v.data->>'n')::int desc limit 1;
  end if;
  if c is null then return null; end if;
  update public.share_links set views = views + 1 where id = l.id;
  return jsonb_build_object('content', c, 'title', d->>'title', 'visibility', l.visibility, 'updated', v_updated);
end $$;
revoke all on function public.public_portfolio(text, text) from public;
grant execute on function public.public_portfolio(text, text) to anon, authenticated;
