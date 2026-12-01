-- ============================================================================
-- RED STRING: Two Halves of a Map
-- 002_rls.sql : Strict Row Level Security on EVERY table
-- ============================================================================

-- Helper membership function (SECURITY DEFINER avoids infinite recursion in RLS)
create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = auth.uid()
  );
$$;

revoke all on function public.is_room_member(uuid) from public;
grant execute on function public.is_room_member(uuid) to authenticated;

-- Enable RLS on EVERY table
alter table public.profiles enable row level security;
alter table public.puzzles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.room_pins enable row level security;
alter table public.messages enable row level security;
alter table public.decisions enable row level security;
alter table public.results enable row level security;

-- ----------------------------------------------------------------------------
-- PUZZLES: SERVER-ONLY (Zero client access)
-- ----------------------------------------------------------------------------
revoke all on table public.puzzles from anon, authenticated;

-- ----------------------------------------------------------------------------
-- PROFILES
-- ----------------------------------------------------------------------------
drop policy if exists "Profiles readable by authenticated users" on public.profiles;
create policy "Profiles readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- ROOMS
-- ----------------------------------------------------------------------------
drop policy if exists "Room members can read their rooms" on public.rooms;
create policy "Room members can read their rooms"
  on public.rooms for select
  to authenticated
  using (
    host_id = auth.uid()
    or public.is_room_member(id)
  );

-- Direct insert/update/delete on rooms is denied; all mutations go through RPCs

-- ----------------------------------------------------------------------------
-- ROOM PLAYERS
-- ----------------------------------------------------------------------------
drop policy if exists "Room members can view players in their room" on public.room_players;
create policy "Room members can view players in their room"
  on public.room_players for select
  to authenticated
  using (public.is_room_member(room_id));

-- ----------------------------------------------------------------------------
-- ROOM PINS (Only own pin readable; partner's pin NEVER leaks to browser)
-- ----------------------------------------------------------------------------
drop policy if exists "Players can read only their own pin" on public.room_pins;
create policy "Players can read only their own pin"
  on public.room_pins for select
  to authenticated
  using (user_id = auth.uid() and public.is_room_member(room_id));

-- ----------------------------------------------------------------------------
-- MESSAGES
-- ----------------------------------------------------------------------------
drop policy if exists "Room members can read messages in their room" on public.messages;
create policy "Room members can read messages in their room"
  on public.messages for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "Room members can post chat, reactions, or notebook notes" on public.messages;
create policy "Room members can post chat, reactions, or notebook notes"
  on public.messages for insert
  to authenticated
  with check (
    public.is_room_member(room_id)
    and user_id = auth.uid()
    and type in ('chat', 'reaction', 'notebook')
  );

-- ----------------------------------------------------------------------------
-- DECISIONS (Own choice readable while deciding; both visible once solved)
-- ----------------------------------------------------------------------------
drop policy if exists "Players read own decision or both after solved" on public.decisions;
create policy "Players read own decision or both after solved"
  on public.decisions for select
  to authenticated
  using (
    public.is_room_member(room_id)
    and (
      user_id = auth.uid()
      or exists (
        select 1 from public.rooms r
        where r.id = room_id and r.status = 'solved'
      )
    )
  );

-- ----------------------------------------------------------------------------
-- RESULTS
-- ----------------------------------------------------------------------------
drop policy if exists "Room members can read results" on public.results;
create policy "Room members can read results"
  on public.results for select
  to authenticated
  using (public.is_room_member(room_id));
