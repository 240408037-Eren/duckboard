import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import DuckAvatar from './DuckAvatar.jsx';
import StatusBanner from './StatusBanner.jsx';

const ISSUE_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
const DEFAULT_TAGS = ['Code', 'Art', 'Audio', 'Design', 'QA'];
const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function IssueDrawer({
  issueId,
  roomId,
  currentUser,
  onClose,
  onIssueUpdated,
  onIssueDeleted,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [room, setRoom] = useState(null);
  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('To Do');
  const [tag, setTag] = useState('Code');
  const [priority, setPriority] = useState('Medium');
  const [blocked, setBlocked] = useState(false);
  const [blockerNote, setBlockerNote] = useState('');
  const [checklist, setChecklist] = useState([]);
  const [newCheckText, setNewCheckText] = useState('');
  const [assigneeId, setAssigneeId] = useState('');

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    if (!issueId) return;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');
      setSuccess('');
      try {
        const data = await apiRequest(`/api/issues/${issueId}`, { signal: controller.signal });
        setRoom(data.room || null);
        setIssue(data.issue || null);
        setComments(Array.isArray(data.comments) ? data.comments : []);
        if (data.issue) {
          setTitle(data.issue.title || '');
          setDescription(data.issue.description || '');
          setStatus(data.issue.status || 'To Do');
          setTag(data.issue.tag || 'Code');
          setPriority(data.issue.priority || 'Medium');
          setBlocked(Boolean(data.issue.blocked));
          setBlockerNote(data.issue.blockerNote || '');
          setChecklist(Array.isArray(data.issue.checklist) ? data.issue.checklist : []);
          setAssigneeId(data.issue.assigneeId?.id || '');
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Could not load issue.');
        }
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [issueId]);

  const members = Array.isArray(room?.members) ? room.members : [];
  const availableTags = Array.isArray(room?.tags) && room.tags.length > 0 ? room.tags : DEFAULT_TAGS;
  const isOwner = Boolean(room && currentUser && String(room.ownerId) === String(currentUser.id));
  const isCreator = Boolean(
    issue && currentUser && String(issue.createdBy?.id || issue.createdBy) === String(currentUser.id)
  );
  const canDelete = isOwner || isCreator;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: {
          title: title.trim(),
          description,
          status,
          tag,
          priority,
          blocked: status === 'Done' ? false : blocked,
          blockerNote: status === 'Done' || !blocked ? '' : blockerNote.trim(),
          checklist,
          assigneeId: assigneeId || null,
        },
      });
      if (data.issue) {
        setIssue(data.issue);
        setSuccess('Saved changes.');
        onIssueUpdated?.(data.issue);
      }
    } catch (err) {
      setError(err.message || 'Could not save issue.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this issue and its comments?')) return;
    setDeleting(true);
    setError('');
    try {
      await apiRequest(`/api/issues/${issueId}`, { method: 'DELETE' });
      onIssueDeleted?.(issueId);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not delete issue.');
      setDeleting(false);
    }
  }

  function handleAddCheckItem() {
    const trimmed = newCheckText.trim();
    if (!trimmed || checklist.length >= 10) return;
    setChecklist((prev) => [...prev, { text: trimmed, done: false }]);
    setNewCheckText('');
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    setError('');
    try {
      const data = await apiRequest(`/api/issues/${issueId}/comments`, {
        method: 'POST',
        body: { body: commentText.trim() },
      });
      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setCommentText('');
      }
    } catch (err) {
      setError(err.message || 'Could not post comment.');
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await apiRequest(`/api/comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      setError(err.message || 'Could not delete comment.');
    }
  }

  return (
    <div
      className="issue-drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <aside className="issue-drawer" aria-label="Issue quick view">
        <header className="issue-drawer__header">
          <strong>{issue ? issue.title : 'Issue Details'}</strong>
          <div className="issue-drawer__header-actions">
            <Link to={`/rooms/${roomId}/issues/${issueId}`} className="btn btn--ghost" style={{ fontSize: '0.8rem', padding: '5px 9px' }}>
              Open full page
            </Link>
            <button type="button" className="btn" onClick={onClose} aria-label="Close drawer">
              Close
            </button>
          </div>
        </header>

        <div className="issue-drawer__body">
          <StatusBanner type="error" message={error} />
          <StatusBanner type="success" message={success} />

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="skeleton" style={{ height: 34 }} />
              <div className="skeleton" style={{ height: 84 }} />
              <div className="skeleton" style={{ height: 120 }} />
            </div>
          ) : (
            <>
              <form className="stack-form" onSubmit={handleSave} style={{ marginTop: 0 }}>
                <label className="field">
                  <span className="field__label">Title</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={120}
                    required
                  />
                </label>

                <label className="field">
                  <span className="field__label">Description</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add context, repro steps, or acceptance notes..."
                  />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                  <label className="field">
                    <span className="field__label">Status</span>
                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                      {ISSUE_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span className="field__label">Tag</span>
                    <select value={tag} onChange={(e) => setTag(e.target.value)}>
                      {availableTags.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span className="field__label">Priority</span>
                    <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                      {ISSUE_PRIORITIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span className="field__label">Assignee</span>
                    <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                      <option value="">Unassigned</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {status !== 'Done' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                      <input
                        type="checkbox"
                        checked={blocked}
                        onChange={(e) => setBlocked(e.target.checked)}
                      />
                      <span>Mark as Blocked</span>
                    </label>
                    {blocked && (
                      <input
                        type="text"
                        value={blockerNote}
                        onChange={(e) => setBlockerNote(e.target.value)}
                        maxLength={140}
                        placeholder="Why is this blocked?"
                      />
                    )}
                  </div>
                )}

                <div className="checklist-box">
                  <span className="field__label">Checklist ({checklist.filter((c) => c.done).length}/{checklist.length})</span>
                  {checklist.map((item, idx) => (
                    <div key={idx} className="checklist-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(item.done)}
                          onChange={() =>
                            setChecklist((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, done: !c.done } : c))
                            )
                          }
                        />
                        <span style={{ textDecoration: item.done ? 'line-through' : 'none', opacity: item.done ? 0.65 : 1 }}>
                          {item.text}
                        </span>
                      </label>
                      <button
                        type="button"
                        className="btn btn--ghost"
                        style={{ padding: '2px 7px', fontSize: '0.75rem' }}
                        onClick={() => setChecklist((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {checklist.length < 10 && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <input
                        type="text"
                        value={newCheckText}
                        onChange={(e) => setNewCheckText(e.target.value)}
                        placeholder="Add sub-step..."
                        style={{ flex: 1 }}
                      />
                      <button type="button" className="btn" onClick={handleAddCheckItem}>
                        Add
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}>
                  <button type="submit" className="btn btn--primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  {canDelete && (
                    <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={deleting}>
                      {deleting ? 'Deleting...' : 'Delete Issue'}
                    </button>
                  )}
                </div>
              </form>

              <section style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <h3 style={{ margin: '0 0 10px', fontSize: '0.95rem' }}>
                  Comments ({comments.length})
                </h3>
                <form onSubmit={handlePostComment} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn--primary" disabled={postingComment}>
                    {postingComment ? '...' : 'Post'}
                  </button>
                </form>

                {comments.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>No comments yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {comments.map((comment) => {
                      const canDel =
                        isOwner ||
                        (currentUser && String(comment.authorId?.id || comment.authorId) === String(currentUser.id));
                      return (
                        <div
                          key={comment.id}
                          style={{
                            padding: 10,
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--surface-elev)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <DuckAvatar
                              avatar={comment.authorId?.avatar}
                              name={comment.authorId?.name || 'Member'}
                              size={20}
                            />
                            {canDel && (
                              <button
                                type="button"
                                className="btn btn--ghost"
                                style={{ padding: '2px 7px', fontSize: '0.74rem' }}
                                onClick={() => handleDeleteComment(comment.id)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          <p style={{ margin: 0, fontSize: '0.88rem' }}>{comment.body}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
