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
        <span className="badge">DuckBoard</span>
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
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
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
