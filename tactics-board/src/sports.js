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
      background: '#c5a45a',       // wooden/light brown rink
      lineColor: 'rgba(0,0,0,0.3)',
      outlineColor: 'rgba(0,0,0,0.5)',
      centerLine: true,
      centerCircle: true,
      centerCircleRadius: 50,
      penaltyAreas: true,
      penaltyAreaWidth: 80,
      penaltyAreaHeight: 140,
      goals: true,                  // floorball has visible goals
      goalWidth: 16,
      goalHeight: 60,
    },
    ball: {
      image: '/logos/floorball.webp', // use image instead of colored circle
      fill: '#004cff',
      stroke: '#bf360c',
      accentColor: '#e65100',
      radius: 10,
    },
    playerCount: 5,
    playerColors: ['#0d47a1', '#b71c1c', '#f9a825', '#1b5e20', '#4a148c'],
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
