import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Compass } from 'lucide-react';
import { RedThreadScene } from '@/components/three/RedThreadScene';
import { useAuth } from '@/contexts/authContextValue';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="candlelight-glow grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left column: Form panel */}
      <main className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <header className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-[#fbf6ec] transition-opacity hover:opacity-85"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c8283f]/40 bg-[#c8283f]/15 text-[#e03a52]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold tracking-wide">RED STRING</span>
          </Link>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-[#dfd0b4]/60">
            Two Halves of a Map
          </span>
        </header>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="mx-auto my-10 w-full max-w-md"
        >
          {!isConfigured && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/35 p-4 text-sm text-amber-100"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">Supabase not configured</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
                  Copy <code className="rounded bg-black/30 px-1 py-0.5">.env.example</code> to{' '}
                  <code className="rounded bg-black/30 px-1 py-0.5">.env</code> and set{' '}
                  <code className="rounded bg-black/30 px-1 py-0.5">VITE_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-black/30 px-1 py-0.5">VITE_SUPABASE_ANON_KEY</code>.
                </p>
              </div>
            </div>
          )}

          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#fbf6ec] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#dfd0b4]/75">{subtitle}</p>

          <div className="red-thread-divider my-6" aria-hidden="true" />

          {children}
        </motion.section>

        <footer className="text-xs text-[#dfd0b4]/50">
          Two halves. One mystery. Zero chances alone.
        </footer>
      </main>

      {/* Right column: Animated 3D red-thread scene */}
      <aside
        aria-label="Atmospheric red thread scene"
        className="relative hidden overflow-hidden border-l border-[#2f2633] bg-[#141017] lg:block"
      >
        <div className="absolute inset-0">
          <RedThreadScene />
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(18,15,20,0.45) 0%, rgba(18,15,20,0.1) 45%, rgba(18,15,20,0.88) 100%)',
          }}
        />
        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-end p-12">
          <blockquote className="max-w-md border-l-2 border-[#c8283f] pl-5">
            <p className="font-display text-2xl italic leading-snug text-[#fbf6ec]">
              &ldquo;Some strangers were always meant to meet.&rdquo;
            </p>
            <footer className="mt-3 text-sm text-[#dfd0b4]/75">
              One explorer holds the terrain. The other holds the names. Neither reaches the
              lantern without listening.
            </footer>
          </blockquote>
        </div>
      </aside>
    </div>
  );
}
