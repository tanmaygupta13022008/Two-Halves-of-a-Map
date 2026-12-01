import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, Download, HeartHandshake, Loader2, Sparkles } from 'lucide-react';
import { RedStringRevealScene } from '@/components/three/RedStringRevealScene';
import { soundEngine } from '@/lib/audio';
import type { GameViewPayload } from '@/types/game';

interface SuccessRevealViewProps {
  view: GameViewPayload;
  onSubmitReflection: (text: string) => Promise<void>;
}

function downloadCertificatePng(view: GameViewPayload) {
  const { result, reveal, players, puzzle_meta } = view;
  if (!result) return;

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#141017';
  ctx.fillRect(0, 0, 1200, 760);

  // Double border
  ctx.strokeStyle = '#C8283F';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 1128, 688);
  ctx.strokeStyle = 'rgba(244, 235, 217, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 52, 1096, 656);

  // Red thread flourish
  ctx.strokeStyle = '#E03A52';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(160, 190);
  ctx.bezierCurveTo(380, 130, 820, 250, 1040, 190);
  ctx.stroke();

  ctx.fillStyle = '#E03A52';
  ctx.font = '600 18px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RED STRING: TWO HALVES OF A MAP', 600, 115);

  ctx.fillStyle = '#FBF6EC';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('Certificate of Shared Discovery', 600, 170);

  ctx.fillStyle = '#F4EBD9';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText(reveal?.destinationName || puzzle_meta.title, 600, 270);

  ctx.fillStyle = '#DFD0B4';
  ctx.font = '20px Inter, sans-serif';
  const names = players.map((p) => `${p.username} (${p.role === 'A' ? 'Navigator' : 'Codebreaker'})`).join('  &  ');
  ctx.fillText(names, 600, 330);

  ctx.fillStyle = '#FBF6EC';
  ctx.font = '600 28px Georgia, serif';
  ctx.fillText(`Ending: ${result.ending_title}`, 600, 415);

  ctx.fillStyle = '#DFD0B4';
  ctx.font = '18px Inter, sans-serif';
  ctx.fillText(
    `Expedition: ${puzzle_meta.title}   |   Trust Score: ${result.trust_score}%   |   Attempts: ${result.attempts}   |   Time: ${Math.floor(result.time_taken / 60)}m ${result.time_taken % 60}s`,
    600,
    475
  );

  if (view.reflections && view.reflections.length === 2) {
    ctx.fillStyle = '#FFB0BC';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText(`"${view.reflections[0].reflection}" — ${view.reflections[0].username}`, 600, 560);
    ctx.fillText(`"${view.reflections[1].reflection}" — ${view.reflections[1].username}`, 600, 595);
  }

  ctx.fillStyle = 'rgba(223, 208, 180, 0.65)';
  ctx.font = '15px Inter, sans-serif';
  ctx.fillText('You solved the mystery because you listened to each other.', 600, 665);

  const link = document.createElement('a');
  link.download = `red-string-${view.room.code.toLowerCase()}-certificate.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function SuccessRevealView({ view, onSubmitReflection }: SuccessRevealViewProps) {
  const { result, reveal, reflections, my_reflection_submitted } = view;
  const [revealedCard, setRevealedCard] = useState(false);
  const [reflectionText, setReflectionText] = useState('');
  const [submittingReflection, setSubmittingReflection] = useState(false);

  useEffect(() => {
    soundEngine.playRevealSwell();
  }, []);

  async function handleReflectionSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = reflectionText.trim();
    if (clean.length < 2) return;
    setSubmittingReflection(true);
    await onSubmitReflection(clean);
    setSubmittingReflection(false);
  }

  return (
    <div className="space-y-8">
      {/* Signature 3D Red String Reveal Stage */}
      <section className="relative h-80 overflow-hidden rounded-2xl border border-[#2f2633] bg-[#120f14] shadow-2xl sm:h-[420px]">
        <RedStringRevealScene
          trustScore={result?.trust_score ?? 75}
          onTimelineComplete={() => setRevealedCard(true)}
        />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: revealedCard ? 1 : 0, y: revealedCard ? 0 : 12 }}
          transition={{ duration: 0.7 }}
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120f14] via-[#120f14]/85 to-transparent px-6 pb-6 pt-14 text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e03a52]">
            The Lost Connection
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#fbf6ec] sm:text-3xl">
            You found each other.
          </h2>
        </motion.div>
      </section>

      {/* Result Summary & Plot Twist */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="space-y-5 rounded-2xl border border-[#2f2633] bg-[#1b161e]/95 p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8283f]/45 bg-[#c8283f]/15 px-3 py-1 text-xs font-semibold text-[#ffb0bc]">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              {result?.ending_title || 'Expedition Complete'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#dfd0b4]/75">
              <HeartHandshake className="h-4 w-4 text-[#e03a52]" aria-hidden="true" />
              Teamwork Trust: {result?.trust_score ?? view.room.trust_score}%
            </span>
          </div>

          <div>
            <h3 className="font-display text-2xl font-semibold text-[#fbf6ec]">
              {reveal?.destinationName}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#dfd0b4]/80">
              {reveal?.destinationLore}
            </p>
          </div>

          <p className="rounded-xl border border-[#2f2633] bg-[#120f14]/80 p-4 text-sm leading-relaxed text-[#f4ebd9]">
            {result?.ending_summary}
          </p>

          {/* Plot Twist */}
          {reveal?.riddle && (
            <div className="rounded-xl border border-[#c8283f]/35 bg-[#c8283f]/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#e03a52]">
                Final Riddle
              </p>
              <p className="mt-1 font-display text-base italic text-[#fbf6ec]">
                {reveal.riddle.prompt}
              </p>
              <p className="mt-2 text-xs text-[#dfd0b4]/85">{reveal.riddle.revelation}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 pt-1 text-center">
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-3">
              <p className="text-[11px] text-[#dfd0b4]/60">Chapters</p>
              <p className="mt-1 font-display text-lg font-semibold">3 / 3</p>
            </div>
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-3">
              <p className="text-[11px] text-[#dfd0b4]/60">Wrong Tries</p>
              <p className="mt-1 font-display text-lg font-semibold">{result?.attempts ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[#2f2633] bg-[#120f14] p-3">
              <p className="text-[11px] text-[#dfd0b4]/60">Time</p>
              <p className="mt-1 font-display text-lg font-semibold">
                {result ? `${Math.floor(result.time_taken / 60)}m ${result.time_taken % 60}s` : '--'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => downloadCertificatePng(view)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#c8283f]/50 bg-[#c8283f]/15 px-4 py-2.5 text-xs font-semibold text-[#fbf6ec] hover:bg-[#c8283f]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Certificate (PNG)
            </button>
            <Link
              to="/dashboard"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#c8283f] px-5 py-2.5 text-xs font-semibold text-[#fbf6ec] hover:bg-[#e03a52]"
            >
              Play another map
            </Link>
          </div>
        </div>

        {/* Emotional Twist: Shareable Memory Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#2f2633] bg-[#1b161e]/95 p-7 lg:col-span-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#e03a52]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Memory Card
            </p>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#fbf6ec]">
              What was the most important clue your partner gave you?
            </h3>

            {reflections && reflections.length === 2 ? (
              <div className="mt-5 space-y-4">
                {reflections.map((ref) => (
                  <blockquote
                    key={ref.role}
                    className="rounded-xl border border-[#2f2633] bg-[#120f14] p-4"
                  >
                    <p className="text-sm italic text-[#fbf6ec]">&ldquo;{ref.reflection}&rdquo;</p>
                    <footer className="mt-2 text-xs text-[#e03a52]">
                      — {ref.username} ({ref.role === 'A' ? 'Navigator' : 'Codebreaker'})
                    </footer>
                  </blockquote>
                ))}
                <p className="pt-2 text-center font-display text-sm italic text-[#f4ebd9]">
                  You solved the mystery because you listened to each other.
                </p>
              </div>
            ) : my_reflection_submitted ? (
              <p className="mt-5 rounded-xl border border-[#2f2633] bg-[#120f14] p-4 text-sm text-[#dfd0b4]/80">
                Your memory is sealed. Waiting for your partner to write theirs so both appear
                together.
              </p>
            ) : (
              <form onSubmit={handleReflectionSubmit} className="mt-5 space-y-3">
                <textarea
                  rows={4}
                  maxLength={400}
                  required
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  placeholder="Write a brief note about the moment their clue clicked..."
                  className="w-full rounded-xl border border-[#2f2633] bg-[#120f14] p-3.5 text-sm text-[#fbf6ec] placeholder-[#dfd0b4]/35 focus:border-[#c8283f] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingReflection || reflectionText.trim().length < 2}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-4 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52] disabled:opacity-50"
                >
                  {submittingReflection && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  Seal Memory
                </button>
              </form>
            )}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
