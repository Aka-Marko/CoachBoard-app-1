import React, { useState, useEffect, useCallback, useRef } from 'react';
import Field from './Field';
import Controls from './Controls';
import SPORTS from './sports';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Login from './Login';
import { getUserSequences, createSequenceForUser, saveSequence, deleteSequenceById, createLogo, getUserLogos, deleteLogoById, savePlayerLogos, getUserProfile } from './firestoreHelpers';

// ─── Constants ────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'tacticsBoard_plays';
const PLAYER_COUNT = 5;
const FIELD_WIDTH = 500;
const FIELD_HEIGHT = 750;
const ANIMATION_DURATION = 800; // ms per frame transition
const SNAP_DISTANCE = 30; // px — how close the ball must be to snap to a player

// Offset when ball is attached to a player (bottom-left corner, near the number badge)
const BALL_OFFSET_X = -20; // left of player center
const BALL_OFFSET_Y = 20;  // below player center

const ANIM_PATH_CLEAR_DELAY = 2000; // ms — how long movement paths are visible
const MIN_MOVE_DISTANCE = 5;        // px — minimum movement to show a path
const ZIGZAG_MIN_DISTANCE = 20;     // px — below this, zigzag falls back to straight
const ZIGZAG_STEP_SIZE = 25;        // px — zigzag frequency (distance per step)
const FIRST_ANIM_FRAME_MS = 16;     // ms — threshold for detecting the first animation frame

/**
 * Generate default positions for players spread across the field.
 * Returns an array of { x, y } objects.
 */
const defaultPositions = () =>
  Array.from({ length: PLAYER_COUNT }, (_, i) => ({
    x: FIELD_WIDTH / 2,
    y: 150 + i * 50,
  }));

/** Default ball state (center of field, not attached). */
const defaultBallState = () => ({ x: FIELD_WIDTH / 2, y: FIELD_HEIGHT / 2, attachedTo: null });

const createBlankSequence = (name = 'Untitled Sequence') => ({
  name,
  frames: [{ players: defaultPositions(), ball: defaultBallState() }],
  created: Date.now()
});

const createBlankSequenceState = (name) => {
  const sequenceId = generateSequenceId();
  return {
    sequences: {
      [sequenceId]: createBlankSequence(name)
    },
    current: sequenceId
  };
};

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
  return createBlankSequenceState();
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
  
  if (distance < ZIGZAG_MIN_DISTANCE) return createStraightPath(from, to); // too short for zigzag
  
  const steps = Math.max(3, Math.floor(distance / ZIGZAG_STEP_SIZE)); // zigzag frequency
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
    
    if (distance > MIN_MOVE_DISTANCE) { // only show path if player moved significantly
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
      path: createStraightPath(fromBallPos, toBallPos),
      ball: true
    });
  }
  
  return paths;
};

