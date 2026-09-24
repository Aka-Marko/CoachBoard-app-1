// ─── localStorage helpers for sequence persistence ───────────────────────────
// Handles loading (with old-format migration) and saving sequences.

import { STORAGE_KEY } from '../constants';
import { defaultBallState, createBlankSequenceState, generateSequenceId } from './fieldUtils';

const SEQUENCES_KEY = 'tacticsBoard_sequences';
const CURRENT_KEY = 'tacticsBoard_currentSequence';

const scopedKey = (key, userId) => `${key}:${userId || 'guest'}`;

/**
 * Load sequences from localStorage.
 * Handles migration from the old single-sequence array format.
 * Falls back to a blank sequence state if nothing is saved or data is corrupt.
 */
export const loadSequences = (userId) => {
  try {
    const sequencesRaw = localStorage.getItem(scopedKey(SEQUENCES_KEY, userId));
    const currentRaw = localStorage.getItem(scopedKey(CURRENT_KEY, userId));

    if (sequencesRaw) {
      const sequences = JSON.parse(sequencesRaw);
      const current = currentRaw || Object.keys(sequences)[0];
      return { sequences, current };
    }

    // Migration: old format stored a flat frames array under STORAGE_KEY
    const oldRaw = userId ? null : localStorage.getItem(STORAGE_KEY);
    if (oldRaw) {
      const oldFrames = JSON.parse(oldRaw);
      if (Array.isArray(oldFrames)) {
        const migratedFrames = oldFrames.map((frame) => {
          if (Array.isArray(frame)) {
            return { players: frame, ball: defaultBallState() };
          }
          if (frame.players) {
            return { ...frame, ball: { ...frame.ball, attachedTo: frame.ball.attachedTo ?? null } };
          }
          return frame;
        });

        const sequenceId = generateSequenceId();
        return {
          sequences: {
            [sequenceId]: {
              name: 'Untitled Sequence',
              frames: migratedFrames,
              created: Date.now(),
            },
          },
          current: sequenceId,
        };
      }
    }
  } catch {
    /* corrupted data — start fresh */
  }

  return createBlankSequenceState();
};

/** Persist sequences map and current sequence ID to localStorage. */
export const saveSequences = (sequences, currentSequence, userId) => {
  localStorage.setItem(scopedKey(SEQUENCES_KEY, userId), JSON.stringify(sequences));
  localStorage.setItem(scopedKey(CURRENT_KEY, userId), currentSequence);
};
