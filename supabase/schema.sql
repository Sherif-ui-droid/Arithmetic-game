create table if not exists public.leaderboard (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  difficulty smallint not null check (difficulty between 1 and 5),
  mode text not null check (mode in ('classic', 'sudden', 'speed', 'endless')),
  score integer not null check (score > 0),
  correct_answers integer not null check (correct_answers between 1 and 10000),
  max_streak integer not null check (max_streak between 1 and correct_answers),
  created_at timestamptz not null default now(),
  constraint score_within_game_bounds check (score <= correct_answers * 400)
);

create index if not exists leaderboard_category_score_idx
  on public.leaderboard (difficulty, mode, score desc);
create index if not exists leaderboard_weekly_idx
  on public.leaderboard (difficulty, mode, created_at desc, score desc);

alter table public.leaderboard enable row level security;

drop policy if exists "Leaderboard is visible to everyone" on public.leaderboard;
create policy "Leaderboard is visible to everyone"
  on public.leaderboard for select using (true);

create or replace function public.submit_score(
  p_difficulty smallint,
  p_mode text,
  p_score integer,
  p_correct_answers integer,
  p_max_streak integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  player_id uuid := auth.uid();
begin
  if player_id is null then
    raise exception 'Sign in to submit a score.';
  end if;

  if p_difficulty not between 1 and 5
     or p_mode not in ('classic', 'sudden', 'speed', 'endless')
     or p_correct_answers not between 1 and 10000
     or p_max_streak not between 1 and p_correct_answers
     or p_score not between 1 and p_correct_answers * 400 then
    raise exception 'Invalid score submission.';
  end if;

  insert into public.leaderboard (
    user_id, display_name, difficulty, mode, score, correct_answers, max_streak
  ) values (
    player_id,
    'Player-' || left(replace(player_id::text, '-', ''), 6),
    p_difficulty,
    p_mode,
    p_score,
    p_correct_answers,
    p_max_streak
  );
end;
$$;

revoke all on function public.submit_score(smallint, text, integer, integer, integer) from public;
grant execute on function public.submit_score(smallint, text, integer, integer, integer) to authenticated;
revoke insert, update, delete on public.leaderboard from anon, authenticated;
grant select on public.leaderboard to anon, authenticated;

create or replace function public.get_leaderboard(
  p_difficulty smallint,
  p_mode text,
  p_since timestamptz default null
)
returns table (
  display_name text,
  difficulty smallint,
  mode text,
  score integer,
  correct_answers integer,
  max_streak integer,
  created_at timestamptz
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if p_difficulty not between 1 and 5 or p_mode not in ('classic', 'sudden', 'speed', 'endless') then
    raise exception 'Invalid leaderboard category.';
  end if;

  return query
    select best.display_name, best.difficulty, best.mode, best.score,
           best.correct_answers, best.max_streak, best.created_at
    from (
      select distinct on (entry.user_id)
        entry.user_id, entry.display_name, entry.difficulty, entry.mode,
        entry.score, entry.correct_answers, entry.max_streak, entry.created_at
      from public.leaderboard as entry
      where entry.difficulty = p_difficulty
        and entry.mode = p_mode
        and (p_since is null or entry.created_at >= p_since)
      order by entry.user_id, entry.score desc, entry.created_at asc
    ) as best
    order by best.score desc, best.created_at asc
    limit 20;
end;
$$;

revoke all on function public.get_leaderboard(smallint, text, timestamptz) from public;
grant execute on function public.get_leaderboard(smallint, text, timestamptz) to anon, authenticated;

create table if not exists public.player_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stats jsonb not null check (jsonb_typeof(stats) = 'object'),
  settings jsonb not null check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.player_data enable row level security;
revoke all on public.player_data from anon, authenticated;
grant select, insert, update on public.player_data to authenticated;

drop policy if exists "Players can read their own data" on public.player_data;
create policy "Players can read their own data"
  on public.player_data for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Players can create their own data" on public.player_data;
create policy "Players can create their own data"
  on public.player_data for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Players can update their own data" on public.player_data;
create policy "Players can update their own data"
  on public.player_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.merge_player_data()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  merged_scores jsonb := coalesce(old.stats->'highscores', '{}'::jsonb);
  score_entry record;
begin
  for score_entry in
    select key, value from jsonb_each(coalesce(new.stats->'highscores', '{}'::jsonb))
  loop
    if jsonb_typeof(score_entry.value) = 'number'
       and coalesce((merged_scores->>score_entry.key)::numeric, 0) < (score_entry.value #>> '{}')::numeric then
      merged_scores := jsonb_set(merged_scores, array[score_entry.key], score_entry.value, true);
    end if;
  end loop;

  new.stats := jsonb_build_object(
    'gamesPlayed', greatest(coalesce((old.stats->>'gamesPlayed')::integer, 0), coalesce((new.stats->>'gamesPlayed')::integer, 0)),
    'totalCorrect', greatest(coalesce((old.stats->>'totalCorrect')::integer, 0), coalesce((new.stats->>'totalCorrect')::integer, 0)),
    'longestStreak', greatest(coalesce((old.stats->>'longestStreak')::integer, 0), coalesce((new.stats->>'longestStreak')::integer, 0)),
    'bestScore', greatest(coalesce((old.stats->>'bestScore')::integer, 0), coalesce((new.stats->>'bestScore')::integer, 0)),
    'highscores', merged_scores
  );
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists player_data_merge_before_update on public.player_data;
create trigger player_data_merge_before_update
  before update on public.player_data
  for each row execute function public.merge_player_data();
