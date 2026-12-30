-- Three ways to open Career's Today page (lib/looks/catalogue.ts, kind 'career-day'). An admin sets the one everybody gets;
-- nobody picks their own. It starts with one next step.
alter table public.look_options drop constraint look_options_kind_check;
alter table public.look_options add constraint look_options_kind_check check (kind in ('home-page', 'career-day', 'site-look', 'site-finish', 'site-palette', 'portfolio-design', 'portfolio-palette', 'project-preview', 'drawing-system', 'drawing-calls', 'drawing-states', 'drawing-data'));

insert into public.look_options (kind, id, enabled, is_default) values
  ('career-day', 'step', true, true),
  ('career-day', 'week', false, false),
  ('career-day', 'since', false, false)
on conflict (kind, id) do nothing;
