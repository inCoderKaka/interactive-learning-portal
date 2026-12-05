-- req4: Explain / Doubt chats about selected text, private to their owner (sharing comes in a later migration).
-- The chat lives in `data` (lib/chat/types.ts AiChat); the columns below are generated from it for querying.
create table public.ai_chats (
  user_id uuid not null references auth.users (id) on delete cascade,
  id uuid not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  mode text generated always as (data->>'mode') stored,
  page_route text generated always as (data->>'page') stored,
  area text generated always as (data->>'area') stored,
  chapter text generated always as (data->>'chapter') stored,
  article text generated always as (data->>'article') stored,
  selected_text text generated always as (data#>>'{sel,text}') stored,
  model text generated always as (data#>>'{turns,1,model}') stored,
  system_version text generated always as (data->>'systemVersion') stored,
  origin_id uuid generated always as ((data#>>'{origin,id}')::uuid) stored,
  created_on timestamptz generated always as (to_timestamp((data->>'created')::double precision / 1000)) stored,
  is_not_deleted boolean generated always as (data->>'deleted' is null) stored,
  primary key (user_id, id)
);

alter table public.ai_chats enable row level security;
create policy "own ai chats" on public.ai_chats for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.ai_chats from anon;
grant select, insert, update, delete on public.ai_chats to authenticated;
create index ai_chats_page on public.ai_chats (page_route) where is_not_deleted;
