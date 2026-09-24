import React, { useState, useCallback } from 'react';
// Returns '#000' or '#fff' — whichever is more readable on the given hex background.
function contrastText(hex) {
  const h = (hex || '#000').replace('#', '');
  if (h.length < 6) return '#000';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  // Perceived luminance (ITU-R BT.601)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? '#000' : '#fff';
}
// ─── Visual constants ─────────────────────────────────────────────────────────
const RADIUS = 20;
const DIAMETER = RADIUS * 2;
const DEFAULT_COLORS = ['#1e88e5', '#e53935', '#fdd835', '#43a047', '#8e24aa'];

// Logo image placed in public/logos/ — used for all players.
// To use per-player logos, change this to an array: ['/logos/p1.png', '/logos/p2.png', ...]
const LOGO_SRC = '/logos/iksatra.jpeg';

/**
 * Player component — a draggable circle with a logo image clipped inside.
 *
 * Props:
 *  - index      : player number (0‑based)
 *  - x, y       : current position in SVG coords
 *  - colors     : array of player colors (from sport config)
 *  - onMove     : (index, x, y) callback when player is dragged
 *  - toSVGPoint : helper to convert pointer event → SVG coords
 *  - disabled   : if true, prevent dragging
 */
export default function Player({ index, x, y, colors, onMove, toSVGPoint, disabled, logoSrc, idPrefix = 'p' }) {
  const COLORS = colors || DEFAULT_COLORS;
  const resolvedLogoSrc = logoSrc || LOGO_SRC;
  const [dragging, setDragging] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Reset error state when logo source changes
  const prevSrcRef = React.useRef(resolvedLogoSrc);
  if (prevSrcRef.current !== resolvedLogoSrc) {
    prevSrcRef.current = resolvedLogoSrc;
    if (imgError) setImgError(false);
  }

  /** Start drag — attach move/up listeners to window for better UX. */
  const handlePointerDown = useCallback(
    (e) => {
      if (disabled) return;
      e.preventDefault();
      e.target.setPointerCapture(e.pointerId);
      setDragging(true);
    },
    [disabled]
  );

  /** Update position during drag. */
  const handlePointerMove = useCallback(
    (e) => {
      if (!dragging || disabled) return;
      const { x: nx, y: ny } = toSVGPoint(e);
      onMove(index, nx, ny);
    },
    [dragging, disabled, index, onMove, toSVGPoint]
  );

  /** End drag. */
  const handlePointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  return (
    <g
      className={`player ${dragging ? 'dragging' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ cursor: disabled ? 'default' : 'grab' }}
    >
      {/* Pattern fill to render logo inside a circle */}
      <defs>
        <clipPath id={`player-clip-${idPrefix}-${index}`}>
          <circle cx={x} cy={y} r={RADIUS} />
        </clipPath>
      </defs>

      {/* Shadow / glow when dragging */}
      {dragging && (
        <circle cx={x} cy={y} r={RADIUS + 4} fill="rgba(255,255,255,0.25)" />
      )}

      {/* Player circle filled with logo or fallback color */}
      {imgError ? (
        <circle cx={x} cy={y} r={RADIUS} fill={COLORS[index % COLORS.length]} />
      ) : (
        <>
          <circle cx={x} cy={y} r={RADIUS} fill={COLORS[index % COLORS.length]} />
          <image
            href={resolvedLogoSrc}
            x={x - RADIUS}
            y={y - RADIUS}
            width={DIAMETER}
            height={DIAMETER}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#player-clip-${idPrefix}-${index})`}
            onError={() => setImgError(true)}
          />
        </>
      )}

      {/* Border ring */}
      <circle
        cx={x}
        cy={y}
        r={RADIUS}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      />

      {/* Player number badge (small circle in bottom-right) */}
      <circle
        cx={x + RADIUS * 0.65}
        cy={y + RADIUS * 0.65}
        r="9"
        fill={COLORS[index % COLORS.length]}
        stroke="#fff"
        strokeWidth="1.5"
        pointerEvents="none"
      />
      <text
        x={x + RADIUS * 0.65}
        y={y + RADIUS * 0.65}
        textAnchor="middle"
        dominantBaseline="central"
        fill={contrastText(COLORS[index % COLORS.length])}
        fontSize="10"
        fontWeight="bold"
        pointerEvents="none"
        style={{ userSelect: 'none' }}
      >
        {index + 1}
      </text>
    </g>
  );
}
