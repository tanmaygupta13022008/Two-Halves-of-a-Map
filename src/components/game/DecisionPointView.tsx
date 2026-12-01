import { useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Loader2, Shield } from 'lucide-react';
import type { DecisionPrompt } from '@/types/game';

interface DecisionPointViewProps {
  prompt: DecisionPrompt;
  myDecision: string | null;
  onSubmitDecision: (choice: string) => Promise<void>;
}

export function DecisionPointView({
  prompt,
  myDecision,
  onSubmitDecision,
}: DecisionPointViewProps) {
  const [submitting, setSubmitting] = useState(false);

  async function choose(optionId: string) {
    setSubmitting(true);
    await onSubmitDecision(optionId);
    setSubmitting(false);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-2xl rounded-2xl border border-[#2f2633] bg-[#1b161e]/95 p-8 shadow-2xl"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e03a52]">
        Final Decision Point
      </p>
      <h2 className="mt-2 font-display text-3xl font-semibold text-[#fbf6ec]">
        {prompt.question}
      </h2>
      <p className="mt-2 text-sm text-[#dfd0b4]/75">
        Each explorer chooses privately. Your combined choices determine the ending of your
        expedition.
      </p>

      <div className="red-thread-divider my-6" aria-hidden="true" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { opt: prompt.optionA, icon: Compass },
          { opt: prompt.optionB, icon: Shield },
        ].map(({ opt, icon: Icon }) => {
          const selected = myDecision === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={submitting}
              onClick={() => void choose(opt.id)}
              aria-pressed={selected}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                selected
                  ? 'border-[#e03a52] bg-[#c8283f]/20 shadow-lg shadow-[#c8283f]/20'
                  : 'border-[#2f2633] bg-[#120f14]/85 hover:border-[#dfd0b4]/45'
              }`}
            >
              <div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#c8283f]/40 bg-[#c8283f]/15 text-[#e03a52]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#fbf6ec]">
                  {opt.label}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#dfd0b4]/75">
                  {opt.description}
                </p>
              </div>
              <span className="mt-4 text-xs font-semibold text-[#e03a52]">
                {selected ? 'Choice Locked' : 'Choose this path'}
              </span>
            </button>
          );
        })}
      </div>

      {submitting && (
        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#dfd0b4]/75">
          <Loader2 className="h-4 w-4 animate-spin text-[#e03a52]" aria-hidden="true" />
          Recording private choice...
        </div>
      )}

      {myDecision && !submitting && (
        <p className="mt-5 text-center text-xs text-[#dfd0b4]/75">
          Your choice is sealed. Waiting for your partner to decide...
        </p>
      )}
    </motion.section>
  );
}
