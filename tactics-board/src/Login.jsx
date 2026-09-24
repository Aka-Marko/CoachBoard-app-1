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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const getAuthErrorMessage = (err, action) => {
    switch (err.code) {
      case 'auth/invalid-credential':
      case 'auth/invalid-login-credentials':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Email or password is incorrect.';
      case 'auth/email-already-in-use':
        return 'An account already exists for this email address.';
      case 'auth/invalid-email':
        return 'Enter a valid email address.';
      case 'auth/weak-password':
        return 'Choose a stronger password with at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Wait a moment and try again.';
      default:
        return `Unable to ${action}. Please try again.`;
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Enter your email address above first.');
      return;
    }
    setError(null);
    setResetSent(false);
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (err) {
      setError(getAuthErrorMessage(err, 'send the reset email'));
    } finally {
      setIsResetting(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setResetSent(false);
    setIsSubmitting(true);
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, mode === 'signup' ? 'create your account' : 'sign you in'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-logo">🏟️</div>
        <h1 className="login-title">CoachBoard</h1>
        <h2 className="login-subtitle">{mode === 'signup' ? 'Create account' : 'Welcome back'}</h2>
        <form onSubmit={submit} className="login-form" aria-busy={isSubmitting}>
          <div className="login-field">
            <label htmlFor="login-email" className="login-label">Email address</label>
            <input
              id="login-email"
              className="login-input"
              value={email}
              onChange={e => { setEmail(e.target.value); setError(null); }}
              type="email"
              required
              autoComplete="email"
            />
          </div>
          <div className="login-field">
            <label htmlFor="login-password" className="login-label">Password</label>
            <input
              id="login-password"
              className="login-input"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(null); }}
              type="password"
              required
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>
          <button type="submit" className="login-btn-primary" disabled={isSubmitting}>
            {isSubmitting ? (mode === 'signup' ? 'Creating account...' : 'Signing in...') : (mode === 'signup' ? 'Create account' : 'Sign in')}
          </button>
        </form>
        {mode === 'login' && (
          <div className="login-forgot">
            <button type="button" onClick={handleForgotPassword} className="login-link" disabled={isResetting}>
              {isResetting ? 'Sending reset email...' : 'Forgot password?'}
            </button>
            {resetSent && <p className="login-success" role="status">Reset email sent! Check your inbox.</p>}
          </div>
        )}
        {error && <p className="login-error" role="alert">{error}</p>}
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
