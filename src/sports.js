/**
 * Sport configurations — defines field appearance, ball style, and defaults
 * for each supported sport. To add a new sport, just add a new entry here.
 *
 * Each config has:
 *  - label         : display name
 *  - field         : colors and markings for the pitch SVG
 *  - ball          : appearance (fill, stroke, radius, accent lines)
 *  - playerCount   : default number of players
 *  - playerColors  : array of colors for players
 */

const SPORTS = {
  football: {
    label: '⚽ Football',
    field: {
      background: '#2e7d32',
      lineColor: 'rgba(255,255,255,0.5)',
      outlineColor: 'rgba(255,255,255,0.6)',
      // Which markings to draw
      centerLine: true,
      centerCircle: true,
      centerCircleRadius: 60,
      penaltyAreas: true,
      penaltyAreaWidth: 100,
      penaltyAreaHeight: 160,
      goals: false,
    },
    ball: {
      fill: '#fff',
      stroke: '#222',
      accentColor: '#555',
      radius: 12,
    },
    playerCount: 5,
    playerColors: ['#1e88e5', '#e53935', '#fdd835', '#43a047', '#8e24aa'],
    opponentColors: ['#c62828', '#e53935', '#ef5350', '#b71c1c', '#d50000'],
  },

  floorball: {
    label: '🏑 Floorball',
    field: {
      background: '#1a4a8a',
      lineColor: 'rgba(255,255,255,0.9)',
      outlineColor: 'rgba(255,255,255,0.9)',
      borderRadius: 20,
      centerLine: true,
      centerCircle: false,
      centerDot: true,
      centerDotRadius: 5,
      penaltyAreas: false,
      dZones: false,
      // Goalkeeper area (large bounding rectangle, wraps goal + penalty box)
      goalkeeperArea: true,
      goalkeeperAreaWidth: 220,
      goalkeeperAreaHeight: 80,
      // Penalty area (small rectangle, connected to goal)
      penaltyBox: true,
      penaltyBoxWidth: 100,
      penaltyBoxHeight: 45,
      // Goals (red, same width as penaltyBox, inside goalkeeper area)
      goals: true,
      goalColor: '#cc2200',
      goalWidth: 14,
      goalInset: 50,        // px from field edge — increase to push goals further inside
      faceOffDots: true,
      faceOffDotRadius: 4,
      faceOffDotInsetX: 50,
      faceOffDotInsetY: 50,
    },
    ball: {
      image: '/floorball.webp',
      fill: '#ffffff',
      stroke: '#222222',
      accentColor: '#aaaaaa',
      radius: 10,
    },
    playerCount: 5,
    playerColors: ['#e3f2fd', '#ffccbc', '#fff9c4', '#e8f5e9', '#f3e5f5'],
    opponentColors: ['#c62828', '#e53935', '#ef5350', '#b71c1c', '#d50000'],
  },

  basketball: {
    label: '🏀 Basketball',
    field: {
      background: '#d7a05f',       // hardwood court
      lineColor: 'rgba(0,0,0,0.35)',
      outlineColor: 'rgba(0,0,0,0.5)',
      centerLine: true,
      centerCircle: true,
      centerCircleRadius: 55,
      penaltyAreas: true,
      penaltyAreaWidth: 110,
      penaltyAreaHeight: 150,
      goals: false,
    },
    ball: {
      fill: '#e65100',
      stroke: '#4e342e',
      accentColor: '#3e2723',
      radius: 13,
    },
    playerCount: 5,
    playerColors: ['#1565c0', '#c62828', '#f9a825', '#2e7d32', '#6a1b9a'],
    opponentColors: ['#c62828', '#e53935', '#ef5350', '#b71c1c', '#d50000'],
  },

  icehockey: {
    label: '🏒 Ice Hockey',
    field: {
      background: '#dff0fb',        // ice surface
      lineColor: 'rgba(0,0,0,0.18)',
      outlineColor: 'rgba(0,0,0,0.35)',
      borderRadius: 40,             // rounded rink corners

      // ── Reused markings ──────────────────────────────────────────
      centerLine: true,
      centerLineColor: '#d32f2f',   // red center line
      centerCircle: true,
      centerCircleRadius: 60,
      centerCircleColor: '#1565c0', // blue face-off circle
      centerDot: true,
      centerDotRadius: 4,

      // Goals — simple rect without penalty box (uses goalInset)
      goals: true,
      goalWidth: 14,                // depth of net
      goalHeight: 55,               // opening width
      goalColor: '#cc2200',
      goalInset: 60,                // goal line is 60 px from each field edge

      // ── Ice hockey–specific markings ─────────────────────────────
      // Two blue lines that divide the rink into three zones
      blueLines: true,
      blueLineColor: '#1565c0',
      blueLinesY: [280, 470],       // y coords of top and bottom blue lines

      // Red goal lines (full-width) at each end
      goalLines: true,
      goalLineColor: '#d32f2f',
      goalLineY: 60,                // distance from each field edge

      // Filled crease semicircle in front of each goal
      goalCrease: true,
      goalCreaseRadius: 42,
      goalCreaseColor: 'rgba(187,222,251,0.8)',  // light blue tint

      // 4 large face-off circles in the end zones (red)
      endZoneFaceOffCircles: true,
      endZoneFaceOffColor: '#d32f2f',
      endZoneFaceOffRadius: 50,
      endZoneFaceOffX: [140, 360],  // x positions (left and right)
      endZoneFaceOffTopY: 148,      // y of the two top circles
      endZoneFaceOffBottomY: 602,   // y of the two bottom circles

      // 4 small face-off dots in the neutral zone (no surrounding circle)
      neutralFaceOffDots: true,
      neutralFaceOffColor: '#d32f2f',
      neutralFaceOffRadius: 5,
      neutralFaceOffX: [140, 360],
      neutralFaceOffTopY: 318,
      neutralFaceOffBottomY: 432,
    },
    ball: {
      // Puck: small dark flat disc
      fill: '#1a1a1a',
      stroke: '#666',
      accentColor: '#888',
      radius: 9,
      flat: true,
    },
    playerCount: 6,
    playerColors: ['#1565c0', '#d32f2f', '#ffffff', '#ff6f00', '#4a148c', '#1b5e20'],
    opponentColors: ['#b71c1c', '#c62828', '#e53935', '#ef5350', '#f44336', '#d50000'],
  },
};

export default SPORTS;
