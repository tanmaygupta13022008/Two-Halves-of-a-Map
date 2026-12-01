-- ============================================================================
-- RED STRING: Two Halves of a Map
-- 003_functions.sql : Server-authoritative RPC functions (SECURITY DEFINER)
-- ============================================================================

-- 1. Public map catalog (never exposes clues, landmarks, or solutions)
create or replace function public.get_maps_catalog()
returns table (
  id text,
  title text,
  subtitle text,
  difficulty text,
  theme text,
  palette jsonb,
  time_limit_seconds integer,
  description text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.title,
    p.subtitle,
    p.difficulty,
    p.theme,
    p.palette,
    p.time_limit_seconds,
    p.description
  from public.puzzles p
  order by
    case p.difficulty
      when 'easy' then 1
      when 'medium' then 2
      when 'hard' then 3
      else 4
    end,
    p.title asc;
$$;

revoke all on function public.get_maps_catalog() from public;
grant execute on function public.get_maps_catalog() to authenticated, anon;

-- 2. Create room
create or replace function public.create_room(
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

  insert into public.rooms (code, host_id, map_id, mode, time_limit_seconds)
  values (v_code, v_uid, p_map_id, p_mode, v_time_limit)
  returning id into v_room_id;

  insert into public.room_players (room_id, user_id, role, whisper_tokens)
  values (v_room_id, v_uid, 'A', 2);

  insert into public.messages (room_id, user_id, type, content)
  values (v_room_id, v_uid, 'system', 'Expedition room opened. Waiting for a second explorer.');

  return jsonb_build_object(
    'room_id', v_room_id,
    'code', v_code,
    'role', 'A'
  );
end;
$$;

revoke all on function public.create_room(text, text) from public;
grant execute on function public.create_room(text, text) to authenticated;

-- 3. Join room by 4-letter code (enforces max 2 players; rejoins existing player)
create or replace function public.join_room(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_code text := upper(trim(coalesce(p_code, '')));
  v_room public.rooms%rowtype;
  v_existing_role char(1);
  v_count integer;
  v_assigned_role char(1);
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if length(v_clean_code) <> 4 or v_clean_code !~ '^[A-Z]{4}$' then
    raise exception 'INVALID_CODE: Please enter a valid 4-letter room code.';
  end if;

  select * into v_room
  from public.rooms
  where code = v_clean_code
  for update;

  if v_room.id is null then
    raise exception 'ROOM_NOT_FOUND: No expedition found with code %.', v_clean_code;
  end if;

  -- Check if user already belongs to this room (supports page refresh / rejoin)
  select role into v_existing_role
  from public.room_players
  where room_id = v_room.id and user_id = v_uid;

  if v_existing_role is not null then
    return jsonb_build_object(
      'room_id', v_room.id,
      'code', v_room.code,
      'role', v_existing_role
    );
  end if;

  select count(*) into v_count
  from public.room_players
  where room_id = v_room.id;

  if v_count >= 2 then
    raise exception 'ROOM_FULL: This expedition already has two explorers.';
  end if;

  if exists (select 1 from public.room_players where room_id = v_room.id and role = 'A') then
    v_assigned_role := 'B';
  else
    v_assigned_role := 'A';
  end if;

  insert into public.room_players (room_id, user_id, role, whisper_tokens)
  values (v_room.id, v_uid, v_assigned_role, 2);

  insert into public.messages (room_id, user_id, type, content)
  values (v_room.id, v_uid, 'system', 'The second explorer has arrived.');

  return jsonb_build_object(
    'room_id', v_room.id,
    'code', v_room.code,
    'role', v_assigned_role
  );
end;
$$;

revoke all on function public.join_room(text) from public;
grant execute on function public.join_room(text) to authenticated;

-- 4. Update lobby settings (host only)
create or replace function public.update_room_settings(
  p_room_id uuid,
  p_map_id text,
  p_mode text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_time_limit integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.id is null or v_room.host_id <> v_uid then
    raise exception 'Only the expedition host can change settings';
  end if;

  if v_room.status <> 'lobby' then
    raise exception 'Cannot change settings after the expedition has begun';
  end if;

  if p_mode not in ('timed', 'relaxed') then
    raise exception 'Invalid mode';
  end if;

  select time_limit_seconds into v_time_limit from public.puzzles where id = p_map_id;
  if v_time_limit is null then
    raise exception 'Invalid map';
  end if;

  update public.rooms
  set map_id = p_map_id,
      mode = p_mode,
      time_limit_seconds = v_time_limit
  where id = p_room_id;
end;
$$;

revoke all on function public.update_room_settings(uuid, text, text) from public;
grant execute on function public.update_room_settings(uuid, text, text) to authenticated;

-- 5. Start game (host only, requires both players)
create or replace function public.start_game(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.id is null or v_room.host_id <> v_uid then
    raise exception 'Only the host can start the expedition';
  end if;

  if v_room.status <> 'lobby' then
    raise exception 'Expedition already started';
  end if;

  select count(*) into v_count from public.room_players where room_id = p_room_id;
  if v_count < 2 then
    raise exception 'Both explorers must be present before starting';
  end if;

  update public.rooms
  set status = 'playing',
      started_at = now(),
      ink_restored_at = now(),
      current_chapter = 1
  where id = p_room_id;

  insert into public.messages (room_id, user_id, type, content)
  values (p_room_id, v_uid, 'system', 'Chapter 1 begun: Match the unnamed landmarks together.');
end;
$$;

revoke all on function public.start_game(uuid) from public;
grant execute on function public.start_game(uuid) to authenticated;

-- 6. Check / enforce timeout
create or replace function public.check_timeout(p_room_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_elapsed integer;
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status = 'playing' and v_room.mode = 'timed' and v_room.started_at is not null then
    v_elapsed := floor(extract(epoch from (now() - v_room.started_at)))::int + v_room.time_penalty_seconds;
    if v_elapsed >= v_room.time_limit_seconds then
      update public.rooms set status = 'failed' where id = p_room_id;

      update public.profiles p
      set games_played = games_played + 1
      from public.room_players rp
      where rp.room_id = p_room_id and rp.user_id = p.id;

      return 'failed';
    end if;
  end if;

  return v_room.status;
end;
$$;

revoke all on function public.check_timeout(uuid) from public;
grant execute on function public.check_timeout(uuid) to authenticated;

-- 7. Get caller's role-scoped view (NEVER leaks partner's half, clues, pin, or solution)
create or replace function public.get_my_view(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_player public.room_players%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_role_data jsonb;
  v_players jsonb;
  v_pin jsonb;
  v_my_decision text;
  v_result jsonb;
  v_reveal jsonb := null;
  v_decision_prompt jsonb := null;
  v_reflections jsonb := null;
  v_both_reflected boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_player
  from public.room_players
  where room_id = p_room_id and user_id = v_uid;

  if v_player.user_id is null then
    raise exception 'Access denied: you are not a member of this expedition';
  end if;

  perform public.check_timeout(p_room_id);

  select * into v_room from public.rooms where id = p_room_id;
  select * into v_puzzle from public.puzzles where id = v_room.map_id;

  if v_player.role = 'A' then
    v_role_data := v_puzzle.role_a_data;
  else
    v_role_data := v_puzzle.role_b_data;
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'user_id', rp.user_id,
      'role', rp.role,
      'username', p.username,
      'avatar_color', p.avatar_color,
      'joined_at', rp.joined_at
    )
    order by rp.role asc
  ) into v_players
  from public.room_players rp
  join public.profiles p on p.id = rp.user_id
  where rp.room_id = p_room_id;

  select jsonb_build_object('x', x, 'y', y) into v_pin
  from public.room_pins
  where room_id = p_room_id and user_id = v_uid;

  select choice into v_my_decision
  from public.decisions
  where room_id = p_room_id and user_id = v_uid;

  if v_room.status in ('decision', 'solved') then
    v_decision_prompt := v_puzzle.solution -> 'decision_prompt';
  end if;

  if v_room.status = 'solved' then
    select to_jsonb(r) into v_result from public.results r where r.room_id = p_room_id;
    v_reveal := jsonb_build_object(
      'landmarks', v_puzzle.landmarks,
      'target', v_puzzle.solution -> 'chapter3' -> 'target',
      'destinationName', v_puzzle.solution -> 'chapter3' ->> 'destinationName',
      'destinationLore', v_puzzle.solution -> 'chapter3' ->> 'destinationLore',
      'route', v_puzzle.solution -> 'chapter2' -> 'path',
      'riddle', v_puzzle.solution -> 'riddle'
    );

    select count(*) = 2 into v_both_reflected
    from public.room_players
    where room_id = p_room_id and reflection is not null and length(trim(reflection)) > 0;

    if v_both_reflected then
      select jsonb_agg(
        jsonb_build_object(
          'role', rp.role,
          'username', p.username,
          'reflection', rp.reflection
        )
        order by rp.role asc
      ) into v_reflections
      from public.room_players rp
      join public.profiles p on p.id = rp.user_id
      where rp.room_id = p_room_id;
    end if;
  end if;

  return jsonb_build_object(
    'room', jsonb_build_object(
      'id', v_room.id,
      'code', v_room.code,
      'host_id', v_room.host_id,
      'map_id', v_room.map_id,
      'mode', v_room.mode,
      'status', v_room.status,
      'current_chapter', v_room.current_chapter,
      'started_at', v_room.started_at,
      'time_limit_seconds', v_room.time_limit_seconds,
      'time_penalty_seconds', v_room.time_penalty_seconds,
      'attempts', v_room.attempts,
      'trust_score', v_room.trust_score,
      'hints_used', v_room.hints_used,
      'ch1_draft', v_room.ch1_draft,
      'ch1_agree_a', v_room.ch1_agree_a,
      'ch1_agree_b', v_room.ch1_agree_b,
      'ink_restored_at', v_room.ink_restored_at,
      'spectator_token', v_room.spectator_token
    ),
    'puzzle_meta', jsonb_build_object(
      'id', v_puzzle.id,
      'title', v_puzzle.title,
      'subtitle', v_puzzle.subtitle,
      'difficulty', v_puzzle.difficulty,
      'theme', v_puzzle.theme,
      'palette', v_puzzle.palette,
      'description', v_puzzle.description,
      'map_config', v_puzzle.map_config
    ),
    'my_role', v_player.role,
    'my_whisper_tokens', v_player.whisper_tokens,
    'my_reflection_submitted', (v_player.reflection is not null and length(trim(v_player.reflection)) > 0),
    'my_data', v_role_data,
    'my_pin', v_pin,
    'my_decision', v_my_decision,
    'decision_prompt', v_decision_prompt,
    'players', coalesce(v_players, '[]'::jsonb),
    'result', v_result,
    'reveal', v_reveal,
    'reflections', v_reflections
  );
end;
$$;

revoke all on function public.get_my_view(uuid) from public;
grant execute on function public.get_my_view(uuid) to authenticated;

-- 8. Share exact private clue (spends 1 whisper token server-side)
create or replace function public.share_clue(
  p_room_id uuid,
  p_clue_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_player public.room_players%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_clues jsonb;
  v_found jsonb := null;
  v_item jsonb;
  v_new_trust integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.id is null or v_room.status <> 'playing' then
    raise exception 'Room is not currently playing';
  end if;

  select * into v_player
  from public.room_players
  where room_id = p_room_id and user_id = v_uid
  for update;

  if v_player.user_id is null then
    raise exception 'Access denied';
  end if;

  if v_player.whisper_tokens <= 0 then
    raise exception 'NO_TOKENS: No Whisper Tokens remaining in this chapter.';
  end if;

  select * into v_puzzle from public.puzzles where id = v_room.map_id;

  if v_player.role = 'A' then
    v_clues := v_puzzle.role_a_data -> 'clues';
  else
    v_clues := v_puzzle.role_b_data -> 'clues';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(v_clues, '[]'::jsonb))
  loop
    if v_item ->> 'id' = p_clue_id then
      v_found := v_item;
      exit;
    end if;
  end loop;

  if v_found is null then
    raise exception 'Clue not found for your role';
  end if;

  v_new_trust := least(100, v_room.trust_score + 10);

  update public.room_players
  set whisper_tokens = whisper_tokens - 1
  where room_id = p_room_id and user_id = v_uid;

  update public.rooms
  set trust_score = v_new_trust,
      ink_restored_at = now()
  where id = p_room_id;

  insert into public.messages (room_id, user_id, type, content, metadata)
  values (
    p_room_id,
    v_uid,
    'clue',
    v_found ->> 'text',
    jsonb_build_object(
      'clue_id', p_clue_id,
      'role', v_player.role,
      'chapter', v_found -> 'chapter',
      'detail', v_found ->> 'exact_detail'
    )
  );

  return jsonb_build_object(
    'whisper_tokens', v_player.whisper_tokens - 1,
    'trust_score', v_new_trust
  );
end;
$$;

revoke all on function public.share_clue(uuid, text) from public;
grant execute on function public.share_clue(uuid, text) to authenticated;

-- 9. Update Chapter 1 shared draft (resets both Agree flags whenever modified)
create or replace function public.update_ch1_draft(
  p_room_id uuid,
  p_draft jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'playing' or v_room.current_chapter <> 1 then
    raise exception 'Chapter 1 is not active';
  end if;

  update public.rooms
  set ch1_draft = coalesce(p_draft, '{}'::jsonb),
      ch1_agree_a = false,
      ch1_agree_b = false
  where id = p_room_id;
end;
$$;

revoke all on function public.update_ch1_draft(uuid, jsonb) from public;
grant execute on function public.update_ch1_draft(uuid, jsonb) to authenticated;

-- 10. Toggle Chapter 1 Agree; when both agree, validate server-side
create or replace function public.toggle_ch1_agree(
  p_room_id uuid,
  p_agree boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role char(1);
  v_room public.rooms%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_expected jsonb;
  v_key text;
  v_all_match boolean := true;
  v_agree_a boolean;
  v_agree_b boolean;
  v_trust_delta integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select role into v_role
  from public.room_players
  where room_id = p_room_id and user_id = v_uid;

  if v_role is null then
    raise exception 'Access denied';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'playing' or v_room.current_chapter <> 1 then
    raise exception 'Chapter 1 is not active';
  end if;

  v_agree_a := case when v_role = 'A' then p_agree else v_room.ch1_agree_a end;
  v_agree_b := case when v_role = 'B' then p_agree else v_room.ch1_agree_b end;

  update public.rooms
  set ch1_agree_a = v_agree_a,
      ch1_agree_b = v_agree_b
  where id = p_room_id;

  if not (v_agree_a and v_agree_b) then
    return jsonb_build_object(
      'waiting_for_partner', true,
      'ch1_agree_a', v_agree_a,
      'ch1_agree_b', v_agree_b
    );
  end if;

  -- Both agreed: validate against solution.chapter1.assignments
  select * into v_puzzle from public.puzzles where id = v_room.map_id;
  v_expected := v_puzzle.solution -> 'chapter1' -> 'assignments';

  for v_key in select jsonb_object_keys(v_expected)
  loop
    if coalesce(v_room.ch1_draft ->> v_key, '') <> (v_expected ->> v_key) then
      v_all_match := false;
      exit;
    end if;
  end loop;

  if v_all_match then
    update public.rooms
    set current_chapter = 2,
        ch1_agree_a = false,
        ch1_agree_b = false,
        consecutive_wrong = 0,
        trust_score = least(100, trust_score + 20),
        ink_restored_at = now()
    where id = p_room_id;

    update public.room_players
    set whisper_tokens = 2
    where room_id = p_room_id;

    insert into public.messages (room_id, user_id, type, content)
    values (p_room_id, v_uid, 'system', 'Chapter 1 solved! First segment of the red thread illuminated. Chapter 2 unlocked.');

    return jsonb_build_object(
      'correct', true,
      'next_chapter', 2,
      'trust_change', 20
    );
  else
    if v_room.consecutive_wrong + 1 >= 2 then
      v_trust_delta := -5;
    end if;

    update public.rooms
    set attempts = attempts + 1,
        consecutive_wrong = consecutive_wrong + 1,
        ch1_agree_a = false,
        ch1_agree_b = false,
        trust_score = greatest(0, trust_score + v_trust_delta)
    where id = p_room_id;

    insert into public.messages (room_id, user_id, type, content)
    values (p_room_id, v_uid, 'system', 'Landmark alignment did not match. Review the false clue together.');

    return jsonb_build_object(
      'correct', false,
      'attempts', v_room.attempts + 1,
      'trust_change', v_trust_delta
    );
  end if;
end;
$$;

revoke all on function public.toggle_ch1_agree(uuid, boolean) from public;
grant execute on function public.toggle_ch1_agree(uuid, boolean) to authenticated;

-- 11. Submit Chapter 2 answer (server-side validation + map glitch penalty)
create or replace function public.submit_answer(
  p_room_id uuid,
  p_chapter integer,
  p_answer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_expected_dest text;
  v_submitted_dest text;
  v_trust_delta integer := 0;
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'playing' or v_room.current_chapter <> p_chapter then
    raise exception 'Chapter % is not currently active', p_chapter;
  end if;

  if p_chapter <> 2 then
    raise exception 'Use chapter-specific actions for Chapters 1 and 3';
  end if;

  select * into v_puzzle from public.puzzles where id = v_room.map_id;
  v_expected_dest := v_puzzle.solution -> 'chapter2' ->> 'destinationId';
  v_submitted_dest := coalesce(p_answer ->> 'destinationId', '');

  if v_submitted_dest = v_expected_dest then
    update public.rooms
    set current_chapter = 3,
        consecutive_wrong = 0,
        trust_score = least(100, trust_score + 20),
        ink_restored_at = now()
    where id = p_room_id;

    update public.room_players
    set whisper_tokens = 2
    where room_id = p_room_id;

    insert into public.messages (room_id, user_id, type, content)
    values (p_room_id, v_uid, 'system', 'Chapter 2 solved! Second segment woven. Chapter 3 unlocked.');

    return jsonb_build_object(
      'correct', true,
      'next_chapter', 3,
      'trust_change', 20
    );
  else
    if v_room.consecutive_wrong + 1 >= 2 then
      v_trust_delta := -5;
    end if;

    update public.rooms
    set attempts = attempts + 1,
        consecutive_wrong = consecutive_wrong + 1,
        time_penalty_seconds = time_penalty_seconds + case when v_room.mode = 'timed' then 15 else 0 end,
        trust_score = greatest(0, trust_score + v_trust_delta)
    where id = p_room_id;

    insert into public.messages (room_id, user_id, type, content)
    values (p_room_id, v_uid, 'system', 'Map glitch triggered! Route misread (-15s in Timed mode).');

    return jsonb_build_object(
      'correct', false,
      'glitch', true,
      'attempts', v_room.attempts + 1,
      'trust_change', v_trust_delta
    );
  end if;
end;
$$;

revoke all on function public.submit_answer(uuid, integer, jsonb) from public;
grant execute on function public.submit_answer(uuid, integer, jsonb) to authenticated;

-- 12. Submit Chapter 3 pin (server checks both pins silently without leaking partner's pin)
create or replace function public.submit_pin(
  p_room_id uuid,
  p_x numeric,
  p_y numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_pin_a record;
  v_pin_b record;
  v_tx numeric;
  v_ty numeric;
  v_tol numeric;
  v_dist_a numeric;
  v_dist_b numeric;
  v_dist_ab numeric;
  v_trust_delta integer := 0;
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  if p_x < 0 or p_x > 100 or p_y < 0 or p_y > 100 then
    raise exception 'Pin coordinates out of map bounds';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'playing' or v_room.current_chapter <> 3 then
    raise exception 'Chapter 3 is not currently active';
  end if;

  insert into public.room_pins (room_id, user_id, x, y, updated_at)
  values (p_room_id, v_uid, round(p_x, 2), round(p_y, 2), now())
  on conflict (room_id, user_id)
  do update set x = excluded.x, y = excluded.y, updated_at = now();

  select rp_pin.* into v_pin_a
  from public.room_pins rp_pin
  join public.room_players rp on rp.room_id = rp_pin.room_id and rp.user_id = rp_pin.user_id
  where rp_pin.room_id = p_room_id and rp.role = 'A';

  select rp_pin.* into v_pin_b
  from public.room_pins rp_pin
  join public.room_players rp on rp.room_id = rp_pin.room_id and rp.user_id = rp_pin.user_id
  where rp_pin.room_id = p_room_id and rp.role = 'B';

  if v_pin_a.user_id is null or v_pin_b.user_id is null then
    return jsonb_build_object(
      'merged', false,
      'waiting_for_partner', true
    );
  end if;

  select * into v_puzzle from public.puzzles where id = v_room.map_id;
  v_tx := (v_puzzle.solution -> 'chapter3' -> 'target' ->> 'x')::numeric;
  v_ty := (v_puzzle.solution -> 'chapter3' -> 'target' ->> 'y')::numeric;
  v_tol := (v_puzzle.solution -> 'chapter3' ->> 'tolerance')::numeric;

  v_dist_a := sqrt(power(v_pin_a.x - v_tx, 2) + power(v_pin_a.y - v_ty, 2));
  v_dist_b := sqrt(power(v_pin_b.x - v_tx, 2) + power(v_pin_b.y - v_ty, 2));
  v_dist_ab := sqrt(power(v_pin_a.x - v_pin_b.x, 2) + power(v_pin_a.y - v_pin_b.y, 2));

  if v_dist_a <= v_tol and v_dist_b <= v_tol and v_dist_ab <= (v_tol * 1.4) then
    update public.rooms
    set status = 'decision',
        consecutive_wrong = 0,
        trust_score = least(100, trust_score + 20),
        ink_restored_at = now()
    where id = p_room_id;

    insert into public.messages (room_id, user_id, type, content)
    values (p_room_id, v_uid, 'system', 'Both pins converged! One final choice awaits before the reveal.');

    return jsonb_build_object(
      'merged', true,
      'trust_change', 20
    );
  else
    if v_room.consecutive_wrong + 1 >= 2 then
      v_trust_delta := -5;
    end if;

    update public.rooms
    set attempts = attempts + 1,
        consecutive_wrong = consecutive_wrong + 1,
        trust_score = greatest(0, trust_score + v_trust_delta)
    where id = p_room_id;

    return jsonb_build_object(
      'merged', false,
      'waiting_for_partner', false,
      'attempts', v_room.attempts + 1,
      'trust_change', v_trust_delta
    );
  end if;
end;
$$;

revoke all on function public.submit_pin(uuid, numeric, numeric) from public;
grant execute on function public.submit_pin(uuid, numeric, numeric) to authenticated;

-- 13. Request hint (costs 30s in timed mode, no trust loss)
create or replace function public.request_hint(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_hint text;
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'playing' then
    raise exception 'Hints are only available while playing';
  end if;

  select * into v_puzzle from public.puzzles where id = v_room.map_id;
  v_hint := coalesce(
    v_puzzle.solution -> 'hints' ->> ('chapter' || v_room.current_chapter::text),
    'Compare your landmarks carefully to eliminate the false clue.'
  );

  update public.rooms
  set hints_used = hints_used + 1,
      time_penalty_seconds = time_penalty_seconds + case when v_room.mode = 'timed' then 30 else 0 end
  where id = p_room_id;

  insert into public.messages (room_id, user_id, type, content)
  values (p_room_id, v_uid, 'system', 'Hint (Chapter ' || v_room.current_chapter || '): ' || v_hint);

  return jsonb_build_object(
    'hint', v_hint,
    'hints_used', v_room.hints_used + 1
  );
end;
$$;

revoke all on function public.request_hint(uuid) from public;
grant execute on function public.request_hint(uuid) to authenticated;

-- 14. Submit private decision before final reveal
create or replace function public.submit_decision(
  p_room_id uuid,
  p_choice text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_choice_a text;
  v_choice_b text;
  v_ending text;
  v_ending_title text;
  v_ending_summary text;
  v_elapsed integer := 0;
  v_ach text[] := '{}';
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'decision' then
    raise exception 'Room is not at the decision point';
  end if;

  insert into public.decisions (room_id, user_id, choice)
  values (p_room_id, v_uid, p_choice)
  on conflict (room_id, user_id)
  do update set choice = excluded.choice;

  select d.choice into v_choice_a
  from public.decisions d
  join public.room_players rp on rp.room_id = d.room_id and rp.user_id = d.user_id
  where d.room_id = p_room_id and rp.role = 'A';

  select d.choice into v_choice_b
  from public.decisions d
  join public.room_players rp on rp.room_id = d.room_id and rp.user_id = d.user_id
  where d.room_id = p_room_id and rp.role = 'B';

  if v_choice_a is null or v_choice_b is null then
    return jsonb_build_object('waiting_for_partner', true);
  end if;

  select * into v_puzzle from public.puzzles where id = v_room.map_id;

  if v_room.started_at is not null then
    v_elapsed := greatest(0, floor(extract(epoch from (now() - v_room.started_at)))::int + v_room.time_penalty_seconds);
  end if;

  -- Determine ending from choices, hints, and trust score
  if v_choice_a <> v_choice_b then
    v_ending := 'crossed_paths';
    v_ending_title := 'Crossed Paths';
    v_ending_summary := 'You reached the meeting point from opposite choices, discovering that trust is forged even through disagreement.';
  elsif v_room.hints_used = 0 and v_room.trust_score >= 85 then
    v_ending := 'perfect_team';
    v_ending_title := 'Unbroken Thread (Perfect Team)';
    v_ending_summary := 'Without a single hint and with unwavering trust, the red thread blazed brightly across both halves.';
  elsif v_choice_a = 'shortcut' and v_room.trust_score >= 70 then
    v_ending := 'secret';
    v_ending_title := 'The Hidden Chronicle';
    v_ending_summary := 'Taking the daring route together uncovered a hidden message left by the original cartographer about the journey itself.';
  elsif v_choice_a = 'shortcut' then
    v_ending := 'explorer';
    v_ending_title := 'Boundless Explorers';
    v_ending_summary := 'Your bold choice charted a fresh trail, unlocking deeper expeditions beyond the village border.';
  else
    v_ending := 'treasure';
    v_ending_title := 'The Shared Horizon';
    v_ending_summary := 'Walking the steady road side by side brought both halves together in quiet harmony.';
  end if;

  insert into public.results (room_id, map_id, time_taken, attempts, trust_score, hints_used, ending, ending_title, ending_summary)
  values (p_room_id, v_room.map_id, v_elapsed, v_room.attempts, v_room.trust_score, v_room.hints_used, v_ending, v_ending_title, v_ending_summary)
  on conflict (room_id) do nothing;

  update public.rooms set status = 'solved' where id = p_room_id;

  if v_room.hints_used = 0 then
    v_ach := array_append(v_ach, 'no_hints');
  end if;
  if v_room.attempts = 0 then
    v_ach := array_append(v_ach, 'flawless_deduction');
  end if;
  if v_room.trust_score >= 90 then
    v_ach := array_append(v_ach, 'high_trust');
  end if;

  update public.profiles p
  set games_played = games_played + 1,
      games_won = games_won + 1,
      unlocked_endings = (
        select array(select distinct unnest(p.unlocked_endings || array[v_ending]))
      ),
      achievements = (
        select array(select distinct unnest(p.achievements || v_ach))
      )
  from public.room_players rp
  where rp.room_id = p_room_id and rp.user_id = p.id;

  return jsonb_build_object(
    'waiting_for_partner', false,
    'ending', v_ending,
    'ending_title', v_ending_title
  );
end;
$$;

revoke all on function public.submit_decision(uuid, text) from public;
grant execute on function public.submit_decision(uuid, text) to authenticated;

-- 15. Submit emotional twist reflection
create or replace function public.submit_reflection(
  p_room_id uuid,
  p_text text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := trim(coalesce(p_text, ''));
begin
  if v_uid is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  if length(v_clean) < 2 or length(v_clean) > 400 then
    raise exception 'Reflection must be between 2 and 400 characters';
  end if;

  update public.room_players
  set reflection = v_clean
  where room_id = p_room_id and user_id = v_uid;
end;
$$;

revoke all on function public.submit_reflection(uuid, text) from public;
grant execute on function public.submit_reflection(uuid, text) to authenticated;

-- 16. Read-only spectator view (NEVER returns private clues or private pins)
create or replace function public.get_spectator_view(p_spectator_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_puzzle public.puzzles%rowtype;
  v_players jsonb;
  v_feed jsonb;
  v_result jsonb;
begin
  select * into v_room
  from public.rooms
  where spectator_token = p_spectator_token;

  if v_room.id is null then
    raise exception 'Spectator link is invalid or expired';
  end if;

  select * into v_puzzle from public.puzzles where id = v_room.map_id;

  select jsonb_agg(
    jsonb_build_object('role', rp.role, 'username', p.username, 'avatar_color', p.avatar_color)
    order by rp.role asc
  ) into v_players
  from public.room_players rp
  join public.profiles p on p.id = rp.user_id
  where rp.room_id = v_room.id;

  select jsonb_agg(
    jsonb_build_object('id', m.id, 'type', m.type, 'content', m.content, 'created_at', m.created_at)
    order by m.created_at asc
  ) into v_feed
  from public.messages m
  where m.room_id = v_room.id and m.type in ('clue', 'system', 'reaction');

  if v_room.status = 'solved' then
    select to_jsonb(r) into v_result from public.results r where r.room_id = v_room.id;
  end if;

  return jsonb_build_object(
    'room', jsonb_build_object(
      'code', v_room.code,
      'mode', v_room.mode,
      'status', v_room.status,
      'current_chapter', v_room.current_chapter,
      'started_at', v_room.started_at,
      'time_limit_seconds', v_room.time_limit_seconds,
      'time_penalty_seconds', v_room.time_penalty_seconds,
      'trust_score', v_room.trust_score,
      'attempts', v_room.attempts
    ),
    'map_title', v_puzzle.title,
    'players', coalesce(v_players, '[]'::jsonb),
    'feed', coalesce(v_feed, '[]'::jsonb),
    'result', v_result
  );
end;
$$;

revoke all on function public.get_spectator_view(uuid) from public;
grant execute on function public.get_spectator_view(uuid) to anon, authenticated;
