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
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-logo">🏟️</div>
        <h1 className="login-title">CoachBoard</h1>
        <h2 className="login-subtitle">{mode === 'signup' ? 'Create account' : 'Welcome back'}</h2>
        <form onSubmit={submit} className="login-form">
          <input
            className="login-input"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email address"
            type="email"
            required
            autoComplete="email"
          />
          <input
            className="login-input"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            required
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          />
          <button type="submit" className="login-btn-primary">
            {mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        {mode === 'login' && (
          <div className="login-forgot">
            <button type="button" onClick={handleForgotPassword} className="login-link">
              Forgot password?
            </button>
            {resetSent && <p className="login-success">Reset email sent! Check your inbox.</p>}
          </div>
        )}
        {error && <p className="login-error">{error}</p>}
        <button
          className="login-toggle"
          onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setResetSent(false); setError(null); }}
        >
          {mode === 'signup' ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
        </button>
      </div>
    </div>
  );
}
