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
      goalInset: 20,        // px from field edge — increase to push goals further inside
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
  },
};

export default SPORTS;
