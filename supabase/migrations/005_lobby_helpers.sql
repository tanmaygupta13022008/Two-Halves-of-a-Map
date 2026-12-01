-- ============================================================================
-- RED STRING: Two Halves of a Map
-- 005_lobby_helpers.sql : Recent rooms list & clean lobby exit RPC
-- ============================================================================

create or replace function public.get_my_recent_rooms()
returns table (
  room_id uuid,
  code char(4),
  map_id text,
  map_title text,
  difficulty text,
  mode text,
  status text,
  my_role char(1),
  player_count bigint,
  trust_score integer,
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
    r.status,
    rp.role as my_role,
    (select count(*) from public.room_players rp2 where rp2.room_id = r.id) as player_count,
    r.trust_score,
    r.created_at
  from public.room_players rp
  join public.rooms r on r.id = rp.room_id
  join public.puzzles p on p.id = r.map_id
  where rp.user_id = auth.uid()
  order by r.created_at desc
  limit 8;
$$;

revoke all on function public.get_my_recent_rooms() from public;
grant execute on function public.get_my_recent_rooms() to authenticated;

create or replace function public.leave_lobby(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.id is null or v_room.status <> 'lobby' then
    return;
  end if;

  if v_room.host_id = v_uid then
    delete from public.rooms where id = p_room_id;
  else
    delete from public.room_players where room_id = p_room_id and user_id = v_uid;
    insert into public.messages (room_id, user_id, type, content)
    values (p_room_id, v_room.host_id, 'system', 'The second explorer stepped out of the lobby.');
  end if;
end;
$$;

revoke all on function public.leave_lobby(uuid) from public;
grant execute on function public.leave_lobby(uuid) to authenticated;
