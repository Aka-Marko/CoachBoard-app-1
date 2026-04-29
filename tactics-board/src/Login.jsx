// src/Login.jsx
import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>{mode === 'signup' ? 'Sign up' : 'Sign in'}</h2>
      <form onSubmit={submit}>
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email" required />
        <br />
        <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password" required />
        <br />
        <button type="submit">{mode === 'signup' ? 'Create account' : 'Sign in'}</button>
      </form>
      <button onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
        {mode === 'signup' ? 'Have an account? Sign in' : "No account? Sign up"}
      </button>
      {error && <div style={{ color: 'red' }}>{error}</div>}
    </div>
  );
}
