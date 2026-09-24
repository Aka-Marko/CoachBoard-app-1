// ─── useAuth ─────────────────────────────────────────────────────────────────
// Manages Firebase auth state. Returns the current user and a logout function.

import { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase';

export default function useAuth() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsLoading(false);
    });
    return () => unsub();
  }, []);

  const logout = () => signOut(auth);

  return { user, isLoading, logout };
}
