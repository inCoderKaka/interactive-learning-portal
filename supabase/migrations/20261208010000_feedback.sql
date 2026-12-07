-- Product feedback: bug reports, content problems, suggestions and other notes about the portal itself, sent from the
-- Feedback button (top bar) or the "Feedback" action of the selected-text menu. This is separate from the feedback on
-- AI answers, which stays on the chat turns (ai_chats.data, thumbs + comment).
--
-- Anyone can send a report (signed out too, so a broken sign-in can still be reported); a signed-in reporter's row is
-- tied to their account and they can read their own reports and see their status. Only admins (app_admins) read
-- everything and triage: status, priority, resolution, duplicate link, internal note. Every status change is recorded
-- in feedback_events by a trigger.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- who
  user_id uuid references auth.users (id) on delete set null,  -- null when sent signed out
  reporter_name text check (length(reporter_name) <= 200),
  reporter_email text check (length(reporter_email) <= 320),   -- the account email, or one typed in when signed out
  contact_ok boolean not null default false,                   -- "you may contact me about this"

  -- what
  kind text not null check (kind in ('bug', 'content', 'suggestion', 'other')),
  summary text not null check (length(summary) between 1 and 300),
  details text check (length(details) <= 8000),                -- additional comments, steps, expected vs actual
  severity text not null default 'normal' check (severity in ('minor', 'normal', 'major', 'blocker')),

  -- where
  component text not null check (length(component) <= 120),   -- part of the portal, e.g. "Learn", "Play", "Mock interviews"
  feature text check (length(feature) <= 200),                 -- finer place, e.g. "Selected-text menu", "Flashcards"
  page_route text not null check (length(page_route) <= 500),
  page_title text check (length(page_title) <= 300),
  topic text,                                                  -- curriculum topic id of the page, when it has one
  selected_text text check (length(selected_text) <= 4000),    -- the passage, for content reports
  sel jsonb,                                                   -- exact passage locator (lib/notes/selection.ts SelectionRef)

  -- environment, captured automatically
  app_build text,
  user_agent text check (length(user_agent) <= 1000),
  viewport text,
  meta jsonb not null default '{}'::jsonb,                     -- small extras: theme, motion, online, signed in, locale

  -- triage (admins only)
  status text not null default 'reported'
    check (status in ('reported', 'triaged', 'in_progress', 'fixed', 'deferred', 'wont_fix', 'duplicate', 'cannot_reproduce')),
  priority text check (priority in ('p0', 'p1', 'p2', 'p3')),
  resolution text check (length(resolution) <= 4000),          -- shown to the reporter
  admin_note text check (length(admin_note) <= 4000),          -- internal, never shown to the reporter
  duplicate_of uuid references public.feedback (id) on delete set null,
  fixed_in text,                                               -- build / PR that fixed it
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);
create index feedback_status on public.feedback (status, created_at desc);
create index feedback_user on public.feedback (user_id, created_at desc) where user_id is not null;
create index feedback_page on public.feedback (page_route);

alter table public.feedback enable row level security;

create policy "send feedback" on public.feedback for insert to anon, authenticated
  with check (
    user_id is not distinct from (select auth.uid())
    and status = 'reported' and priority is null and resolution is null and admin_note is null
    and duplicate_of is null and fixed_in is null and resolved_at is null and resolved_by is null
  );
create policy "read own or admin" on public.feedback for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins triage" on public.feedback for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete" on public.feedback for delete to authenticated using ((select public.is_admin()));

revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;
grant select, delete on public.feedback to authenticated;
grant update (status, priority, resolution, admin_note, duplicate_of, fixed_in, component, feature, kind, severity, updated_at, resolved_at, resolved_by) on public.feedback to authenticated;
-- the reporter needs no select to send: the client inserts with a generated id and does not read it back.

-- status history
create table public.feedback_events (
  id bigint generated always as identity primary key,
  feedback_id uuid not null references public.feedback (id) on delete cascade,
  at timestamptz not null default now(),
  actor uuid references auth.users (id) on delete set null,
  from_status text,
  to_status text not null,
  note text
);
create index feedback_events_item on public.feedback_events (feedback_id, at);
alter table public.feedback_events enable row level security;
create policy "read events of own or admin" on public.feedback_events for select to authenticated
  using ((select public.is_admin()) or exists (select 1 from public.feedback f where f.id = feedback_id and f.user_id = (select auth.uid())));
revoke all on public.feedback_events from anon, authenticated;
grant select on public.feedback_events to authenticated;

create or replace function public.feedback_track() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.feedback_events (feedback_id, actor, from_status, to_status) values (new.id, new.user_id, null, new.status);
    return new;
  end if;
  new.updated_at := now();
  if new.status is distinct from old.status then
    if new.status in ('fixed', 'wont_fix', 'duplicate', 'cannot_reproduce', 'deferred') then
      new.resolved_at := coalesce(new.resolved_at, now());
      new.resolved_by := coalesce(new.resolved_by, (select auth.uid()));
    else
      new.resolved_at := null;
      new.resolved_by := null;
    end if;
    insert into public.feedback_events (feedback_id, actor, from_status, to_status, note)
      values (new.id, (select auth.uid()), old.status, new.status, new.resolution);
  end if;
  return new;
end $$;
revoke all on function public.feedback_track() from public, anon, authenticated;

create trigger feedback_track_insert after insert on public.feedback for each row execute function public.feedback_track();
create trigger feedback_track_update before update on public.feedback for each row execute function public.feedback_track();
