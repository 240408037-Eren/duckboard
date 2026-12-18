import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';
import DuckAvatar from '../components/DuckAvatar.jsx';
import DeadlinePicker from '../components/DeadlinePicker.jsx';
import StatusBanner from '../components/StatusBanner.jsx';

const TEMPLATE_CARDS = [
  {
    id: 'blank',
    title: 'Blank Board',
    desc: 'Empty board with no preset tags.',
    tags: [],
  },
  {
    id: 'game-jam',
    title: 'Game Jam (48h)',
    desc: 'Sprites, SFX, physics & build tasks.',
    tags: ['Code', 'Art', 'Audio', 'Design', 'Build'],
  },
  {
    id: 'hackathon',
    title: 'Hackathon Sprint',
    desc: 'MVP API, UI flow & submission gate.',
    tags: ['Frontend', 'Backend', 'Pitch', 'Design', 'Demo'],
  },
  {
    id: 'workshop',
    title: 'Student Workshop',
    desc: 'Repo setup, feature slice & notes.',
    tags: ['Setup', 'Code', 'Docs', 'Review'],
  },
];

export default function RoomsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [template, setTemplate] = useState('blank');
  const [includeStarterTasks, setIncludeStarterTasks] = useState(false);
  const [creating, setCreating] = useState(false);

  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [copiedId, setCopiedId] = useState('');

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
          deadline: deadline || null,
          template,
          includeStarterTasks,
        },
      });
      if (data?.room?.id) {
        navigate(`/rooms/${data.room.id}`);
      }
    } catch (err) {
      setError(err.message || 'Could not create room');
      setErrorDetails(err.details || []);
      setCreating(false);
    }
  }

  async function handleJoinSubmit(e) {
    e.preventDefault();
    let normalized = joinCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!normalized || joining) return;
    if (/^\d{4}$/.test(normalized)) normalized = `DUCK-${normalized}`;
    else if (/^DUCK\d{4}$/.test(normalized)) normalized = `DUCK-${normalized.slice(4)}`;

    setJoining(true);
    setError('');
    setErrorDetails([]);
    try {
      const joined = await apiRequest(`/api/rooms/join/${encodeURIComponent(normalized)}`, {
        method: 'POST',
      });
      if (joined?.id) {
        navigate(`/rooms/${joined.id}`);
      }
    } catch (err) {
      setError(err.message || 'Could not join room with that code');
      setErrorDetails(err.details || []);
      setJoining(false);
    }
  }

  async function handleCopyCode(e, room) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${room.joinCode}`);
      setCopiedId(room.id);
      setTimeout(() => setCopiedId(''), 1600);
    } catch {
      setError('Could not copy invite link.');
    }
  }

  return (
    <div className="workspace-layout">
      <div className="workspace-body">
        <Sidebar />
        <main className="workspace-main">
          <div className="rooms-topbar">
            <div>
              <h1 className="page-title">Your Jam Rooms</h1>
              <p className="page-subtitle">
                Jump right back into an active board, join by code, or launch a new sprint room.
              </p>
            </div>

            <div className="rooms-topbar__actions">
              <form className="rooms-inline-join" onSubmit={handleJoinSubmit}>
                <input
                  type="text"
                  className="input rooms-inline-join__input"
                  placeholder="Code: e.g. 0000 or DUCK-0000"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  aria-label="Room join code"
                />
                <button type="submit" className="btn" disabled={joining || !joinCode.trim()}>
                  {joining ? 'Joining...' : 'Join'}
                </button>
              </form>

              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setCreateOpen((prev) => !prev)}
                aria-expanded={createOpen}
              >
                {createOpen ? 'Close' : '+ New Room'}
              </button>
            </div>
          </div>

          <StatusBanner type="error" message={error} details={errorDetails} />

          {createOpen && (
            <div
              className="modal-backdrop"
              role="presentation"
              onClick={(e) => {
                if (e.target === e.currentTarget) setCreateOpen(false);
              }}
            >
              <form className="panel modal-sheet rooms-create-sheet" onSubmit={handleCreateRoom}>
                <div className="rooms-create-sheet__head">
                  <h2 className="panel__title">Create a Sprint / Jam Room</h2>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setCreateOpen(false)}
                  >
                    Close
                  </button>
                </div>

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

                <div className="field">
                  <span className="field__label">Starter template</span>
                  <div className="template-grid">
                    {TEMPLATE_CARDS.map((tpl) => {
                      const selected = template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          className={`template-card ${selected ? 'template-card--active' : ''}`}
                          onClick={() => setTemplate(tpl.id)}
                        >
                          <strong>{tpl.title}</strong>
                          <span className="template-card__desc">{tpl.desc}</span>
                          {tpl.tags.length > 0 && (
                            <span className="template-card__tags">
                              {tpl.tags.join(' · ')}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {template !== 'blank' && (
                    <label className="template-starter-check">
                      <input
                        type="checkbox"
                        checked={includeStarterTasks}
                        onChange={(e) => setIncludeStarterTasks(e.target.checked)}
                      />
                      <span>Include starter tasks (adds sample cards to the board)</span>
                    </label>
                  )}
                </div>

                <div className="field">
                  <span className="field__label">Sprint deadline (optional)</span>
                  <DeadlinePicker value={deadline} onChange={setDeadline} />
                </div>

                <div className="rooms-create-sheet__foot">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setCreateOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn--primary"
                    disabled={creating || !title.trim()}
                  >
                    {creating ? 'Creating...' : 'Create & Open Board'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <section className="rooms-list-section" aria-label="Active rooms">
            {loading ? (
              <div className="rooms-grid">
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
              </div>
            ) : rooms.length === 0 ? (
              <div className="panel empty-filter-state">
                <p>No rooms yet. Click <strong>+ New Room</strong> or enter a join code above.</p>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setCreateOpen(true)}
                >
                  + Create Your First Room
                </button>
              </div>
            ) : (
              <div className="rooms-grid">
                {rooms.map((room) => {
                  const stats = room.issueStats || { total: 0, done: 0, blocked: 0 };
                  const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
                  const members = Array.isArray(room.members) ? room.members : [];
                  const ownerId = room.ownerId?.id || room.ownerId;
                  const isOwner = Boolean(ownerId && user?.id && String(ownerId) === String(user.id));

                  return (
                    <Link key={room.id} to={`/rooms/${room.id}`} className="panel room-card">
                      <div className="room-card__top">
                        <strong className="room-card__title">{room.title}</strong>
                        <button
                          type="button"
                          className="join-code-chip join-code-chip--btn"
                          onClick={(e) => handleCopyCode(e, room)}
                          title="Copy invite link"
                        >
                          {copiedId === room.id ? 'Copied!' : room.joinCode}
                        </button>
                      </div>

                      <div className="room-card__progress">
                        <div className="board-progress__track">
                          <div className="board-progress__fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="room-card__pct">{stats.done}/{stats.total} done</span>
                      </div>

                      <div className="room-card__meta">
                        <div className="avatar-stack" aria-label={`${members.length} members`}>
                          {members.slice(0, 4).map((m) => (
                            <span key={m.id} className="avatar-stack__item" title={m.name}>
                              <DuckAvatar variant={m.avatar} size={22} label={m.name} />
                            </span>
                          ))}
                          {members.length > 4 && (
                            <span className="avatar-stack__more">+{members.length - 4}</span>
                          )}
                        </div>

                        <div className="room-card__badges">
                          {isOwner && <span className="badge">Owner</span>}
                          {stats.blocked > 0 && (
                            <span className="badge badge--danger">{stats.blocked} blocked</span>
                          )}
                          <span>
                            {room.deadline
                              ? `Due ${new Date(room.deadline).toLocaleDateString('en-US')}`
                              : 'No deadline'}
                          </span>
                        </div>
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
