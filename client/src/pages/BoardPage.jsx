import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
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

export default function BoardPage() {
  const { id } = useParams();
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
        setRoom(data?.room || null);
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

  const countdownLabel = formatCountdown(room?.deadline, nowMs);
  const blockedCount = issues.filter((item) => item.blocked).length;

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
              </div>
            )}
          </header>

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
