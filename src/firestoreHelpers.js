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
