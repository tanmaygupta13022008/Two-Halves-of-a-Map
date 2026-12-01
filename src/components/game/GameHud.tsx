import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Compass,
  Eye,
  HeartHandshake,
  HelpCircle,
  KeyRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameViewPayload } from '@/types/game';

interface GameHudProps {
  view: GameViewPayload;
  remainingSeconds: number | null;
  fadeProgress: number;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onRequestHint: () => Promise<void>;
  onCopySpectator: () => void;
  spectatorCopied: boolean;
}

function formatTime(secs: number): string {
  const clamped = Math.max(0, Math.floor(secs));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function GameHud({
  view,
  remainingSeconds,
  fadeProgress,
  audioEnabled,
  onToggleAudio,
  onRequestHint,
  onCopySpectator,
  spectatorCopied,
}: GameHudProps) {
  const { room, puzzle_meta, my_role } = view;
  const isNav = my_role === 'A';

  return (
    <header className="border-b border-[#2f2633] bg-[#141017]/90 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs font-medium text-[#f4ebd9] hover:border-[#dfd0b4]/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Hub
          </Link>
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#e03a52]">
              {puzzle_meta.title} · {room.code}
            </p>
            <div className="mt-0.5 flex items-center gap-2">
              {[1, 2, 3].map((ch) => (
                <span
                  key={ch}
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    ch < room.current_chapter
                      ? 'text-emerald-300'
                      : ch === room.current_chapter
                        ? 'text-[#fbf6ec]'
                        : 'text-[#dfd0b4]/35'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      ch < room.current_chapter
                        ? 'bg-emerald-400'
                        : ch === room.current_chapter
                          ? 'bg-[#e03a52]'
                          : 'bg-[#2f2633]'
                    }`}
                  />
                  Ch {ch}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Metrics & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#c8283f]/40 bg-[#c8283f]/15 px-3 py-1.5 text-xs font-semibold text-[#ffb0bc]">
            {isNav ? (
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isNav ? 'Navigator' : 'Codebreaker'}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs font-medium text-[#f4ebd9]">
            <HeartHandshake className="h-3.5 w-3.5 text-[#e03a52]" aria-hidden="true" />
            Trust {room.trust_score}%
          </span>

          <span className="rounded-xl border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs text-[#dfd0b4]/80">
            Attempts: {room.attempts}
          </span>

          {room.mode === 'timed' && remainingSeconds !== null ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold ${
                remainingSeconds < 60
                  ? 'border-[#e03a52] bg-[#c8283f]/25 text-[#ffd9de]'
                  : 'border-[#2f2633] bg-[#1b161e] text-[#fbf6ec]'
              }`}
              title={`Ink clarity: ${Math.round((1 - fadeProgress) * 100)}%`}
            >
              <Clock className="h-3.5 w-3.5 text-[#e03a52]" aria-hidden="true" />
              {formatTime(remainingSeconds)}
            </span>
          ) : (
            <span className="rounded-xl border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs text-[#dfd0b4]/75">
              Relaxed
            </span>
          )}

          {room.status === 'playing' && (
            <button
              type="button"
              onClick={() => void onRequestHint()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs font-medium text-[#f4ebd9] hover:border-[#e03a52]/50"
              title={room.mode === 'timed' ? 'Costs 30 seconds, no trust penalty' : 'Request hint'}
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#e03a52]" aria-hidden="true" />
              Hint {room.mode === 'timed' ? '(-30s)' : ''}
            </button>
          )}

          <button
            type="button"
            onClick={onCopySpectator}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs font-medium text-[#dfd0b4]/80 hover:border-[#dfd0b4]/40"
            title="Copy read-only spectator link"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {spectatorCopied ? 'Copied' : 'Spectate'}
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioEnabled ? 'Mute sound' : 'Unmute sound'}
            className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#2f2633] bg-[#1b161e] text-[#dfd0b4]/80 hover:border-[#dfd0b4]/40"
          >
            {audioEnabled ? (
              <Volume2 className="h-4 w-4 text-[#e03a52]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Ink-Fade Progress Bar in Timed Mode */}
      {room.mode === 'timed' && room.status === 'playing' && (
        <div className="mx-auto mt-2.5 max-w-7xl">
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#2f2633]">
            <div
              className="h-full bg-gradient-to-r from-[#c8283f] to-[#f4ebd9] transition-all duration-1000"
              style={{ width: `${Math.max(4, Math.round((1 - fadeProgress) * 100))}%` }}
            />
          </div>
        </div>
      )}
    </header>
  );
}
