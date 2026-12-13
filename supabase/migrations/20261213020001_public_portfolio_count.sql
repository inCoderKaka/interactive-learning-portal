-- public_portfolio gains p_count: page metadata and the preview image read the portfolio without counting a view.
drop function if exists public.public_portfolio(text, text);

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
  return jsonb_build_object('content', c, 'title', d->>'title', 'visibility', l.visibility, 'updated', v_updated);
end $$;
revoke all on function public.public_portfolio(text, text, boolean) from public;
grant execute on function public.public_portfolio(text, text, boolean) to anon, authenticated;
