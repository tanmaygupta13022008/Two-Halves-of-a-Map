import { useRef, useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Compass, Crosshair, Loader2, Lock, Sparkles } from 'lucide-react';
import { MapArtwork } from './MapArtwork';
import { CipherSymbolIcon, LandmarkIcon } from './SymbolGlyph';
import { GameMap3DScene } from '@/components/three/GameMap3DScene';
import { soundEngine } from '@/lib/audio';
import type { GameViewPayload, RoleAData, RoleBData } from '@/types/game';

interface SplitMapBoardProps {
  view: GameViewPayload;
  fadeProgress: number;
  glitchActive: boolean;
  onUpdateCh1Draft: (draft: Record<string, string>) => Promise<void>;
  onToggleCh1Agree: (agree: boolean) => Promise<void>;
  onSubmitCh2: (destinationId: string) => Promise<void>;
  onSubmitPin: (x: number, y: number) => Promise<void>;
}

const KNOWN_CHAPTER1_NAMES: Record<string, string[]> = {
  'lantern-village': [
    'Stone Arch Bridge',
    'Crimson Lantern Post',
    'Mossy Wishing Well',
    'Hilltop Fox Shrine',
    'Riverside Teahouse',
    'Old Watch Lantern',
  ],
  'drowned-temple': [
    'Sunken Gate',
    'Tidal Obelisk',
    'Coral Altar',
    'Whispering Pool',
    'Broken Aqueduct',
    'Flooded Vault',
    'Barnacle Obelisk',
  ],
  'mountain-pass': [
    'Avalanche Cairn',
    'Frozen Watchtower',
    'Windmill Ridge',
    "Eagle's Eyrie",
    'Rope Suspension Span',
    "Hermit's Bell",
    'Glacier Cavern',
    'Shattered Cairn',
  ],
};

