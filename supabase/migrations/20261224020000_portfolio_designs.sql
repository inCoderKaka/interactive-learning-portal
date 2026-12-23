-- New portfolio designs (lib/looks/catalogue.ts). Switched off: admins try them first and choose which ones everyone gets.
insert into public.look_options (kind, id, enabled, is_default) values
  ('portfolio-design', 'doors', false, false),
  ('portfolio-design', 'folders', false, false),
  ('portfolio-design', 'computer', false, false),
  ('portfolio-design', 'meet', false, false),
  ('portfolio-design', 'typewriter', false, false),
  ('portfolio-design', 'planets', false, false),
  ('portfolio-design', 'journey', false, false),
  ('portfolio-design', 'room', false, false)
on conflict (kind, id) do nothing;
