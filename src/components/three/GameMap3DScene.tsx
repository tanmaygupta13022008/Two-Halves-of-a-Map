import { lazy, Suspense, useMemo } from 'react';
import { isWebGLAvailable, useReducedMotion } from '@/hooks/useReducedMotion';

const LazyGameMap3D = lazy(() => import('./GameMap3DCanvas'));

export function GameMap3DScene({
  chapter,
  glitchActive,
}: {
  chapter: number;
  glitchActive: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);

  if (reducedMotion || !webglSupported) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl opacity-75" aria-hidden="true">
      <Suspense fallback={null}>
        <LazyGameMap3D chapter={chapter} glitchActive={glitchActive} />
      </Suspense>
    </div>
  );
}