// ─── App Component ────────────────────────────────────────────────────────────
export default function App() {
  // Load initial state once — avoids calling loadSequences() twice
  const initRef = useRef(null);
  if (!initRef.current) initRef.current = loadSequences();

  // Sequence management
  const [sequences, setSequences] = useState(() => initRef.current.sequences);
  
  const [currentSequenceId, setCurrentSequenceId] = useState(() => initRef.current.current);
  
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
  const [user, setUser] = useState(null);
  const userRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const [isSaving, setIsSaving] = useState(false);

  // Logo management
  const [logos, setLogos] = useState([]);
  const [playerLogos, setPlayerLogos] = useState({});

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
    // Debounced Firestore save
    if (userRef.current) {
      setIsSaving(true);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        saveSequence(currentSequenceId, { frames }, userRef.current.uid)
          .then(() => setIsSaving(false))
          .catch(err => {
            console.warn('Failed to save frames to server', err);
            setIsSaving(false);
          });
      }, 1000);
    }
    
    // Save instantly if the user closes the tab / navigates away
    const forceSave = () => {
      if (document.visibilityState === 'hidden' && userRef.current) {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveSequence(currentSequenceId, { frames }, userRef.current.uid).catch(() => {});
      }
    };
    window.addEventListener('visibilitychange', forceSave);
    return () => window.removeEventListener('visibilitychange', forceSave);
  }, [frames, currentSequenceId]);

  // ── Sync frames when switching sequences ────────────────────────────────
  useEffect(() => {
    // Intentionally only depends on currentSequenceId — we want this to run
    // only when the user switches sequences, not on every frame edit.
    const seq = sequences[currentSequenceId];
    if (seq) {
      setFrames(seq.frames);
      setCurrentFrame(0);
      setAnimPaths([]);
    }
  }, [currentSequenceId]); // eslint-disable-line react-hooks/exhaustive-deps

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
        const timer = setTimeout(() => setAnimPaths([]), ANIM_PATH_CLEAR_DELAY);
        return () => clearTimeout(timer);
      } else {
        setAnimPaths([]);
      }
    }
  }, [currentFrame, frames, isPlaying]);

  // ── Cleanup animation on unmount ────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  // ── Keep userRef in sync so callbacks can access current user ───────────
  useEffect(() => { userRef.current = user; }, [user]);

  // ── Auth: observe user state and load their sequences ───────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const [serverSeqs, serverLogos, serverProfile] = await Promise.all([
            getUserSequences(u.uid),
            getUserLogos(u.uid),
            getUserProfile(u.uid),
          ]);
          setLogos(serverLogos);
          // Ensure default IK Sätra logo is present in user's Firestore logos
          const defaultPath = '/logos/iksatra.jpeg';
          let defaultLogoDoc = serverLogos.find(l => l.dataUrl === defaultPath || (l.name && l.name.toLowerCase().includes('iksatra')));

          const ensureDefaultLogoAndProfile = async () => {
            try {
              // Create default logo doc if missing
              if (!defaultLogoDoc) {
                const id = await createLogo(u.uid, { name: 'IK Sätra', dataUrl: defaultPath });
                defaultLogoDoc = { id, name: 'IK Sätra', dataUrl: defaultPath };
                setLogos(prev => {
                  // avoid double-insert
                  if (prev.some(p => p.id === id)) return prev;
                  return [...prev, defaultLogoDoc];
                });
              }

              // If the user's profile has no playerLogos, assign the default logo to all players
              if (!serverProfile || !serverProfile.playerLogos || Object.keys(serverProfile.playerLogos).length === 0) {
                const defaultMap = {};
                for (let i = 0; i < PLAYER_COUNT; i++) defaultMap[String(i)] = defaultLogoDoc.id;
                await savePlayerLogos(u.uid, defaultMap);
                setPlayerLogos(defaultMap);
              }
            } catch (err) {
              console.warn('Failed to ensure default logo/profile for user', err);
            }
          };
          // fire-and-forget but run the async logic
          ensureDefaultLogoAndProfile();
          setPlayerLogos(serverProfile?.playerLogos || {});
          if (serverSeqs && Object.keys(serverSeqs).length) {
            setSequences((prev) => {
              const merged = { ...prev, ...serverSeqs };
              const targetId = merged[currentSequenceId] ? currentSequenceId : Object.keys(serverSeqs)[0];
              
              setCurrentSequenceId(targetId);
              setFrames(merged[targetId].frames);
              setCurrentFrame(0);
              setPositions(merged[targetId].frames[0].players);
              setBallPos(merged[targetId].frames[0].ball);
              setAnimPaths([]);
              
              return merged;
            });
          } else {
            // Sync current local sequences to server so they aren't lost
            setSequences((prev) => {
              Object.entries(prev).forEach(([id, seq]) => {
                createSequenceForUser(u.uid, seq, id).catch(err => 
                  console.warn('Failed to upload local sequence', err)
                );
              });
              return prev;
            });
          }
        } catch (err) {
          console.warn('Failed to load sequences from server, using local data', err);
        }
      } else {
        // User logged out — clear logo state
        setLogos([]);
        setPlayerLogos({});
      }
    });
    return () => unsub();
  }, []);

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
            const copy = [...fr];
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
          const copy = [...fr];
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
        const updated = [...prev];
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
            const copy = [...fr];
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
    if (!window.confirm('Reset all frames? This cannot be undone.')) return;
    const fresh = [{ players: defaultPositions(), ball: defaultBallState() }];
    setFrames(fresh);
    setCurrentFrame(0);
    setPositions(fresh[0].players);
    setBallPos(fresh[0].ball);
  }, []);

  /** Create a new sequence. */
  const createNewSequence = useCallback(() => {
    // Generate the ID locally first so the UI can update immediately.
    // Previously this was async and awaited Firestore — that meant the
    // button appeared to do nothing for several seconds while the network
    // request was in flight, which made it feel broken.
    const sequenceId = generateSequenceId();
    const newSequence = {
      ...createBlankSequence(`Sequence ${Object.keys(sequences).length + 1}`)
    };

    // Update the UI instantly — no waiting for Firestore.
    setSequences(prev => ({ ...prev, [sequenceId]: newSequence }));
    setCurrentSequenceId(sequenceId);
    // Explicitly reset frames and frame index so the new sequence always
    // starts with a single blank frame. Without this, the frames-persist
    // effect (which watches `frames`) could fire before the sequence-switch
    // effect and overwrite the new sequence's default frames with whatever
    // was loaded from the previous sequence.
    setFrames(newSequence.frames);
    setCurrentFrame(0);

    // Fire-and-forget Firestore write in the background.
    // We pass the locally-generated ID so the document gets the same key
    // on the server as it has in local state.
    if (user) {
      createSequenceForUser(user.uid, newSequence, sequenceId).catch(err =>
        console.warn('Failed to save new sequence to server', err)
      );
    }
  }, [sequences, user]);
  
  /** Rename current sequence. */
  const renameSequence = useCallback((newName) => {
    setSequences(prev => ({
      ...prev,
      [currentSequenceId]: {
        ...prev[currentSequenceId],
        name: newName
      }
    }));
    if (user) {
      saveSequence(currentSequenceId, { name: newName }, user.uid).catch(err =>
        console.warn('Failed to rename sequence on server', err)
      );
    }
  }, [currentSequenceId, user]);
  
  /** Delete current sequence (if more than one exists). */
  const deleteSequence = useCallback(() => {
    const sequenceIds = Object.keys(sequences);
    if (sequenceIds.length <= 1) return;

    if (user) {
      deleteSequenceById(currentSequenceId).catch(err =>
        console.warn('Failed to delete sequence from server', err)
      );
    }

    const remainingSequences = { ...sequences };
    delete remainingSequences[currentSequenceId];
    const nextSequenceId = sequenceIds.find(id => id !== currentSequenceId);
    setSequences(remainingSequences);
    setCurrentSequenceId(nextSequenceId);
  }, [sequences, currentSequenceId, user]);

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
      if (elapsed <= FIRST_ANIM_FRAME_MS) { // ~first frame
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

  /** Upload a logo file: resize client-side, store base64 in Firestore. */
  const handleLogoUpload = useCallback((file) => {
    if (file.size > 3 * 1024 * 1024) {
      window.alert('Image is too large (max 3 MB). Please use a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => window.alert('Could not read this file. Please try another image.');
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => window.alert('Invalid image format. Please upload PNG, JPG, or WebP.');
      img.onload = () => {
        // Resize to max 200×200 so the base64 stays well under Firestore's 1 MB limit.
        const MAX = 200;
        const scale = Math.min(MAX / img.width, MAX / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const name = file.name.replace(/\.[^/.]+$/, '');
        if (userRef.current) {
          createLogo(userRef.current.uid, { name, dataUrl }).then(id => {
            setLogos(prev => [...prev, { id, name, dataUrl }]);
          }).catch(err => {
            console.warn('Failed to upload logo', err);
            window.alert('Upload failed. Check your connection or Firestore rules.');
          });
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }, []);

  /** Delete a logo and remove it from any player assignments. */
  const handleDeleteLogo = useCallback((logoId) => {
    setLogos(prev => prev.filter(l => l.id !== logoId));
    setPlayerLogos(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(k => { if (updated[k] === logoId) delete updated[k]; });
      if (userRef.current) {
        savePlayerLogos(userRef.current.uid, updated).catch(err =>
          console.warn('Failed to save player logos', err)
        );
      }
      return updated;
    });
    deleteLogoById(logoId).catch(err => console.warn('Failed to delete logo from server', err));
  }, []);

  /** Assign (or clear) a logo for a specific player index. */
  const handleAssignLogo = useCallback((playerIndex, logoId) => {
    setPlayerLogos(prev => {
      const updated = { ...prev };
      if (logoId) {
        updated[String(playerIndex)] = logoId;
      } else {
        delete updated[String(playerIndex)];
      }
      if (userRef.current) {
        savePlayerLogos(userRef.current.uid, updated).catch(err =>
          console.warn('Failed to save player logos', err)
        );
      }
      return updated;
    });
  }, []);

  /** Assign one logo to ALL players at once. */
  const handleAssignLogoToAll = useCallback((logoId) => {
    setPlayerLogos(() => {
      const updated = {};
      for (let i = 0; i < PLAYER_COUNT; i++) {
        if (logoId) updated[String(i)] = logoId;
      }
      if (userRef.current) {
        savePlayerLogos(userRef.current.uid, updated).catch(err =>
          console.warn('Failed to save player logos', err)
        );
      }
      return updated;
    });
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────
  if (!user) {
    return <Login />;
  }

  // Build per-player logo data URLs to pass down to Field → Player.
  // The synthetic 'iksatra' id maps to the static public file.
  const playerLogoSrcs = Array.from({ length: PLAYER_COUNT }, (_, i) => {
    const logoId = playerLogos[String(i)];
    if (!logoId) return null;
    if (logoId === 'iksatra') return '/logos/iksatra.jpeg';
    return logos.find(l => l.id === logoId)?.dataUrl ?? null;
  });

  return (
    <div className="app">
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
        onLogout={() => signOut(auth)}
        logos={logos}
        playerLogos={playerLogos}
        onLogoUpload={handleLogoUpload}
        onDeleteLogo={handleDeleteLogo}
        onAssignLogo={handleAssignLogo}
        onAssignLogoToAll={handleAssignLogoToAll}
        playerCount={PLAYER_COUNT}
        isSaving={isSaving}
      />
      <div className="field-wrapper">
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
          playerLogoSrcs={playerLogoSrcs}
        />
      </div>
    </div>
  );
}
