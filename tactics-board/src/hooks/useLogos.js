// ─── useLogos ────────────────────────────────────────────────────────────────
// Manages team logos and per-player logo assignments.
// Loads from Firestore when the user logs in, persists changes back.

import { useState, useEffect, useCallback, useRef } from 'react';
import { PLAYER_COUNT } from '../constants';
import {
  createLogo,
  getUserLogos,
  deleteLogoById,
  savePlayerLogos,
  saveOpponentLogos,
  getUserProfile,
} from '../firestoreHelpers';

export default function useLogos(user) {
  const [logos, setLogos] = useState([]);
  const [playerLogos, setPlayerLogos] = useState({});
  const [opponentLogos, setOpponentLogos] = useState({});

  // Ref keeps the latest user value available inside async callbacks
  // without needing it in their dependency arrays.
  const userRef = useRef(null);
  useEffect(() => { userRef.current = user; }, [user]);

  // ── Load logos + profile from Firestore on login; clear on logout ─────────
  useEffect(() => {
    if (!user) {
      setLogos([]);
      setPlayerLogos({});
      return;
    }

    const load = async () => {
      try {
        const [serverLogos, serverProfile] = await Promise.all([
          getUserLogos(user.uid),
          getUserProfile(user.uid),
        ]);

        setLogos(serverLogos);
        setPlayerLogos(serverProfile?.playerLogos || {});
        setOpponentLogos(serverProfile?.opponentLogos || {});

        // Ensure each built-in logo doc exists in Firestore
        const builtIns = [
          { id: 'iksatra', name: 'IK Sätra', dataUrl: '/logos/iksatra.jpeg' },
          { id: 'ggik',    name: 'GGIK',      dataUrl: '/logos/ggik-eps-logga.png' },
        ];

        let defaultLogoDoc; // used for default player assignment below

        for (const builtin of builtIns) {
          let doc = serverLogos.find(
            (l) => l.dataUrl === builtin.dataUrl || l.id === builtin.id
          );
          if (!doc) {
            try {
              const newId = await createLogo(user.uid, { name: builtin.name, dataUrl: builtin.dataUrl }, builtin.id);
              doc = { id: newId, name: builtin.name, dataUrl: builtin.dataUrl };
              setLogos((prev) => {
                if (prev.some((p) => p.id === newId)) return prev;
                return [...prev, doc];
              });
            } catch (err) {
              console.warn(`Failed to create built-in logo ${builtin.name}`, err);
            }
          }
          if (builtin.id === 'iksatra') defaultLogoDoc = doc;
        }

        try {
          // If profile has no logo assignments yet, assign IK Sätra to all players
          if (
            !serverProfile?.playerLogos ||
            Object.keys(serverProfile.playerLogos).length === 0
          ) {
            const defaultMap = {};
            for (let i = 0; i < PLAYER_COUNT; i++) {
              defaultMap[String(i)] = defaultLogoDoc.id;
            }
            await savePlayerLogos(user.uid, defaultMap);
            setPlayerLogos(defaultMap);
          }
        } catch (err) {
          console.warn('Failed to ensure default logo/profile for user', err);
        }
      } catch (err) {
        console.warn('Failed to load logos from server', err);
      }
    };

    load();
  }, [user]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  /** Resize any image client-side and store as JPEG base64 in Firestore. */
  const handleLogoUpload = useCallback((file) => {
    // Accept any image/* type — the canvas step converts everything to JPEG.
    if (!file.type.startsWith('image/')) {
      window.alert('Please select an image file (JPG, PNG, GIF, WebP, HEIC, SVG…).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      window.alert('Image is too large (max 10 MB). Please use a smaller file.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => window.alert('Could not read this file. Please try another image.');
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => window.alert('This image format could not be decoded by your browser. Try saving it as JPG or PNG first.');
      img.onload = () => {
        const MAX = 200;
        const scale = Math.min(MAX / img.width, MAX / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const name = file.name.replace(/\.[^/.]+$/, '');

        // Generate a stable local ID immediately so we can add to state right
        // away — the UI responds instantly regardless of Firestore latency.
        const localId = `logo_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        setLogos((prev) => [...prev, { id: localId, name, dataUrl }]);

        if (userRef.current) {
          createLogo(userRef.current.uid, { name, dataUrl }, localId)
            .catch((err) => {
              console.warn('Failed to save logo to server (will be available this session only):', err);
            });
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }, []);

  /** Delete a logo and remove it from any player or opponent assignment. */
  const handleDeleteLogo = useCallback((logoId) => {
    setLogos((prev) => prev.filter((l) => l.id !== logoId));
    setPlayerLogos((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((k) => {
        if (updated[k] === logoId) delete updated[k];
      });
      if (userRef.current) {
        savePlayerLogos(userRef.current.uid, updated).catch((err) =>
          console.warn('Failed to save player logos', err)
        );
      }
      return updated;
    });
    setOpponentLogos((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((k) => {
        if (updated[k] === logoId) delete updated[k];
      });
      if (userRef.current) {
        saveOpponentLogos(userRef.current.uid, updated).catch((err) =>
          console.warn('Failed to save opponent logos', err)
        );
      }
      return updated;
    });
    deleteLogoById(logoId).catch((err) =>
      console.warn('Failed to delete logo from server', err)
    );
  }, []);

  /** Assign (or clear) a logo for a single player. */
  const handleAssignLogo = useCallback((playerIndex, logoId) => {
    setPlayerLogos((prev) => {
      const updated = { ...prev };
      if (logoId) {
        updated[String(playerIndex)] = logoId;
      } else {
        delete updated[String(playerIndex)];
      }
      if (userRef.current) {
        savePlayerLogos(userRef.current.uid, updated).catch((err) =>
          console.warn('Failed to save player logos', err)
        );
      }
      return updated;
    });
  }, []);

  /** Assign one logo to all players at once. playerCount covers sports with non-default counts. */
  const handleAssignLogoToAll = useCallback((logoId, playerCount = PLAYER_COUNT) => {
    setPlayerLogos(() => {
      const updated = {};
      for (let i = 0; i < playerCount; i++) {
        if (logoId) updated[String(i)] = logoId;
      }
      if (userRef.current) {
        savePlayerLogos(userRef.current.uid, updated).catch((err) =>
          console.warn('Failed to save player logos', err)
        );
      }
      return updated;
    });
  }, []);

  /** Assign (or clear) a logo for a single opponent player. */
  const handleAssignOpponentLogo = useCallback((opponentIndex, logoId) => {
    setOpponentLogos((prev) => {
      const updated = { ...prev };
      if (logoId) {
        updated[String(opponentIndex)] = logoId;
      } else {
        delete updated[String(opponentIndex)];
      }
      if (userRef.current) {
        saveOpponentLogos(userRef.current.uid, updated).catch((err) =>
          console.warn('Failed to save opponent logos', err)
        );
      }
      return updated;
    });
  }, []);

  /** Assign one logo to all opponent players at once. */
  const handleAssignOpponentLogoToAll = useCallback((logoId, playerCount = PLAYER_COUNT) => {
    setOpponentLogos(() => {
      const updated = {};
      for (let i = 0; i < playerCount; i++) {
        if (logoId) updated[String(i)] = logoId;
      }
      if (userRef.current) {
        saveOpponentLogos(userRef.current.uid, updated).catch((err) =>
          console.warn('Failed to save opponent logos', err)
        );
      }
      return updated;
    });
  }, []);

  return {
    logos,
    playerLogos,
    opponentLogos,
    handleLogoUpload,
    handleDeleteLogo,
    handleAssignLogo,
    handleAssignLogoToAll,
    handleAssignOpponentLogo,
    handleAssignOpponentLogoToAll,
  };
}
