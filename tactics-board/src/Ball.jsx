import React, { useState, useCallback } from 'react';

/**
 * Ball component — a draggable ball on the SVG field.
 * Appearance is driven by ballStyle from sportConfig.
 *
 * Props:
 *  - x, y       : current position in SVG coords
 *  - attached   : whether the ball is snapped to a player
 *  - ballStyle  : { fill, stroke, accentColor, radius } from sport config
 *  - onMove     : (x, y) callback when ball is dragged
 *  - onDrop     : () => callback when drag ends (snap check)
 *  - toSVGPoint : helper to convert pointer event → SVG coords
 *  - disabled   : if true, prevent dragging
 */
export default function Ball({ x, y, attached, ballStyle, onMove, onDrop, toSVGPoint, disabled }) {
  const BALL_RADIUS = ballStyle?.radius || 12;
  const fillColor = ballStyle?.fill || '#fff';
  const strokeColor = ballStyle?.stroke || '#222';
  const accentColor = ballStyle?.accentColor || '#555';
  const ballImage = ballStyle?.image || null;
  const BALL_DIAMETER = BALL_RADIUS * 2;
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = useCallback(
    (e) => {
      if (disabled) return;
      e.preventDefault();
      e.stopPropagation();
      e.target.setPointerCapture(e.pointerId);
      setDragging(true);
    },
    [disabled]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!dragging || disabled) return;
      const { x: nx, y: ny } = toSVGPoint(e);
      onMove(nx, ny);
    },
    [dragging, disabled, onMove, toSVGPoint]
  );

  const handlePointerUp = useCallback(() => {
    setDragging(false);
    if (onDrop) onDrop(); // check for snap-to-player
  }, [onDrop]);

  return (
    <g
      className={`ball ${dragging ? 'dragging' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ cursor: disabled ? 'default' : 'grab' }}
    >
      {/* Glow when dragging */}
      {dragging && (
        <circle cx={x} cy={y} r={BALL_RADIUS + 4} fill="rgba(255,255,200,0.3)" />
      )}

      {/* Attached indicator — subtle ring when ball is with a player */}
      {attached && !dragging && (
        <circle cx={x} cy={y} r={BALL_RADIUS + 3} fill="none" stroke="#fdd835" strokeWidth="1.5" opacity="0.7" />
      )}

      {/* Ball body */}
      {ballImage ? (
        <>
          {/* Image-based ball: clip image into a circle */}
          <defs>
            <pattern
              id="ball-img-pattern"
              patternUnits="objectBoundingBox"
              width="1"
              height="1"
            >
              <image
                href={ballImage}
                x="0"
                y="0"
                width={BALL_DIAMETER}
                height={BALL_DIAMETER}
                preserveAspectRatio="xMidYMid slice"
              />
            </pattern>
          </defs>
          <circle
            cx={x}
            cy={y}
            r={BALL_RADIUS}
            fill="url(#ball-img-pattern)"
          />
          <circle
            cx={x}
            cy={y}
            r={BALL_RADIUS}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        </>
      ) : ballStyle?.flat ? (
        <>
          {/* Puck — flat dark disc viewed slightly from above */}
          <ellipse
            cx={x} cy={y}
            rx={BALL_RADIUS} ry={BALL_RADIUS * 0.55}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="2"
          />
          {/* Inner highlight line to suggest a cylindrical edge */}
          <ellipse
            cx={x} cy={y}
            rx={BALL_RADIUS * 0.7} ry={BALL_RADIUS * 0.3}
            fill="none"
            stroke={accentColor}
            strokeWidth="1"
            pointerEvents="none"
          />
        </>
      ) : (
        <>
          {/* Color-based ball with texture */}
          <circle
            cx={x}
            cy={y}
            r={BALL_RADIUS}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="2"
          />
          {/* Ball texture pattern */}
          <circle
            cx={x}
            cy={y}
            r={BALL_RADIUS * 0.45}
            fill="none"
            stroke={accentColor}
            strokeWidth="1.2"
            pointerEvents="none"
          />
          <line x1={x} y1={y - BALL_RADIUS * 0.45} x2={x} y2={y - BALL_RADIUS + 2}
            stroke={accentColor} strokeWidth="1" pointerEvents="none" />
          <line x1={x} y1={y + BALL_RADIUS * 0.45} x2={x} y2={y + BALL_RADIUS - 2}
            stroke={accentColor} strokeWidth="1" pointerEvents="none" />
          <line x1={x - BALL_RADIUS * 0.45} y1={y} x2={x - BALL_RADIUS + 2} y2={y}
            stroke={accentColor} strokeWidth="1" pointerEvents="none" />
          <line x1={x + BALL_RADIUS * 0.45} y1={y} x2={x + BALL_RADIUS - 2} y2={y}
            stroke={accentColor} strokeWidth="1" pointerEvents="none" />
        </>
      )}
    </g>
  );
}
