-- req4 #20 (play package, part B): the daily leaderboard and friend challenges.
--
-- daily_scores: opt-in, signed-in only. One row per player per day (the daily round is one shot a day), posted with a
-- display name or anonymously (display_name null). Every signed-in player can read the day's board.
--
-- play_challenges / challenge_results: a signed-in player sends a fixed round (its questions are stored with it, so the
-- link works without loading any page) to a friend. Anyone with the link can open it, including guests; posting a score
-- needs an account, so the sender sees who played. One result per player per challenge: the first attempt counts.

create table public.daily_scores (
  day date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(display_name) between 1 and 40),
  score int not null check (score between 0 and 50),
  total int not null check (total between 1 and 50 and score <= total),
  ms int not null check (ms between 0 and 86400000),
  created_at timestamptz not null default now(),
  primary key (day, user_id)
);
create index daily_scores_board on public.daily_scores (day, score desc, ms);
alter table public.daily_scores enable row level security;
create policy "read the board" on public.daily_scores for select to authenticated using (true);
-- a day either side of the server's date, for time zones
create policy "post own score" on public.daily_scores for insert to authenticated
  with check (user_id = (select auth.uid()) and day between current_date - 1 and current_date + 1);
create policy "leave the board" on public.daily_scores for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.daily_scores from anon;
grant select, insert, delete on public.daily_scores to authenticated;

create table public.play_challenges (
  id text primary key check (id ~ '^[a-z0-9]{10,16}$'),
  owner uuid not null references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(display_name) between 1 and 40),
  title text not null check (length(title) between 1 and 200),
  entries jsonb not null check (jsonb_typeof(entries) = 'array' and jsonb_array_length(entries) between 1 and 20 and length(entries::text) < 60000),
  created_at timestamptz not null default now()
);
create index play_challenges_owner on public.play_challenges (owner, created_at desc);
alter table public.play_challenges enable row level security;
create policy "open by link" on public.play_challenges for select to anon, authenticated using (true);
create policy "send own" on public.play_challenges for insert to authenticated with check (owner = (select auth.uid()));
create policy "delete own" on public.play_challenges for delete to authenticated using (owner = (select auth.uid()));
-- guests see the round but not the sender's account id
revoke all on public.play_challenges from anon;
grant select (id, display_name, title, entries, created_at) on public.play_challenges to anon;
grant select, insert, delete on public.play_challenges to authenticated;

create table public.challenge_results (
  challenge_id text not null references public.play_challenges (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(display_name) between 1 and 40),
  score int not null check (score between 0 and 20),
  total int not null check (total between 1 and 20 and score <= total),
  ms int not null check (ms between 0 and 86400000),
  created_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);
alter table public.challenge_results enable row level security;
create policy "read results" on public.challenge_results for select to anon, authenticated using (true);
create policy "post own result" on public.challenge_results for insert to authenticated with check (user_id = (select auth.uid()));
revoke all on public.challenge_results from anon;
grant select (challenge_id, display_name, score, total, ms, created_at) on public.challenge_results to anon;
grant select, insert on public.challenge_results to authenticated;
