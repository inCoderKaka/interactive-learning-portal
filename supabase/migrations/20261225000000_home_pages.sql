-- Four home pages for people who have gone in (lib/looks/catalogue.ts, kind 'home-page'). Admins choose which ones everyone
-- can pick from and which one they start with, the same way as looks and colours. "Pick up" is the one everyone has;
-- the other three wait, switched off, until an admin has tried them.
alter table public.look_options drop constraint look_options_kind_check;
alter table public.look_options add constraint look_options_kind_check check (kind in ('home-page', 'site-look', 'site-palette', 'portfolio-design', 'portfolio-palette'));

insert into public.look_options (kind, id, enabled, is_default) values
  ('home-page', 'pickup', true, true),
  ('home-page', 'climb', false, false),
  ('home-page', 'places', false, false),
  ('home-page', 'daily', false, false)
on conflict (kind, id) do nothing;

-- the same function as before (20261223000000), with ui.home checked too
create or replace function public.user_prefs_check_look() returns trigger language plpgsql set search_path = '' as $$
declare
  was jsonb;
  f record;
begin
  if jsonb_typeof(new.value) is distinct from 'object' then return new; end if;
  -- an upsert fires this as an insert first, so the saved row is looked up rather than taken from OLD
  select value into was from public.user_prefs where user_id = new.user_id and key = new.key;
  for f in select * from (values ('look', 'site-look'), ('accent', 'site-palette'), ('home', 'home-page')) x (field, kind) loop
    if (new.value ->> f.field) is distinct from (was ->> f.field) and not public.may_pick_look(f.kind, new.value ->> f.field) then
      new.value := case when was ->> f.field is null then new.value - f.field else jsonb_set(new.value, array[f.field], was -> f.field) end;
    end if;
  end loop;
  return new;
end $$;
