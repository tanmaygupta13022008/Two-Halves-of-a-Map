import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Compass, Eye, HeartHandshake } from 'lucide-react';
import { formatRpcError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { RedThreadLoader } from '@/components/common/RedThreadLoader';

interface SpectatorPayload {
  room: {
    code: string;
    mode: string;
    status: string;
    current_chapter: number;
    trust_score: number;
    attempts: number;
  };
  map_title: string;
  players: Array<{ role: string; username: string; avatar_color: string }>;
  feed: Array<{ id: string; type: string; content: string; created_at: string }>;
  result: { ending_title: string; ending_summary: string } | null;
}

export function SpectatorPage() {
  const { token = '' } = useParams();
  const [data, setData] = useState<SpectatorPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSpectator = useCallback(async () => {
    if (!token) return;
    const { data: res, error: err } = await supabase.rpc('get_spectator_view', {
      p_spectator_token: token,
    });
    if (err) {
      setError(formatRpcError(err.message));
    } else {
      setData(res as SpectatorPayload);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    void fetchSpectator();
    const id = setInterval(() => {
      void fetchSpectator();
    }, 4000);
    return () => clearInterval(id);
  }, [fetchSpectator]);

  if (loading) {
    return <RedThreadLoader label="Tuning into expedition..." />;
  }

  if (error || !data) {
    return (
      <div className="candlelight-glow flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md rounded-2xl border border-[#2f2633] bg-[#1b161e] p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#fbf6ec]">
            Spectator Link Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#dfd0b4]/75">{error || 'Invalid spectator token.'}</p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-[42px] items-center rounded-xl bg-[#c8283f] px-5 py-2 text-sm font-semibold text-[#fbf6ec]"
          >
            Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="candlelight-glow min-h-screen px-6 py-8 text-[#fbf6ec]">
      <main className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#e03a52]">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Read-Only Spectator View
            </span>
            <h1 className="mt-1 font-display text-2xl font-semibold">
              {data.map_title} · Room {data.room.code}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="rounded-xl border border-[#2f2633] bg-[#120f14] px-3 py-1.5 capitalize">
              Status: {data.room.status} (Ch. {data.room.current_chapter}/3)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#c8283f]/40 bg-[#c8283f]/15 px-3 py-1.5 text-[#ffb0bc]">
              <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
              Trust {data.room.trust_score}%
            </span>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {data.players.map((p) => (
            <div
              key={p.role}
              className="flex items-center gap-3 rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-4"
            >
              <Compass className="h-5 w-5 text-[#e03a52]" aria-hidden="true" />
              <div>
                <p className="font-medium text-[#fbf6ec]">{p.username}</p>
                <p className="text-xs text-[#dfd0b4]/65">
                  Role {p.role}: {p.role === 'A' ? 'The Navigator' : 'The Codebreaker'}
                </p>
              </div>
            </div>
          ))}
        </section>

        {data.result && (
          <section className="rounded-2xl border border-[#c8283f]/45 bg-[#c8283f]/15 p-6">
            <h2 className="font-display text-xl font-semibold">{data.result.ending_title}</h2>
            <p className="mt-2 text-sm text-[#f4ebd9]">{data.result.ending_summary}</p>
          </section>
        )}

        <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-6">
          <h2 className="font-display text-lg font-semibold">Shared Expedition Feed</h2>
          <p className="mt-1 text-xs text-[#dfd0b4]/60">
            Private clues and unrevealed pins are hidden from spectators.
          </p>
          <div className="mt-4 space-y-2.5">
            {data.feed.length === 0 ? (
              <p className="text-xs text-[#dfd0b4]/55">No shared events yet.</p>
            ) : (
              data.feed.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#2f2633] bg-[#120f14] px-3.5 py-2.5 text-xs text-[#f4ebd9]"
                >
                  <span className="mr-2 font-semibold uppercase text-[#e03a52]">{item.type}:</span>
                  {item.content}
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
