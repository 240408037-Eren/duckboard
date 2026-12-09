import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DuckLogo from '../components/DuckLogo.jsx';
import StatusBanner from '../components/StatusBanner.jsx';

export default function JoinRoomPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [roomPreview, setRoomPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    apiRequest(`/api/rooms/join/${encodeURIComponent(code)}`, { signal: controller.signal })
      .then((data) => {
        setRoomPreview(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [code]);

  const handleJoin = async () => {
    setJoining(true);
    setError('');
    try {
      const joined = await apiRequest(`/api/rooms/join/${encodeURIComponent(code)}`, {
        method: 'POST',
        token,
      });
      navigate(`/rooms/${joined.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setJoining(false);
    }
  };

  const redirectParam = encodeURIComponent(`/join/${code}`);

  return (
    <main className="app-shell auth-card">
      <div className="landing-brand-lockup" style={{ marginBottom: 12 }}>
        <DuckLogo size={40} variant="accent" />
        <span className="badge">Room Invite</span>
      </div>
      {loading && <StatusBanner type="info" message="Looking up jam room..." />}
      {error && <StatusBanner type="error" message={error} />}

      {roomPreview && (
        <>
          <h1>You&apos;re invited to {roomPreview.title}</h1>
          <p className="navbar__subtitle">
            Join code: <code>{roomPreview.joinCode}</code>
          </p>

          {user ? (
            <button type="button" className="btn btn--primary" onClick={handleJoin} disabled={joining}>
              {joining ? 'Joining...' : 'Join Room Now'}
            </button>
          ) : (
            <div className="landing-cta">
              <Link to={`/login?redirect=${redirectParam}`} className="btn btn--primary">
                Log in to Join
              </Link>
              <Link to={`/register?redirect=${redirectParam}`} className="btn">
                Register to Join
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
