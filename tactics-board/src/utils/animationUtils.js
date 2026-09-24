// ─── Animation utility functions ─────────────────────────────────────────────
// Pure math helpers for interpolation and SVG path generation.

import { MIN_MOVE_DISTANCE, ZIGZAG_MIN_DISTANCE, ZIGZAG_STEP_SIZE } from '../constants';

/** Linear interpolation across an array of {x,y} positions. */
export const lerpArray = (from, to, t) =>
  from.map((p, i) => ({
    x: p.x + (to[i].x - p.x) * t,
    y: p.y + (to[i].y - p.y) * t,
  }));

/** Linear interpolation between two single {x,y} points. */
export const lerpPoint = (from, to, t) => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
});

/** Generate a straight SVG line path between two points. */
const createStraightPath = (from, to) =>
  `M ${from.x},${from.y} L ${to.x},${to.y}`;

/** Generate a zigzag SVG path between two points (used for ball-carrier movement). */
const createZigzagPath = (from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance < ZIGZAG_MIN_DISTANCE) return createStraightPath(from, to);

  const steps = Math.max(3, Math.floor(distance / ZIGZAG_STEP_SIZE));
  const zigzagOffset = 8;

  let path = `M ${from.x},${from.y}`;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const midX = from.x + dx * t;
    const midY = from.y + dy * t;
    const perpX = (-dy / distance) * zigzagOffset * (i % 2 === 0 ? 1 : -1);
    const perpY = (dx / distance) * zigzagOffset * (i % 2 === 0 ? 1 : -1);
    path += ` L ${midX + perpX},${midY + perpY}`;
  }

  return path + ` L ${to.x},${to.y}`;
};

/**
 * Generate movement path descriptors between two consecutive frames.
 * Returns an array of path objects for rendering as SVG overlays.
 */
export const generateMovementPaths = (fromFrame, toFrame) => {
  const paths = [];

  // Player movement paths
  fromFrame.players.forEach((fromPos, idx) => {
    const toPos = toFrame.players[idx];
    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > MIN_MOVE_DISTANCE) {
      const playerHasBall = fromFrame.ball.attachedTo === idx;
      paths.push({
        type: playerHasBall ? 'zigzag' : 'straight',
        path: playerHasBall
          ? createZigzagPath(fromPos, toPos)
          : createStraightPath(fromPos, toPos),
        player: idx,
      });
    }
  });

  // Ball pass path (when ball changes hands between players)
  const ballChangesOwner = fromFrame.ball.attachedTo !== toFrame.ball.attachedTo;
  if (ballChangesOwner && fromFrame.ball.attachedTo !== null && toFrame.ball.attachedTo !== null) {
    paths.push({
      type: 'dashed',
      path: createStraightPath(
        { x: fromFrame.ball.x, y: fromFrame.ball.y },
        { x: toFrame.ball.x, y: toFrame.ball.y }
      ),
      ball: true,
    });
  }

  return paths;
};
