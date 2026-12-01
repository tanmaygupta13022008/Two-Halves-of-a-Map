import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Loader2, Map as MapIcon, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/authContextValue';
import { supabase } from '@/lib/supabase';
import type { RecentRoomItem } from '@/types/database';

const ENDING_LABELS: Record<string, string> = {
  treasure: 'The Shared Horizon (Treasure)',
  explorer: 'Boundless Explorers (Explorer)',
  secret: 'The Hidden Chronicle (Secret)',
  perfect_team: 'Unbroken Thread (Perfect Team)',
  crossed_paths: 'Crossed Paths',
};

const ACHIEVEMENT_LABELS: Record<string, string> = {
  no_hints: 'Unassisted Cartographers (Zero Hints)',
  flawless_deduction: 'First-Try Alignment (Zero Wrong Attempts)',
  high_trust: 'Red Thread Resonance (90%+ Trust)',
};

export function ProfilePage() {
  const { profile, user, refreshProfile } = useAuth();
  const [username, setUsername] = useState(profile?.username || '');
  const [recentGames, setRecentGames] = useState<RecentRoomItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const usernameId = useId();

  useEffect(() => {
    let active = true;
    supabase.rpc('get_my_recent_rooms').then(({ data }) => {
      if (active && data) {
        setRecentGames(data as RecentRoomItem[]);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    const clean = username.trim();
    if (!/^[\p{L}\p{N}_-]{2,20}$/u.test(clean)) {
      setErrorMessage('Explorer name must be 2 to 20 characters (letters, numbers, _ or -).');
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    const { error } = await supabase
      .from('profiles')
      .update({ username: clean })
      .eq('id', user.id);

    setSaving(false);

    if (error) {
      setErrorMessage(
        error.code === '23505'
          ? 'That explorer name is already taken. Try another.'
          : error.message
      );
      return;
    }

    await refreshProfile();
    setStatusMessage('Explorer name updated.');
  }

  const endings = profile?.unlocked_endings || [];
  const achievements = profile?.achievements || [];

  return (
    <div className="candlelight-glow min-h-screen px-6 py-10 text-[#fbf6ec]">
      <main className="mx-auto max-w-3xl space-y-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#dfd0b4]/80 hover:text-[#fbf6ec]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-8">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-2xl font-bold text-[#fbf6ec]"
              style={{ backgroundColor: profile?.avatar_color || '#C8283F' }}
              aria-hidden="true"
            >
              {(profile?.username || 'E').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#fbf6ec]">
                {profile?.username || 'Explorer'}
              </h1>
              <p className="text-sm text-[#dfd0b4]/70">{user?.email}</p>
            </div>
          </div>

          <div className="red-thread-divider my-6" aria-hidden="true" />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-4">
              <p className="text-xs text-[#dfd0b4]/60">Expeditions</p>
              <p className="mt-1 font-display text-2xl font-semibold">
                {profile?.games_played ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-4">
              <p className="text-xs text-[#dfd0b4]/60">Reunited</p>
              <p className="mt-1 font-display text-2xl font-semibold">
                {profile?.games_won ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-4">
              <p className="text-xs text-[#dfd0b4]/60">Endings</p>
              <p className="mt-1 font-display text-2xl font-semibold">{endings.length} / 5</p>
            </div>
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-4">
              <p className="text-xs text-[#dfd0b4]/60">Achievements</p>
              <p className="mt-1 font-display text-2xl font-semibold">{achievements.length}</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-8 space-y-4">
            <div>
              <label htmlFor={usernameId} className="block text-sm font-medium text-[#f4ebd9]">
                Update explorer name
              </label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
                <input
                  id={usernameId}
                  type="text"
                  autoComplete="nickname"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="min-h-[48px] flex-1 rounded-xl border border-[#2f2633] bg-[#120f14] px-4 py-3 text-[#fbf6ec] focus:border-[#c8283f] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-6 py-3 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Save name
                </button>
              </div>
            </div>

            {errorMessage && (
              <p role="alert" className="text-sm text-[#ff8b9b]">
                {errorMessage}
              </p>
            )}
            {statusMessage && (
              <p role="status" className="inline-flex items-center gap-1.5 text-sm text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {statusMessage}
              </p>
            )}
          </form>
        </section>

        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <Award className="h-5 w-5 text-[#e03a52]" aria-hidden="true" />
              Unlocked Endings
            </h2>
            {endings.length === 0 ? (
              <p className="mt-3 text-xs text-[#dfd0b4]/65">
                Complete expeditions to unlock all 5 endings.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {endings.map((e) => (
                  <li
                    key={e}
                    className="rounded-xl border border-[#c8283f]/35 bg-[#c8283f]/15 px-3.5 py-2 text-xs font-medium text-[#ffb0bc]"
                  >
                    {ENDING_LABELS[e] || e}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <Shield className="h-5 w-5 text-[#e03a52]" aria-hidden="true" />
              Achievements
            </h2>
            {achievements.length === 0 ? (
              <p className="mt-3 text-xs text-[#dfd0b4]/65">
                Solve without hints, without wrong guesses, or with high trust to earn seals.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {achievements.map((a) => (
                  <li
                    key={a}
                    className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2 text-xs font-medium text-emerald-200"
                  >
                    {ACHIEVEMENT_LABELS[a] || a}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
            <MapIcon className="h-5 w-5 text-[#e03a52]" aria-hidden="true" />
            Recent Expeditions
          </h2>
          {recentGames.length === 0 ? (
            <p className="mt-3 text-xs text-[#dfd0b4]/65">
              No expeditions recorded yet. Start one from your Dashboard.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {recentGames.map((item) => (
                <div
                  key={item.room_id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#2f2633] bg-[#120f14] px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#fbf6ec]">
                      {item.map_title}{' '}
                      <span className="ml-1 font-mono text-[#e03a52]">({item.code})</span>
                    </p>
                    <p className="mt-0.5 capitalize text-[#dfd0b4]/65">
                      {item.status} · {item.my_role === 'A' ? 'Navigator' : 'Codebreaker'} · Trust{' '}
                      {item.trust_score}%
                    </p>
                  </div>
                  <Link
                    to={item.status === 'lobby' ? `/lobby/${item.code}` : `/game/${item.code}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 font-semibold text-[#fbf6ec] hover:border-[#e03a52]"
                  >
                    Open
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
