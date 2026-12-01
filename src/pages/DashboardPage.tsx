import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Compass,
  Feather,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Map as MapIcon,
  Plus,
  RefreshCw,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/contexts/authContextValue';
import { formatRpcError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type {
  GameMode,
  JoinRoomResult,
  MapCatalogItem,
  OpenPublicRoomItem,
  RecentRoomItem,
} from '@/types/database';

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200',
  medium: 'border-amber-500/40 bg-amber-950/35 text-amber-200',
  hard: 'border-[#e03a52]/50 bg-[#c8283f]/20 text-[#ffb0bc]',
};

export function DashboardPage() {
  const { user, profile, signOut, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [maps, setMaps] = useState<MapCatalogItem[]>([]);
  const [recentRooms, setRecentRooms] = useState<RecentRoomItem[]>([]);
  const [publicRooms, setPublicRooms] = useState<OpenPublicRoomItem[]>([]);
  const [selectedMapId, setSelectedMapId] = useState<string>('lantern-village');
  const [selectedMode, setSelectedMode] = useState<GameMode>('timed');
  const [isPublicRoom, setIsPublicRoom] = useState<boolean>(false);

  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [matching, setMatching] = useState(false);
  const [joining, setJoining] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const joinInputId = useId();
  const joinErrorId = useId();

  const loadDashboardData = useCallback(async () => {
    if (!isConfigured) {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    setCatalogError(null);

    const [catalogRes, recentRes, publicRes] = await Promise.all([
      supabase.rpc('get_maps_catalog'),
      supabase.rpc('get_my_recent_rooms'),
      supabase.rpc('get_open_public_rooms'),
    ]);

    if (catalogRes.error) {
      setCatalogError(formatRpcError(catalogRes.error.message));
    } else {
      const loadedMaps = (catalogRes.data as MapCatalogItem[]) || [];
      setMaps(loadedMaps);
      if (loadedMaps.length > 0) {
        setSelectedMapId((prev) =>
          loadedMaps.some((m) => m.id === prev) ? prev : loadedMaps[0].id
        );
      }
    }

    if (!recentRes.error && recentRes.data) {
      setRecentRooms(recentRes.data as RecentRoomItem[]);
    }

    if (!publicRes.error && publicRes.data) {
      setPublicRooms(publicRes.data as OpenPublicRoomItem[]);
    }

    setLoadingData(false);
  }, [isConfigured]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleCreateRoom() {
    if (!isConfigured) {
      setCreateError('Configure Supabase environment variables first.');
      return;
    }
    setCreateError(null);
    setCreating(true);

    const { data, error } = await supabase.rpc('create_room', {
      p_map_id: selectedMapId,
      p_mode: selectedMode,
      p_is_public: isPublicRoom,
    });

    setCreating(false);

    if (error) {
      setCreateError(formatRpcError(error.message));
      return;
    }

    const result = data as JoinRoomResult;
    navigate(`/lobby/${result.code}`);
  }

  async function handleMatchStranger() {
    if (!isConfigured) return;
    setCreateError(null);
    setMatching(true);

    const { data, error } = await supabase.rpc('find_or_create_stranger_room', {
      p_map_id: selectedMapId,
      p_mode: selectedMode,
    });

    setMatching(false);

    if (error) {
      setCreateError(formatRpcError(error.message));
      return;
    }

    const result = data as JoinRoomResult;
    navigate(`/lobby/${result.code}`);
  }

  async function handleJoinPublicCode(code: string) {
    setJoinError(null);
    setJoining(true);
    const { data, error } = await supabase.rpc('join_room', { p_code: code });
    setJoining(false);
    if (error) {
      setJoinError(formatRpcError(error.message));
      void loadDashboardData();
      return;
    }
    const result = data as JoinRoomResult;
    navigate(`/lobby/${result.code}`);
  }

  async function handleJoinRoom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setJoinError(null);

    const clean = joinCode.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length !== 4) {
      setJoinError('Enter the 4-letter expedition code shared by your partner.');
      return;
    }

    setJoining(true);
    const { data, error } = await supabase.rpc('join_room', { p_code: clean });
    setJoining(false);

    if (error) {
      setJoinError(formatRpcError(error.message));
      return;
    }

    const result = data as JoinRoomResult;
    navigate(`/lobby/${result.code}`);
  }

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="candlelight-glow min-h-screen text-[#fbf6ec]">
      <header className="border-b border-[#2f2633] bg-[#141017]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c8283f]/40 bg-[#c8283f]/15 text-[#e03a52]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold tracking-wide">RED STRING</span>
          </Link>

          <nav aria-label="Account" className="flex items-center gap-3">
            <Link
              to="/profile"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3.5 py-2 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#dfd0b4]/40"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: profile?.avatar_color || '#C8283F' }}
                aria-hidden="true"
              />
              <span>{profile?.username || user?.email || 'Explorer'}</span>
              <UserIcon className="h-4 w-4 text-[#dfd0b4]/60" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#2f2633] px-3.5 py-2 text-sm font-medium text-[#dfd0b4]/85 transition-colors hover:border-[#e03a52]/50 hover:text-[#fbf6ec]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        {/* Top Action Grid: Create Room + Join Room */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Create Room */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-7 lg:col-span-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e03a52]">
                  Host an Expedition
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#fbf6ec] sm:text-3xl">
                  Open a Split-Map Room
                </h1>
              </div>
              <span className="hidden rounded-xl border border-[#2f2633] bg-[#120f14] px-3 py-1.5 text-xs text-[#dfd0b4]/75 sm:inline-block">
                2 Explorers Max
              </span>
            </div>

            {catalogError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#e03a52]/50 bg-[#c8283f]/15 px-4 py-3 text-sm text-[#ffd9de]"
              >
                {catalogError}
              </div>
            )}

            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-wider text-[#dfd0b4]/65">
                1. Choose Map
              </p>
              {loadingData && maps.length === 0 ? (
                <div className="mt-3 flex items-center gap-2 text-sm text-[#dfd0b4]/65">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Loading maps...
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {maps.map((m) => {
                    const selected = m.id === selectedMapId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMapId(m.id)}
                        aria-pressed={selected}
                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#e03a52] bg-[#c8283f]/15 shadow-lg shadow-[#c8283f]/15'
                            : 'border-[#2f2633] bg-[#120f14]/80 hover:border-[#dfd0b4]/35'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                                DIFFICULTY_STYLES[m.difficulty] || ''
                              }`}
                            >
                              {m.difficulty}
                            </span>
                            <span className="text-xs text-[#dfd0b4]/60">
                              {Math.round(m.time_limit_seconds / 60)}m
                            </span>
                          </div>
                          <p className="mt-3 font-display text-base font-semibold text-[#fbf6ec]">
                            {m.title}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-[#dfd0b4]/65">
                            {m.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-wider text-[#dfd0b4]/65">
                2. Expedition Pacing
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedMode('timed')}
                  aria-pressed={selectedMode === 'timed'}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    selectedMode === 'timed'
                      ? 'border-[#e03a52] bg-[#c8283f]/15'
                      : 'border-[#2f2633] bg-[#120f14]/80 hover:border-[#dfd0b4]/35'
                  }`}
                >
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#e03a52]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#fbf6ec]">Timed (Fading Ink)</p>
                    <p className="mt-0.5 text-xs text-[#dfd0b4]/65">
                      Ink fades as the clock runs down; shared clues restore clarity.
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMode('relaxed')}
                  aria-pressed={selectedMode === 'relaxed'}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    selectedMode === 'relaxed'
                      ? 'border-[#e03a52] bg-[#c8283f]/15'
                      : 'border-[#2f2633] bg-[#120f14]/80 hover:border-[#dfd0b4]/35'
                  }`}
                >
                  <Feather className="mt-0.5 h-4 w-4 shrink-0 text-[#dfd0b4]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#fbf6ec]">Relaxed</p>
                    <p className="mt-0.5 text-xs text-[#dfd0b4]/65">
                      No countdown pressure; focus purely on deduction and story.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-wider text-[#dfd0b4]/65">
                3. Room Visibility
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsPublicRoom(false)}
                  aria-pressed={!isPublicRoom}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    !isPublicRoom
                      ? 'border-[#e03a52] bg-[#c8283f]/15'
                      : 'border-[#2f2633] bg-[#120f14]/80 hover:border-[#dfd0b4]/35'
                  }`}
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#dfd0b4]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#fbf6ec]">Private (Code Only)</p>
                    <p className="mt-0.5 text-xs text-[#dfd0b4]/65">
                      Only someone with your 4-letter code can join.
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublicRoom(true)}
                  aria-pressed={isPublicRoom}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    isPublicRoom
                      ? 'border-[#e03a52] bg-[#c8283f]/15'
                      : 'border-[#2f2633] bg-[#120f14]/80 hover:border-[#dfd0b4]/35'
                  }`}
                >
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#e03a52]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#fbf6ec]">Public (Open to Strangers)</p>
                    <p className="mt-0.5 text-xs text-[#dfd0b4]/65">
                      Listed openly so any waiting stranger can pair with you.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {createError && (
              <p role="alert" className="mt-4 text-sm text-[#ff8b9b]">
                {createError}
              </p>
            )}

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleMatchStranger}
                disabled={matching || creating || maps.length === 0}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-5 py-3 text-sm font-semibold text-[#fbf6ec] shadow-lg shadow-[#c8283f]/25 transition-all hover:bg-[#e03a52] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {matching ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {matching ? 'Finding a stranger...' : 'Match with a Stranger'}
              </button>

              <button
                type="button"
                onClick={handleCreateRoom}
                disabled={creating || matching || maps.length === 0}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#c8283f]/50 bg-[#c8283f]/15 px-5 py-3 text-sm font-semibold text-[#fbf6ec] transition-all hover:bg-[#c8283f] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                {creating ? 'Opening room...' : 'Create Room'}
              </button>
            </div>
          </motion.div>

          {/* Join Room */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="flex flex-col justify-between rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-7 lg:col-span-5"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e03a52]">
                Join Partner
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#fbf6ec]">
                Enter 4-Letter Code
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#dfd0b4]/75">
                Receive the 4-letter expedition code or invite link from your partner to claim
                the second half of the map.
              </p>

              <form onSubmit={handleJoinRoom} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor={joinInputId} className="block text-sm font-medium text-[#f4ebd9]">
                    Room code
                  </label>
                  <input
                    id={joinInputId}
                    name="roomCode"
                    type="text"
                    maxLength={4}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    enterKeyHint="go"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''));
                      if (joinError) setJoinError(null);
                    }}
                    aria-invalid={joinError ? 'true' : 'false'}
                    aria-describedby={joinError ? joinErrorId : undefined}
                    placeholder="K L M N"
                    className="mt-1.5 min-h-[56px] w-full rounded-xl border border-[#2f2633] bg-[#120f14] px-4 py-3 text-center font-display text-2xl font-semibold tracking-[0.45em] text-[#fbf6ec] uppercase placeholder-[#dfd0b4]/25 focus:border-[#c8283f] focus:outline-none"
                  />
                  {joinError && (
                    <p id={joinErrorId} role="alert" className="mt-2 text-xs text-[#ff8b9b]">
                      {joinError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={joining}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#c8283f]/50 bg-[#c8283f]/15 px-5 py-3 text-sm font-semibold text-[#fbf6ec] transition-all hover:bg-[#c8283f] disabled:opacity-60"
                >
                  {joining ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  )}
                  {joining ? 'Joining expedition...' : 'Join Expedition'}
                </button>
              </form>
            </div>

            <div className="mt-6 rounded-xl border border-[#2f2633] bg-[#120f14]/80 p-4 text-xs leading-relaxed text-[#dfd0b4]/70">
              Rooms hold strictly 2 explorers. Refreshing the page automatically returns you to
              your assigned map half.
            </div>
          </motion.div>
        </section>

        {/* Open Public Rooms (Strangers Waiting) */}
        <section>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-[#fbf6ec]">
                <Globe className="h-5 w-5 text-[#e03a52]" aria-hidden="true" />
                Open Public Rooms
              </h2>
              <p className="mt-1 text-sm text-[#dfd0b4]/70">
                Strangers currently waiting for a partner. Click Join to pair immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={loadDashboardData}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3.5 py-2 text-xs font-medium text-[#f4ebd9] hover:border-[#dfd0b4]/40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          </div>

          {publicRooms.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#2f2633] p-6 text-center text-sm text-[#dfd0b4]/65">
              No strangers are waiting right now. Click{' '}
              <span className="font-semibold text-[#f4ebd9]">Match with a Stranger</span> above to
              open a public room.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {publicRooms.map((pub) => (
                <article
                  key={pub.room_id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[#c8283f]/40 bg-[#c8283f]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#ffb0bc]">
                        {pub.code}
                      </span>
                      <span className="text-xs capitalize text-[#dfd0b4]/70">
                        {pub.difficulty} · {pub.mode}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-semibold text-[#fbf6ec]">
                      {pub.map_title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#dfd0b4]/65">
                      Host: {pub.host_username} (1/2)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={joining}
                    onClick={() => void handleJoinPublicCode(pub.code)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#c8283f] px-4 py-2 text-xs font-semibold text-[#fbf6ec] hover:bg-[#e03a52] disabled:opacity-50"
                  >
                    Join
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Recent Expeditions */}
        <section>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#fbf6ec]">
                Recent Expeditions
              </h2>
              <p className="mt-1 text-sm text-[#dfd0b4]/70">
                Rejoin active rooms or review past journeys.
              </p>
            </div>
            <button
              type="button"
              onClick={loadDashboardData}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3.5 py-2 text-xs font-medium text-[#f4ebd9] hover:border-[#dfd0b4]/40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          </div>

          {recentRooms.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#2f2633] p-8 text-center text-sm text-[#dfd0b4]/65">
              No expeditions recorded yet. Create a room or enter a partner&apos;s code above to
              begin.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {recentRooms.map((item) => {
                const targetPath =
                  item.status === 'lobby' ? `/lobby/${item.code}` : `/game/${item.code}`;
                return (
                  <article
                    key={item.room_id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[#c8283f]/40 bg-[#c8283f]/15 px-2 py-0.5 font-mono text-xs font-semibold tracking-widest text-[#ffb0bc]">
                          {item.code}
                        </span>
                        <span className="rounded-full border border-[#2f2633] bg-[#120f14] px-2.5 py-0.5 text-[11px] capitalize text-[#dfd0b4]/85">
                          {item.status}
                        </span>
                        <span className="text-xs text-[#dfd0b4]/60">
                          {item.my_role === 'A' ? 'Navigator' : 'Codebreaker'}
                        </span>
                      </div>
                      <h3 className="mt-2.5 flex items-center gap-2 font-display text-lg font-semibold text-[#fbf6ec]">
                        <MapIcon className="h-4 w-4 text-[#e03a52]" aria-hidden="true" />
                        {item.map_title}
                      </h3>
                      <p className="mt-1 text-xs text-[#dfd0b4]/65">
                        {item.player_count}/2 explorers · Trust {item.trust_score}% ·{' '}
                        <span className="capitalize">{item.mode}</span>
                      </p>
                    </div>

                    <Link
                      to={targetPath}
                      className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#120f14] px-4 py-2 text-xs font-semibold text-[#fbf6ec] transition-colors hover:border-[#e03a52] hover:bg-[#c8283f]"
                    >
                      {item.status === 'solved' || item.status === 'failed' ? 'View' : 'Rejoin'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
