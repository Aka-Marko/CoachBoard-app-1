// ─── useAuth ─────────────────────────────────────────────────────────────────
// Manages Firebase auth state. Returns the current user and a logout function.

import { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase';

export default function useAuth() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const logout = () => signOut(auth);

  return { user, logout };
}
