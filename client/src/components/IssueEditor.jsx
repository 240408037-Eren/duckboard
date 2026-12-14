import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import DuckAvatar from './DuckAvatar.jsx';
import DropdownMenu from './DropdownMenu.jsx';
import StatusBanner from './StatusBanner.jsx';

const ISSUE_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const CHECK_PRIORITIES = ['Low', 'Medium', 'High'];

const STATUS_DOTS = {
  'To Do': '#9aa7bd',
  'In Progress': '#38bdf8',
  Review: '#f59e0b',
  Done: '#10b981',
};

const PRIORITY_DOTS = {
  Low: '#64748b',
  Medium: '#38bdf8',
  High: '#f59e0b',
  Critical: '#ef4444',
};

function nextCheckPriority(current) {
  const idx = CHECK_PRIORITIES.indexOf(current || 'Medium');
  return CHECK_PRIORITIES[(idx + 1) % CHECK_PRIORITIES.length];
}

export default function IssueEditor({
  issueId,
  roomIssues = [],
  currentUser,
  onIssueUpdated,
  onIssueDeleted,
  onLoaded,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [room, setRoom] = useState(null);
  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [availablePrereqs, setAvailablePrereqs] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('To Do');
  const [tag, setTag] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [blocked, setBlocked] = useState(false);
  const [blockedBy, setBlockedBy] = useState('');
  const [blockerNote, setBlockerNote] = useState('');
  const [assignees, setAssignees] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [newCheckText, setNewCheckText] = useState('');
  const [dragIndex, setDragIndex] = useState(null);

  const [saving, setSaving] = useState(false);
  const [confirmDeleteIssue, setConfirmDeleteIssue] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState('');
  const [editingCommentText, setEditingCommentText] = useState('');
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState('');

  useEffect(() => {
    if (!issueId) return;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');
      setSuccess('');
      setConfirmDeleteIssue(false);
      try {
        const data = await apiRequest(`/api/issues/${issueId}`, { signal: controller.signal });
        setRoom(data.room || null);
        setIssue(data.issue || null);
        setComments(Array.isArray(data.comments) ? data.comments : []);
        onLoaded?.(data);

        if (data.issue) {
          setTitle(data.issue.title || '');
          setDescription(data.issue.description || '');
          setStatus(data.issue.status || 'To Do');
          setTag(data.issue.tag || '');
          setPriority(data.issue.priority || 'Medium');
          setBlocked(Boolean(data.issue.blocked));
          setBlockedBy(data.issue.blockedBy?.id || data.issue.blockedBy || '');
          setBlockerNote(data.issue.blockerNote || '');
          setChecklist(Array.isArray(data.issue.checklist) ? data.issue.checklist : []);
          const rawAssignees = Array.isArray(data.issue.assignees) ? data.issue.assignees : [];
          setAssignees(rawAssignees.map((u) => String(u.id || u)));
        }

        if (roomIssues.length > 0) {
          setAvailablePrereqs(roomIssues.filter((i) => i.id !== issueId && i.status !== 'Done'));
        } else if (data.room?.id) {
          const roomData = await apiRequest(`/api/rooms/${data.room.id}/issues`, {
            signal: controller.signal,
          });
          setAvailablePrereqs(
            (roomData.issues || []).filter((i) => i.id !== issueId && i.status !== 'Done')
          );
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
  const roomTags = Array.isArray(room?.tags) ? room.tags : [];
  const tagChoices = tag && !roomTags.includes(tag) ? [tag, ...roomTags] : roomTags;
  const isOwner = Boolean(room && currentUser && String(room.ownerId) === String(currentUser.id));
  const creatorId = issue?.createdBy?.id || issue?.createdBy;
  const isCreator = Boolean(creatorId && currentUser && String(creatorId) === String(currentUser.id));
  const canDelete = isOwner || isCreator;

  function handleStatusChange(nextStatus) {
    setStatus(nextStatus);
    if (nextStatus === 'Done') {
      setBlocked(false);
      setBlockedBy('');
      setBlockerNote('');
    }
  }

  function toggleAssignee(memberId) {
    const idStr = String(memberId);
    setAssignees((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  }

  async function persistChecklist(nextList) {
    const prevList = checklist;
    setChecklist(nextList);
    try {
      const payload = nextList.map((item) => ({
        text: item.text,
        done: Boolean(item.done),
        priority: item.priority || 'Medium',
      }));
      const data = await apiRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: { checklist: payload },
      });
      if (data.issue) {
        setIssue(data.issue);
        setChecklist(Array.isArray(data.issue.checklist) ? data.issue.checklist : nextList);
        onIssueUpdated?.(data.issue, data.unblockedCount || 0);
      }
    } catch (err) {
      setChecklist(prevList);
      setError(err.message || 'Failed to update checklist.');
    }
  }

  function handleAddCheckItem() {
    const trimmed = newCheckText.trim();
    if (!trimmed || checklist.length >= 10) return;
    setNewCheckText('');
    persistChecklist([...checklist, { text: trimmed, done: false, priority: 'Medium' }]);
  }

  function handleMoveCheckItem(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= checklist.length) return;
    const copy = [...checklist];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    persistChecklist(copy);
  }

  function handleDropCheckItem(dropIndex) {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    const copy = [...checklist];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(dropIndex, 0, moved);
    setDragIndex(null);
    persistChecklist(copy);
  }

  async function handleSave(e) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const isDone = status === 'Done';
      const isBlocked = isDone ? false : Boolean(blocked || blockedBy);
      const data = await apiRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: {
          title: trimmedTitle,
          description,
          status,
          tag,
          priority,
          blocked: isBlocked,
          blockedBy: isBlocked && blockedBy ? blockedBy : null,
          blockerNote: isBlocked ? blockerNote.trim() : '',
          checklist: checklist.map((item) => ({
            text: item.text,
            done: Boolean(item.done),
            priority: item.priority || 'Medium',
          })),
          assignees,
        },
      });
      if (data.issue) {
        setIssue(data.issue);
        setBlocked(Boolean(data.issue.blocked));
        setBlockedBy(data.issue.blockedBy?.id || data.issue.blockedBy || '');
        setBlockerNote(data.issue.blockerNote || '');
        setSuccess(
          data.unblockedCount > 0
            ? `Saved! Auto-unblocked ${data.unblockedCount} waiting task(s).`
            : 'Saved changes.'
        );
        onIssueUpdated?.(data.issue, data.unblockedCount || 0);
      }
    } catch (err) {
      setError(err.message || 'Could not save issue.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError('');
    try {
      await apiRequest(`/api/issues/${issueId}`, { method: 'DELETE' });
      onIssueDeleted?.(issueId);
    } catch (err) {
      setError(err.message || 'Could not delete issue.');
      setDeleting(false);
      setConfirmDeleteIssue(false);
    }
  }

  async function handlePostComment(e) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setPostingComment(true);
    setError('');
    try {
      const data = await apiRequest(`/api/issues/${issueId}/comments`, {
        method: 'POST',
        body: { text: trimmed },
      });
      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setCommentText('');
        onIssueUpdated?.({ ...issue, commentCount: comments.length + 1 }, 0);
      }
    } catch (err) {
      setError(err.message || 'Could not post comment.');
    } finally {
      setPostingComment(false);
    }
  }

  async function handleSaveCommentEdit(commentId) {
    const trimmed = editingCommentText.trim();
    if (!trimmed) return;
    setError('');
    try {
      const data = await apiRequest(`/api/issues/${issueId}/comments/${commentId}`, {
        method: 'PATCH',
        body: { text: trimmed },
      });
      setComments((prev) => prev.map((c) => (c.id === commentId ? data.comment : c)));
      setEditingCommentId('');
      setEditingCommentText('');
    } catch (err) {
      setError(err.message || 'Could not update comment.');
    }
  }

  async function handleDeleteComment(commentId) {
    setError('');
    try {
      await apiRequest(`/api/issues/${issueId}/comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setConfirmDeleteCommentId('');
      onIssueUpdated?.({ ...issue, commentCount: Math.max(0, comments.length - 1) }, 0);
    } catch (err) {
      setError(err.message || 'Could not delete comment.');
    }
  }

  if (loading) {
    return (
      <div className="stack-form" style={{ marginTop: 0 }}>
        <div className="skeleton" style={{ height: 36 }} />
        <div className="skeleton" style={{ height: 84 }} />
        <div className="skeleton" style={{ height: 120 }} />
      </div>
    );
  }

  return (
    <div className="issue-editor">
      <StatusBanner type="error" message={error} />
      <StatusBanner type="success" message={success} />

      {issue && (
        <div className="issue-editor__meta">
          <span>
            Created by <strong>{issue.createdBy?.name || 'Teammate'}</strong>
          </span>
          {issue.createdAt && (
            <span>{new Date(issue.createdAt).toLocaleDateString()}</span>
          )}
        </div>
      )}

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

        <div className="issue-editor__grid">
          <div className="field">
            <span className="field__label">Status</span>
            <DropdownMenu
              value={status}
              onChange={handleStatusChange}
              options={ISSUE_STATUSES.map((s) => ({ value: s, label: s, dot: STATUS_DOTS[s] }))}
            />
          </div>

          <div className="field">
            <span className="field__label">Priority</span>
            <DropdownMenu
              value={priority}
              onChange={setPriority}
              options={ISSUE_PRIORITIES.map((p) => ({ value: p, label: p, dot: PRIORITY_DOTS[p] }))}
            />
          </div>

          <div className="field">
            <span className="field__label">Tag</span>
            <DropdownMenu
              value={tag}
              onChange={setTag}
              options={[
                { value: '', label: 'No tag' },
                ...tagChoices.map((t) => ({ value: t, label: t })),
              ]}
            />
          </div>
        </div>

        <div className="field">
          <span className="field__label">Assignees ({assignees.length})</span>
          <div className="member-pill-grid">
            {members.map((m) => {
              const selected = assignees.includes(String(m.id));
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`member-toggle-pill ${selected ? 'member-toggle-pill--active' : ''}`}
                  onClick={() => toggleAssignee(m.id)}
                >
                  <DuckAvatar variant={m.avatar} size={20} label={m.name} />
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="blocker-panel">
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={blocked}
              disabled={status === 'Done'}
              onChange={(e) => {
                setBlocked(e.target.checked);
                if (!e.target.checked) {
                  setBlockedBy('');
                  setBlockerNote('');
                }
              }}
            />
            <span>Blocked (cannot finish until prerequisite is Done)</span>
          </label>

          {blocked && status !== 'Done' && (
            <div className="blocker-panel__fields">
              <div className="field">
                <span className="field__label">Opens after task</span>
                <DropdownMenu
                  value={blockedBy}
                  onChange={(val) => {
                    setBlockedBy(val);
                    if (val) setBlocked(true);
                  }}
                  options={[
                    { value: '', label: 'None (manual note only)' },
                    ...availablePrereqs.map((item) => ({
                      value: item.id,
                      label: `${item.title} (${item.status})`,
                      dot: STATUS_DOTS[item.status],
                    })),
                  ]}
                />
              </div>

              <label className="field">
                <span className="field__label">Blocker Note (optional)</span>
                <input
                  type="text"
                  value={blockerNote}
                  onChange={(e) => setBlockerNote(e.target.value)}
                  maxLength={140}
                  placeholder="Why is this waiting?"
                />
              </label>
            </div>
          )}
        </div>

        <div className="checklist-box">
          <div className="checklist-box__header">
            <span className="field__label">
              Checklist ({checklist.filter((c) => c.done).length}/{checklist.length})
            </span>
            <span className="checklist-box__hint">Auto-saves · Tap priority pill or ↑/↓</span>
          </div>

          {checklist.length > 0 && (
            <ul className="checklist-list">
              {checklist.map((item, idx) => {
                const itemPrio = item.priority || 'Medium';
                return (
                  <li
                    key={`${idx}-${item.text}`}
                    className="checklist-item"
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropCheckItem(idx)}
                  >
                    <span className="checklist-drag" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
                    <label className="checklist-item__label">
                      <input
                        type="checkbox"
                        checked={Boolean(item.done)}
                        onChange={() =>
                          persistChecklist(
                            checklist.map((c, i) => (i === idx ? { ...c, done: !c.done } : c))
                          )
                        }
                      />
                      <span className={item.done ? 'checklist-item__done' : ''}>{item.text}</span>
                    </label>
                    <div className="checklist-item__actions">
                      <button
                        type="button"
                        className={`check-prio-btn check-prio-btn--${itemPrio.toLowerCase()}`}
                        onClick={() =>
                          persistChecklist(
                            checklist.map((c, i) =>
                              i === idx ? { ...c, priority: nextCheckPriority(itemPrio) } : c
                            )
                          )
                        }
                        title="Cycle checklist priority"
                      >
                        {itemPrio}
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        disabled={idx === 0}
                        onClick={() => handleMoveCheckItem(idx, -1)}
                        aria-label="Move item up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        disabled={idx === checklist.length - 1}
                        onClick={() => handleMoveCheckItem(idx, 1)}
                        aria-label="Move item down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="btn-icon btn-icon--danger"
                        onClick={() => persistChecklist(checklist.filter((_, i) => i !== idx))}
                        aria-label="Remove checklist item"
                      >
                        ×
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {checklist.length < 10 && (
            <div className="checklist-box__add">
              <input
                type="text"
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCheckItem();
                  }
                }}
                placeholder="Add subtask..."
                maxLength={120}
              />
              <button type="button" className="btn" onClick={handleAddCheckItem}>
                Add
              </button>
            </div>
          )}
        </div>

        <div className="issue-editor__footer">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>

          {canDelete && !confirmDeleteIssue && (
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => setConfirmDeleteIssue(true)}
            >
              Delete Issue
            </button>
          )}
          {canDelete && confirmDeleteIssue && (
            <div className="inline-confirm">
              <span>Delete?</span>
              <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Confirm'}
              </button>
              <button type="button" className="btn" onClick={() => setConfirmDeleteIssue(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </form>

      <section className="comments-section">
        <h3>Comments ({comments.length})</h3>
        {comments.length === 0 ? (
          <p className="navbar__subtitle">No comments yet.</p>
        ) : (
          <ul className="comments-list">
            {comments.map((c) => {
              const authorId = c.authorId?.id || c.authorId;
              const canEdit = Boolean(currentUser && String(authorId) === String(currentUser.id));
              const canRemove = canEdit || isOwner;
              const isEditing = editingCommentId === c.id;

              return (
                <li key={c.id} className="comment-card">
                  <div className="comment-card__header">
                    <div className="comment-card__author">
                      <DuckAvatar variant={c.authorId?.avatar} size={22} label={c.authorId?.name} />
                      <strong>{c.authorId?.name || 'Teammate'}</strong>
                      {c.createdAt && (
                        <span className="comment-card__time">
                          {new Date(c.createdAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                    {!isEditing && (canEdit || canRemove) && (
                      <div className="comment-card__actions">
                        {canEdit && (
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() => {
                              setEditingCommentId(c.id);
                              setEditingCommentText(c.text || '');
                            }}
                          >
                            Edit
                          </button>
                        )}
                        {canRemove && confirmDeleteCommentId !== c.id && (
                          <button
                            type="button"
                            className="btn-link btn-link--danger"
                            onClick={() => setConfirmDeleteCommentId(c.id)}
                          >
                            Delete
                          </button>
                        )}
                        {canRemove && confirmDeleteCommentId === c.id && (
                          <span className="inline-confirm">
                            <button
                              type="button"
                              className="btn-link btn-link--danger"
                              onClick={() => handleDeleteComment(c.id)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => setConfirmDeleteCommentId('')}
                            >
                              Cancel
                            </button>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="comment-edit-box">
                      <textarea
                        rows={2}
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                      />
                      <div className="comment-edit-box__actions">
                        <button
                          type="button"
                          className="btn btn--primary"
                          onClick={() => handleSaveCommentEdit(c.id)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => {
                            setEditingCommentId('');
                            setEditingCommentText('');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="comment-card__text">{c.text}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handlePostComment} className="comment-form">
          <textarea
            rows={2}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment..."
            maxLength={1000}
          />
          <button type="submit" className="btn btn--primary" disabled={postingComment}>
            {postingComment ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      </section>
    </div>
  );
}
