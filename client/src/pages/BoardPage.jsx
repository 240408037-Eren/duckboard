import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBoardStore } from '../store/useBoardStore.js';
import Sidebar from '../components/Sidebar.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import FilterBar from '../components/FilterBar.jsx';
import BoardColumn from '../components/BoardColumn.jsx';
import PinnedLinksBar from '../components/PinnedLinksBar.jsx';

const COLUMNS = ['To Do', 'In Progress', 'Review', 'Done'];

function formatCountdown(deadline, nowMs) {
  if (!deadline) return 'No deadline';
  const targetMs = new Date(deadline).getTime();
  if (Number.isNaN(targetMs)) return 'No deadline';

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return 'Sprint Ended';

  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m left`;
}

function toLocalDatetimeInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function BoardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const q = useBoardStore((s) => s.q);
  const tag = useBoardStore((s) => s.tag);
  const blockedOnly = useBoardStore((s) => s.blockedOnly);
  const toggleBlockedOnly = useBoardStore((s) => s.toggleBlockedOnly);

  const [room, setRoom] = useState(null);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [savingRoom, setSavingRoom] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRoom() {
      try {
        const data = await apiRequest(`/api/rooms/${id}`, {
          signal: controller.signal,
        });
        const loadedRoom = data?.room || null;
        setRoom(loadedRoom);
        setEditTitle(loadedRoom?.title || '');
        setEditDeadline(toLocalDatetimeInput(loadedRoom?.deadline));
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load room');
          setErrorDetails(err.details || []);
        }
      }
    }

    loadRoom();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadIssues() {
      setLoading(true);
      setError('');
      setErrorDetails([]);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (tag) params.set('tag', tag);
        if (blockedOnly) params.set('blocked', 'true');

        const queryString = params.toString();
        const path = queryString
          ? `/api/rooms/${id}/issues?${queryString}`
          : `/api/rooms/${id}/issues`;

        const data = await apiRequest(path, { signal: controller.signal });
        setIssues(Array.isArray(data?.issues) ? data.issues : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load issues');
          setErrorDetails(err.details || []);
        }
      } finally {
        setLoading(false);
      }
    }

    loadIssues();
    return () => controller.abort();
  }, [id, q, tag, blockedOnly]);

  async function handleQuickAdd(payload) {
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}/issues`, {
        method: 'POST',
        body: payload,
      });
      if (data?.issue) {
        setIssues((prev) => [data.issue, ...prev]);
      }
    } catch (err) {
      setError(err.message || 'Failed to create issue');
      setErrorDetails(err.details || []);
    }
  }

  async function handleMoveIssue(issue, nextStatus) {
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/issues/${issue.id}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      const updated = data?.issue || { ...issue, status: nextStatus };
      setIssues((prev) => prev.map((item) => (item.id === issue.id ? updated : item)));
    } catch (err) {
      setError(err.message || 'Failed to move issue');
      setErrorDetails(err.details || []);
    }
  }

  async function handleToggleBlocked(issue) {
    setError('');
    setErrorDetails([]);
    const nextBlocked = !issue.blocked;
    try {
      const data = await apiRequest(`/api/issues/${issue.id}`, {
        method: 'PATCH',
        body: { blocked: nextBlocked },
      });
      const updated = data?.issue || { ...issue, blocked: nextBlocked };
      setIssues((prev) => {
        const mapped = prev.map((item) => (item.id === issue.id ? updated : item));
        return blockedOnly ? mapped.filter((item) => item.blocked) : mapped;
      });
    } catch (err) {
      setError(err.message || 'Failed to toggle blocked status');
      setErrorDetails(err.details || []);
    }
  }

  async function handleCopyCode() {
    if (!room?.joinCode) return;
    try {
      await navigator.clipboard.writeText(room.joinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy join code to clipboard');
    }
  }

  async function handleSaveRoom(e) {
    e.preventDefault();
    setSavingRoom(true);
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: {
          title: editTitle.trim(),
          deadline: editDeadline ? new Date(editDeadline).toISOString() : null,
        },
      });
      if (data?.room) {
        setRoom(data.room);
        setEditTitle(data.room.title || '');
        setEditDeadline(toLocalDatetimeInput(data.room.deadline));
      }
      setSettingsOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to update room');
      setErrorDetails(err.details || []);
    } finally {
      setSavingRoom(false);
    }
  }

  async function handleClearDeadline() {
    setSavingRoom(true);
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: { deadline: null },
      });
      if (data?.room) {
        setRoom(data.room);
        setEditDeadline('');
      }
    } catch (err) {
      setError(err.message || 'Failed to clear deadline');
      setErrorDetails(err.details || []);
    } finally {
      setSavingRoom(false);
    }
  }

  async function handleRegenerateCode() {
    setSavingRoom(true);
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: { regenerateCode: true },
      });
      if (data?.room) {
        setRoom(data.room);
      }
    } catch (err) {
      setError(err.message || 'Failed to regenerate join code');
      setErrorDetails(err.details || []);
    } finally {
      setSavingRoom(false);
    }
  }

  async function handleDeleteRoom() {
    if (!window.confirm('Delete this room and all of its issues and comments?')) return;
    setSavingRoom(true);
    setError('');
    setErrorDetails([]);
    try {
      await apiRequest(`/api/rooms/${id}`, { method: 'DELETE' });
      navigate('/rooms', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete room');
      setErrorDetails(err.details || []);
      setSavingRoom(false);
    }
  }

  const countdownLabel = formatCountdown(room?.deadline, nowMs);
  const blockedCount = issues.filter((item) => item.blocked).length;
  const ownerId = room?.ownerId?.id || room?.ownerId;
  const isOwner = Boolean(ownerId && user?.id && String(ownerId) === String(user.id));

  return (
    <div className="workspace-layout">
      <div className="workspace-body">
        <Sidebar roomId={id} joinCode={room?.joinCode || ''} />
        <main className="workspace-main">
          <header className="board-header">
            <div className="board-header__info">
              <h1 className="page-title">{room?.title || 'Sprint Board'}</h1>
              <div className="board-header__badges">
                <span
                  className={`countdown-pill ${
                    countdownLabel === 'Sprint Ended' ? 'is-ended' : ''
                  }`}
                >
                  {countdownLabel}
                </span>

                <button
                  type="button"
                  className={`blocked-count-pill ${blockedOnly ? 'is-active' : ''}`}
                  onClick={toggleBlockedOnly}
                  aria-pressed={blockedOnly}
                >
                  {blockedCount} Blocked
                </button>
              </div>
            </div>

            {room?.joinCode && (
              <div className="board-header__code">
                <code className="join-code-chip">{room.joinCode}</code>
                <button type="button" className="btn" onClick={handleCopyCode}>
                  {copied ? 'Copied!' : 'Copy code'}
                </button>
                {isOwner && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setSettingsOpen((prev) => !prev)}
                  >
                    {settingsOpen ? 'Close Settings' : 'Room Settings'}
                  </button>
                )}
              </div>
            )}
          </header>

          {isOwner && settingsOpen && (
            <section className="panel room-settings" aria-label="Room settings">
              <h2 className="panel__title">Owner Room Settings</h2>
              <form className="room-settings__form" onSubmit={handleSaveRoom}>
                <label className="field">
                  <span className="field__label">Room title</span>
                  <input
                    type="text"
                    className="input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    maxLength={80}
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__label">Sprint deadline</span>
                  <input
                    type="datetime-local"
                    className="input"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                  />
                </label>
                <div className="room-settings__actions">
                  <button type="submit" className="btn btn--primary" disabled={savingRoom}>
                    Save Room
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleClearDeadline}
                    disabled={savingRoom}
                  >
                    Clear Deadline
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleRegenerateCode}
                    disabled={savingRoom}
                  >
                    Regenerate Code
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={handleDeleteRoom}
                    disabled={savingRoom}
                  >
                    Delete Room
                  </button>
                </div>
              </form>
            </section>
          )}

          <PinnedLinksBar
            roomId={id}
            links={room?.links || []}
            onLinksChange={(links) => setRoom((prev) => (prev ? { ...prev, links } : prev))}
          />

          <FilterBar />
          <StatusBanner type="error" message={error} details={errorDetails} />

          {loading ? (
            <p className="muted-text">Loading board...</p>
          ) : (
            <div className="board-grid">
              {COLUMNS.map((status) => (
                <BoardColumn
                  key={status}
                  status={status}
                  issues={issues.filter((item) => item.status === status)}
                  onQuickAdd={handleQuickAdd}
                  onMoveIssue={handleMoveIssue}
                  onToggleBlocked={handleToggleBlocked}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
