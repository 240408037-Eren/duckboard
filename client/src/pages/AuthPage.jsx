import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DuckAvatar, { DUCK_AVATAR_OPTIONS } from '../components/DuckAvatar.jsx';
import DuckLogo from '../components/DuckLogo.jsx';
import StatusBanner from '../components/StatusBanner.jsx';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, setSession, sessionExpired, clearSessionNotice } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [avatar, setAvatar] = useState('shades');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const redirectTo = searchParams.get('redirect') || '/rooms';

  useEffect(() => {
    setError(null);
  }, [mode]);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password, avatar }
        : { email: email.trim(), password };

      const data = await apiRequest(endpoint, { method: 'POST', body: payload });
      clearSessionNotice?.();
      setSession(data.user, data.token);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="app-shell auth-card">
      <div className="landing-brand-lockup" style={{ marginBottom: 12 }}>
        <DuckLogo size={42} variant="accent" />
        <span className="auth-brand-title">DuckBoard</span>
      </div>
      <h1>{isRegister ? 'Create your DuckBoard account' : 'Log in to DuckBoard'}</h1>
      {sessionExpired && !error && (
        <StatusBanner
          type="info"
          message="Your session expired. Please log in again to continue."
        />
      )}
      {error && <StatusBanner type="error" message={error.message} details={error.details} />}

      <form onSubmit={handleSubmit} className="stack-form">
        {isRegister && (
          <label className="field">
            <span>Display Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Eren"
            />
          </label>
        )}

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </label>

        <label className="field">
          <span>Password</span>
          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </label>

        {isRegister && (
          <div className="field">
            <span>Pick a Duck Avatar</span>
            <div className="avatar-picker">
              {DUCK_AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`avatar-option ${avatar === opt.id ? 'avatar-option--selected' : ''}`}
                  onClick={() => setAvatar(opt.id)}
                >
                  <DuckAvatar variant={opt.id} size={42} label={opt.label} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Please wait...' : isRegister ? 'Register' : 'Log in'}
        </button>
      </form>

      <p className="auth-switch">
        {isRegister ? (
          <>
            Already have an account?{' '}
            <Link to={`/login?redirect=${encodeURIComponent(redirectTo)}`}>Log in</Link>
          </>
        ) : (
          <>
            Need an account?{' '}
            <Link to={`/register?redirect=${encodeURIComponent(redirectTo)}`}>Register</Link>
          </>
        )}
      </p>
    </main>
  );
}
