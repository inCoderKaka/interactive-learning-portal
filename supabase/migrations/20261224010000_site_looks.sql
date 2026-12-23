-- The other site looks (lib/looks/catalogue.ts). Switched off: admins try them first and choose which ones everyone gets.
insert into public.look_options (kind, id, enabled, is_default) values
  ('site-look', 'blueprint', false, false),
  ('site-look', 'desk', false, false),
  ('site-look', 'train', false, false),
  ('site-look', 'village', false, false)
on conflict (kind, id) do nothing;
