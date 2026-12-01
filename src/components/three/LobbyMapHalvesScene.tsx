import { lazy, Suspense, useMemo } from 'react';
import { isWebGLAvailable, useReducedMotion } from '@/hooks/useReducedMotion';

const LazyLobbyCanvas = lazy(() => import('./LobbyMapHalvesCanvas'));

function LobbyFallback2D({ partnerPresent }: { partnerPresent: boolean }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#141017] p-6">
      <div className="relative flex items-center justify-center">
        <div
          className={`h-40 w-28 rounded-l-lg border border-[#d8be92]/40 bg-gradient-to-br from-[#efe2c7] to-[#d8be92] p-3 text-[#2a1f1d] transition-transform duration-500 ${
            partnerPresent ? '-translate-x-1' : '-translate-x-7'
          }`}
        >
          <p className="font-display text-xs font-semibold">Half I</p>
          <p className="text-[10px] opacity-70">Navigator</p>
        </div>
        <div
          className={`h-40 w-28 rounded-r-lg border border-[#d8be92]/40 bg-gradient-to-bl from-[#efe2c7] to-[#d8be92] p-3 text-right text-[#2a1f1d] transition-all duration-500 ${
            partnerPresent ? 'translate-x-1 opacity-100' : 'translate-x-7 opacity-40'
          }`}
        >
          <p className="font-display text-xs font-semibold">Half II</p>
          <p className="text-[10px] opacity-70">Codebreaker</p>
        </div>
        <div
          className={`pointer-events-none absolute h-0.5 bg-[#e03a52] transition-all duration-500 ${
            partnerPresent ? 'w-24 opacity-100' : 'w-14 opacity-25'
          }`}
        />
      </div>
    </div>
  );
}

export function LobbyMapHalvesScene({ partnerPresent }: { partnerPresent: boolean }) {
  const reducedMotion = useReducedMotion();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);

  if (reducedMotion || !webglSupported) {
    return <LobbyFallback2D partnerPresent={partnerPresent} />;
  }

  return (
    <div className="h-full w-full" aria-hidden="true">
      <Suspense fallback={<LobbyFallback2D partnerPresent={partnerPresent} />}>
        <LazyLobbyCanvas partnerPresent={partnerPresent} />
      </Suspense>
    </div>
  );
}
