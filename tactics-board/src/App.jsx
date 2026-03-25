import React, { useState, useEffect, useCallback, useRef } from 'react';
import Field from './Field';
import Controls from './Controls';
import SPORTS from './sports';

// ─── Constants ────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'tacticsBoard_plays';
const PLAYER_COUNT = 5;
const FIELD_WIDTH = 800;
const FIELD_HEIGHT = 500;
const ANIMATION_DURATION = 800; // ms per frame transition
const SNAP_DISTANCE = 30; // px — how close the ball must be to snap to a player

// Offset when ball is attached to a player (bottom-left corner, near the number badge)
const BALL_OFFSET_X = -20; // left of player center
const BALL_OFFSET_Y = 20;  // below player center

/**
 * Generate default positions for players spread across the field.
 * Returns an array of { x, y } objects.
 */
const defaultPositions = () =>
  Array.from({ length: PLAYER_COUNT }, (_, i) => ({
    x: 150 + i * 120,
    y: 250,
  }));

/** Default ball state (center of field, not attached). */
const defaultBallState = () => ({ x: FIELD_WIDTH / 2, y: FIELD_HEIGHT / 2, attachedTo: null });

/**
 * Generate a unique ID for sequences.
 */
const generateSequenceId = () => {
  return `seq_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Load saved sequences from localStorage.
 * Handles migration from old single-sequence format.
 */
const loadSequences = () => {
  const SEQUENCES_KEY = 'tacticsBoard_sequences';
  const CURRENT_KEY = 'tacticsBoard_currentSequence';
  
  try {
    // Try to load new sequences format
    const sequencesRaw = localStorage.getItem(SEQUENCES_KEY);
    const currentRaw = localStorage.getItem(CURRENT_KEY);
    
    if (sequencesRaw) {
      const sequences = JSON.parse(sequencesRaw);
      const current = currentRaw || Object.keys(sequences)[0];
      return { sequences, current };
    }
    
    // Migration: check for old single-sequence format
    const oldRaw = localStorage.getItem(STORAGE_KEY);
    if (oldRaw) {
      const oldFrames = JSON.parse(oldRaw);
      if (Array.isArray(oldFrames)) {
        // Migrate old format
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
              created: Date.now()
            }
          },
          current: sequenceId
        };
      }
    }
  } catch {
    /* corrupted data — start fresh */
  }
  
  // Default: create a new sequence
  const sequenceId = generateSequenceId();
  return {
    sequences: {
      [sequenceId]: {
        name: 'Untitled Sequence',
        frames: [{ players: defaultPositions(), ball: defaultBallState() }],
        created: Date.now()
      }
    },
    current: sequenceId
  };
};

/**
 * Save sequences to localStorage.
 */
const saveSequences = (sequences, currentSequence) => {
  const SEQUENCES_KEY = 'tacticsBoard_sequences';
  const CURRENT_KEY = 'tacticsBoard_currentSequence';
  
  localStorage.setItem(SEQUENCES_KEY, JSON.stringify(sequences));
  localStorage.setItem(CURRENT_KEY, currentSequence);
};

/**
 * Legacy load function (kept for backward compatibility).
 */
const loadData = () => {
  const { sequences, current } = loadSequences();
  return sequences[current]?.frames || [{ players: defaultPositions(), ball: defaultBallState() }];
};

/**
 * Linear interpolation between two position arrays.
 */
const lerpArray = (from, to, t) =>
  from.map((p, i) => ({
    x: p.x + (to[i].x - p.x) * t,
    y: p.y + (to[i].y - p.y) * t,
  }));

/** Linear interpolation between two single positions. */
const lerpPoint = (from, to, t) => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
});

/**
 * Generate a straight line path between two points.
 */
const createStraightPath = (from, to) => {
  return `M ${from.x},${from.y} L ${to.x},${to.y}`;
};

/**
 * Generate a zigzag path between two points (for ball carrier).
 */
const createZigzagPath = (from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance < 20) return createStraightPath(from, to); // too short for zigzag
  
  const steps = Math.max(3, Math.floor(distance / 25)); // zigzag frequency
  const zigzagOffset = 8; // how much to deviate from straight line
  
  let path = `M ${from.x},${from.y}`;
  
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const midX = from.x + dx * t;
    const midY = from.y + dy * t;
    
    // Alternate left/right offset
    const perpX = -dy / distance * zigzagOffset * (i % 2 === 0 ? 1 : -1);
    const perpY = dx / distance * zigzagOffset * (i % 2 === 0 ? 1 : -1);
    
    path += ` L ${midX + perpX},${midY + perpY}`;
  }
  
  return path + ` L ${to.x},${to.y}`;
};

/**
 * Generate a dashed line path between two points.
 */
const createDashedPath = (from, to) => {
  return `M ${from.x},${from.y} L ${to.x},${to.y}`;
};

/**
 * Generate movement paths between two frames.
 * @param {Object} fromFrame - source frame with players and ball
 * @param {Object} toFrame - destination frame with players and ball
 * @returns {Array} array of path objects for rendering
 */
const generateMovementPaths = (fromFrame, toFrame) => {
  const paths = [];
  
  // Player movement paths
  fromFrame.players.forEach((fromPos, idx) => {
    const toPos = toFrame.players[idx];
    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 5) { // only show path if player moved significantly
      const playerHasBall = fromFrame.ball.attachedTo === idx;
      paths.push({
        type: playerHasBall ? 'zigzag' : 'straight',
        path: playerHasBall 
          ? createZigzagPath(fromPos, toPos)
          : createStraightPath(fromPos, toPos),
        player: idx
      });
    }
  });
  
  // Ball movement path (if ball changes ownership)
  const ballChangesOwner = fromFrame.ball.attachedTo !== toFrame.ball.attachedTo;
  if (ballChangesOwner && fromFrame.ball.attachedTo !== null && toFrame.ball.attachedTo !== null) {
    const fromBallPos = { x: fromFrame.ball.x, y: fromFrame.ball.y };
    const toBallPos = { x: toFrame.ball.x, y: toFrame.ball.y };
    paths.push({
      type: 'dashed',
      path: createDashedPath(fromBallPos, toBallPos),
      ball: true
    });
  }
  
  return paths;
};

// ─── App Component ────────────────────────────────────────────────────────────
export default function App() {
  // Sequence management
  const [sequences, setSequences] = useState(() => {
    const { sequences } = loadSequences();
    return sequences;
  });
  
  const [currentSequenceId, setCurrentSequenceId] = useState(() => {
    const { current } = loadSequences();
    return current;
  });
  
  const currentSequence = sequences[currentSequenceId] || Object.values(sequences)[0];
  
  // Current sport type
  const [sport, setSport] = useState(() => {
    return localStorage.getItem('tacticsBoard_sport') || 'football';
  });
  const sportConfig = SPORTS[sport];

  // All saved frames (from current sequence)
  const [frames, setFrames] = useState(currentSequence?.frames || [{ players: defaultPositions(), ball: defaultBallState() }]);

  // Index of the frame currently being edited
  const [currentFrame, setCurrentFrame] = useState(0);

  // Live player positions on the field (editable via drag)
  const [positions, setPositions] = useState(frames[0].players);

  // Live ball state: { x, y, attachedTo: number|null }
  const [ballPos, setBallPos] = useState(frames[0].ball);

  // Animation state
  const [isPlaying, setIsPlaying] = useState(false);
  const animRef = useRef(null);

  // Animation paths (shown during transitions)
  const [animPaths, setAnimPaths] = useState([]);

  // ── Persist sequences to localStorage whenever they change ──────────────
  useEffect(() => {
    saveSequences(sequences, currentSequenceId);
  }, [sequences, currentSequenceId]);

  // ── Persist frames to current sequence whenever they change ─────────────
  useEffect(() => {
    setSequences(prev => ({
      ...prev,
      [currentSequenceId]: {
        ...prev[currentSequenceId],
        frames
      }
    }));
  }, [frames, currentSequenceId]);

  // ── Sync frames when switching sequences ────────────────────────────────
  useEffect(() => {
    if (currentSequence) {
      setFrames(currentSequence.frames);
      setCurrentFrame(0);
      setAnimPaths([]);
    }
  }, [currentSequenceId, currentSequence]);

  // ── Persist sport selection ──────────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem('tacticsBoard_sport', sport);
  }, [sport]);

  // ── Sync positions when user switches frames ────────────────────────────
  useEffect(() => {
    if (!isPlaying) {
      setPositions(frames[currentFrame].players);
      setBallPos(frames[currentFrame].ball);
      
      // Show movement paths when stepping between frames
      const prevFrameIdx = currentFrame - 1;
      if (prevFrameIdx >= 0 && frames[prevFrameIdx] && frames[currentFrame]) {
        const paths = generateMovementPaths(frames[prevFrameIdx], frames[currentFrame]);
        setAnimPaths(paths);
        
        // Clear paths after a short delay
        const timer = setTimeout(() => setAnimPaths([]), 2000);
        return () => clearTimeout(timer);
      } else {
        setAnimPaths([]);
      }
    }
  }, [currentFrame, frames, isPlaying]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  /**
   * Move a single player to a new position (drag result).
   * Also updates the current frame in the frames array.
   */
  const handlePlayerMove = useCallback(
    (index, x, y) => {
      setPositions((prev) => {
        const next = [...prev];
        next[index] = { x, y };
        return next;
      });

      // If ball is attached to this player, move the ball too
      setBallPos((prev) => {
        if (prev.attachedTo === index) {
          const updated = { ...prev, x: x + BALL_OFFSET_X, y: y + BALL_OFFSET_Y };
          // Also persist ball into frames
          setFrames((fr) => {
            const copy = fr.map((f) => ({ ...f }));
            copy[currentFrame] = {
              ...copy[currentFrame],
              players: copy[currentFrame].players.map((p, i) =>
                i === index ? { x, y } : p
              ),
              ball: updated,
            };
            return copy;
          });
          return updated;
        }
        // Ball not attached — just persist player position
        setFrames((fr) => {
          const copy = fr.map((f) => ({ ...f }));
          copy[currentFrame] = {
            ...copy[currentFrame],
            players: copy[currentFrame].players.map((p, i) =>
              i === index ? { x, y } : p
            ),
          };
          return copy;
        });
        return prev;
      });
    },
    [currentFrame]
  );

  /**
   * Move the ball to a new position (drag in progress).
   * Detaches from any player while dragging.
   */
  const handleBallMove = useCallback(
    (x, y) => {
      const newBall = { x, y, attachedTo: null };
      setBallPos(newBall);
      setFrames((prev) => {
        const updated = prev.map((f) => ({ ...f }));
        updated[currentFrame] = { ...updated[currentFrame], ball: newBall };
        return updated;
      });
    },
    [currentFrame]
  );

  /**
   * When the ball is released, check if it's near a player and snap/attach.
   */
  const handleBallDrop = useCallback(
    () => {
      setBallPos((prev) => {
        // Find nearest player within snap distance
        let nearest = null;
        let minDist = SNAP_DISTANCE;
        positions.forEach((p, idx) => {
          const dx = p.x - prev.x;
          const dy = p.y - prev.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < minDist) {
            minDist = dist;
            nearest = idx;
          }
        });

        if (nearest !== null) {
          // Snap to player position and attach
          const snapped = { x: positions[nearest].x + BALL_OFFSET_X, y: positions[nearest].y + BALL_OFFSET_Y, attachedTo: nearest };
          setFrames((fr) => {
            const copy = fr.map((f) => ({ ...f }));
            copy[currentFrame] = { ...copy[currentFrame], ball: snapped };
            return copy;
          });
          return snapped;
        }
        return prev;
      });
    },
    [currentFrame, positions]
  );

  /** Append a new frame that clones the current positions. */
  const addFrame = useCallback(() => {
    setFrames((prev) => [
      ...prev,
      { players: positions.map((p) => ({ ...p })), ball: { ...ballPos, attachedTo: ballPos.attachedTo } },
    ]);
    setCurrentFrame((prev) => prev + 1);
  }, [positions, ballPos]);

  /** Delete the current frame (keep at least one). */
  const deleteFrame = useCallback(() => {
    if (frames.length <= 1) return;
    setFrames((prev) => prev.filter((_, i) => i !== currentFrame));
    setCurrentFrame((prev) => Math.min(prev, frames.length - 2));
  }, [currentFrame, frames.length]);

  /** Reset all frames back to a single default. */
  const resetAll = useCallback(() => {
    const fresh = [{ players: defaultPositions(), ball: defaultBallState() }];
    setFrames(fresh);
    setCurrentFrame(0);
    setPositions(fresh[0].players);
    setBallPos(fresh[0].ball);
  }, []);

  /** Create a new sequence. */
  const createNewSequence = useCallback(() => {
    const sequenceId = generateSequenceId();
    const newSequence = {
      name: `Sequence ${Object.keys(sequences).length + 1}`,
      frames: [{ players: defaultPositions(), ball: defaultBallState() }],
      created: Date.now()
    };
    
    setSequences(prev => ({ ...prev, [sequenceId]: newSequence }));
    setCurrentSequenceId(sequenceId);
  }, [sequences]);
  
  /** Rename current sequence. */
  const renameSequence = useCallback((newName) => {
    setSequences(prev => ({
      ...prev,
      [currentSequenceId]: {
        ...prev[currentSequenceId],
        name: newName
      }
    }));
  }, [currentSequenceId]);
  
  /** Delete current sequence (if more than one exists). */
  const deleteSequence = useCallback(() => {
    const sequenceIds = Object.keys(sequences);
    if (sequenceIds.length <= 1) return;
    
    const remainingSequences = { ...sequences };
    delete remainingSequences[currentSequenceId];
    
    const nextSequenceId = sequenceIds.find(id => id !== currentSequenceId);
    
    setSequences(remainingSequences);
    setCurrentSequenceId(nextSequenceId);
  }, [sequences, currentSequenceId]);

  /** Change sport and persist to localStorage. */
  const changeSport = useCallback((newSport) => {
    setSport(newSport);
  }, []);

  /**
   * Animate through all frames sequentially.
   * Uses requestAnimationFrame + linear interpolation.
   */
  const playAnimation = useCallback(() => {
    if (frames.length < 2) return;
    setIsPlaying(true);

    let frameIdx = 0;
    let startTime = null;

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const t = Math.min(elapsed / ANIMATION_DURATION, 1);

      const from = frames[frameIdx];
      const to = frames[frameIdx + 1];
      const interpolatedPlayers = lerpArray(from.players, to.players, t);
      setPositions(interpolatedPlayers);

      // Generate animation paths on first step of each transition
      if (elapsed <= 16) { // ~first frame
        const paths = generateMovementPaths(from, to);
        setAnimPaths(paths);
      }

      // If ball is attached in the target frame, follow that player
      if (to.ball.attachedTo !== null) {
        const attachIdx = to.ball.attachedTo;
        const playerPos = interpolatedPlayers[attachIdx];
        setBallPos({ x: playerPos.x + BALL_OFFSET_X, y: playerPos.y + BALL_OFFSET_Y, attachedTo: attachIdx });
      } else {
        setBallPos({ ...lerpPoint(from.ball, to.ball, t), attachedTo: null });
      }

      if (t < 1) {
        // Continue interpolating this transition
        animRef.current = requestAnimationFrame(step);
      } else if (frameIdx + 1 < frames.length - 1) {
        // Move to the next transition
        frameIdx++;
        startTime = null;
        animRef.current = requestAnimationFrame(step);
      } else {
        // Animation complete
        setIsPlaying(false);
        setCurrentFrame(frames.length - 1);
        setAnimPaths([]); // clear paths when animation ends
      }
    };

    animRef.current = requestAnimationFrame(step);
  }, [frames]);

  /** Stop animation mid-play. */
  const stopAnimation = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setIsPlaying(false);
    setAnimPaths([]); // clear paths when stopping
  }, []);

  /** Navigate to previous frame. */
  const goToPreviousFrame = useCallback(() => {
    if (currentFrame > 0) {
      setCurrentFrame(prev => prev - 1);
    }
  }, [currentFrame]);

  /** Navigate to next frame. */
  const goToNextFrame = useCallback(() => {
    if (currentFrame < frames.length - 1) {
      setCurrentFrame(prev => prev + 1);
    }
  }, [currentFrame, frames.length]);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="app">
      <h1 className="title">🏟️ Tactics Board</h1>

      <Field
        width={FIELD_WIDTH}
        height={FIELD_HEIGHT}
        positions={positions}
        ballPos={ballPos}
        onPlayerMove={handlePlayerMove}
        onBallMove={handleBallMove}
        onBallDrop={handleBallDrop}
        animPaths={animPaths}
        sportConfig={sportConfig}
        disabled={isPlaying}
      />

      <Controls
        currentFrame={currentFrame}
        totalFrames={frames.length}
        isPlaying={isPlaying}
        onSelectFrame={setCurrentFrame}
        onAddFrame={addFrame}
        onDeleteFrame={deleteFrame}
        onPlay={playAnimation}
        onStop={stopAnimation}
        onReset={resetAll}
        onPreviousFrame={goToPreviousFrame}
        onNextFrame={goToNextFrame}
        sport={sport}
        sports={SPORTS}
        onSportChange={changeSport}
        sequences={sequences}
        currentSequenceId={currentSequenceId}
        onSequenceChange={setCurrentSequenceId}
        onCreateSequence={createNewSequence}
        onRenameSequence={renameSequence}
        onDeleteSequence={deleteSequence}
      />
    </div>
  );
}
