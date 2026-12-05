-- req4: classify every portal note. The note still lives in `data` (lib/notes/types.ts PortalNote); these columns are
-- generated from it, so existing rows are classified at once and the client never writes them separately.
--   kind            adhoc (sticky, pinned anywhere) | selection (saved from selected text) | imported
--   area / chapter / article    where the note was made (article: learn page, problem or design id)
--   selected_text / selection   the exact passage for selection notes (offsets, context, occurrence)
--   created_on / updated_on / is_not_deleted / user_id (already a column)

alter table public.portal_notes
  add column kind text generated always as (case data->>'kind' when 'sticky' then 'adhoc' else data->>'kind' end) stored,
  add column area text generated always as (data->>'area') stored,
  add column chapter text generated always as (coalesce(data->>'chapter', data->>'topic')) stored,
  add column article text generated always as (data->>'article') stored,
  add column page_route text generated always as (nullif(data->>'page', '')) stored,
  add column selected_text text generated always as (data#>>'{sel,text}') stored,
  add column selection jsonb generated always as (data->'sel') stored,
  add column created_on timestamptz generated always as (to_timestamp((data->>'created')::double precision / 1000)) stored,
  add column updated_on timestamptz generated always as (to_timestamp((data->>'updated')::double precision / 1000)) stored,
  add column is_not_deleted boolean generated always as (data->>'deleted' is null) stored;

create index portal_notes_where on public.portal_notes (user_id, area, chapter, article) where is_not_deleted;
