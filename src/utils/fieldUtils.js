// ─── Field / sequence factory utilities ──────────────────────────────────────
// Pure functions for generating default state and creating new sequences.

import { PLAYER_COUNT, FIELD_WIDTH, FIELD_HEIGHT } from '../constants';

/** Generate default player positions spread down the centre of the field. */
export const defaultPositions = () =>
  Array.from({ length: PLAYER_COUNT }, (_, i) => ({
    x: FIELD_WIDTH / 2,
    y: 150 + i * 50,
  }));

/** Generate default opponent positions in the lower half of the field. */
export const defaultOpponentPositions = (count = PLAYER_COUNT) =>
  Array.from({ length: count }, (_, i) => ({
    x: FIELD_WIDTH / 2,
    y: 430 + i * 50,
  }));

/** Default ball state: centred on the field, not attached to any player. */
export const defaultBallState = () => ({
  x: FIELD_WIDTH / 2,
  y: FIELD_HEIGHT / 2,
  attachedTo: null,
});

/** Create a blank sequence object with a single default frame. */
export const createBlankSequence = (name = 'Untitled Sequence') => ({
  name,
  frames: [{ players: defaultPositions(), ball: defaultBallState() }],
  created: Date.now(),
});

/** Generate a unique string ID for sequences. */
export const generateSequenceId = () =>
  `seq_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

/**
 * Create an initial sequences state object (a map with one blank sequence).
 * Used when no saved data exists.
 */
export const createBlankSequenceState = (name) => {
  const sequenceId = generateSequenceId();
  return {
    sequences: { [sequenceId]: createBlankSequence(name) },
    current: sequenceId,
  };
};
