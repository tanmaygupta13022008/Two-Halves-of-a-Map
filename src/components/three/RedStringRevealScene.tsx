import { lazy, Suspense, useEffect, useMemo } from 'react';
import { isWebGLAvailable, useReducedMotion } from '@/hooks/useReducedMotion';

const LazyRevealCanvas = lazy(() => import('./RedStringRevealCanvas'));

function RevealFallback2D({ onTimelineComplete }: { onTimelineComplete?: () => void }) {
  useEffect(() => {
    const id = setTimeout(() => onTimelineComplete?.(), 900);
    return () => clearTimeout(id);
  }, [onTimelineComplete]);

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#141017] p-6">
      <div className="relative flex items-center justify-center">
        <div className="h-44 w-32 rounded-l-lg border border-[#d8be92]/40 bg-[#efe2c7] p-3 text-[#2a1f1d]">
          <p className="font-display text-xs font-semibold">Half I</p>
        </div>
        <div className="h-44 w-32 rounded-r-lg border border-[#d8be92]/40 bg-[#efe2c7] p-3 text-right text-[#2a1f1d]">
          <p className="font-display text-xs font-semibold">Half II</p>
        </div>
        <div className="absolute h-1 w-40 rounded-full bg-[#e03a52] shadow-[0_0_16px_#e03a52]" />
      </div>
    </div>
  );
}

export function RedStringRevealScene({
  trustScore,
  onTimelineComplete,
}: {
  trustScore: number;
  onTimelineComplete?: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);

  if (reducedMotion || !webglSupported) {
    return <RevealFallback2D onTimelineComplete={onTimelineComplete} />;
  }

  return (
    <div className="h-full w-full" aria-hidden="true">
      <Suspense fallback={<RevealFallback2D onTimelineComplete={onTimelineComplete} />}>
        <LazyRevealCanvas trustScore={trustScore} onTimelineComplete={onTimelineComplete} />
      </Suspense>
    </div>
  );
}
