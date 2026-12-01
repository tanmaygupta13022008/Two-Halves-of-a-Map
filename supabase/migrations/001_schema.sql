-- ============================================================================
-- RED STRING: Two Halves of a Map
-- 001_schema.sql : Core tables, constraints, indexes, and triggers
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_color text not null default '#C8283F',
  games_played integer not null default 0 check (games_played >= 0),
  games_won integer not null default 0 check (games_won >= 0),
  unlocked_endings text[] not null default '{}',
  achievements text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new user signs up (Email or OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  candidate_name text;
  palette text[] := array['#C8283F', '#9E1F32', '#D97757', '#B45309', '#6D28D9', '#0F766E'];
  chosen_color text;
  suffix text;
begin
  base_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'explorer'
  );

  -- Normalize to clean, safe characters while keeping Unicode letters/digits
  base_name := regexp_replace(base_name, '\s+', '_', 'g');
  base_name := left(base_name, 20);
  if length(base_name) < 2 then
    base_name := 'explorer';
  end if;

  candidate_name := base_name;
  if exists (select 1 from public.profiles where lower(username) = lower(candidate_name)) then
    suffix := substr(replace(new.id::text, '-', ''), 1, 4);
    candidate_name := left(base_name, 19) || '_' || suffix;
  end if;

  chosen_color := palette[1 + (abs(hashtext(new.id::text)) % array_length(palette, 1))];

  insert into public.profiles (id, username, avatar_color)
  values (new.id, candidate_name, chosen_color)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard sensitive stat columns from direct client updates
create or replace function public.protect_profile_stats()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.games_played := old.games_played;
    new.games_won := old.games_won;
    new.unlocked_endings := old.unlocked_endings;
    new.achievements := old.achievements;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_stats on public.profiles;
create trigger trg_protect_profile_stats
  before update on public.profiles
  for each row execute function public.protect_profile_stats();

-- ----------------------------------------------------------------------------
-- 2. PUZZLES (SERVER-ONLY: No client read access)
-- ----------------------------------------------------------------------------
create table if not exists public.puzzles (
  id text primary key,
  title text not null,
  subtitle text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  theme text not null,
  palette jsonb not null default '{}'::jsonb,
  time_limit_seconds integer not null check (time_limit_seconds > 0),
  description text not null,
  map_config jsonb not null default '{}'::jsonb,
  landmarks jsonb not null default '[]'::jsonb,
  false_clue_pair jsonb not null default '{}'::jsonb,
  role_a_data jsonb not null default '{}'::jsonb,
  role_b_data jsonb not null default '{}'::jsonb,
  solution jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. ROOMS
-- ----------------------------------------------------------------------------
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code char(4) unique not null check (code ~ '^[A-Z]{4}$'),
  host_id uuid not null references public.profiles(id) on delete cascade,
  map_id text not null references public.puzzles(id),
  mode text not null default 'timed' check (mode in ('timed', 'relaxed')),
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'decision', 'solved', 'failed')),
  current_chapter integer not null default 1 check (current_chapter between 1 and 3),
  started_at timestamptz,
  time_limit_seconds integer not null default 600 check (time_limit_seconds > 0),
  time_penalty_seconds integer not null default 0 check (time_penalty_seconds >= 0),
  attempts integer not null default 0 check (attempts >= 0),
  consecutive_wrong integer not null default 0 check (consecutive_wrong >= 0),
  trust_score integer not null default 50 check (trust_score between 0 and 100),
  hints_used integer not null default 0 check (hints_used >= 0),
  ch1_draft jsonb not null default '{}'::jsonb,
  ch1_agree_a boolean not null default false,
  ch1_agree_b boolean not null default false,
  ink_restored_at timestamptz,
  spectator_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create index if not exists idx_rooms_code on public.rooms (code);
create index if not exists idx_rooms_host_id on public.rooms (host_id);
create index if not exists idx_rooms_spectator_token on public.rooms (spectator_token);

-- ----------------------------------------------------------------------------
-- 4. ROOM PLAYERS
-- ----------------------------------------------------------------------------
create table if not exists public.room_players (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role char(1) not null check (role in ('A', 'B')),
  whisper_tokens integer not null default 2 check (whisper_tokens >= 0),
  reflection text,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id),
  unique (room_id, role)
);

create index if not exists idx_room_players_user_id on public.room_players (user_id);

-- ----------------------------------------------------------------------------
-- 5. PRIVATE CHAPTER 3 PINS (Separate table so partner cannot inspect other's pin)
-- ----------------------------------------------------------------------------
create table if not exists public.room_pins (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  x numeric(6,2) not null check (x >= 0 and x <= 100),
  y numeric(6,2) not null check (y >= 0 and y <= 100),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 6. MESSAGES (Chat, shared clues, quick reactions, system events, notebook)
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('chat', 'clue', 'reaction', 'system', 'notebook')),
  content text not null check (char_length(content) between 1 and 1000),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_room_created on public.messages (room_id, created_at asc);

-- ----------------------------------------------------------------------------
-- 7. DECISIONS
-- ----------------------------------------------------------------------------
create table if not exists public.decisions (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  choice text not null,
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 8. RESULTS
-- ----------------------------------------------------------------------------
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  room_id uuid unique not null references public.rooms(id) on delete cascade,
  map_id text not null references public.puzzles(id),
  time_taken integer not null check (time_taken >= 0),
  attempts integer not null check (attempts >= 0),
  trust_score integer not null check (trust_score between 0 and 100),
  hints_used integer not null default 0 check (hints_used >= 0),
  ending text not null,
  ending_title text not null,
  ending_summary text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
    ) then
      alter publication supabase_realtime add table public.rooms;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_players'
    ) then
      alter publication supabase_realtime add table public.room_players;
    end if;
  end if;
end $$;
