import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  Compass,
  Copy,
  Feather,
  KeyRound,
  Loader2,
  Play,
  Users,
} from 'lucide-react';
import { useAuth } from '@/contexts/authContextValue';
import { formatRpcError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { LobbyMapHalvesScene } from '@/components/three/LobbyMapHalvesScene';
import { RealtimeChatPanel } from '@/components/room/RealtimeChatPanel';
import { RedThreadLoader } from '@/components/common/RedThreadLoader';
import type {
  GameMode,
  JoinRoomResult,
  MapCatalogItem,
  PlayerRole,
  RoomMessage,
  RoomPlayerView,
  RoomRecord,
} from '@/types/database';

export function LobbyPage() {
  const { code = '' } = useParams();
  const cleanCode = code.trim().toUpperCase();
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [room, setRoom] = useState<RoomRecord | null>(null);
  const [myRole, setMyRole] = useState<PlayerRole | null>(null);
  const [players, setPlayers] = useState<RoomPlayerView[]>([]);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [maps, setMaps] = useState<MapCatalogItem[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [starting, setStarting] = useState(false);

  const loadRosterAndMessages = useCallback(async (roomId: string) => {
    const [roomRes, playersRes, msgRes] = await Promise.all([
      supabase.from('rooms').select('*').eq('id', roomId).single(),
      supabase
        .from('room_players')
        .select('user_id, role, joined_at, profiles(username, avatar_color)')
        .eq('room_id', roomId)
        .order('role', { ascending: true }),
      supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true }),
    ]);

    if (roomRes.data) {
      const r = roomRes.data as RoomRecord;
      setRoom(r);
      if (r.status !== 'lobby') {
        navigate(`/game/${cleanCode}`, { replace: true });
      }
    }

    if (playersRes.data) {
      const normalized: RoomPlayerView[] = playersRes.data.map((row) => {
        const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          user_id: row.user_id as string,
          role: row.role as PlayerRole,
          joined_at: row.joined_at as string,
          username: (prof as { username?: string } | null)?.username || 'Explorer',
          avatar_color: (prof as { avatar_color?: string } | null)?.avatar_color || '#C8283F',
        };
      });
      setPlayers(normalized);
    }

    if (msgRes.data) {
      setMessages(msgRes.data as RoomMessage[]);
    }
  }, [cleanCode, navigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function initLobby() {
      setLoading(true);
      setFatalError(null);

      const [joinRes, catalogRes] = await Promise.all([
        supabase.rpc('join_room', { p_code: cleanCode }),
        supabase.rpc('get_maps_catalog'),
      ]);

      if (!active) return;

      if (catalogRes.data) {
        setMaps(catalogRes.data as MapCatalogItem[]);
      }

      if (joinRes.error) {
        setFatalError(formatRpcError(joinRes.error.message));
        setLoading(false);
        return;
      }

      const joined = joinRes.data as JoinRoomResult;
      setMyRole(joined.role);
      await loadRosterAndMessages(joined.room_id);
      if (active) setLoading(false);
    }

    initLobby();

    return () => {
      active = false;
    };
  }, [cleanCode, loadRosterAndMessages, user]);

  // Realtime subscriptions: rooms, room_players, messages, and Presence
  useEffect(() => {
    if (!room?.id || !user) return;
    const roomId = room.id;

    const channel = supabase
      .channel(`lobby-room-${roomId}`, {
        config: {
          presence: { key: user.id },
        },
      })
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload) => {
          const updated = payload.new as RoomRecord;
          setRoom(updated);
          if (updated.status !== 'lobby') {
            navigate(`/game/${cleanCode}`, { replace: true });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        () => {
          navigate('/dashboard', { replace: true });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_players', filter: `room_id=eq.${roomId}` },
        () => {
          void loadRosterAndMessages(roomId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const incoming = payload.new as RoomMessage;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        }
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{ user_id: string }>();
        const activeIds = new Set<string>();
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => {
            if (entry.user_id) activeIds.add(entry.user_id);
          });
        });
        setOnlineUserIds(activeIds);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: user.id,
            username: profile?.username || 'Explorer',
            role: myRole || 'A',
          });
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [cleanCode, loadRosterAndMessages, myRole, navigate, profile?.username, room?.id, user]);

  const isHost = Boolean(room && user && room.host_id === user.id);
  const playerA = players.find((p) => p.role === 'A') || null;
  const playerB = players.find((p) => p.role === 'B') || null;
  const bothPresent = Boolean(playerA && playerB);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === room?.map_id) || maps[0] || null,
    [maps, room?.map_id]
  );

  async function handleCopyInvite() {
    const inviteUrl = `${window.location.origin}/lobby/${cleanCode}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setActionError('Copy failed. Share code ' + cleanCode + ' manually.');
    }
  }

  async function handleUpdateSettings(nextMapId: string, nextMode: GameMode) {
    if (!room || !isHost) return;
    setActionError(null);
    const { error } = await supabase.rpc('update_room_settings', {
      p_room_id: room.id,
      p_map_id: nextMapId,
      p_mode: nextMode,
    });
    if (error) setActionError(formatRpcError(error.message));
  }

  async function handleStartGame() {
    if (!room || !isHost || !bothPresent) return;
    setActionError(null);
    setStarting(true);
    const { error } = await supabase.rpc('start_game', { p_room_id: room.id });
    setStarting(false);
    if (error) {
      setActionError(formatRpcError(error.message));
      return;
    }
    navigate(`/game/${cleanCode}`, { replace: true });
  }

  async function handleLeaveLobby() {
    if (room) {
      await supabase.rpc('leave_lobby', { p_room_id: room.id });
    }
    navigate('/dashboard', { replace: true });
  }

  async function handleSendMessage(content: string) {
    if (!room || !user) return;
    const { error } = await supabase.from('messages').insert({
      room_id: room.id,
      user_id: user.id,
      type: 'chat',
      content,
    });
    if (error) {
      setActionError(formatRpcError(error.message));
    }
  }

  if (loading) {
    return <RedThreadLoader label={`Entering expedition ${cleanCode}...`} />;
  }

  if (fatalError || !room) {
    return (
      <div className="candlelight-glow flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md rounded-2xl border border-[#2f2633] bg-[#1b161e] p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#fbf6ec]">
            Cannot Join Expedition
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#dfd0b4]/80">
            {fatalError || 'This expedition room is unavailable.'}
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-5 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="candlelight-glow min-h-screen text-[#fbf6ec]">
      <header className="border-b border-[#2f2633] bg-[#141017]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleLeaveLobby}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3.5 py-2 text-xs font-medium text-[#f4ebd9] hover:border-[#dfd0b4]/40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Leave Lobby
            </button>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#e03a52]">
                Expedition Staging · {room.is_public ? 'Open to Strangers' : 'Private Code'}
              </p>
              <h1 className="font-display text-xl font-semibold">Room {room.code}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#2f2633] bg-[#1b161e] px-4 py-2 font-mono text-sm font-semibold tracking-[0.3em] text-[#fbf6ec]">
              {room.code}
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#c8283f]/45 bg-[#c8283f]/15 px-4 py-2 text-xs font-semibold text-[#fbf6ec] transition-colors hover:bg-[#c8283f]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Invite Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Invite Link
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-12">
        {/* Left/Center: 3D Map Halves + Players + Host Settings */}
        <div className="space-y-6 lg:col-span-8">
          <div className="relative h-72 overflow-hidden rounded-2xl border border-[#2f2633] bg-[#141017] shadow-2xl sm:h-80">
            <LobbyMapHalvesScene partnerPresent={bothPresent} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-white/10 bg-[#120f14]/80 px-5 py-3 backdrop-blur-sm">
              <span className="text-xs text-[#f4ebd9]/85">
                {bothPresent
                  ? 'Both halves are present. Ready to break the seal.'
                  : 'Waiting for the second explorer to join with code ' + room.code + '...'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#e03a52]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {players.length}/2
              </span>
            </div>
          </div>

          {/* Two Players Presence Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { role: 'A' as PlayerRole, title: 'The Navigator', icon: Compass, player: playerA },
              { role: 'B' as PlayerRole, title: 'The Codebreaker', icon: KeyRound, player: playerB },
            ].map((slot) => {
              const Icon = slot.icon;
              const isOnline = slot.player ? onlineUserIds.has(slot.player.user_id) : false;
              const isMe = slot.player?.user_id === user?.id;

              return (
                <article
                  key={slot.role}
                  className={`rounded-2xl border p-5 ${
                    slot.player
                      ? 'border-[#2f2633] bg-[#1b161e]/90'
                      : 'border-dashed border-[#2f2633] bg-[#141017]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e03a52]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      Player {slot.role} · {slot.title}
                    </span>
                    {slot.player && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isOnline
                            ? 'bg-emerald-950/60 text-emerald-300'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isOnline ? 'bg-emerald-400' : 'bg-zinc-500'
                          }`}
                        />
                        {isOnline ? 'Online' : 'Offline'}
                      </span>
                    )}
                  </div>

                  {slot.player ? (
                    <div className="mt-4 flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-xl font-display text-lg font-bold text-[#fbf6ec]"
                        style={{ backgroundColor: slot.player.avatar_color }}
                        aria-hidden="true"
                      >
                        {slot.player.username.slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-[#fbf6ec]">
                          {slot.player.username} {isMe ? '(You)' : ''}
                        </p>
                        <p className="text-xs text-[#dfd0b4]/65">
                          {slot.role === 'A'
                            ? 'Holds landmark icons, coordinates & compass'
                            : 'Holds landmark names, relations & decoding key'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <p className="text-sm text-[#dfd0b4]/65">Awaiting second explorer...</p>
                      <p className="mt-1 text-xs text-[#dfd0b4]/45">
                        Share code <span className="font-mono text-[#f4ebd9]">{room.code}</span> or
                        the invite link above.
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Expedition Settings & Start */}
          <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#fbf6ec]">
                  {activeMap?.title || 'Expedition Settings'}
                </h2>
                <p className="mt-1 text-xs text-[#dfd0b4]/70">
                  {activeMap?.description || 'Configured by expedition host.'}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#dfd0b4]/80">
                {room.mode === 'timed' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8283f]/40 bg-[#c8283f]/15 px-3 py-1">
                    <Clock className="h-3.5 w-3.5 text-[#e03a52]" aria-hidden="true" />
                    Timed · {Math.round(room.time_limit_seconds / 60)} min
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2f2633] bg-[#120f14] px-3 py-1">
                    <Feather className="h-3.5 w-3.5 text-[#dfd0b4]" aria-hidden="true" />
                    Relaxed Mode
                  </span>
                )}
              </div>
            </div>

            {isHost && (
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#2f2633] pt-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lobby-map-select"
                    className="block text-xs font-medium uppercase tracking-wider text-[#dfd0b4]/65"
                  >
                    Select Map
                  </label>
                  <select
                    id="lobby-map-select"
                    value={room.map_id}
                    onChange={(e) => handleUpdateSettings(e.target.value, room.mode)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#2f2633] bg-[#120f14] px-3 py-2 text-sm text-[#fbf6ec] focus:border-[#c8283f] focus:outline-none"
                  >
                    {maps.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.difficulty}, {Math.round(m.time_limit_seconds / 60)}m)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium uppercase tracking-wider text-[#dfd0b4]/65">
                    Pacing Mode
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(['timed', 'relaxed'] as GameMode[]).map((modeOpt) => (
                      <button
                        key={modeOpt}
                        type="button"
                        onClick={() => handleUpdateSettings(room.map_id, modeOpt)}
                        aria-pressed={room.mode === modeOpt}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                          room.mode === modeOpt
                            ? 'border-[#e03a52] bg-[#c8283f]/20 text-[#fbf6ec]'
                            : 'border-[#2f2633] bg-[#120f14] text-[#dfd0b4]/75 hover:border-[#dfd0b4]/35'
                        }`}
                      >
                        {modeOpt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {actionError && (
              <p role="alert" className="mt-4 text-sm text-[#ff8b9b]">
                {actionError}
              </p>
            )}

            <div className="mt-6">
              {isHost ? (
                <button
                  type="button"
                  onClick={handleStartGame}
                  disabled={!bothPresent || starting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-6 py-3 text-sm font-semibold text-[#fbf6ec] shadow-lg shadow-[#c8283f]/25 transition-all hover:bg-[#e03a52] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {starting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )}
                  {bothPresent
                    ? starting
                      ? 'Unsealing both halves...'
                      : 'Start Expedition'
                    : 'Waiting for second explorer...'}
                </button>
              ) : (
                <div className="rounded-xl border border-[#2f2633] bg-[#120f14] px-4 py-3 text-center text-sm text-[#dfd0b4]/80">
                  {bothPresent
                    ? 'Connected! Waiting for the host to start the expedition.'
                    : 'Connected to lobby.'}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Realtime Lobby Chat */}
        <div className="lg:col-span-4">
          <RealtimeChatPanel
            messages={messages}
            players={players}
            currentUserId={user?.id || ''}
            onSendMessage={handleSendMessage}
            title="Lobby Dispatch"
            placeholder="Coordinate with your partner before starting..."
          />
        </div>
      </main>
    </div>
  );
}
