// ─── useBoard ────────────────────────────────────────────────────────────────
// Central board state: sport, sequences, frames, player/ball positions,
// animation playback, and all related Firestore + localStorage sync.

import { useState, useEffect, useCallback, useRef } from 'react';
import SPORTS from '../sports';
import {
  BALL_OFFSET_X,
  BALL_OFFSET_Y,
  SNAP_DISTANCE,
  ANIMATION_DURATION,
  ANIM_PATH_CLEAR_DELAY,
  FIRST_ANIM_FRAME_MS,
  PLAYER_COUNT,
} from '../constants';
import {
  defaultPositions,
  defaultOpponentPositions,
  defaultBallState,
  resizePositions,
  createBlankSequence,
  generateSequenceId,
} from '../utils/fieldUtils';
import { lerpArray, lerpPoint, generateMovementPaths } from '../utils/animationUtils';
import { loadSequences, saveSequences } from '../utils/sequenceStorage';
import {
  getUserSequences,
  createSequenceForUser,
  saveSequence,
  deleteSequenceById,
} from '../firestoreHelpers';

const normalizeSequence = (sequence) => {
  const sportKey = SPORTS[sequence.sport] ? sequence.sport : 'football';
  const playerCount = SPORTS[sportKey].playerCount;
  const frames = sequence.frames?.length ? sequence.frames : createBlankSequence(sequence.name, playerCount).frames;
  return {
    ...sequence,
    sport: sportKey,
    frames: frames.map((frame) => ({
      ...frame,
      players: resizePositions(frame.players, playerCount, defaultPositions),
      opponents: resizePositions(frame.opponents, playerCount, defaultOpponentPositions),
      ball: frame.ball || defaultBallState(),
    })),
  };
};

const normalizeSequences = (sequences) => Object.fromEntries(
  Object.entries(sequences).map(([id, sequence]) => [id, normalizeSequence(sequence)])
);

