-- Project previews (2026-12-25): what a portfolio's projects can show beside their words, such as screens, a live site, an API
-- to try, training results and system design pages (lib/portfolio/shows). Three things live in the database:
--   1. which kinds everyone can add, chosen by admins like looks and designs. All start switched off;
--   2. a public bucket for the pictures and recordings, with room per person;
--   3. counters that keep live API requests and screenshots within limits.

-- ---- 1. the kinds
alter table public.look_options drop constraint look_options_kind_check;
alter table public.look_options add constraint look_options_kind_check check (kind in ('home-page', 'site-look', 'site-palette', 'portfolio-design', 'portfolio-palette', 'project-preview'));
-- several can be on at once and nobody starts with one, so there is no default among them
alter table public.look_options add constraint look_options_no_default_preview check (kind <> 'project-preview' or not is_default);

insert into public.look_options (kind, id, enabled, is_default) values
  ('project-preview', 'screens', false, false),
  ('project-preview', 'live', false, false),
  ('project-preview', 'api', false, false),
  ('project-preview', 'results', false, false),
  ('project-preview', 'design', false, false),
  ('project-preview', 'ai', false, false),
  ('project-preview', 'example', false, false),
  ('project-preview', 'terminal', false, false),
  ('project-preview', 'video', false, false)
on conflict (kind, id) do nothing;

-- the same sections with only the allowed kinds of preview on their items
create or replace function public.portfolio_keep_shows(p_sections jsonb, p_kinds text[]) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p_sections) is distinct from 'array' then return p_sections; end if;
  return coalesce((select jsonb_agg(
    case when jsonb_typeof(s) <> 'object' then s else s
      || case when jsonb_typeof(s -> 'items') = 'array' then jsonb_build_object('items', coalesce((select jsonb_agg(
           case when jsonb_typeof(i -> 'shows') = 'array' then jsonb_set(i, '{shows}', coalesce((select jsonb_agg(x order by k) from jsonb_array_elements(i -> 'shows') with ordinality y (x, k) where x ->> 'kind' = any (p_kinds)), '[]'::jsonb)) else i end order by m)
           from jsonb_array_elements(s -> 'items') with ordinality t (i, m)), '[]'::jsonb)) else '{}'::jsonb end
      || case when jsonb_typeof(s -> 'subsections') = 'array' then jsonb_build_object('subsections', public.portfolio_keep_shows(s -> 'subsections', p_kinds)) else '{}'::jsonb end
    end order by n) from jsonb_array_elements(p_sections) with ordinality r (s, n)), '[]'::jsonb);
end $$;

-- A kind that isn't on offer is left out when a portfolio is saved, unless this person already uses that kind.
create or replace function public.portfolio_check_shows() returns trigger language plpgsql set search_path = '' as $$
declare
  at text[] := case when tg_table_name = 'documents' then array['draft', 'sections'] else array['content', 'sections'] end;
  sections jsonb := new.data #> at;
  kinds text[];
  ok text[];
begin
  if (select auth.uid()) is null or jsonb_typeof(sections) is distinct from 'array' then return new; end if;
  select array_agg(distinct k #>> '{}') into kinds from jsonb_path_query(sections, '$.**.shows[*].kind') k;
  if kinds is null then return new; end if;
  select coalesce(array_agg(id), '{}') into ok from public.look_options where kind = 'project-preview' and enabled;
  if kinds <@ ok or public.is_admin() then return new; end if;
  select ok || coalesce(array_agg(distinct k #>> '{}'), '{}') into ok from (
    select jsonb_path_query(d.data #> '{draft,sections}', '$.**.shows[*].kind') k from public.documents d where d.user_id = new.user_id and d.kind = 'portfolio'
    union all
    select jsonb_path_query(v.data #> '{content,sections}', '$.**.shows[*].kind') from public.document_versions v where v.user_id = new.user_id and v.data ? 'content'
  ) used;
  if not kinds <@ ok then new.data := jsonb_set(new.data, at, public.portfolio_keep_shows(sections, ok)); end if;
  return new;
end $$;
create trigger documents_check_shows before insert or update on public.documents
  for each row when (new.kind = 'portfolio') execute function public.portfolio_check_shows();
create trigger document_versions_check_shows before insert or update on public.document_versions
  for each row when (new.data ? 'content') execute function public.portfolio_check_shows();

-- ---- 2. pictures and recordings
-- Public, because visitors have no account. A file's name is random and never holds the owner's id, which a portfolio does
-- not reveal. No SVG: it can carry scripts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 6291456, array['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/avif', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/webm'])
on conflict (id) do nothing;

-- is there room for one more file? 300 files and 150 MB for each person
create or replace function public.portfolio_media_room() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 300 and coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 157286400
  from storage.objects o where o.bucket_id = 'portfolio-media' and o.owner_id = (select auth.uid())::text;
$$;
revoke all on function public.portfolio_media_room() from public, anon;
grant execute on function public.portfolio_media_room() to authenticated;

create policy "own portfolio media read" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio-media' and owner_id = (select auth.uid())::text);
create policy "own portfolio media insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-media' and owner_id = (select auth.uid())::text and name ~ '^[a-z0-9]{24,40}\.[a-z0-9]{2,5}$' and (select public.portfolio_media_room()));
create policy "own portfolio media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-media' and owner_id = (select auth.uid())::text);

-- ---- 3. counters
create table public.preview_hits (scope text not null, slot timestamptz not null, n int not null default 1, primary key (scope, slot));
alter table public.preview_hits enable row level security; -- no policies: only the two functions below touch it
revoke all on public.preview_hits from anon, authenticated;

-- May this visitor send one more live request through this shared portfolio? 12 a minute for one visitor and 300 an hour for
-- one portfolio. Beyond that they see the saved answer. p_visitor is a hash the site makes; no address is stored.
create or replace function public.preview_tick(p_key text, p_visitor text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  link text;
  hour timestamptz := date_trunc('hour', now());
  minute timestamptz := date_trunc('minute', now());
begin
  select id into link from public.share_links where token = p_key or handle = lower(p_key) limit 1;
  if link is null then return false; end if;
  if random() < 0.02 then delete from public.preview_hits where slot < now() - interval '2 days'; end if;
  if exists (select 1 from public.preview_hits where scope = 'link:' || link and slot = hour and n >= 300) then return false; end if;
  insert into public.preview_hits as h (scope, slot) values ('visitor:' || link || ':' || left(p_visitor, 40), minute)
    on conflict (scope, slot) do update set n = h.n + 1 where h.n < 12;
  if not found then return false; end if;
  insert into public.preview_hits as h (scope, slot) values ('link:' || link, hour) on conflict (scope, slot) do update set n = h.n + 1;
  return true;
end $$;
revoke all on function public.preview_tick(text, text) from public;
grant execute on function public.preview_tick(text, text) to anon, authenticated;

-- The same for the owner in the editor: 200 test requests and 60 screenshots a day.
create or replace function public.preview_own_tick(p_what text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  most int := case p_what when 'call' then 200 when 'shot' then 60 end;
begin
  if (select auth.uid()) is null or most is null then return false; end if;
  insert into public.preview_hits as h (scope, slot) values ('own:' || p_what || ':' || (select auth.uid()), date_trunc('day', now()))
    on conflict (scope, slot) do update set n = h.n + 1 where h.n < most;
  return found;
end $$;
revoke all on function public.preview_own_tick(text) from public, anon;
grant execute on function public.preview_own_tick(text) to authenticated;
