-- Which looks people can choose (approved 2026-12-23): site looks, site palettes, portfolio designs and portfolio palettes.
-- The items themselves live in the app (lib/looks/catalogue.ts); a row here says whether everyone else is offered one.
--
-- * Only admins change rows. New items arrive by migration, switched off, so admins can try them first.
-- * Switching one off stops new picks only. Whoever already uses it keeps it, and so do their portfolios' variants,
--   copies and older versions.
-- * plan is for later: the plan an item will need. Nothing reads it yet.

create table public.look_options (
  kind text not null check (kind in ('site-look', 'site-palette', 'portfolio-design', 'portfolio-palette')),
  id text not null check (id ~ '^[a-z][a-z0-9-]{1,39}$'),
  enabled boolean not null default false,
  is_default boolean not null default false,
  plan text,
  updated_at timestamptz not null default now(),
  primary key (kind, id),
  constraint look_options_default_is_on check (enabled or not is_default)
);
create unique index look_options_one_default on public.look_options (kind) where is_default;

alter table public.look_options enable row level security;
create policy "anyone reads" on public.look_options for select to anon, authenticated using (true);
create policy "admins change" on public.look_options for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.look_options from anon, authenticated;
grant select on public.look_options to anon, authenticated;
grant update (enabled, is_default, plan) on public.look_options to authenticated;

create or replace function public.look_options_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger look_options_touch before update on public.look_options for each row execute function public.look_options_touch();

insert into public.look_options (kind, id, enabled, is_default) values
  ('site-look', 'mountain', true, true),
  ('site-palette', 'ember', true, true),
  ('site-palette', 'dusk', true, false),
  ('site-palette', 'glacier', true, false),
  ('site-palette', 'moss', true, false),
  ('site-palette', 'rose', true, false),
  ('site-palette', 'gold', true, false),
  ('portfolio-design', 'split', true, true),
  ('portfolio-design', 'column', true, false),
  ('portfolio-design', 'editorial', true, false),
  ('portfolio-design', 'gallery', true, false),
  ('portfolio-palette', 'cobalt', true, true),
  ('portfolio-palette', 'pine', true, false),
  ('portfolio-palette', 'clay', true, false),
  ('portfolio-palette', 'violet', true, false),
  ('portfolio-palette', 'berry', true, false),
  ('portfolio-palette', 'graphite', true, false);

-- The default moves in one step, so there is never none or two.
create or replace function public.set_default_look(p_kind text, p_id text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not (select public.is_admin()) then raise exception 'admins only' using errcode = '42501'; end if;
  if not exists (select 1 from public.look_options where kind = p_kind and id = p_id) then raise exception 'no such look'; end if;
  update public.look_options set is_default = false where kind = p_kind and is_default and id <> p_id;
  update public.look_options set enabled = true, is_default = true where kind = p_kind and id = p_id;
end $$;
revoke all on function public.set_default_look(text, text) from public, anon;
grant execute on function public.set_default_look(text, text) to authenticated;

-- May the person writing this row pick it? Work done without a signed-in user (migrations, maintenance) isn't checked.
create or replace function public.may_pick_look(p_kind text, p_id text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_id is null or (select auth.uid()) is null then return true; end if;
  return exists (select 1 from public.look_options where kind = p_kind and id = p_id and enabled) or public.is_admin();
end $$;
revoke all on function public.may_pick_look(text, text) from public, anon;
grant execute on function public.may_pick_look(text, text) to authenticated;

-- A pick that isn't on offer is put back to what was there, instead of refused: a refusal would block the sync of
-- everything else in the same row, for example on a device that was offline when the item was switched off.
create or replace function public.user_prefs_check_look() returns trigger language plpgsql set search_path = '' as $$
declare
  was jsonb;
  f record;
begin
  if jsonb_typeof(new.value) is distinct from 'object' then return new; end if;
  -- an upsert fires this as an insert first, so the saved row is looked up rather than taken from OLD
  select value into was from public.user_prefs where user_id = new.user_id and key = new.key;
  for f in select * from (values ('look', 'site-look'), ('accent', 'site-palette')) x (field, kind) loop
    if (new.value ->> f.field) is distinct from (was ->> f.field) and not public.may_pick_look(f.kind, new.value ->> f.field) then
      new.value := case when was ->> f.field is null then new.value - f.field else jsonb_set(new.value, array[f.field], was -> f.field) end;
    end if;
  end loop;
  return new;
end $$;
create trigger user_prefs_check_look before insert or update on public.user_prefs
  for each row when (new.key = 'ui') execute function public.user_prefs_check_look();

-- The same for portfolios: the draft of a document, and the content of a saved version (what share links show).
create or replace function public.portfolio_check_look() returns trigger language plpgsql set search_path = '' as $$
declare
  at text[] := case when tg_table_name = 'documents' then array['draft', 'theme'] else array['content', 'theme'] end;
  theme jsonb := new.data #> at;
  f record;
  pick text;
  fallback text;
begin
  if jsonb_typeof(theme) is distinct from 'object' then return new; end if;
  for f in select * from (values ('layout', 'portfolio-design'), ('palette', 'portfolio-palette')) x (field, kind) loop
    pick := theme ->> f.field;
    if pick is null or public.may_pick_look(f.kind, pick) then continue; end if;
    -- already in use somewhere in this person's portfolios: they keep it
    if exists (select 1 from public.documents d where d.user_id = new.user_id and d.kind = 'portfolio' and d.data #>> array['draft', 'theme', f.field] = pick)
      or exists (select 1 from public.document_versions v where v.user_id = new.user_id and v.data #>> array['content', 'theme', f.field] = pick) then continue; end if;
    select o.id into fallback from public.look_options o where o.kind = f.kind and o.is_default;
    new.data := jsonb_set(new.data, at || f.field, coalesce(to_jsonb(fallback), 'null'::jsonb));
  end loop;
  return new;
end $$;
create trigger documents_check_look before insert or update on public.documents
  for each row when (new.kind = 'portfolio') execute function public.portfolio_check_look();
create trigger document_versions_check_look before insert or update on public.document_versions
  for each row when (new.data #> array['content', 'theme', 'layout'] is not null) execute function public.portfolio_check_look();
