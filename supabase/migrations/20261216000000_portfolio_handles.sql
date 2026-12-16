-- Custom portfolio addresses (req6 P16, "/u/<name>", approved 2026-12-16).
--
-- A handle is an optional, memorable name on a share link: /u/<handle> opens exactly what /p/<token> opens, through
-- the same checks (turned off, expired, password, the portfolio's links switched off, deleted). So a custom address
-- is never a second way in; it is another name for a link the owner already controls.
--
-- Rules: lowercase letters, digits and single hyphens, 3–30 characters, not starting or ending with a hyphen; unique
-- across Ascent; a short list of reserved words; at most 3 handles per person (keeps names from being hoarded).
-- Deleting the link or clearing its handle frees the name.

alter table public.share_links add column handle text;

alter table public.share_links add constraint share_links_handle_format
  check (handle is null or (handle ~ '^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$' and handle !~ '--'));

alter table public.share_links add constraint share_links_handle_reserved
  check (handle is null or handle not in (
    'admin', 'administrator', 'api', 'app', 'ascent', 'auth', 'billing', 'career', 'design', 'docs', 'feedback',
    'help', 'home', 'interviews', 'learn', 'login', 'logout', 'me', 'mock', 'new', 'notes', 'null', 'official',
    'p', 'play', 'portfolio', 'privacy', 'problem', 'profile', 'progress', 'review', 'roadmap', 'root', 'security',
    'settings', 'signin', 'signup', 'staff', 'support', 'system', 'team', 'terms', 'test', 'u', 'undefined', 'user',
    'www'
  ));

create unique index share_links_handle_key on public.share_links (handle) where handle is not null;

-- at most 3 handles per person
create or replace function public.share_links_handle_limit()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.handle is not null and (tg_op = 'INSERT' or new.handle is distinct from old.handle) then
    if (select count(*) from public.share_links where user_id = new.user_id and handle is not null and id <> new.id) >= 3 then
      raise exception 'handle limit: at most 3 custom addresses' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;

create trigger share_links_handle_limit before insert or update of handle on public.share_links
  for each row execute function public.share_links_handle_limit();

-- owners write the handle like their other link columns (see 20261213020002 for why grants are per column)
grant insert (handle) on public.share_links to authenticated;
grant update (handle) on public.share_links to authenticated;

-- Is a handle free? Signed-in owners call it while typing. A handle only names a public address, so saying it is taken
-- reveals nothing that visiting /u/<handle> wouldn't; it never says whose it is.
create or replace function public.portfolio_handle_taken(p_handle text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.share_links where handle = lower(p_handle) and user_id <> auth.uid());
$$;
revoke all on function public.portfolio_handle_taken(text) from public, anon;
grant execute on function public.portfolio_handle_taken(text) to authenticated;

-- The visitor's way in by handle: resolve it to the link's token, then apply every check public_portfolio applies.
-- Anything that doesn't resolve returns null, exactly like an unknown token.
create or replace function public.public_portfolio_by_handle(p_handle text, p_password text default null, p_count boolean default true)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  t text;
begin
  if p_handle is null or lower(p_handle) !~ '^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$' then return null; end if;
  select token into t from public.share_links where handle = lower(p_handle);
  if t is null then return null; end if;
  return public.public_portfolio(t, p_password, p_count);
end $$;
revoke all on function public.public_portfolio_by_handle(text, text, boolean) from public;
grant execute on function public.public_portfolio_by_handle(text, text, boolean) to anon, authenticated;
