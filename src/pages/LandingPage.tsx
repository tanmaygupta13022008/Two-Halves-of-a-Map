import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, KeyRound, MapPin, ShieldCheck } from 'lucide-react';
import { HeroMapScene } from '@/components/three/HeroMapScene';
import { useAuth } from '@/contexts/authContextValue';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Split the Map',
    description:
      'One explorer becomes The Navigator with unnamed landmark positions. The other becomes The Codebreaker with names, spatial clues, and symbol keys.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Listen & Deduce',
    description:
      'Every expedition hides a false clue that matches half the evidence. Only by talking and spending scarce Whisper Tokens can you eliminate the decoy.',
    icon: KeyRound,
  },
  {
    step: '03',
    title: 'Draw the Red Thread',
    description:
      'Solve all three chapters, place both pins on the meeting point, and watch the torn parchment halves snap together as the red string illuminates.',
    icon: MapPin,
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [scrollJoined, setScrollJoined] = useState(false);
  const [hoverJoined, setHoverJoined] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrollJoined(window.scrollY > 90);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isJoined = scrollJoined || hoverJoined;

  return (
    <div className="candlelight-glow min-h-screen text-[#fbf6ec]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c8283f]/40 bg-[#c8283f]/15 text-[#e03a52]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-semibold tracking-wide">RED STRING</span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#c8283f] px-4 py-2 text-sm font-semibold text-[#fbf6ec] transition-colors hover:bg-[#e03a52]"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[#2f2633] px-4 py-2 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#dfd0b4]/40 hover:bg-white/5"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-[42px] items-center rounded-xl bg-[#c8283f] px-4 py-2 text-sm font-semibold text-[#fbf6ec] transition-colors hover:bg-[#e03a52]"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 pb-20 pt-8 lg:grid-cols-12 lg:py-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e03a52]">
              Two Halves of a Map
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-[#fbf6ec] sm:text-5xl lg:text-6xl">
              Some strangers were always meant to meet.
            </h1>
            <p className="mt-4 text-lg font-medium text-[#f4ebd9]/90">
              Two halves. One mystery. Zero chances alone.
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#dfd0b4]/75 sm:text-base">
              A hundred years ago, an explorer split his map between two strangers, believing no one
              should find the treasure alone. Share what only you can see, survive the fading ink,
              and unite both halves along a single glowing red thread.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/dashboard' : '/signup'}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#c8283f] px-6 py-3 text-sm font-semibold text-[#fbf6ec] shadow-lg shadow-[#c8283f]/25 transition-all hover:bg-[#e03a52]"
              >
                {user ? 'Enter Expedition Hub' : 'Begin an Expedition'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex min-h-[48px] items-center rounded-xl border border-[#2f2633] bg-[#1b161e] px-6 py-3 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#dfd0b4]/40"
                >
                  Sign in to rejoin
                </Link>
              )}
            </div>
          </motion.div>

          <div className="relative h-80 overflow-hidden rounded-2xl border border-[#2f2633] bg-[#141017] shadow-2xl lg:col-span-6 lg:h-[440px]">
            <HeroMapScene joined={isJoined} onHoverChange={setHoverJoined} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-white/10 bg-[#120f14]/85 px-5 py-3 backdrop-blur-sm">
              <span className="text-xs font-medium text-[#f4ebd9]/85">
                {isJoined
                  ? 'The two halves align along the red thread'
                  : 'Hover or scroll to join both halves'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#e03a52]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Server-Enforced Fog
              </span>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6">
          <div className="red-thread-divider" aria-hidden="true" />
        </div>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e03a52]">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#fbf6ec]">
              Three chapters stand between two strangers
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/85 p-6 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c8283f]/35 bg-[#c8283f]/15 text-[#e03a52]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-xl font-semibold text-[#dfd0b4]/45">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-[#fbf6ec]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#dfd0b4]/75">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
