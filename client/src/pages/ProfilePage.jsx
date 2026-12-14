import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DuckAvatar, { DUCK_AVATAR_OPTIONS } from '../components/DuckAvatar.jsx';
import Sidebar from '../components/Sidebar.jsx';
import StatusBanner from '../components/StatusBanner.jsx';

export default function ProfilePage() {
  const { user, token, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || 'shades');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [assigned, setAssigned] = useState([]);
  const [loadingIssues, setLoadingIssues] = useState(true);
  const [issuesError, setIssuesError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setAvatar(user.avatar || 'shades');
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    setIssuesError('');
    apiRequest('/api/issues/assigned', { token, signal: controller.signal })
      .then((items) => {
        setAssigned(Array.isArray(items) ? items : []);
        setLoadingIssues(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setIssuesError(err.message || 'Failed to load assigned issues.');
        setLoadingIssues(false);
      });

    return () => controller.abort();
  }, [token]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const updated = await apiRequest('/api/auth/me', {
        method: 'PATCH',
        token,
        body: { name: name.trim(), avatar },
      });
      updateUser(updated);
      setStatus({ type: 'success', message: 'Profile updated.' });
    } catch (err) {
      setStatus({ type: 'error', message: err.message, details: err.details || [] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="workspace-layout">
      <div className="workspace-body">
        <Sidebar />
        <main className="workspace-main">
          <div className="profile-header">
            <DuckAvatar variant={avatar} size={64} label={user?.name || 'Duck avatar'} />
            <div>
              <h1>Duck Profile</h1>
              <p className="navbar__subtitle">{user?.email}</p>
            </div>
          </div>

          {status && <StatusBanner type={status.type} message={status.message} details={status.details} />}

          <form onSubmit={handleSave} className="stack-form">
            <label className="field">
              <span>Display Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <div className="field">
              <span>Duck Sticker</span>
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

            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          <section className="profile-issues">
            <h2>My Assigned Issues</h2>
            {issuesError && <StatusBanner type="error" message={issuesError} />}
            {loadingIssues ? (
              <StatusBanner type="info" message="Loading assigned issues..." />
            ) : !issuesError && assigned.length === 0 ? (
              <StatusBanner type="info" message="No issues assigned to you yet." />
            ) : (
              <ul className="assigned-list">
                {assigned.map((issue) => {
                  const targetRoomId = issue.roomId?.id || issue.roomId;
                  const roomTitle = issue.roomId?.title;
                  return (
                    <li key={issue.id} className="assigned-item">
                      <div>
                        <Link to={`/rooms/${targetRoomId}/issues/${issue.id}`}>
                          {issue.title}
                        </Link>
                        {roomTitle && (
                          <div className="assigned-item__room">{roomTitle}</div>
                        )}
                      </div>
                      <div className="assigned-item__badges">
                        {issue.tag && (
                          <span className={`tag-pill tag-pill--${issue.tag.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                            {issue.tag}
                          </span>
                        )}
                        <span className={`priority-pill priority-pill--${(issue.priority || 'medium').toLowerCase()}`}>
                          {issue.priority || 'Medium'}
                        </span>
                        {issue.blocked && <span className="badge badge--danger">Blocked</span>}
                        <span className="badge">{issue.status}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
