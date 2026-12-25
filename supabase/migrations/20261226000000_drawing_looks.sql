-- How the drawings on a project's design pages can look (lib/portfolio/shows/drawings.ts): four kinds of drawing, four looks
-- each. Admins choose which looks everyone can pick from and which one new portfolios start with, as for designs and
-- colours. The plain look of each kind is what portfolios have today, so it is on; the new ones wait, switched off.
alter table public.look_options drop constraint look_options_kind_check;
alter table public.look_options add constraint look_options_kind_check check (kind in ('home-page', 'site-look', 'site-palette', 'portfolio-design', 'portfolio-palette', 'project-preview', 'drawing-system', 'drawing-calls', 'drawing-states', 'drawing-data'));

insert into public.look_options (kind, id, enabled, is_default) values
  ('drawing-system', 'plain', true, true),
  ('drawing-system', 'signal', false, false),
  ('drawing-system', 'tiles', false, false),
  ('drawing-system', 'layers', false, false),
  ('drawing-calls', 'plain', true, true),
  ('drawing-calls', 'signal', false, false),
  ('drawing-calls', 'stage', false, false),
  ('drawing-calls', 'trace', false, false),
  ('drawing-states', 'plain', true, true),
  ('drawing-states', 'signal', false, false),
  ('drawing-states', 'orbit', false, false),
  ('drawing-states', 'transit', false, false),
  ('drawing-data', 'plain', true, true),
  ('drawing-data', 'signal', false, false),
  ('drawing-data', 'keys', false, false),
  ('drawing-data', 'focus', false, false)
on conflict (kind, id) do nothing;

-- the looks picked in one place, as 'system/tiles'
create or replace function public.drawing_picks(p_looks jsonb) returns setof text
language sql immutable set search_path = '' as $$
  select e.key || '/' || e.value from jsonb_each_text(case when jsonb_typeof(p_looks) = 'object' then p_looks else '{}'::jsonb end) e where e.value is not null;
$$;
-- the same looks without the ones that aren't allowed
create or replace function public.drawing_keep(p_looks jsonb, p_ok text[]) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each_text(case when jsonb_typeof(p_looks) = 'object' then p_looks else '{}'::jsonb end) e where e.key || '/' || e.value = any (p_ok);
$$;
-- the same sections with only allowed looks on their previews
create or replace function public.portfolio_keep_drawings(p_sections jsonb, p_ok text[]) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p_sections) is distinct from 'array' then return p_sections; end if;
  return coalesce((select jsonb_agg(
    case when jsonb_typeof(s) <> 'object' then s else s
      || case when jsonb_typeof(s -> 'items') = 'array' then jsonb_build_object('items', coalesce((select jsonb_agg(
           case when jsonb_typeof(i -> 'shows') = 'array' then jsonb_set(i, '{shows}', coalesce((select jsonb_agg(
             case when jsonb_typeof(x -> 'looks') = 'object' then jsonb_set(x, '{looks}', public.drawing_keep(x -> 'looks', p_ok)) else x end order by k) from jsonb_array_elements(i -> 'shows') with ordinality y (x, k)), '[]'::jsonb)) else i end order by m)
           from jsonb_array_elements(s -> 'items') with ordinality t (i, m)), '[]'::jsonb)) else '{}'::jsonb end
      || case when jsonb_typeof(s -> 'subsections') = 'array' then jsonb_build_object('subsections', public.portfolio_keep_drawings(s -> 'subsections', p_ok)) else '{}'::jsonb end
    end order by n) from jsonb_array_elements(p_sections) with ordinality r (s, n)), '[]'::jsonb);
end $$;

-- every look a portfolio uses, for the whole of it and for single previews
create or replace function public.portfolio_drawings(p_content jsonb) returns setof text
language sql immutable set search_path = '' as $$
  select public.drawing_picks(p_content #> '{theme,drawings}')
  union select p from jsonb_path_query(p_content -> 'sections', '$.**.shows[*].looks') l, public.drawing_picks(l) p;
$$;

-- A look that isn't on offer is left out when a portfolio is saved, unless this person already uses it. The drawing is
-- then shown plain, and nothing else in the portfolio is held up.
create or replace function public.portfolio_check_drawings() returns trigger language plpgsql set search_path = '' as $$
declare
  root text := case when tg_table_name = 'documents' then 'draft' else 'content' end;
  body jsonb := new.data -> root;
  picks text[];
  ok text[];
begin
  if (select auth.uid()) is null or jsonb_typeof(body) is distinct from 'object' then return new; end if;
  select array_agg(p) into picks from public.portfolio_drawings(body) p;
  if picks is null then return new; end if;
  select coalesce(array_agg(replace(kind, 'drawing-', '') || '/' || id), '{}') into ok from public.look_options where kind like 'drawing-%' and enabled;
  if picks <@ ok or public.is_admin() then return new; end if;
  select ok || coalesce(array_agg(distinct p), '{}') into ok from (
    select public.portfolio_drawings(d.data -> 'draft') p from public.documents d where d.user_id = new.user_id and d.kind = 'portfolio'
    union all
    select public.portfolio_drawings(v.data -> 'content') from public.document_versions v where v.user_id = new.user_id and v.data ? 'content'
  ) used;
  if picks <@ ok then return new; end if;
  if jsonb_typeof(body #> '{theme,drawings}') = 'object' then body := jsonb_set(body, '{theme,drawings}', public.drawing_keep(body #> '{theme,drawings}', ok)); end if;
  new.data := jsonb_set(new.data, array[root], jsonb_set(body, '{sections}', coalesce(public.portfolio_keep_drawings(body -> 'sections', ok), '[]'::jsonb)));
  return new;
end $$;
create trigger documents_check_drawings before insert or update on public.documents
  for each row when (new.kind = 'portfolio') execute function public.portfolio_check_drawings();
create trigger document_versions_check_drawings before insert or update on public.document_versions
  for each row when (new.data ? 'content') execute function public.portfolio_check_drawings();
