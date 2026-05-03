import React, { useState, useCallback } from 'react';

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
export default function Player({ index, x, y, colors, onMove, toSVGPoint, disabled, logoSrc }) {
  const COLORS = colors || DEFAULT_COLORS;
  const resolvedLogoSrc = logoSrc || LOGO_SRC;
  const [dragging, setDragging] = useState(false);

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
        <pattern
          id={`player-logo-${index}`}
          patternUnits="objectBoundingBox"
          width="1"
          height="1"
        >
          <image
            href={resolvedLogoSrc}
            x="0"
            y="0"
            width={DIAMETER}
            height={DIAMETER}
            preserveAspectRatio="xMidYMid slice"
          />
        </pattern>
      </defs>

      {/* Shadow / glow when dragging */}
      {dragging && (
        <circle cx={x} cy={y} r={RADIUS + 4} fill="rgba(255,255,255,0.25)" />
      )}

      {/* Player circle filled with logo pattern */}
      <circle
        cx={x}
        cy={y}
        r={RADIUS}
        fill={`url(#player-logo-${index})`}
      />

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
        fill="#fff"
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
