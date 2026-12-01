import { motion } from 'framer-motion';

export function RedThreadLoader({ label = 'Unfolding parchment...' }: { label?: string }) {
  return (
    <div
      className="candlelight-glow flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <svg viewBox="0 0 220 64" className="h-14 w-56" fill="none" aria-hidden="true">
        <path
          d="M14 44 C 55 44, 70 16, 110 32 C 150 48, 165 18, 206 20"
          stroke="rgba(200, 40, 63, 0.22)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <motion.path
          d="M14 44 C 55 44, 70 16, 110 32 C 150 48, 165 18, 206 20"
          stroke="#E03A52"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx="14" cy="44" r="4" fill="#FBF6EC" />
        <circle cx="206" cy="20" r="4" fill="#E03A52" />
      </svg>
      <p className="font-display text-lg tracking-wide text-[#f4ebd9]/85">{label}</p>
    </div>
  );
}
