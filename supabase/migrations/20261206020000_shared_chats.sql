-- req4: crowdsourced Explain / Doubt chats. A learner shares a chat as it stands ("the whole chat until now"); the
-- shared copy is frozen until they press Share again. Only signed-in users can read shared chats. Readers vote on
-- answers and comment publicly; anyone can report a chat; admins (app_admins) can hide one. Unsharing removes it from
-- view; other learners' follow-up chats are their own rows in ai_chats (origin_id) and stay with them.

create table public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table public.shared_chats (
  id uuid primary key,                       -- the owner's chat id (ai_chats.id)
  owner uuid not null references auth.users (id) on delete cascade,
  page_route text not null,
  area text,
  chapter text,
  article text,
  mode text not null check (mode in ('explain', 'doubt')),
  selected_text text not null,
  sel jsonb not null,                        -- exact passage (lib/notes/selection.ts SelectionRef)
  data jsonb not null,                       -- the frozen chat (lib/chat/types.ts AiChat, turns up to the share point)
  turns int not null,
  display_name text,                         -- null when shared anonymously
  anonymous boolean not null default false,
  shared_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unshared_at timestamptz,
  hidden boolean not null default false,     -- set by an admin through hide_shared_chat()
  hidden_reason text
);
create index shared_chats_page on public.shared_chats (page_route) where unshared_at is null and not hidden;

alter table public.shared_chats enable row level security;
create policy "read shared chats" on public.shared_chats for select to authenticated
  using ((unshared_at is null and not hidden) or owner = (select auth.uid()) or (select public.is_admin()));
create policy "owner inserts" on public.shared_chats for insert to authenticated
  with check (owner = (select auth.uid()) and not hidden);
create policy "owner updates" on public.shared_chats for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
revoke all on public.shared_chats from anon;
grant select, insert on public.shared_chats to authenticated;
-- owners may change everything except the moderation columns
grant update (page_route, area, chapter, article, mode, selected_text, sel, data, turns, display_name, anonymous, updated_at, unshared_at) on public.shared_chats to authenticated;

create or replace function public.hide_shared_chat(chat uuid, hide boolean, reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  update public.shared_chats set hidden = hide, hidden_reason = case when hide then reason end where id = chat;
end $$;
revoke all on function public.hide_shared_chat(uuid, boolean, text) from public, anon;
grant execute on function public.hide_shared_chat(uuid, boolean, text) to authenticated;

-- votes: one per reader per answer
create table public.shared_chat_votes (
  chat_id uuid not null references public.shared_chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  turn_id text not null,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (chat_id, user_id, turn_id)
);
alter table public.shared_chat_votes enable row level security;
create policy "read votes" on public.shared_chat_votes for select to authenticated using (true);
create policy "own votes" on public.shared_chat_votes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.shared_chat_votes from anon;
grant select, insert, update, delete on public.shared_chat_votes to authenticated;

-- public comments
create table public.shared_chat_comments (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.shared_chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  turn_id text,
  body text not null check (length(body) between 1 and 2000),
  display_name text,
  anonymous boolean not null default false,
  created_at timestamptz not null default now()
);
create index shared_chat_comments_chat on public.shared_chat_comments (chat_id, created_at);
alter table public.shared_chat_comments enable row level security;
create policy "read comments" on public.shared_chat_comments for select to authenticated using (true);
create policy "own comments insert" on public.shared_chat_comments for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own comments delete" on public.shared_chat_comments for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
revoke all on public.shared_chat_comments from anon;
grant select, insert, delete on public.shared_chat_comments to authenticated;

-- reports, visible to admins
create table public.shared_chat_reports (
  chat_id uuid not null references public.shared_chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (length(reason) between 1 and 1000),
  created_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);
alter table public.shared_chat_reports enable row level security;
create policy "report" on public.shared_chat_reports for insert to authenticated with check (user_id = (select auth.uid()));
create policy "admins read reports" on public.shared_chat_reports for select to authenticated using ((select public.is_admin()) or user_id = (select auth.uid()));
revoke all on public.shared_chat_reports from anon;
grant select, insert on public.shared_chat_reports to authenticated;

-- per-chat totals used to order a page's shared chats
create view public.shared_chat_stats with (security_invoker = true) as
  select c.id as chat_id,
    coalesce((select sum(v.value) from public.shared_chat_votes v where v.chat_id = c.id), 0)::int as score,
    (select count(*) from public.shared_chat_votes v where v.chat_id = c.id and v.value = 1)::int as ups,
    (select count(*) from public.shared_chat_votes v where v.chat_id = c.id and v.value = -1)::int as downs,
    (select count(*) from public.shared_chat_comments m where m.chat_id = c.id)::int as comments,
    (select count(*) from public.shared_chat_reports r where r.chat_id = c.id)::int as reports
  from public.shared_chats c;
grant select on public.shared_chat_stats to authenticated;
