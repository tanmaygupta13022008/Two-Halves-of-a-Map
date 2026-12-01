import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { isWebGLAvailable, useReducedMotion } from '@/hooks/useReducedMotion';

const LazyHeroMapCanvas = lazy(() => import('./HeroMapCanvas'));

function HeroMapFallback2D({ joined }: { joined: boolean }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#141017] p-6">
      <div className="relative flex items-center justify-center">
        <div
          className={`h-52 w-36 rounded-l-lg border border-[#d8be92]/40 bg-gradient-to-br from-[#efe2c7] to-[#d8be92] p-3 text-[#2a1f1d] shadow-xl transition-transform duration-500 ${
            joined ? 'translate-x-0.5 rotate-0' : '-translate-x-5 -rotate-3'
          }`}
        >
          <p className="font-display text-xs font-semibold">Half I</p>
          <p className="mt-1 text-[10px] opacity-75">Navigator</p>
        </div>
        <div
          className={`h-52 w-36 rounded-r-lg border border-[#d8be92]/40 bg-gradient-to-bl from-[#efe2c7] to-[#d8be92] p-3 text-right text-[#2a1f1d] shadow-xl transition-transform duration-500 ${
            joined ? '-translate-x-0.5 rotate-0' : 'translate-x-5 rotate-3'
          }`}
        >
          <p className="font-display text-xs font-semibold">Half II</p>
          <p className="mt-1 text-[10px] opacity-75">Codebreaker</p>
        </div>
        <div
          className={`pointer-events-none absolute h-0.5 bg-[#e03a52] shadow-[0_0_12px_#e03a52] transition-all duration-500 ${
            joined ? 'w-32 opacity-100' : 'w-20 opacity-45'
          }`}
        />
      </div>
    </div>
  );
}

export function HeroMapScene({
  joined,
  onHoverChange,
}: {
  joined: boolean;
  onHoverChange?: (hovering: boolean) => void;
}) {
  const reducedMotion = useReducedMotion();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const isJoined = joined || hovered;

  useEffect(() => {
    if (reducedMotion || !webglSupported) return;
    const handleMove = (event: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      mouseRef.current = { x: nx, y: ny };
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [reducedMotion, webglSupported]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        setHovered(true);
        onHoverChange?.(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
        onHoverChange?.(false);
      }}
      className="h-full w-full cursor-pointer"
      aria-hidden="true"
    >
      {reducedMotion || !webglSupported ? (
        <HeroMapFallback2D joined={isJoined} />
      ) : (
        <Suspense fallback={<HeroMapFallback2D joined={isJoined} />}>
          <LazyHeroMapCanvas joined={isJoined} mouseRef={mouseRef} />
        </Suspense>
      )}
    </div>
  );
}
