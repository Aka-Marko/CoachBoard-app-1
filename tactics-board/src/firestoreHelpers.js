// src/firestoreHelpers.js
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';

// Creates a new sequence document in Firestore for the given user.
// If a pre-generated `id` is passed, we use setDoc so the local and
// server IDs stay in sync (important for the background-save pattern).
// If no `id` is given, Firestore auto-generates one via addDoc.
export async function createSequenceForUser(userId, data, id) {
  if (id) {
    // Use the locally-generated ID so we don't have to wait for Firestore
    // before showing the new sequence in the UI.
    const ref = doc(db, 'sequences', id);
    await setDoc(ref, {
      ...data,
      ownerId: userId || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      public: false
    });
    return id;
  }
  // Fallback: let Firestore generate the ID (used in older call sites).
  const col = collection(db, 'sequences');
  const docRef = await addDoc(col, {
    ...data,
    ownerId: userId || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    public: false
  });
  return docRef.id;
}

export async function getUserSequences(userId) {
  const q = query(collection(db, 'sequences'), where('ownerId', '==', userId));
  const snap = await getDocs(q);
  const sequences = {};
  snap.forEach(d => {
    sequences[d.id] = { id: d.id, ...d.data() };
  });
  return sequences;
}

export async function getSequenceById(id) {
  const ref = doc(db, 'sequences', id);
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// Saves sequence fields and preserves ownership when an authenticated user
// updates a sequence that may have originated in local storage.
export async function saveSequence(id, data, userId) {
  const ref = doc(db, 'sequences', id);
  await setDoc(ref, {
    ...data,
    ...(userId ? { ownerId: userId } : {}),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function deleteSequenceById(id) {
  const ref = doc(db, 'sequences', id);
  await deleteDoc(ref);
}

// ─── Logo helpers ─────────────────────────────────────────────────────────────

/** Save a logo (base64 dataUrl) for a user. Returns the logo's Firestore ID.
 *  If a pre-generated `id` is passed, setDoc is used so the local and server IDs match. */
export async function createLogo(userId, { name, dataUrl }, id) {
  if (id) {
    const ref = doc(db, 'logos', id);
    await setDoc(ref, { ownerId: userId, name, dataUrl, createdAt: serverTimestamp() });
    return id;
  }
  const col = collection(db, 'logos');
  const ref = await addDoc(col, { ownerId: userId, name, dataUrl, createdAt: serverTimestamp() });
  return ref.id;
}

/** Fetch all logos belonging to a user. */
export async function getUserLogos(userId) {
  const q = query(collection(db, 'logos'), where('ownerId', '==', userId));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/** Delete a single logo document by ID. */
export async function deleteLogoById(id) {
  await deleteDoc(doc(db, 'logos', id));
}

/** Persist the per-player logo assignment map in the user's profile document. */
export async function savePlayerLogos(userId, playerLogos) {
  const ref = doc(db, 'userProfiles', userId);
  await setDoc(ref, { playerLogos }, { merge: true });
}

/** Persist the per-opponent logo assignment map in the user's profile document. */
export async function saveOpponentLogos(userId, opponentLogos) {
  const ref = doc(db, 'userProfiles', userId);
  await setDoc(ref, { opponentLogos }, { merge: true });
}

/** Load the user's profile document (contains playerLogos map). */
export async function getUserProfile(userId) {
  const ref = doc(db, 'userProfiles', userId);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}
