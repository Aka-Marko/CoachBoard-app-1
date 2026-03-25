import React, { useRef, useCallback } from 'react';
import Player from './Player';
import Ball from './Ball';

/**
 * Field component — renders the SVG pitch, draggable players, and ball.
 * Reads field markings & colors from sportConfig.
 *
 * Props:
 *  - width / height : SVG dimensions
 *  - positions       : array of { x, y } for each player
 *  - ballPos         : { x, y } for the ball
 *  - onPlayerMove    : (index, x, y) => void
 *  - onBallMove      : (x, y) => void
 *  - onBallDrop      : () => void
 *  - animPaths       : array of path objects for animation trails
 *  - sportConfig     : sport configuration object from sports.js
 *  - disabled        : if true, dragging is blocked (e.g. during animation)
 */
export default function Field({ width, height, positions, ballPos, onPlayerMove, onBallMove, onBallDrop, animPaths, sportConfig, disabled }) {
  const { field: f, ball: ballStyle, playerColors } = sportConfig;
  const svgRef = useRef(null);

  /**
   * Convert a pointer event's page coordinates into SVG-local coordinates.
   * This makes dragging accurate regardless of CSS transforms or page scroll.
   */
  const toSVGPoint = useCallback(
    (e) => {
      const svg = svgRef.current;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const transformed = pt.matrixTransform(svg.getScreenCTM().inverse());
      return { x: transformed.x, y: transformed.y };
    },
    []
  );

  return (
    <svg
      ref={svgRef}
      className="field"
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* ── Pitch background ────────────────────────────────────── */}
      <rect x="0" y="0" width={width} height={height} rx="8" fill={f.background} />

      {/* ── Pitch outline ───────────────────────────────────────── */}
      <rect
        x="20" y="20"
        width={width - 40} height={height - 40}
        rx="4"
        fill="none" stroke={f.outlineColor} strokeWidth="2"
      />

      {/* ── Center line ─────────────────────────────────────────── */}
      {f.centerLine && (
        <line
          x1={width / 2} y1="20"
          x2={width / 2} y2={height - 20}
          stroke={f.lineColor} strokeWidth="2"
        />
      )}

      {/* ── Center circle ───────────────────────────────────────── */}
      {f.centerCircle && (
        <circle
          cx={width / 2} cy={height / 2} r={f.centerCircleRadius}
          fill="none" stroke={f.lineColor} strokeWidth="2"
        />
      )}

      {/* ── Left penalty / zone area ────────────────────────────── */}
      {f.penaltyAreas && (
        <rect
          x="20" y={height / 2 - f.penaltyAreaHeight / 2}
          width={f.penaltyAreaWidth} height={f.penaltyAreaHeight}
          fill="none" stroke={f.lineColor} strokeWidth="2"
        />
      )}

      {/* ── Right penalty / zone area ───────────────────────────── */}
      {f.penaltyAreas && (
        <rect
          x={width - 20 - f.penaltyAreaWidth} y={height / 2 - f.penaltyAreaHeight / 2}
          width={f.penaltyAreaWidth} height={f.penaltyAreaHeight}
          fill="none" stroke={f.lineColor} strokeWidth="2"
        />
      )}

      {/* ── Goals (e.g. floorball) ──────────────────────────────── */}
      {f.goals && (
        <>
          <rect
            x={20 - (f.goalWidth || 10)} y={height / 2 - (f.goalHeight || 50) / 2}
            width={f.goalWidth || 10} height={f.goalHeight || 50}
            fill="none" stroke={f.outlineColor} strokeWidth="2" rx="2"
          />
          <rect
            x={width - 20} y={height / 2 - (f.goalHeight || 50) / 2}
            width={f.goalWidth || 10} height={f.goalHeight || 50}
            fill="none" stroke={f.outlineColor} strokeWidth="2" rx="2"
          />
        </>
      )}

      {/* ── Animation paths (movement trails) ──────────────────── */}
      {animPaths && animPaths.map((pathObj, idx) => {
        if (pathObj.type === 'straight') {
          return (
            <path
              key={`path-${idx}`}
              d={pathObj.path}
              stroke={playerColors[pathObj.player % playerColors.length]}
              strokeWidth="3"
              fill="none"
              opacity="0.7"
              strokeLinecap="round"
              className="movement-path straight"
            />
          );
        }
        
        if (pathObj.type === 'zigzag') {
          return (
            <path
              key={`path-${idx}`}
              d={pathObj.path}
              stroke={playerColors[pathObj.player % playerColors.length]}
              strokeWidth="4"
              fill="none"
              opacity="0.8"
              strokeLinecap="round"
              className="movement-path zigzag"
            />
          );
        }
        
        if (pathObj.type === 'dashed') {
          return (
            <path
              key={`path-${idx}`}
              d={pathObj.path}
              stroke="#fdd835"
              strokeWidth="3"
              fill="none"
              opacity="0.9"
              strokeDasharray="8 4"
              strokeLinecap="round"
              className="movement-path dashed"
            />
          );
        }
        
        return null;
      })}

      {/* ── Players ─────────────────────────────────────────────── */}
      {positions.map((pos, idx) => (
        <Player
          key={idx}
          index={idx}
          x={pos.x}
          y={pos.y}
          colors={playerColors}
          onMove={onPlayerMove}
          toSVGPoint={toSVGPoint}
          disabled={disabled}
        />
      ))}

      {/* ── Ball (rendered last = on top) ────────────────────────── */}
      <Ball
        x={ballPos.x}
        y={ballPos.y}
        attached={ballPos.attachedTo !== null}
        ballStyle={ballStyle}
        onMove={onBallMove}
        onDrop={onBallDrop}
        toSVGPoint={toSVGPoint}
        disabled={disabled}
      />
    </svg>
  );
}
