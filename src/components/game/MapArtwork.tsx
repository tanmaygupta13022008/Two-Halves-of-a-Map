import type { MapPalette, PlayerRole } from '@/types/database';

interface MapArtworkProps {
  theme: string;
  palette?: MapPalette;
  role: PlayerRole;
  fadeProgress: number; // 0 = crisp ink, 1 = heavily faded
  hiddenPaths?: Array<{ name: string; points: number[][] }>;
}

/**
 * Rich, hand-crafted cartographic SVG artwork for each expedition theme.
 * Splits visually into Left Half (Navigator) and Right Half (Codebreaker)
 * while preserving the unified 0..100 coordinate space.
 */
export function MapArtwork({
  theme,
  palette,
  role,
  fadeProgress,
  hiddenPaths = [],
}: MapArtworkProps) {
  const parchment = palette?.parchment || '#F4EBD9';
  const ink = palette?.ink || '#2A1F1D';
  const accent = palette?.accent || '#C8283F';

  const inkOpacity = Math.max(0.24, 1 - fadeProgress * 0.72);
  const fogEdgeOpacity = Math.min(0.68, 0.12 + fadeProgress * 0.56);

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="parchmentVignette" cx="50%" cy="50%" r="72%">
          <stop offset="0%" stopColor={parchment} stopOpacity="1" />
          <stop offset="72%" stopColor={parchment} stopOpacity="0.94" />
          <stop offset="100%" stopColor="#B69467" stopOpacity="0.95" />
        </radialGradient>

        <radialGradient id="inkFadeMist" cx="50%" cy="50%" r="58%">
          <stop offset="35%" stopColor="#1B1518" stopOpacity="0" />
          <stop offset="100%" stopColor="#1B1518" stopOpacity={fogEdgeOpacity} />
        </radialGradient>

        <linearGradient id="riverWash" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5D8C9C" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#3B6270" stopOpacity="0.22" />
        </linearGradient>

        <linearGradient id="waterWash" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0F766E" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#134E4A" stopOpacity="0.28" />
        </linearGradient>

        <filter id="paperGrain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" result="noise" />
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.045 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>

        <clipPath id="leftHalfClip">
          <rect x="0" y="0" width="54" height="100" />
        </clipPath>
        <clipPath id="rightHalfClip">
          <rect x="46" y="0" width="54" height="100" />
        </clipPath>
      </defs>

      {/* Aged Parchment Base */}
      <rect x="0" y="0" width="100" height="100" fill="url(#parchmentVignette)" />
      <rect x="0" y="0" width="100" height="100" fill={ink} filter="url(#paperGrain)" opacity="0.55" />

      {/* Outer Cartographic Double Border */}
      <rect
        x="1.5"
        y="1.5"
        width="97"
        height="97"
        fill="none"
        stroke={ink}
        strokeOpacity={0.35 * inkOpacity}
        strokeWidth="0.35"
      />
      <rect
        x="2.6"
        y="2.6"
        width="94.8"
        height="94.8"
        fill="none"
        stroke={ink}
        strokeOpacity={0.2 * inkOpacity}
        strokeWidth="0.18"
      />

      {/* Surveyor Grid (10-unit steps) */}
      <g stroke={ink} strokeOpacity={0.14 * inkOpacity} strokeWidth="0.18">
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => (
          <g key={v}>
            <line x1={v} y1="2.6" x2={v} y2="97.4" />
            <line x1="2.6" y1={v} x2="97.4" y2={v} />
          </g>
        ))}
      </g>

      {/* Subtle 5-unit border ticks */}
      <g stroke={ink} strokeOpacity={0.32 * inkOpacity} strokeWidth="0.22">
        {[5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map((v) => (
          <g key={v}>
            <line x1={v} y1="1.5" x2={v} y2="2.6" />
            <line x1={v} y1="97.4" x2={v} y2="98.5" />
            <line x1="1.5" y1={v} x2="2.6" y2={v} />
            <line x1="97.4" y1={v} x2="98.5" y2={v} />
          </g>
        ))}
      </g>

      {/* Coordinate Axis Labels */}
      <g fill={ink} fillOpacity={0.48 * inkOpacity} fontSize="2.1" fontFamily="monospace">
        {[20, 40, 60, 80].map((v) => (
          <g key={v}>
            <text x={v - 1.4} y="4.8">
              {v}
            </text>
            <text x="3.2" y={v + 0.7}>
              {v}
            </text>
          </g>
        ))}
      </g>

      {/* Illustrated Terrain Layer (clipped to caller's half) */}
      <g
        clipPath={role === 'A' ? 'url(#leftHalfClip)' : 'url(#rightHalfClip)'}
        opacity={inkOpacity}
      >
        {theme === 'lantern' && (
          <g fill="none" strokeLinecap="round">
            {/* Misty River Valley along X = 18..26 */}
            <path
              d="M 17 0 C 25 20, 15 44, 22 66 C 28 84, 18 93, 23 100"
              stroke="url(#riverWash)"
              strokeWidth="6.5"
            />
            <path
              d="M 14.5 0 C 22 20, 12 44, 19 66 C 25 84, 15 93, 20 100"
              stroke={ink}
              strokeOpacity="0.28"
              strokeWidth="0.3"
            />
            <path
              d="M 20 0 C 28 20, 18 44, 25 66 C 31 84, 21 93, 26 100"
              stroke={ink}
              strokeOpacity="0.28"
              strokeWidth="0.3"
            />

            {/* Topographic Elevation Hills (Fox Shrine & Watch Lantern) */}
            <ellipse cx="62" cy="20" rx="14" ry="9" stroke={ink} strokeOpacity="0.2" strokeWidth="0.3" />
            <ellipse cx="62" cy="20" rx="9" ry="5.5" stroke={ink} strokeOpacity="0.26" strokeWidth="0.3" />
            <ellipse cx="62" cy="60" rx="13" ry="8.5" stroke={ink} strokeOpacity="0.2" strokeWidth="0.3" />
            <ellipse cx="62" cy="60" rx="8" ry="5" stroke={ink} strokeOpacity="0.24" strokeWidth="0.3" />

            {/* Stylized Pine & Bamboo Groves */}
            {[
              [31, 16],
              [34, 19],
              [10, 52],
              [13, 56],
              [76, 38],
              [80, 42],
              [74, 78],
            ].map(([tx, ty], i) => (
              <g key={i} stroke={ink} strokeOpacity="0.34" strokeWidth="0.32">
                <path d={`M ${tx} ${ty} L ${tx - 1.4} ${ty + 2.6} L ${tx + 1.4} ${ty + 2.6} Z`} />
                <line x1={tx} y1={ty + 2.6} x2={tx} y2={ty + 3.5} />
              </g>
            ))}

            {/* Village Dirt Lanes */}
            <path
              d="M 20 30 Q 30 31 40 30 T 60 20"
              stroke={ink}
              strokeOpacity="0.18"
              strokeWidth="0.45"
              strokeDasharray="1.2 1.2"
            />
          </g>
        )}

        {theme === 'temple' && (
          <g fill="none" strokeLinecap="round">
            {/* Flooded Nave Tidal Wash */}
            <rect x="12" y="16" width="76" height="68" rx="6" fill="url(#waterWash)" />

            {/* Concentric Submerged Amphitheater Rings around (50, 50) */}
            {[12, 22, 33].map((r, i) => (
              <circle
                key={i}
                cx="50"
                cy="50"
                r={r}
                stroke={accent}
                strokeOpacity={0.28 - i * 0.05}
                strokeWidth="0.42"
                strokeDasharray={i === 1 ? '2 1.4' : undefined}
              />
            ))}

            {/* Tidal Ripples */}
            <path d="M 8 34 Q 26 29 44 35 T 92 33" stroke={accent} strokeOpacity="0.26" strokeWidth="0.45" />
            <path d="M 8 68 Q 28 63 50 69 T 92 66" stroke={accent} strokeOpacity="0.24" strokeWidth="0.45" />

            {/* Colonnade Pillar Dots */}
            {[25, 35, 65, 75].map((px) => (
              <g key={px} fill={ink} fillOpacity="0.26">
                <circle cx={px} cy="20" r="0.8" />
                <circle cx={px} cy="80" r="0.8" />
              </g>
            ))}
          </g>
        )}

        {theme === 'mountain' && (
          <g fill="none" strokeLinecap="round">
            {/* Alpine Ridge Spines */}
            <path d="M 6 88 L 24 54 L 38 66 L 54 32 L 72 44 L 94 18" stroke={ink} strokeOpacity="0.34" strokeWidth="0.55" />
            <path d="M 10 36 L 32 18 L 48 30 L 68 12 L 90 34" stroke={ink} strokeOpacity="0.24" strokeWidth="0.42" />

            {/* Glacier Contour Rings */}
            <ellipse cx="35" cy="45" rx="11" ry="7" stroke={ink} strokeOpacity="0.22" strokeWidth="0.3" />
            <ellipse cx="65" cy="25" rx="10" ry="6.5" stroke={ink} strokeOpacity="0.22" strokeWidth="0.3" />
            <ellipse cx="65" cy="85" rx="14" ry="7" stroke={accent} strokeOpacity="0.26" strokeWidth="0.32" />

            {/* Mountain Peak Chevrons */}
            {[
              [26, 40],
              [56, 20],
              [78, 30],
              [24, 66],
              [80, 74],
            ].map(([mx, my], i) => (
              <path
                key={i}
                d={`M ${mx - 2.2} ${my + 2} L ${mx} ${my - 1.5} L ${mx + 2.2} ${my + 2}`}
                stroke={ink}
                strokeOpacity="0.35"
                strokeWidth="0.35"
              />
            ))}
          </g>
        )}

        {/* Codebreaker-only Hidden Dashed Paths */}
        {role === 'B' &&
          hiddenPaths.map((hp) => {
            const d = hp.points
              .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`)
              .join(' ');
            return (
              <g key={hp.name}>
                <path
                  d={d}
                  fill="none"
                  stroke="#C8283F"
                  strokeWidth="0.95"
                  strokeDasharray="2.2 1.6"
                  strokeOpacity="0.82"
                />
                {hp.points[1] && (
                  <text
                    x={hp.points[1][0] + 2}
                    y={hp.points[1][1] - 2}
                    fontSize="2.35"
                    fill="#8A1628"
                    fontWeight="700"
                  >
                    {hp.name}
                  </text>
                )}
              </g>
            );
          })}
      </g>

      {/* Torn/Fogged Overlay on Partner's Unseen Half */}
      {role === 'A' ? (
        <rect x="52" y="0" width="48" height="100" fill={ink} fillOpacity="0.08" />
      ) : (
        <rect x="0" y="0" width="48" height="100" fill={ink} fillOpacity="0.08" />
      )}

      {/* Center Torn Seam + Stitched Red-Thread Bindings */}
      <line
        x1="50"
        y1="0"
        x2="50"
        y2="100"
        stroke="#C8283F"
        strokeWidth="0.4"
        strokeDasharray="1.6 1.6"
        strokeOpacity="0.58"
      />
      {[18, 34, 50, 66, 82].map((sy) => (
        <g key={sy} stroke="#C8283F" strokeOpacity="0.62" strokeWidth="0.32">
          <line x1="48.5" y1={sy - 1.1} x2="51.5" y2={sy + 1.1} />
          <line x1="48.5" y1={sy + 1.1} x2="51.5" y2={sy - 1.1} />
        </g>
      ))}

      {/* Ornate Corner Compass Rose */}
      <g
        transform={role === 'A' ? 'translate(11, 88)' : 'translate(89, 88)'}
        opacity={0.55 * inkOpacity}
      >
        <circle cx="0" cy="0" r="5.2" fill="none" stroke={ink} strokeWidth="0.28" />
        <circle cx="0" cy="0" r="3.6" fill="none" stroke={accent} strokeWidth="0.22" />
        <path d="M 0 -6 L 1.1 -1.1 L 6 0 L 1.1 1.1 L 0 6 L -1.1 1.1 L -6 0 L -1.1 -1.1 Z" fill="none" stroke={ink} strokeWidth="0.25" />
        <path d="M 0 -6 L 1.1 -1.1 L 0 0 Z" fill="#C8283F" />
        <text x="-0.9" y="-6.6" fontSize="1.9" fill={ink} fontWeight="700">
          N
        </text>
      </g>

      {/* Fading Ink Creeping Mist */}
      <rect x="0" y="0" width="100" height="100" fill="url(#inkFadeMist)" />
    </svg>
  );
}
