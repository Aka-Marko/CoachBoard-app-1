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

export async function createSequenceForUser(userId, data) {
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

export async function saveSequence(id, data) {
  const ref = doc(db, 'sequences', id);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function deleteSequenceById(id) {
  const ref = doc(db, 'sequences', id);
  await deleteDoc(ref);
}
