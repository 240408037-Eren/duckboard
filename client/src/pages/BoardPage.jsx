import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBoardStore } from '../store/useBoardStore.js';
import Sidebar from '../components/Sidebar.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import FilterBar from '../components/FilterBar.jsx';
import BoardColumn from '../components/BoardColumn.jsx';
import PinnedLinksBar from '../components/PinnedLinksBar.jsx';
import DeadlinePicker from '../components/DeadlinePicker.jsx';
import QuickAddForm from '../components/QuickAddForm.jsx';
import IssueDrawer from '../components/IssueDrawer.jsx';

const COLUMNS = ['To Do', 'In Progress', 'Review', 'Done'];
const MOBILE_TAB_LABELS = {
  'To Do': 'To Do',
  'In Progress': 'Doing',
  Review: 'Review',
  Done: 'Done',
};

function formatCountdown(deadline, nowMs) {
  if (!deadline) return 'No deadline';
  const targetMs = new Date(deadline).getTime();
  if (Number.isNaN(targetMs)) return 'No deadline';

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return 'Sprint Ended';

  const totalMinutes = Math.floor(diffMs / 60000);
  const totalHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    const remHours = totalHours % 24;
    return `${days}d ${remHours}h left`;
  }
  return `${totalHours}h ${minutes}m left`;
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
  const assigneeId = useBoardStore((s) => s.assigneeId);
  const priority = useBoardStore((s) => s.priority);
  const sort = useBoardStore((s) => s.sort);
  const setAssigneeId = useBoardStore((s) => s.setAssigneeId);
  const toggleBlockedOnly = useBoardStore((s) => s.toggleBlockedOnly);
  const resetFilters = useBoardStore((s) => s.resetFilters);

  const [room, setRoom] = useState(null);
  const [roomError, setRoomError] = useState('');
  const [issues, setIssues] = useState([]);
  const [allRoomIssues, setAllRoomIssues] = useState([]);
  const [roomStats, setRoomStats] = useState({ total: 0, done: 0, blocked: 0 });
  const [loading, setLoading] = useState(true);
  const [drawerIssueId, setDrawerIssueId] = useState(null);
  const [mobileCol, setMobileCol] = useState('To Do');
  const [mobileAddOpen, setMobileAddOpen] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [savingRoom, setSavingRoom] = useState(false);
  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState(false);
  const [confirmLeaveRoom, setConfirmLeaveRoom] = useState(false);
  const [debouncedQ, setDebouncedQ] = useState(q);

  useEffect(() => {
    setRoom(null);
    setRoomError('');
    setIssues([]);
    setAllRoomIssues([]);
    resetFilters();
  }, [id, resetFilters]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (drawerIssueId) setDrawerIssueId(null);
        else if (settingsOpen) setSettingsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerIssueId, settingsOpen]);

  const loadRoom = useCallback(
    async ({ signal } = {}) => {
      try {
        const data = await apiRequest(`/api/rooms/${id}`, { signal });
        const loadedRoom = data?.room || null;
        setRoom(loadedRoom);
        setRoomError('');
        if (!settingsOpen) {
          setEditTitle(loadedRoom?.title || '');
          setEditDeadline(loadedRoom?.deadline || '');
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setRoomError(err.message || 'Failed to load room');
          setError(err.message || 'Failed to load room');
          setErrorDetails(err.details || []);
        }
      }
    },
    [id, settingsOpen]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadRoom({ signal: controller.signal });
    return () => controller.abort();
  }, [loadRoom]);

  const fetchIssues = useCallback(
    async ({ signal, silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
      }
      setError('');
      setErrorDetails([]);
      try {
        const params = new URLSearchParams();
        if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
        if (tag) params.set('tag', tag);
        if (blockedOnly) params.set('blocked', 'true');
        if (assigneeId) params.set('assigneeId', assigneeId);
        if (priority) params.set('priority', priority);
        if (sort && sort !== 'newest') params.set('sort', sort);

        const queryString = params.toString();
        const path = queryString
          ? `/api/rooms/${id}/issues?${queryString}`
          : `/api/rooms/${id}/issues`;

        const data = await apiRequest(path, { signal });
        const nextIssues = Array.isArray(data?.issues) ? data.issues : [];
        setIssues(nextIssues);
        if (!queryString) {
          setAllRoomIssues(nextIssues);
        }
        if (data?.roomStats) {
          setRoomStats(data.roomStats);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load issues');
          setErrorDetails(err.details || []);
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [id, debouncedQ, tag, blockedOnly, assigneeId, priority, sort]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchIssues({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchIssues]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadRoom();
        fetchIssues({ silent: true });
      }
    }, 20000);
    return () => clearInterval(interval);
  }, [fetchIssues, loadRoom]);

  function showNotice(text) {
    setNotice(text);
    setTimeout(() => setNotice(''), 2500);
  }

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
        setAllRoomIssues((prev) => [data.issue, ...prev]);
        setRoomStats((prev) => ({ ...prev, total: prev.total + 1 }));
      }
    } catch (err) {
      setError(err.message || 'Failed to create issue');
      setErrorDetails(err.details || []);
    }
  }

  async function handleMoveIssue(issueRef, nextStatus) {
    const target = issues.find((item) => item.id === issueRef.id);
    if (!target || target.status === nextStatus) return;

    const prevIssues = issues;
    const prevStats = roomStats;
    const willClearBlocked = nextStatus === 'Done' && target.blocked;

    // optimistic board update
    setIssues((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              status: nextStatus,
              blocked: nextStatus === 'Done' ? false : item.blocked,
              blockerNote: nextStatus === 'Done' ? '' : item.blockerNote,
            }
          : item
      )
    );
    setRoomStats((prev) => ({
      ...prev,
      done:
        prev.done +
        (nextStatus === 'Done' ? 1 : 0) -
        (target.status === 'Done' ? 1 : 0),
      blocked: prev.blocked - (willClearBlocked ? 1 : 0),
    }));

    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/issues/${target.id}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      if (data?.issue) {
        setIssues((prev) => prev.map((item) => (item.id === target.id ? data.issue : item)));
        if (data.unblockedCount > 0) {
          showNotice(`Unblocked ${data.unblockedCount} waiting task(s)!`);
          fetchIssues({ silent: true });
        }
      }
    } catch (err) {
      setIssues(prevIssues);
      setRoomStats(prevStats);
      setError(err.message || 'Failed to move issue');
      setErrorDetails(err.details || []);
    }
  }

  async function handlePatchIssue(issue, patchBody) {
    if (!issue?.id) return;
    const prevIssues = issues;
    const prevStats = roomStats;

    if (Object.prototype.hasOwnProperty.call(patchBody, 'blocked')) {
      const nextBlocked = Boolean(patchBody.blocked);
      if (nextBlocked !== Boolean(issue.blocked)) {
        setRoomStats((prev) => ({ ...prev, blocked: prev.blocked + (nextBlocked ? 1 : -1) }));
      }
    }

    setIssues((prev) =>
      prev.map((item) => (item.id === issue.id ? { ...item, ...patchBody } : item))
    );

    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/issues/${issue.id}`, {
        method: 'PATCH',
        body: patchBody,
      });
      if (data?.issue) {
        setIssues((prev) => prev.map((item) => (item.id === issue.id ? data.issue : item)));
        setAllRoomIssues((prev) => prev.map((item) => (item.id === issue.id ? data.issue : item)));
        if (data.unblockedCount > 0) {
          showNotice(`Unblocked ${data.unblockedCount} waiting task(s)!`);
          fetchIssues({ silent: true });
        }
      }
    } catch (err) {
      setIssues(prevIssues);
      setRoomStats(prevStats);
      setError(err.message || 'Failed to update issue');
      setErrorDetails(err.details || []);
    }
  }

  async function handleAddTag(cleanTag) {
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: { addTag: cleanTag },
      });
      if (data?.room) {
        setRoom(data.room);
        showNotice(`Added tag "${cleanTag}"`);
      }
    } catch (err) {
      setError(err.message || 'Failed to add tag');
      setErrorDetails(err.details || []);
    }
  }

  async function handleRemoveTag(targetTag) {
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: { removeTag: targetTag },
      });
      if (data?.room) {
        setRoom(data.room);
        if (tag === targetTag) useBoardStore.setState({ tag: '' });
        fetchIssues({ silent: true });
        showNotice(`Removed tag "${targetTag}"`);
      }
    } catch (err) {
      setError(err.message || 'Failed to remove tag');
      setErrorDetails(err.details || []);
    }
  }

  async function handleClearAllTags() {
    setError('');
    setErrorDetails([]);
    try {
      const data = await apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: { tags: [] },
      });
      if (data?.room) {
        setRoom(data.room);
        useBoardStore.setState({ tag: '' });
        fetchIssues({ silent: true });
        showNotice('Cleared all room tags');
      }
    } catch (err) {
      setError(err.message || 'Failed to clear tags');
      setErrorDetails(err.details || []);
    }
  }

  async function handleCopyInviteLink() {
    if (!room?.joinCode) return;
    const inviteUrl = `${window.location.origin}/join/${room.joinCode}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      showNotice(`Copied invite link (${room.joinCode})`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy invite link to clipboard');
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
          deadline: editDeadline || null,
        },
      });
      if (data?.room) {
        setRoom(data.room);
        setEditTitle(data.room.title || '');
        setEditDeadline(data.room.deadline || '');
        showNotice('Room settings updated');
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
        showNotice('Deadline cleared');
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
        showNotice(`New join code: ${data.room.joinCode}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to regenerate join code');
      setErrorDetails(err.details || []);
    } finally {
      setSavingRoom(false);
    }
  }

  async function handleDeleteRoom() {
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
      setConfirmDeleteRoom(false);
    }
  }

  async function handleLeaveRoom() {
    setError('');
    setErrorDetails([]);
    try {
      await apiRequest(`/api/rooms/${id}/leave`, { method: 'POST' });
      navigate('/rooms', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to leave room');
      setErrorDetails(err.details || []);
      setConfirmLeaveRoom(false);
    }
  }

  const countdownLabel = formatCountdown(room?.deadline, nowMs);
  const ownerId = room?.ownerId?.id || room?.ownerId;
  const isOwner = Boolean(ownerId && user?.id && String(ownerId) === String(user.id));
  const members = Array.isArray(room?.members) ? room.members : [];
  const roomTags = Array.isArray(room?.tags) ? room.tags : [];
  const hasFilters = Boolean(
    debouncedQ.trim() || tag || blockedOnly || assigneeId || priority || sort !== 'newest'
  );
  const progressPct =
    roomStats.total > 0 ? Math.round((roomStats.done / roomStats.total) * 100) : 0;

  if (!room && roomError) {
    return (
      <div className="workspace-layout">
        <div className="workspace-body">
          <Sidebar />
          <main className="workspace-main">
            <StatusBanner type="error" message={roomError} />
            <button type="button" className="btn btn--primary" onClick={() => navigate('/rooms')}>
              Back to My Rooms
            </button>
          </main>
        </div>
      </div>
    );
  }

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
                  {roomStats.blocked} Blocked
                </button>

                <span className="progress-pill board-progress">
                  <span className="board-progress__track" aria-hidden="true">
                    <span className="board-progress__fill" style={{ width: `${progressPct}%` }} />
                  </span>
                  <span>{roomStats.done}/{roomStats.total} Done ({progressPct}%)</span>
                </span>
              </div>
            </div>

            {room?.joinCode && (
              <div className="board-header__code">
                <code className="join-code-chip">{room.joinCode}</code>
                <button type="button" className="btn" onClick={handleCopyInviteLink}>
                  {copied ? 'Copied link!' : 'Copy Invite Link'}
                </button>
                {isOwner ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSettingsOpen((prev) => {
                        const next = !prev;
                        if (next && room) {
                          setEditTitle(room.title || '');
                          setEditDeadline(room.deadline || '');
                        }
                        return next;
                      });
                    }}
                  >
                    {settingsOpen ? 'Close Settings' : 'Settings'}
                  </button>
                ) : confirmLeaveRoom ? (
                  <span className="inline-confirm">
                    <button type="button" className="btn btn--danger" onClick={handleLeaveRoom}>
                      Confirm Leave
                    </button>
                    <button type="button" className="btn" onClick={() => setConfirmLeaveRoom(false)}>
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button type="button" className="btn" onClick={() => setConfirmLeaveRoom(true)}>
                    Leave Room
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
                <div className="field">
                  <span className="field__label">Sprint deadline</span>
                  <DeadlinePicker value={editDeadline} onChange={setEditDeadline} />
                </div>
                <div className="room-settings__actions">
                  <button type="submit" className="btn btn--primary" disabled={savingRoom}>
                    Save Room
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleRegenerateCode}
                    disabled={savingRoom}
                  >
                    Regenerate Code
                  </button>
                  {!confirmDeleteRoom ? (
                    <button
                      type="button"
                      className="btn btn--danger"
                      onClick={() => setConfirmDeleteRoom(true)}
                      disabled={savingRoom}
                    >
                      Delete Room
                    </button>
                  ) : (
                    <span className="inline-confirm">
                      <button
                        type="button"
                        className="btn btn--danger"
                        onClick={handleDeleteRoom}
                        disabled={savingRoom}
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setConfirmDeleteRoom(false)}
                      >
                        Cancel
                      </button>
                    </span>
                  )}
                </div>
              </form>
            </section>
          )}

          <PinnedLinksBar
            roomId={id}
            links={room?.links || []}
            onLinksChange={(links) => setRoom((prev) => (prev ? { ...prev, links } : prev))}
          />

          <FilterBar
            tags={roomTags}
            members={members}
            currentUserId={user?.id || ''}
            onAddTag={handleAddTag}
            onRemoveTag={handleRemoveTag}
            onClearAllTags={handleClearAllTags}
          />

          <StatusBanner type="error" message={error} details={errorDetails} />

          {!loading && hasFilters && issues.length === 0 && (
            <div className="panel empty-filter-state">
              <p>No issues match your current filters.</p>
              <button type="button" className="btn btn--primary" onClick={resetFilters}>
                Clear filters
              </button>
            </div>
          )}

          {!loading && (
            <div className="mobile-board-bar">
              <div className="mobile-col-tabs" role="tablist" aria-label="Board columns">
                {COLUMNS.map((status) => {
                  const count = issues.filter((item) => item.status === status).length;
                  return (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={mobileCol === status}
                      className={`mobile-col-tab ${mobileCol === status ? 'is-active' : ''}`}
                      onClick={() => setMobileCol(status)}
                    >
                      <span>{MOBILE_TAB_LABELS[status]}</span>
                      <span>({count})</span>
                    </button>
                  );
                })}
              </div>
              {mobileCol !== 'To Do' && (
                <button
                  type="button"
                  className="btn btn--primary mobile-quick-add-btn"
                  onClick={() => setMobileAddOpen((prev) => !prev)}
                >
                  {mobileAddOpen ? 'Close' : '+ Task'}
                </button>
              )}
              {mobileAddOpen && mobileCol !== 'To Do' && (
                <div className="panel mobile-quick-add-sheet">
                  <QuickAddForm
                    tags={roomTags}
                    members={members}
                    initialStatus={mobileCol}
                    onAdd={async (payload) => {
                      await handleQuickAdd(payload);
                      setMobileAddOpen(false);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="board-grid" aria-label="Loading board">
              {COLUMNS.map((status) => (
                <section key={status} className="board-column">
                  <header className="board-column__header">
                    <h2 className="board-column__title">{status}</h2>
                  </header>
                  <div className="board-column__list">
                    <div className="skeleton skeleton-card" />
                    <div className="skeleton skeleton-card" />
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="board-grid">
              {COLUMNS.map((status) => (
                <BoardColumn
                  key={status}
                  status={status}
                  tags={roomTags}
                  members={members}
                  currentUserId={user?.id || ''}
                  allIssues={allRoomIssues.length > 0 ? allRoomIssues : issues}
                  issues={issues.filter((item) => item.status === status)}
                  onQuickAdd={handleQuickAdd}
                  onMoveIssue={handleMoveIssue}
                  onPatchIssue={handlePatchIssue}
                  onSelectIssue={(item) => setDrawerIssueId(item.id)}
                  isMobileHidden={mobileCol !== status}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {notice && (
        <div className="toast" role="status" aria-live="polite">
          {notice}
        </div>
      )}

      {drawerIssueId && (
        <IssueDrawer
          issueId={drawerIssueId}
          roomId={id}
          roomIssues={issues}
          currentUser={user}
          onClose={() => setDrawerIssueId(null)}
          onIssueUpdated={(updated, unblockedCount) => {
            setIssues((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            if (unblockedCount > 0) showNotice(`Unblocked ${unblockedCount} waiting task(s)!`);
            fetchIssues({ silent: true });
          }}
          onIssueDeleted={(deletedId) => {
            setIssues((prev) => prev.filter((item) => item.id !== deletedId));
            setDrawerIssueId(null);
            fetchIssues({ silent: true });
          }}
        />
      )}
    </div>
  );
}
