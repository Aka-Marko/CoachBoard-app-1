// ─── App-wide constants ───────────────────────────────────────────────────────
// All magic numbers live here so they're easy to find and change in one place.

export const STORAGE_KEY = 'tacticsBoard_plays';
export const PLAYER_COUNT = 5;
export const FIELD_WIDTH = 500;
export const FIELD_HEIGHT = 750;
export const ANIMATION_DURATION = 800; // ms per frame transition
export const SNAP_DISTANCE = 30;       // px — how close the ball must be to snap to a player

// Offset when ball is attached to a player (bottom-left corner, near the number badge)
export const BALL_OFFSET_X = -20; // left of player center
export const BALL_OFFSET_Y = 20;  // below player center

export const ANIM_PATH_CLEAR_DELAY = 2000; // ms — how long movement paths are visible after a step
export const MIN_MOVE_DISTANCE = 5;        // px — minimum movement to show a path
export const ZIGZAG_MIN_DISTANCE = 20;     // px — below this, zigzag falls back to straight
export const ZIGZAG_STEP_SIZE = 25;        // px — zigzag frequency (distance per step)
export const FIRST_ANIM_FRAME_MS = 16;     // ms — threshold for detecting the first animation frame
