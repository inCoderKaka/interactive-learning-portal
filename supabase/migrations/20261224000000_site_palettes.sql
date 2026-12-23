-- Fifteen palettes for the site (lib/looks/palettes.ts). Switched off: admins try them first and choose which ones everyone gets.
insert into public.look_options (kind, id, enabled, is_default) values
  ('site-palette', 'obsidian', false, false),
  ('site-palette', 'voltage', false, false),
  ('site-palette', 'steel', false, false),
  ('site-palette', 'powder', false, false),
  ('site-palette', 'lagoon', false, false),
  ('site-palette', 'taxi', false, false),
  ('site-palette', 'burgundy', false, false),
  ('site-palette', 'neon', false, false),
  ('site-palette', 'sage', false, false),
  ('site-palette', 'oat', false, false),
  ('site-palette', 'lantern', false, false),
  ('site-palette', 'blush', false, false),
  ('site-palette', 'ink', false, false),
  ('site-palette', 'fuchsia', false, false),
  ('site-palette', 'sand', false, false)
on conflict (kind, id) do nothing;