export function SplitMapBoard({
  view,
  fadeProgress,
  glitchActive,
  onUpdateCh1Draft,
  onToggleCh1Agree,
  onSubmitCh2,
  onSubmitPin,
}: SplitMapBoardProps) {
  const { room, puzzle_meta, my_role, my_data, my_pin } = view;
  const isNav = my_role === 'A';
  const roleA = isNav ? (my_data as RoleAData) : null;
  const roleB = !isNav ? (my_data as RoleBData) : null;

  const mapBoxRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 2, ry: 0 });
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);
  const [selectedNameChip, setSelectedNameChip] = useState<string | null>(null);
  const [selectedCh2Target, setSelectedCh2Target] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const ch1Names = roleB?.landmarkNames || KNOWN_CHAPTER1_NAMES[puzzle_meta.id] || [];
  const ch1SlotIds = roleA
    ? roleA.landmarks.map((l) => l.id)
    : ch1Names.map((_, idx) => `${puzzle_meta.id === 'lantern-village' ? 'L' : puzzle_meta.id === 'drowned-temple' ? 'T' : 'M'}${idx + 1}`);

  const myAgreed = isNav ? room.ch1_agree_a : room.ch1_agree_b;
  const partnerAgreed = isNav ? room.ch1_agree_b : room.ch1_agree_a;

  function handleParallaxMove(e: MouseEvent<HTMLDivElement>) {
    const rect = mapBoxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({ rx: 2 - ny * 2.5, ry: nx * 2.5 });
    const cx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const cy = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setHoverCoords({ x: Math.round(cx), y: Math.round(cy) });
  }

  async function handleAssignSlot(slotId: string, nameToAssign: string | null) {
    soundEngine.playPaperRustle();
    const nextDraft = { ...room.ch1_draft };
    if (nameToAssign) {
      // Remove duplicate if already placed elsewhere
      Object.keys(nextDraft).forEach((k) => {
        if (nextDraft[k] === nameToAssign) delete nextDraft[k];
      });
      nextDraft[slotId] = nameToAssign;
    } else {
      delete nextDraft[slotId];
    }
    setSelectedNameChip(null);
    await onUpdateCh1Draft(nextDraft);
  }

  async function handleMapClick(e: MouseEvent<HTMLDivElement>) {
    if (room.current_chapter !== 3) return;
    const rect = mapBoxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    soundEngine.playPaperRustle();
    setSubmitting(true);
    await onSubmitPin(Number(x.toFixed(1)), Number(y.toFixed(1)));
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Perspective Parchment Map Container with 3D Astrolabe & Red Thread Backdrop */}
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#2f2633] bg-[#141017] p-4 shadow-2xl transition-transform ${
          glitchActive ? 'animate-pulse border-[#e03a52] ring-2 ring-[#e03a52]/60' : ''
        }`}
        style={{ perspective: '1100px' }}
      >
        <GameMap3DScene chapter={room.current_chapter} glitchActive={glitchActive} />
        <div
          ref={mapBoxRef}
          onMouseMove={handleParallaxMove}
          onMouseLeave={() => {
            setTilt({ rx: 2, ry: 0 });
            setHoverCoords(null);
          }}
          onClick={handleMapClick}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: 'transform 180ms ease-out',
          }}
          className={`relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#7c6142]/40 shadow-inner ${
            room.current_chapter === 3 ? 'cursor-crosshair' : ''
          }`}
        >
          <MapArtwork
            theme={puzzle_meta.theme}
            palette={puzzle_meta.palette}
            role={my_role}
            fadeProgress={fadeProgress}
            hiddenPaths={roleB?.hiddenPaths}
          />

          {/* Drifting fog layer */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isNav
                ? 'linear-gradient(90deg, transparent 48%, rgba(18,15,20,0.42) 100%)'
                : 'linear-gradient(270deg, transparent 48%, rgba(18,15,20,0.42) 100%)',
            }}
          />

          {/* Floating Compass Rose (spins on map glitch) */}
          <div
            className={`pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-lg border border-[#2a1f1d]/25 bg-[#fbf6ec]/85 px-2.5 py-1 text-[11px] font-semibold text-[#2a1f1d] shadow-sm backdrop-blur-sm ${
              glitchActive ? 'animate-spin' : ''
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-[#c8283f]" aria-hidden="true" />
            <span>N ↑</span>
          </div>

          {/* Live Coordinate Readout */}
          {hoverCoords && (
            <div className="pointer-events-none absolute right-3 top-3 rounded-lg border border-[#2a1f1d]/25 bg-[#141017]/85 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#fbf6ec] shadow-sm backdrop-blur-sm">
              X: {hoverCoords.x}, Y: {hoverCoords.y}
            </div>
          )}

          {/* Role A: Unnamed Landmark Markers */}
          {roleA?.landmarks.map((lm) => {
            const assignedName = room.ch1_draft[lm.id];
            const isCh2Selected = selectedCh2Target === lm.id;
            return (
              <button
                key={lm.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (room.current_chapter === 1 && selectedNameChip) {
                    void handleAssignSlot(lm.id, selectedNameChip);
                  } else if (room.current_chapter === 1 && assignedName) {
                    void handleAssignSlot(lm.id, null);
                  } else if (room.current_chapter === 2) {
                    soundEngine.playPaperRustle();
                    setSelectedCh2Target(lm.id);
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.getData('text/plain');
                  if (dropped && room.current_chapter === 1) {
                    void handleAssignSlot(lm.id, dropped);
                  }
                }}
                style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full border p-2 shadow-md transition-transform hover:scale-110 ${
                  isCh2Selected
                    ? 'border-[#fbf6ec] bg-[#c8283f] text-[#fbf6ec] ring-4 ring-[#c8283f]/35'
                    : assignedName
                      ? 'border-emerald-700 bg-emerald-100 text-emerald-950'
                      : 'border-[#c8283f] bg-[#fbf6ec] text-[#2a1f1d]'
                }`}
                title={`${lm.id} (${lm.x}, ${lm.y})`}
              >
                <LandmarkIcon icon={lm.icon} className="h-4 w-4" />
                <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-[#141017]/90 px-1.5 py-0.5 text-[10px] font-medium text-[#fbf6ec] shadow">
                  {assignedName ? `${lm.id}: ${assignedName}` : `${lm.id} (${lm.x},${lm.y})`}
                </span>
              </button>
            );
          })}

          {/* Chapter 3: Caller's Private Pin with Pulsing Radar Ring */}
          {room.current_chapter === 3 && my_pin && (
            <div
              style={{ left: `${my_pin.x}%`, top: `${my_pin.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span className="absolute inset-0 -m-2 animate-ping rounded-full bg-[#e03a52]/40" />
              <span className="relative flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#fbf6ec] bg-[#c8283f] text-[#fbf6ec] shadow-lg ring-4 ring-[#c8283f]/35">
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="relative mt-1 block rounded bg-[#141017]/90 px-1.5 py-0.5 text-center text-[10px] font-semibold text-[#fbf6ec]">
                Your Pin ({my_pin.x}, {my_pin.y})
              </span>
            </div>
          )}
        </div>

        {/* Map Footer Bar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#dfd0b4]/75">
          <span>
            {isNav
              ? roleA?.compassBearing
              : 'Hidden dashed paths are visible only on your half.'}
          </span>
          <span className="font-mono text-[11px] text-[#e03a52]">
            {isNav ? roleA?.coordinateRange : puzzle_meta.map_config.gridLabel}
          </span>
        </div>
      </div>

      {/* Chapter Interactive Controls */}
      {room.current_chapter === 1 && (
        <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#fbf6ec]">
                Chapter 1: The Missing Landmark
              </h2>
              <p className="text-xs text-[#dfd0b4]/70">
                Drag or click a landmark name to assign it to a marker ID. Both explorers must
                press Agree.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#dfd0b4]/65">
                Partner: {partnerAgreed ? 'Agreed' : 'Reviewing'}
              </span>
              <button
                type="button"
                onClick={() => onToggleCh1Agree(!myAgreed)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  myAgreed
                    ? 'border border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                    : 'bg-[#c8283f] text-[#fbf6ec] hover:bg-[#e03a52]'
                }`}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {myAgreed ? 'Agreed (Click to Edit)' : 'Agree & Submit'}
              </button>
            </div>
          </div>

          {/* Name Chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            {ch1Names.map((name) => {
              const isUsed = Object.values(room.ch1_draft).includes(name);
              const isSelected = selectedNameChip === name;
              return (
                <button
                  key={name}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', name)}
                  onClick={() => setSelectedNameChip(isSelected ? null : name)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                    isSelected
                      ? 'border-[#e03a52] bg-[#c8283f] text-[#fbf6ec]'
                      : isUsed
                        ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-200'
                        : 'border-[#2f2633] bg-[#120f14] text-[#f4ebd9] hover:border-[#dfd0b4]/45'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          {/* Shared Alignment Slots */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {ch1SlotIds.map((slotId) => {
              const assigned = room.ch1_draft[slotId];
              return (
                <button
                  key={slotId}
                  type="button"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const dropped = e.dataTransfer.getData('text/plain');
                    if (dropped) void handleAssignSlot(slotId, dropped);
                  }}
                  onClick={() => {
                    if (selectedNameChip) {
                      void handleAssignSlot(slotId, selectedNameChip);
                    } else if (assigned) {
                      void handleAssignSlot(slotId, null);
                    }
                  }}
                  className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    assigned
                      ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-100'
                      : 'border-dashed border-[#2f2633] bg-[#120f14]/70 text-[#dfd0b4]/60 hover:border-[#e03a52]/50'
                  }`}
                >
                  <span className="font-mono font-semibold text-[#e03a52]">{slotId}</span>
                  <span className="truncate pl-2">{assigned || 'Drop or click'}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {room.current_chapter === 2 && (
        <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-5">
          <h2 className="font-display text-lg font-semibold text-[#fbf6ec]">
            Chapter 2: The Secret Language
          </h2>
          <p className="mt-1 text-xs text-[#dfd0b4]/70">
            Combine the Navigator&apos;s symbol sequence with the Codebreaker&apos;s decoding key,
            then submit the destination landmark ID.
          </p>

          {roleA && (
            <div className="mt-4 rounded-xl border border-[#2f2633] bg-[#120f14] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e03a52]">
                Your Symbol Sequence
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {roleA.ch2Sequence.map((sym, idx) => (
                  <span
                    key={`${sym}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2f2633] bg-[#1b161e] px-3 py-1.5 text-xs font-medium capitalize text-[#fbf6ec]"
                  >
                    <CipherSymbolIcon symbol={sym} className="h-4 w-4 text-[#e03a52]" />
                    {sym}
                  </span>
                ))}
              </div>
            </div>
          )}

          {roleB && (
            <div className="mt-4 rounded-xl border border-[#2f2633] bg-[#120f14] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e03a52]">
                Your Decoding Key
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {roleB.decodingKey.map((item) => (
                  <div
                    key={item.symbol}
                    className="flex items-center gap-2.5 rounded-lg border border-[#2f2633] bg-[#1b161e] px-3 py-2 text-xs"
                  >
                    <CipherSymbolIcon symbol={item.symbol} className="h-4 w-4 text-[#e03a52]" />
                    <span className="font-semibold capitalize text-[#fbf6ec]">{item.symbol}:</span>
                    <span className="text-[#dfd0b4]/80">{item.meaning}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              aria-label="Select destination landmark"
              value={selectedCh2Target}
              onChange={(e) => setSelectedCh2Target(e.target.value)}
              className="min-h-[44px] flex-1 rounded-xl border border-[#2f2633] bg-[#120f14] px-3.5 py-2 text-sm text-[#fbf6ec] focus:border-[#c8283f] focus:outline-none"
            >
              <option value="">Choose destination landmark...</option>
              {ch1SlotIds.map((id) => (
                <option key={id} value={id}>
                  {id} {room.ch1_draft[id] ? `(${room.ch1_draft[id]})` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedCh2Target || submitting}
              onClick={async () => {
                setSubmitting(true);
                await onSubmitCh2(selectedCh2Target);
                setSubmitting(false);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-5 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              Submit Route
            </button>
          </div>
        </section>
      )}

      {room.current_chapter === 3 && (
        <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#fbf6ec]">
                Chapter 3: The Final Coordinates
              </h2>
              <p className="mt-1 text-xs text-[#dfd0b4]/75">
                Click directly on the parchment map above to place your private meeting-point pin.
                When both pins converge within tolerance, the seal breaks.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f2633] bg-[#120f14] px-3 py-1.5 text-xs text-[#dfd0b4]/80">
              <Lock className="h-3.5 w-3.5 text-[#e03a52]" aria-hidden="true" />
              {my_pin ? `Pin set at (${my_pin.x}, ${my_pin.y})` : 'No pin placed yet'}
            </span>
          </div>
          {submitting && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-2 text-xs text-[#e03a52]"
            >
              Checking convergence with partner...
            </motion.p>
          )}
        </section>
      )}
    </div>
  );
}
