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
export default function Field({ width, height, positions, ballPos, onPlayerMove, onBallMove, onBallDrop, animPaths, sportConfig, disabled, playerLogoSrcs, opponentPositions, onOpponentMove, opponentLogoSrcs, homeCount, opponentCount }) {
  const { field: f, ball: ballStyle, playerColors, opponentColors } = sportConfig;
  const activeHomeCount = homeCount ?? positions.length;
  const activeOpponentCount = opponentCount ?? (opponentPositions?.length ?? 0);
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
      <rect x="0" y="0" width={width} height={height} rx={f.borderRadius || 8} fill={f.background} />

      {/* ── Pitch outline ───────────────────────────────────────── */}
      <rect
        x="20" y="20"
        width={width - 40} height={height - 40}
        rx={f.borderRadius ? Math.max(0, f.borderRadius - 4) : 4}
        fill="none" stroke={f.outlineColor} strokeWidth="2"
      />

      {/* ── Center line ─────────────────────────────────────────── */}
      {f.centerLine && (
        <line
          x1="20" y1={height / 2}
          x2={width - 20} y2={height / 2}
          stroke={f.centerLineColor || f.lineColor} strokeWidth="2"
        />
      )}

      {/* ── Center circle ─────────────────────────────────────── */}
      {f.centerCircle && (
        <circle
          cx={width / 2} cy={height / 2} r={f.centerCircleRadius}
          fill="none" stroke={f.centerCircleColor || f.lineColor} strokeWidth="2"
        />
      )}

      {/* ── Center dot (floorball) ──────────────────────────────── */}
      {f.centerDot && (
        <circle
          cx={width / 2} cy={height / 2}
          r={f.centerDotRadius || 5}
          fill={f.lineColor}
        />
      )}

      {/* ── D-zones / goal creases (floorball semicircles) ──────── */}
      {f.dZones && (
        <>
          {/* Top D-zone — arc opening downward into field */}
          <path
            d={`M ${width / 2 - f.dZoneRadius} 20 A ${f.dZoneRadius} ${f.dZoneRadius} 0 0 1 ${width / 2 + f.dZoneRadius} 20`}
            fill="none" stroke={f.lineColor} strokeWidth="2"
          />
          {/* Bottom D-zone — arc opening upward into field */}
          <path
            d={`M ${width / 2 - f.dZoneRadius} ${height - 20} A ${f.dZoneRadius} ${f.dZoneRadius} 0 0 0 ${width / 2 + f.dZoneRadius} ${height - 20}`}
            fill="none" stroke={f.lineColor} strokeWidth="2"
          />
        </>
      )}

      {/* ── Face-off dots (floorball) ────────────────────────────── */}
      {f.faceOffDots && (
        <>
          <circle cx={f.faceOffDotInsetX} cy={f.faceOffDotInsetY} r={f.faceOffDotRadius} fill={f.lineColor} />
          <circle cx={width - f.faceOffDotInsetX} cy={f.faceOffDotInsetY} r={f.faceOffDotRadius} fill={f.lineColor} />
          <circle cx={f.faceOffDotInsetX} cy={height - f.faceOffDotInsetY} r={f.faceOffDotRadius} fill={f.lineColor} />
          <circle cx={width - f.faceOffDotInsetX} cy={height - f.faceOffDotInsetY} r={f.faceOffDotRadius} fill={f.lineColor} />
        </>
      )}

      {/* ── Goalkeeper area (bounds goal + penalty box) ─────────── */}
      {f.goalkeeperArea && (
        <>
          {/* Top */}
          <rect
            x={width / 2 - f.goalkeeperAreaWidth / 2}
            y={(f.goalInset ?? 20) - f.goalWidth}
            width={f.goalkeeperAreaWidth}
            height={f.goalWidth + f.goalkeeperAreaHeight}
            fill="none" stroke={f.lineColor} strokeWidth="2"
          />
          {/* Bottom */}
          <rect
            x={width / 2 - f.goalkeeperAreaWidth / 2}
            y={height - (f.goalInset ?? 20) - f.goalkeeperAreaHeight}
            width={f.goalkeeperAreaWidth}
            height={f.goalWidth + f.goalkeeperAreaHeight}
            fill="none" stroke={f.lineColor} strokeWidth="2"
          />
        </>
      )}

      {/* ── Penalty box (small rectangle touching field border) ─── */}
      {f.penaltyBox && (
        <>
          {/* Top */}
          <rect
            x={width / 2 - f.penaltyBoxWidth / 2}
            y={f.goalInset ?? 20}
            width={f.penaltyBoxWidth}
            height={f.penaltyBoxHeight}
            fill="none" stroke={f.lineColor} strokeWidth="2"
          />
          {/* Bottom */}
          <rect
            x={width / 2 - f.penaltyBoxWidth / 2}
            y={height - (f.goalInset ?? 20) - f.penaltyBoxHeight}
            width={f.penaltyBoxWidth}
            height={f.penaltyBoxHeight}
            fill="none" stroke={f.lineColor} strokeWidth="2"
          />
        </>
      )}

      {/* ── Goals (same width as penalty box, connected above/below it) */}
      {f.goals && f.penaltyBox && (
        <>
          {/* Top goal — sits above field border, flush with penalty box */}
          <rect
            x={width / 2 - f.penaltyBoxWidth / 2}
            y={(f.goalInset ?? 20) - f.goalWidth}
            width={f.penaltyBoxWidth}
            height={f.goalWidth}
            fill={f.goalColor || '#cc2200'}
            stroke={f.goalColor || f.outlineColor}
            strokeWidth="2" rx="2"
          />
          {/* Bottom goal */}
          <rect
            x={width / 2 - f.penaltyBoxWidth / 2}
            y={height - (f.goalInset ?? 20)}
            width={f.penaltyBoxWidth}
            height={f.goalWidth}
            fill={f.goalColor || '#cc2200'}
            stroke={f.goalColor || f.outlineColor}
            strokeWidth="2" rx="2"
          />
        </>
      )}

      {/* ── Goals without penalty box (hockey / other sports) ──────
           goalInset controls how far the goal line is from the edge.  */}
      {f.goals && !f.penaltyBox && (
        <>
          <rect
            x={width / 2 - (f.goalHeight || 50) / 2}
            y={(f.goalInset || 20) - (f.goalWidth || 10)}
            width={f.goalHeight || 50} height={f.goalWidth || 10}
            fill={f.goalColor || 'none'} stroke={f.goalColor || f.outlineColor} strokeWidth="2" rx="2"
          />
          <rect
            x={width / 2 - (f.goalHeight || 50) / 2}
            y={height - (f.goalInset || 20)}
            width={f.goalHeight || 50} height={f.goalWidth || 10}
            fill={f.goalColor || 'none'} stroke={f.goalColor || f.outlineColor} strokeWidth="2" rx="2"
          />
        </>
      )}

      {/* ── Blue lines (ice hockey) ─────────────────────────────── */}
      {f.blueLines && f.blueLinesY?.map((lineY, i) => (
        <line
          key={`blue-line-${i}`}
          x1="20" y1={lineY}
          x2={width - 20} y2={lineY}
          stroke={f.blueLineColor || '#1565c0'} strokeWidth="4"
        />
      ))}

      {/* ── Goal lines (ice hockey) ──────────────────────────────── */}
      {f.goalLines && (
        <>
          <line
            x1="20" y1={f.goalLineY}
            x2={width - 20} y2={f.goalLineY}
            stroke={f.goalLineColor || '#d32f2f'} strokeWidth="2"
          />
          <line
            x1="20" y1={height - f.goalLineY}
            x2={width - 20} y2={height - f.goalLineY}
            stroke={f.goalLineColor || '#d32f2f'} strokeWidth="2"
          />
        </>
      )}

      {/* ── Goal crease (ice hockey) — filled semicircle in front of each goal */}
      {f.goalCrease && (
        <>
          {/* Top crease — arc bulges downward toward center ice (sweep=0 = CCW left→right = dips below) */}
          <path
            d={`M ${width / 2 - f.goalCreaseRadius} ${f.goalLineY}
               A ${f.goalCreaseRadius} ${f.goalCreaseRadius} 0 0 0
               ${width / 2 + f.goalCreaseRadius} ${f.goalLineY}`}
            fill={f.goalCreaseColor || 'rgba(187,222,251,0.8)'}
            stroke={f.goalLineColor || '#d32f2f'} strokeWidth="1.5"
          />
          {/* Bottom crease — arc bulges upward toward center ice (sweep=1 = CW left→right = rises above) */}
          <path
            d={`M ${width / 2 - f.goalCreaseRadius} ${height - f.goalLineY}
               A ${f.goalCreaseRadius} ${f.goalCreaseRadius} 0 0 1
               ${width / 2 + f.goalCreaseRadius} ${height - f.goalLineY}`}
            fill={f.goalCreaseColor || 'rgba(187,222,251,0.8)'}
            stroke={f.goalLineColor || '#d32f2f'} strokeWidth="1.5"
          />
        </>
      )}

      {/* ── End-zone face-off circles (ice hockey) ───────────────── */}
      {f.endZoneFaceOffCircles && f.endZoneFaceOffX?.map((cx, i) => (
        <React.Fragment key={`ezfo-top-${i}`}>
          {/* Top end zone */}
          <circle
            cx={cx} cy={f.endZoneFaceOffTopY}
            r={f.endZoneFaceOffRadius}
            fill="none"
            stroke={f.endZoneFaceOffColor || '#d32f2f'} strokeWidth="2"
          />
          <circle cx={cx} cy={f.endZoneFaceOffTopY} r={3}
            fill={f.endZoneFaceOffColor || '#d32f2f'} />
          {/* Bottom end zone */}
          <circle
            cx={cx} cy={f.endZoneFaceOffBottomY}
            r={f.endZoneFaceOffRadius}
            fill="none"
            stroke={f.endZoneFaceOffColor || '#d32f2f'} strokeWidth="2"
          />
          <circle cx={cx} cy={f.endZoneFaceOffBottomY} r={3}
            fill={f.endZoneFaceOffColor || '#d32f2f'} />
        </React.Fragment>
      ))}

      {/* ── Neutral-zone face-off dots (ice hockey, no circle) ───── */}
      {f.neutralFaceOffDots && f.neutralFaceOffX?.map((cx, i) => (
        <React.Fragment key={`nzfo-${i}`}>
          <circle cx={cx} cy={f.neutralFaceOffTopY}
            r={f.neutralFaceOffRadius || 5}
            fill={f.neutralFaceOffColor || '#d32f2f'} />
          <circle cx={cx} cy={f.neutralFaceOffBottomY}
            r={f.neutralFaceOffRadius || 5}
            fill={f.neutralFaceOffColor || '#d32f2f'} />
        </React.Fragment>
      ))}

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

      {/* ── Players (home team) ───────────────────────────── */}
      {positions.slice(0, activeHomeCount).map((pos, idx) => (
        <Player
          key={idx}
          index={idx}
          x={pos.x}
          y={pos.y}
          colors={playerColors}
          onMove={onPlayerMove}
          toSVGPoint={toSVGPoint}
          disabled={disabled}
          logoSrc={playerLogoSrcs?.[idx] ?? null}
          idPrefix="home"
        />
      ))}

      {/* ── Opponent players ───────────────────────────────── */}
      {opponentPositions?.slice(0, activeOpponentCount).map((pos, idx) => (
        <Player
          key={`opp-${idx}`}
          index={idx}
          x={pos.x}
          y={pos.y}
          colors={opponentColors || ['#c62828', '#e53935', '#ef5350', '#b71c1c', '#d50000', '#ff1744']}
          onMove={onOpponentMove}
          toSVGPoint={toSVGPoint}
          disabled={disabled}
          logoSrc={opponentLogoSrcs?.[idx] ?? null}
          idPrefix="opp"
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
