import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { isWebGLAvailable, useReducedMotion } from '@/hooks/useReducedMotion';

const LazyRedThreadCanvas = lazy(() => import('./RedThreadCanvas'));

function RedThreadFallback2D() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#141017]">
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 50%, rgba(200, 40, 63, 0.18) 0%, transparent 72%)',
        }}
      />
      <svg
        viewBox="0 0 800 600"
        fill="none"
        aria-hidden="true"
        className="h-full w-full object-cover opacity-85"
      >
        <path
          d="M-40 420 C 180 420, 250 180, 400 280 C 550 380, 640 160, 840 200"
          stroke="#C8283F"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M-40 180 C 170 150, 260 400, 400 280 C 540 160, 650 420, 840 390"
          stroke="#E03A52"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="400" cy="280" r="6" fill="#FBF6EC" />
        <circle cx="400" cy="280" r="16" stroke="#C8283F" strokeOpacity="0.5" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export function RedThreadScene() {
  const reducedMotion = useReducedMotion();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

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

  if (reducedMotion || !webglSupported) {
    return <RedThreadFallback2D />;
  }

  return (
    <div ref={containerRef} className="h-full w-full" aria-hidden="true">
      <Suspense fallback={<RedThreadFallback2D />}>
        <LazyRedThreadCanvas mouseRef={mouseRef} />
      </Suspense>
    </div>
  );
}
