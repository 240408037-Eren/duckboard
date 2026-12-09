import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';
import StatusBanner from '../components/StatusBanner.jsx';

export default function RoomsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);

  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [template, setTemplate] = useState('blank');
  const [creating, setCreating] = useState(false);

  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadRooms() {
      setLoading(true);
      setError('');
      setErrorDetails([]);
      try {
        const data = await apiRequest('/api/rooms', { signal: controller.signal });
        setRooms(Array.isArray(data?.rooms) ? data.rooms : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load rooms');
          setErrorDetails(err.details || []);
        }
      } finally {
        setLoading(false);
      }
    }

    loadRooms();
    return () => controller.abort();
  }, []);

  async function handleCreateRoom(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || creating) return;

    setCreating(true);
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest('/api/rooms', {
        method: 'POST',
        body: {
          title: trimmed,
          deadline: deadline ? new Date(deadline).toISOString() : null,
          template,
        },
      });
      if (data?.room) {
        setRooms((prev) => [data.room, ...prev]);
        setTitle('');
        setDeadline('');
        setTemplate('blank');
      }
    } catch (err) {
      setError(err.message || 'Could not create room');
      setErrorDetails(err.details || []);
    } finally {
      setCreating(false);
    }
  }

  function handleJoinSubmit(e) {
    e.preventDefault();
    const normalized = joinCode.trim().toUpperCase();
    if (!normalized) return;
    navigate(`/join/${encodeURIComponent(normalized)}`);
  }

  return (
    <div className="workspace-layout">
      <div className="workspace-body">
        <Sidebar />
        <main className="workspace-main">
          <div className="page-header">
            <div>
              <h1 className="page-title">Your DuckBoard Rooms</h1>
              <p className="page-subtitle">
                Create a sprint room or jump into an existing jam board with a code.
              </p>
            </div>
          </div>

          <StatusBanner type="error" message={error} details={errorDetails} />

          <div className="rooms-actions">
            <form className="panel rooms-form" onSubmit={handleCreateRoom}>
              <h2 className="panel__title">Create a Room</h2>
              <label className="field">
                <span className="field__label">Room title</span>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. GMTK Game Jam 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={80}
                  required
                />
              </label>
              <label className="field">
                <span className="field__label">Starter template</span>
                <select
                  className="select"
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                >
                  <option value="blank">Blank Board</option>
                  <option value="game-jam">Game Jam (48h)</option>
                  <option value="hackathon">Hackathon Sprint</option>
                  <option value="workshop">Student Workshop</option>
                </select>
              </label>
              <label className="field">
                <span className="field__label">Sprint deadline (optional)</span>
                <input
                  type="datetime-local"
                  className="input"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </label>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={creating || !title.trim()}
              >
                {creating ? 'Creating...' : 'Create Room'}
              </button>
            </form>

            <form className="panel rooms-form" onSubmit={handleJoinSubmit}>
              <h2 className="panel__title">Join by Code</h2>
              <label className="field">
                <span className="field__label">Room join code</span>
                <input
                  type="text"
                  className="input"
                  placeholder="DUCK-7421"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  required
                />
              </label>
              <button type="submit" className="btn" disabled={!joinCode.trim()}>
                Join Room
              </button>
            </form>
          </div>

          <section className="rooms-section">
            <h2 className="section-title">Active Rooms</h2>
            {loading ? (
              <div className="rooms-grid" aria-label="Loading rooms">
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
              </div>
            ) : rooms.length === 0 ? (
              <p className="empty-state">
                No rooms yet. Create one above or join with a teammate&apos;s code.
              </p>
            ) : (
              <div className="rooms-grid">
                {rooms.map((room) => {
                  const isOwner = Boolean(
                    room.ownerId && user?.id && String(room.ownerId) === String(user.id)
                  );
                  const stats = room.issueStats || { total: 0, done: 0, blocked: 0 };
                  const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
                  return (
                    <Link key={room.id} to={`/rooms/${room.id}`} className="room-card">
                      <div className="room-card__top">
                        <h3 className="room-card__title">{room.title}</h3>
                        <div className="room-card__chips">
                          {isOwner && <span className="badge">Owner</span>}
                          <code className="join-code-chip">{room.joinCode}</code>
                        </div>
                      </div>
                      <div className="room-card__meta">
                        <span>
                          {room.members?.length || 1}{' '}
                          {room.members?.length === 1 ? 'member' : 'members'}
                        </span>
                        <span>
                          {stats.done}/{stats.total} done
                          {stats.blocked > 0 ? ` · ${stats.blocked} blocked` : ''}
                        </span>
                        <span>
                          {room.deadline
                            ? `Due ${new Date(room.deadline).toLocaleDateString()}`
                            : 'No deadline'}
                        </span>
                      </div>
                      <div className="board-progress__track" style={{ width: '100%', marginTop: 10 }} aria-hidden="true">
                        <div className="board-progress__fill" style={{ width: `${pct}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
