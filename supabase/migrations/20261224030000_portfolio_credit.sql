-- The line at the foot of a public portfolio that names Ascent. It used to say "Made with Ascent" on everyone's page.
--
-- portfolio_credit decides which line a page carries, from its owner's account alone:
--   'maker'      the owner builds Ascent (app_admins): "I built this page as part of Ascent"
--   'watermark'  "Made with Ascent". Nobody has it today. When there is a free plan, return it for the owners on that
--                plan, below the maker check; the page already knows how to show it (components/portfolio/Credit.tsx)
--   null         no line. Everyone else
create or replace function public.portfolio_credit(p_owner uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.app_admins a where a.user_id = p_owner) then 'maker'
    -- when <the owner is on the free plan> then 'watermark'
  end;
$$;
-- only public_portfolio asks: a visitor must not be able to look up who is an admin by user id
revoke all on function public.portfolio_credit(uuid) from public, anon, authenticated;

-- the same function as before (20261213020001), plus 'credit' in what it returns
create or replace function public.public_portfolio(p_token text, p_password text default null, p_count boolean default true)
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
  if p_count then update public.share_links set views = views + 1 where id = l.id; end if;
  return jsonb_build_object('content', c, 'title', d->>'title', 'visibility', l.visibility, 'updated', v_updated,
    'credit', public.portfolio_credit(l.user_id));
end $$;
revoke all on function public.public_portfolio(text, text, boolean) from public;
grant execute on function public.public_portfolio(text, text, boolean) to anon, authenticated;