export default function useBoard(user) {
  // Load initial state once — avoids calling loadSequences() twice
  const initRef = useRef(null);
  if (!initRef.current) initRef.current = loadSequences(user.uid);

  const initialSport = localStorage.getItem(`tacticsBoard_sport:${user.uid}`) || 'football';

  const [sport, setSport] = useState(
    () => initialSport
  );
  const [sequences, setSequences] = useState(() => normalizeSequences(initRef.current.sequences));
  const [currentSequenceId, setCurrentSequenceId] = useState(() => initRef.current.current);

  const currentSequence =
    sequences[currentSequenceId] || Object.values(sequences)[0];

  const [frames, setFrames] = useState(
    currentSequence?.frames || createBlankSequence('Untitled Sequence', SPORTS[initialSport]?.playerCount || PLAYER_COUNT).frames
  );
  const [currentFrame, setCurrentFrame] = useState(0);
  const [positions, setPositions] = useState(frames[0].players);
  const [ballPos, setBallPos] = useState(frames[0].ball);
  const [opponentPositions, setOpponentPositions] = useState(
    () => frames[0].opponents || defaultOpponentPositions()
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [animPaths, setAnimPaths] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  // ── Active player counts (how many of each team appear on field) ──────────
  const [homeCount, setHomeCount] = useState(() => {
    const saved = parseInt(localStorage.getItem(`tacticsBoard_homeCount:${user.uid}`), 10);
    const max = SPORTS[initialSport]?.playerCount || PLAYER_COUNT;
    return saved ? Math.min(saved, max) : max;
  });
  const [opponentCount, setOpponentCount] = useState(() => {
    const saved = parseInt(localStorage.getItem(`tacticsBoard_opponentCount:${user.uid}`), 10);
    const max = SPORTS[initialSport]?.playerCount || PLAYER_COUNT;
    return saved ? Math.min(saved, max) : max;
  });

  const animRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const saveVersionRef = useRef(0);
  // Ref keeps the latest user available in async callbacks
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
    saveVersionRef.current += 1;
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [user]);
  // Ref keeps the latest sport so every async Firestore write tags the correct sport
  const sportRef = useRef(sport);
  useEffect(() => { sportRef.current = sport; }, [sport]);
  // Ref keeps the latest opponent positions for use inside frame-update callbacks
  const opponentPositionsRef = useRef(null);
  useEffect(() => { opponentPositionsRef.current = opponentPositions; }, [opponentPositions]);

  // ── Persist sequences to localStorage whenever they change ───────────────
  useEffect(() => {
    saveSequences(sequences, currentSequenceId, user.uid);
  }, [sequences, currentSequenceId, user.uid]);

  // ── Persist frames into the current sequence + debounced Firestore save ──
  useEffect(() => {
    setSequences((prev) => ({
      ...prev,
      [currentSequenceId]: { ...prev[currentSequenceId], frames },
    }));

    if (userRef.current) {
      const saveUserId = userRef.current.uid;
      const saveVersion = saveVersionRef.current;
      setIsSaving(true);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        if (saveVersion !== saveVersionRef.current || userRef.current?.uid !== saveUserId) return;
        saveSequence(currentSequenceId, { frames, sport: sportRef.current }, saveUserId)
          .then(() => {
            if (saveVersion === saveVersionRef.current) setIsSaving(false);
          })
          .catch((err) => {
            console.warn('Failed to save frames to server', err);
            if (saveVersion === saveVersionRef.current) setIsSaving(false);
          });
      }, 1000);
    }

    // Save immediately when the tab is backgrounded / closed
    const forceSave = () => {
      if (document.visibilityState === 'hidden' && userRef.current) {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveSequence(currentSequenceId, { frames, sport: sportRef.current }, userRef.current.uid).catch(() => {});
      }
    };
    window.addEventListener('visibilitychange', forceSave);
    return () => {
      window.removeEventListener('visibilitychange', forceSave);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [frames, currentSequenceId]);

  // ── Sync frames when the user switches sequences ──────────────────────────
  useEffect(() => {
    // Intentionally only depends on currentSequenceId — we want this to run
    // only when the user switches sequences, not on every frame edit.
    const seq = sequences[currentSequenceId];
    if (seq) {
      const normalized = normalizeSequence(seq);
      setFrames(normalized.frames);
      setSport(normalized.sport);
      setCurrentFrame(0);
      setAnimPaths([]);
    }
  }, [currentSequenceId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Persist sport selection ───────────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem(`tacticsBoard_sport:${user.uid}`, sport);
  }, [sport, user.uid]);

  // ── Persist active player counts ─────────────────────────────────────────
  useEffect(() => { localStorage.setItem(`tacticsBoard_homeCount:${user.uid}`, homeCount); }, [homeCount, user.uid]);
  useEffect(() => { localStorage.setItem(`tacticsBoard_opponentCount:${user.uid}`, opponentCount); }, [opponentCount, user.uid]);

  // ── Sync live positions when the user steps between frames ────────────────
  useEffect(() => {
    if (!isPlaying) {
      setPositions(frames[currentFrame].players);
      setBallPos(frames[currentFrame].ball);
      if (frames[currentFrame].opponents) {
        setOpponentPositions(frames[currentFrame].opponents);
      } else {
        setOpponentPositions(defaultOpponentPositions(SPORTS[sport]?.playerCount));
      }

      const prevFrameIdx = currentFrame - 1;
      if (prevFrameIdx >= 0 && frames[prevFrameIdx]) {
        const paths = generateMovementPaths(frames[prevFrameIdx], frames[currentFrame]);
        setAnimPaths(paths);
        const timer = setTimeout(() => setAnimPaths([]), ANIM_PATH_CLEAR_DELAY);
        return () => clearTimeout(timer);
      } else {
        setAnimPaths([]);
      }
    }
  }, [currentFrame, frames, isPlaying, sport]);

  // ── Cleanup animation RAF on unmount ─────────────────────────────────────
  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  // ── Load sequences from Firestore when the user logs in ──────────────────
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      try {
        const serverSeqs = await getUserSequences(user.uid);
        if (serverSeqs && Object.keys(serverSeqs).length) {
          const normalized = normalizeSequences(serverSeqs);
          const targetId = normalized[currentSequenceId]
              ? currentSequenceId
              : Object.keys(normalized)[0];
          setSequences(normalized);
          setCurrentSequenceId(targetId);
          setFrames(normalized[targetId].frames);
          setSport(normalized[targetId].sport);
          setCurrentFrame(0);
          setPositions(normalized[targetId].frames[0].players);
          setBallPos(normalized[targetId].frames[0].ball);
          setOpponentPositions(normalized[targetId].frames[0].opponents);
          setAnimPaths([]);
        } else {
          // No server sequences yet — upload existing local ones
          setSequences((prev) => {
            Object.entries(prev).forEach(([id, seq]) => {
              // Preserve any sport already on the seq, else tag with the current sport
              createSequenceForUser(user.uid, { ...seq, sport: seq.sport || sportRef.current }, id).catch((err) =>
                console.warn('Failed to upload local sequence', err)
              );
            });
            return prev;
          });
        }
      } catch (err) {
        console.warn('Failed to load sequences from server, using local data', err);
      }
    };

    load();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Sport ─────────────────────────────────────────────────────────────────

  const changeSport = useCallback((newSport) => {
    setSport(newSport);
    const max = SPORTS[newSport]?.playerCount || PLAYER_COUNT;
    setHomeCount((prev) => Math.min(prev, max));
    setOpponentCount((prev) => Math.min(prev, max));
    setSequences((prev) => ({
      ...prev,
      [currentSequenceId]: { ...prev[currentSequenceId], sport: newSport },
    }));
    setFrames((prev) => prev.map((frame) => ({
      ...frame,
      players: resizePositions(frame.players, max, defaultPositions),
      opponents: resizePositions(frame.opponents, max, defaultOpponentPositions),
    })));
  }, [currentSequenceId]);

  // ── Player & ball drag handlers ───────────────────────────────────────────

  /** Update a player's position (called continuously during drag). */
  const handlePlayerMove = useCallback(
    (index, x, y) => {
      setPositions((prev) => {
        const next = [...prev];
        next[index] = { x, y };
        return next;
      });

      setBallPos((prev) => {
        if (prev.attachedTo === index) {
          // Ball is carried by this player — move it with them
          const updated = { ...prev, x: x + BALL_OFFSET_X, y: y + BALL_OFFSET_Y };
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
        // Ball is free — just persist the player position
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

  /** Move the ball freely (called continuously during drag). */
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

  /** Snap the ball to the nearest player on drop, or leave it free. */
  const handleBallDrop = useCallback(() => {
    setBallPos((prev) => {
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
        const snapped = {
          x: positions[nearest].x + BALL_OFFSET_X,
          y: positions[nearest].y + BALL_OFFSET_Y,
          attachedTo: nearest,
        };
        setFrames((fr) => {
          const copy = [...fr];
          copy[currentFrame] = { ...copy[currentFrame], ball: snapped };
          return copy;
        });
        return snapped;
      }
      return prev;
    });
  }, [currentFrame, positions]);

  // ── Frame management ──────────────────────────────────────────────────────

  /** Append a new frame that clones the current positions. */
  const addFrame = useCallback(() => {
    setFrames((prev) => [
      ...prev,
      {
        players: positions.map((p) => ({ ...p })),
        ball: { ...ballPos, attachedTo: ballPos.attachedTo },
        opponents: opponentPositions.map((p) => ({ ...p })),
      },
    ]);
    setCurrentFrame((prev) => prev + 1);
  }, [positions, ballPos, opponentPositions]);

  /** Delete the current frame (minimum one frame is always kept). */
  const deleteFrame = useCallback(() => {
    if (frames.length <= 1) return;
    setFrames((prev) => prev.filter((_, i) => i !== currentFrame));
    setCurrentFrame((prev) => Math.min(prev, frames.length - 2));
  }, [currentFrame, frames.length]);

  /** Reset all frames back to a single default frame. */
  const resetAll = useCallback(() => {
    if (!window.confirm('Reset all frames? This cannot be undone.')) return;
    const playerCount = SPORTS[sport]?.playerCount || PLAYER_COUNT;
    const freshOpps = defaultOpponentPositions(playerCount);
    const fresh = [{ players: defaultPositions(playerCount), ball: defaultBallState(), opponents: freshOpps }];
    setFrames(fresh);
    setCurrentFrame(0);
    setPositions(fresh[0].players);
    setBallPos(fresh[0].ball);
    setOpponentPositions(freshOpps);
  }, []);

  const goToPreviousFrame = useCallback(() => {
    if (currentFrame > 0) setCurrentFrame((prev) => prev - 1);
  }, [currentFrame]);

  const goToNextFrame = useCallback(() => {
    if (currentFrame < frames.length - 1) setCurrentFrame((prev) => prev + 1);
  }, [currentFrame, frames.length]);

  /** Update an opponent player's position (no ball attachment logic). */
  const handleOpponentMove = useCallback(
    (index, x, y) => {
      setOpponentPositions((prev) => {
        const next = [...prev];
        next[index] = { x, y };
        return next;
      });
      setFrames((fr) => {
        const copy = [...fr];
        const currentOpps = copy[currentFrame].opponents || opponentPositionsRef.current;
        copy[currentFrame] = {
          ...copy[currentFrame],
          opponents: currentOpps.map((p, i) => (i === index ? { x, y } : p)),
        };
        return copy;
      });
    },
    [currentFrame]
  );

  // ── Sequence management ───────────────────────────────────────────────────

  /** Create a new blank sequence and switch to it immediately. */
  const createNewSequence = useCallback(() => {
    const sequenceId = generateSequenceId();
    const newSequence = {
      ...createBlankSequence(`Sequence ${Object.keys(sequences).length + 1}`, SPORTS[sport]?.playerCount || PLAYER_COUNT),
      sport,
    };
    setSequences((prev) => ({ ...prev, [sequenceId]: newSequence }));
    setCurrentSequenceId(sequenceId);
    setFrames(newSequence.frames);
    setCurrentFrame(0);
    if (userRef.current) {
      createSequenceForUser(userRef.current.uid, newSequence, sequenceId).catch((err) =>
        console.warn('Failed to save new sequence to server', err)
      );
    }
  }, [sequences, sport]);

  /** Rename the current sequence. */
  const renameSequence = useCallback(
    (newName) => {
      setSequences((prev) => ({
        ...prev,
        [currentSequenceId]: { ...prev[currentSequenceId], name: newName },
      }));
      if (userRef.current) {
        saveSequence(currentSequenceId, { name: newName }, userRef.current.uid).catch((err) =>
          console.warn('Failed to rename sequence on server', err)
        );
      }
    },
    [currentSequenceId]
  );

  /** Delete the current sequence (requires at least two sequences to exist). */
  const deleteSequence = useCallback(() => {
    const sequenceIds = Object.keys(sequences);
    if (sequenceIds.length <= 1) return;
    if (userRef.current) {
      deleteSequenceById(currentSequenceId).catch((err) =>
        console.warn('Failed to delete sequence from server', err)
      );
    }
    const remaining = { ...sequences };
    delete remaining[currentSequenceId];
    const nextId = sequenceIds.find((id) => id !== currentSequenceId);
    setSequences(remaining);
    setCurrentSequenceId(nextId);
  }, [sequences, currentSequenceId]);

  // ── Animation playback ────────────────────────────────────────────────────

  /** Animate through all frames using requestAnimationFrame + lerp. */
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

      // Interpolate opponents if both frames have opponent data
      if (from.opponents && to.opponents && from.opponents.length === to.opponents.length) {
        setOpponentPositions(lerpArray(from.opponents, to.opponents, t));
      }

      // Show movement paths on the first frame of each transition
      if (elapsed <= FIRST_ANIM_FRAME_MS) {
        setAnimPaths(generateMovementPaths(from, to));
      }

      if (to.ball.attachedTo !== null) {
        const attachIdx = to.ball.attachedTo;
        const playerPos = interpolatedPlayers[attachIdx];
        setBallPos({
          x: playerPos.x + BALL_OFFSET_X,
          y: playerPos.y + BALL_OFFSET_Y,
          attachedTo: attachIdx,
        });
      } else {
        setBallPos({ ...lerpPoint(from.ball, to.ball, t), attachedTo: null });
      }

      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      } else if (frameIdx + 1 < frames.length - 1) {
        frameIdx++;
        startTime = null;
        animRef.current = requestAnimationFrame(step);
      } else {
        setIsPlaying(false);
        setCurrentFrame(frames.length - 1);
        setAnimPaths([]);
      }
    };

    animRef.current = requestAnimationFrame(step);
  }, [frames]);

  /** Stop animation mid-play. */
  const stopAnimation = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setIsPlaying(false);
    setAnimPaths([]);
  }, [sport]);

  // ── Public API ────────────────────────────────────────────────────────────

  return {
    // State
    sport,
    sportConfig: SPORTS[sport],
    sequences,
    currentSequenceId,
    setCurrentSequenceId,
    frames,
    currentFrame,
    setCurrentFrame,
    positions,
    ballPos,
    opponentPositions,
    homeCount,
    opponentCount,
    isPlaying,
    animPaths,
    isSaving,
    // Handlers
    changeSport,
    setHomeCount,
    setOpponentCount,
    handlePlayerMove,
    handleBallMove,
    handleBallDrop,
    handleOpponentMove,
    addFrame,
    deleteFrame,
    resetAll,
    goToPreviousFrame,
    goToNextFrame,
    createNewSequence,
    renameSequence,
    deleteSequence,
    playAnimation,
    stopAnimation,
  };
}
