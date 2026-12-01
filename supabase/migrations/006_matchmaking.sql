-- ============================================================================
-- RED STRING: Two Halves of a Map
-- 006_matchmaking.sql : Public stranger matchmaking & open rooms browser
-- ============================================================================

alter table public.rooms
  add column if not exists is_public boolean not null default false;

create index if not exists idx_rooms_public_lobby
  on public.rooms (is_public, status, created_at)
  where is_public = true and status = 'lobby';

-- Update create_room to support optional p_is_public flag
create or replace function public.create_room(
  p_map_id text default 'lantern-village',
  p_mode text default 'timed',
  p_is_public boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_time_limit integer;
  v_code char(4);
  v_room_id uuid;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_attempt integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_mode not in ('timed', 'relaxed') then
    raise exception 'Invalid game mode';
  end if;

  select time_limit_seconds into v_time_limit
  from public.puzzles
  where id = p_map_id;

  if v_time_limit is null then
    raise exception 'Selected expedition map does not exist';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code :=
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1) ||
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1) ||
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1) ||
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);

    exit when not exists (select 1 from public.rooms where code = v_code);
    if v_attempt > 30 then
      raise exception 'Could not allocate unique room code';
    end if;
  end loop;

  insert into public.rooms (code, host_id, map_id, mode, time_limit_seconds, is_public)
  values (v_code, v_uid, p_map_id, p_mode, v_time_limit, coalesce(p_is_public, false))
  returning id into v_room_id;

  insert into public.room_players (room_id, user_id, role, whisper_tokens)
  values (v_room_id, v_uid, 'A', 2);

  insert into public.messages (room_id, user_id, type, content)
  values (
    v_room_id,
    v_uid,
    'system',
    case
      when coalesce(p_is_public, false) then 'Public expedition opened. Waiting for a stranger to join.'
      else 'Expedition room opened. Waiting for a second explorer.'
    end
  );

  return jsonb_build_object(
    'room_id', v_room_id,
    'code', v_code,
    'role', 'A'
  );
end;
$$;

revoke all on function public.create_room(text, text, boolean) from public;
grant execute on function public.create_room(text, text, boolean) to authenticated;

-- Quick-match with an open stranger lobby, or open a new public lobby if none exist
create or replace function public.find_or_create_stranger_room(
  p_map_id text default 'lantern-village',
  p_mode text default 'timed'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_assigned_role char(1);
  v_created jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  -- Lock the oldest waiting public lobby that has exactly 1 player (and isn't ours)
  select r.* into v_room
  from public.rooms r
  where r.is_public = true
    and r.status = 'lobby'
    and r.host_id <> v_uid
    and (select count(*) from public.room_players rp where rp.room_id = r.id) = 1
  order by r.created_at asc
  limit 1
  for update skip locked;

  if v_room.id is not null then
    if exists (select 1 from public.room_players where room_id = v_room.id and role = 'A') then
      v_assigned_role := 'B';
    else
      v_assigned_role := 'A';
    end if;

    insert into public.room_players (room_id, user_id, role, whisper_tokens)
    values (v_room.id, v_uid, v_assigned_role, 2);

    insert into public.messages (room_id, user_id, type, content)
    values (v_room.id, v_uid, 'system', 'A stranger matched into your expedition.');

    return jsonb_build_object(
      'room_id', v_room.id,
      'code', v_room.code,
      'role', v_assigned_role,
      'matched', true
    );
  end if;

  -- Otherwise create a new public room and wait for a stranger
  v_created := public.create_room(p_map_id, p_mode, true);
  return v_created || jsonb_build_object('matched', false);
end;
$$;

revoke all on function public.find_or_create_stranger_room(text, text) from public;
grant execute on function public.find_or_create_stranger_room(text, text) to authenticated;

-- List open 1-player public lobbies for browsing
create or replace function public.get_open_public_rooms()
returns table (
  room_id uuid,
  code char(4),
  map_id text,
  map_title text,
  difficulty text,
  mode text,
  host_username text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id as room_id,
    r.code,
    r.map_id,
    p.title as map_title,
    p.difficulty,
    r.mode,
    pr.username as host_username,
    r.created_at
  from public.rooms r
  join public.puzzles p on p.id = r.map_id
  join public.profiles pr on pr.id = r.host_id
  where r.is_public = true
    and r.status = 'lobby'
    and r.host_id <> auth.uid()
    and (select count(*) from public.room_players rp where rp.room_id = r.id) = 1
  order by r.created_at desc
  limit 12;
$$;

revoke all on function public.get_open_public_rooms() from public;
grant execute on function public.get_open_public_rooms() to authenticated;
