// src/Login.jsx
import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [error, setError] = useState(null);
  const [resetSent, setResetSent] = useState(false);

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Enter your email address above first.');
      return;
    }
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (err) {
      setError(err.message);
    }
  };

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
      {mode === 'login' && (
        <div>
          <button
            type="button"
            onClick={handleForgotPassword}
            style={{ background: 'none', border: 'none', color: '#1976d2', cursor: 'pointer', padding: '4px 0', textDecoration: 'underline' }}
          >
            Forgot password?
          </button>
          {resetSent && <div style={{ color: 'green' }}>Reset email sent! Check your inbox.</div>}
        </div>
      )}
      <button onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setResetSent(false); setError(null); }}>
        {mode === 'signup' ? 'Have an account? Sign in' : "No account? Sign up"}
      </button>
      {error && <div style={{ color: 'red' }}>{error}</div>}
    </div>
  );
}
