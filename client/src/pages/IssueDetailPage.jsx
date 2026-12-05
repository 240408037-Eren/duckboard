import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import DuckAvatar from '../components/DuckAvatar.jsx';

const ISSUE_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
const DEFAULT_TAGS = ['Code', 'Art', 'Audio', 'Design', 'QA'];
const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function IssueDetailPage() {
  const { id: roomId, issueId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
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
  const [editingCommentId, setEditingCommentId] = useState('');
  const [editingCommentText, setEditingCommentText] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadIssue() {
      setLoading(true);
      setError('');
      setErrorDetails([]);
      try {
        const data = await apiRequest(`/api/issues/${issueId}`, {
          signal: controller.signal,
        });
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
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load issue.');
        setErrorDetails(err.details || []);
      } finally {
        setLoading(false);
      }
    }

    loadIssue();
    return () => controller.abort();
  }, [issueId]);

  function handleStatusChange(nextStatus) {
    setStatus(nextStatus);
    if (nextStatus === 'Done') {
      setBlocked(false);
      setBlockerNote('');
    }
  }

  function handleAddChecklistItem() {
    const clean = newCheckText.trim();
    if (!clean || checklist.length >= 10) return;
    setChecklist((prev) => [...prev, { text: clean, done: false }]);
    setNewCheckText('');
  }

  function handleToggleChecklistItem(index) {
    setChecklist((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, done: !item.done } : item))
    );
  }

  function handleRemoveChecklistItem(index) {
    setChecklist((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setErrorDetails([]);
    setSuccess('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Title is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: trimmedTitle,
        description,
        status,
        tag,
        priority,
        blocked: status === 'Done' ? false : blocked,
        blockerNote: status === 'Done' || !blocked ? '' : blockerNote.trim(),
        checklist: checklist.map((item) => ({ text: item.text, done: Boolean(item.done) })),
        assigneeId: assigneeId || null,
      };
      const data = await apiRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: payload,
      });
      setIssue(data.issue);
      setBlocked(Boolean(data.issue.blocked));
      setBlockerNote(data.issue.blockerNote || '');
      setChecklist(Array.isArray(data.issue.checklist) ? data.issue.checklist : []);
      setSuccess('Issue updated.');
    } catch (err) {
      setError(err.message || 'Failed to save issue.');
      setErrorDetails(err.details || []);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this issue and all of its comments?')) {
      return;
    }

    setError('');
    setErrorDetails([]);
    setDeleting(true);
    try {
      await apiRequest(`/api/issues/${issueId}`, { method: 'DELETE' });
      navigate(activeRoomId ? `/rooms/${activeRoomId}` : '/rooms', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete issue.');
      setErrorDetails(err.details || []);
      setDeleting(false);
    }
  }

  async function handleAddComment(event) {
    event.preventDefault();
    setError('');
    setErrorDetails([]);

    const trimmed = commentText.trim();
    if (!trimmed) {
      setError('Comment cannot be empty.');
      return;
    }

    setPostingComment(true);
    try {
      const data = await apiRequest(`/api/issues/${issueId}/comments`, {
        method: 'POST',
        body: { text: trimmed },
      });
      setComments((prev) => [...prev, data.comment]);
      setCommentText('');
    } catch (err) {
      setError(err.message || 'Failed to post comment.');
      setErrorDetails(err.details || []);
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
      setError(err.message || 'Failed to update comment.');
    }
  }

  async function handleDeleteComment(commentId) {
    if (!window.confirm('Delete this comment?')) return;
    setError('');
    try {
      await apiRequest(`/api/issues/${issueId}/comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      setError(err.message || 'Failed to delete comment.');
    }
  }

  const members = room?.members || [];
  const roomTags = Array.isArray(room?.tags) && room.tags.length > 0 ? room.tags : DEFAULT_TAGS;
  const tagChoices = roomTags.includes(tag) ? roomTags : [tag, ...roomTags];
  const activeRoomId = roomId || room?.id || issue?.roomId || '';
  const isOwner = Boolean(room?.ownerId && user?.id && String(room.ownerId) === String(user.id));
  const creatorId = issue?.createdBy?.id || issue?.createdBy;
  const isCreator = Boolean(creatorId && user?.id && String(creatorId) === String(user.id));
  const canDeleteIssue = isOwner || isCreator;

  return (
    <div className="page-layout">
      <div className="workspace-body">
        <Sidebar roomId={activeRoomId} joinCode={room?.joinCode || ''} />
        <main className="issue-detail">
          <div className="issue-detail__topbar">
            <Link to={activeRoomId ? `/rooms/${activeRoomId}` : '/rooms'} className="nav-link back-link">
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Back to {room?.title || 'Room Board'}</span>
            </Link>
            {issue && canDeleteIssue && (
              <button
                type="button"
                className="btn btn--danger"
                disabled={deleting}
                onClick={handleDelete}
              >
                {deleting ? 'Deleting...' : 'Delete Issue'}
              </button>
            )}
          </div>

          <StatusBanner type="error" message={error} details={errorDetails} />
          <StatusBanner type="success" message={success} />

          {loading ? (
            <StatusBanner type="info" message="Loading issue details..." />
          ) : issue ? (
            <>
              <form className="issue-detail__form" onSubmit={handleSave}>
                <div className="issue-detail__meta-bar">
                  {issue.createdBy?.name && (
                    <span>Created by {issue.createdBy.name}</span>
                  )}
                  {issue.createdAt && (
                    <span>Created {new Date(issue.createdAt).toLocaleString()}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="issue-title">Title</label>
                  <input
                    id="issue-title"
                    type="text"
                    className="input"
                    value={title}
                    maxLength={120}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="issue-description">Description</label>
                  <textarea
                    id="issue-description"
                    className="input issue-detail__textarea"
                    rows={4}
                    maxLength={2000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="issue-detail__grid">
                  <div className="form-field">
                    <label htmlFor="issue-status">Status</label>
                    <select
                      id="issue-status"
                      className="input"
                      value={status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                    >
                      {ISSUE_STATUSES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="issue-tag">Discipline Tag</label>
                    <select
                      id="issue-tag"
                      className="input"
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                    >
                      {tagChoices.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="issue-priority">Priority</label>
                    <select
                      id="issue-priority"
                      className="input"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      {ISSUE_PRIORITIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="issue-assignee">Assignee</label>
                    <select
                      id="issue-assignee"
                      className="input"
                      value={assigneeId}
                      onChange={(e) => setAssigneeId(e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {blocked && status !== 'Done' && (
                  <div className="form-field">
                    <label htmlFor="issue-blocker-note">Blocker Note</label>
                    <input
                      id="issue-blocker-note"
                      type="text"
                      className="input"
                      maxLength={140}
                      placeholder="What is blocking this task?"
                      value={blockerNote}
                      onChange={(e) => setBlockerNote(e.target.value)}
                    />
                  </div>
                )}

                <div className="checklist-box">
                  <span className="field__label">Checklist ({checklist.filter((c) => c.done).length}/{checklist.length})</span>
                  {checklist.length > 0 && (
                    <ul className="checklist-box__list">
                      {checklist.map((item, idx) => (
                        <li key={idx} className="checklist-box__item">
                          <label className="checklist-box__label">
                            <input
                              type="checkbox"
                              checked={Boolean(item.done)}
                              onChange={() => handleToggleChecklistItem(idx)}
                            />
                            <span className={item.done ? 'is-checked' : ''}>{item.text}</span>
                          </label>
                          <button
                            type="button"
                            className="btn btn--ghost"
                            onClick={() => handleRemoveChecklistItem(idx)}
                            aria-label="Remove checklist item"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {checklist.length < 10 && (
                    <div className="checklist-box__add">
                      <input
                        type="text"
                        className="input"
                        placeholder="Add subtask or checklist item..."
                        value={newCheckText}
                        maxLength={120}
                        onChange={(e) => setNewCheckText(e.target.value)}
                      />
                      <button type="button" className="btn" onClick={handleAddChecklistItem}>
                        Add Item
                      </button>
                    </div>
                  )}
                </div>

                <div className="issue-detail__actions">
                  <label className="issue-detail__blocked-toggle">
                    <input
                      type="checkbox"
                      checked={blocked}
                      disabled={status === 'Done'}
                      onChange={(e) => setBlocked(e.target.checked)}
                    />
                    <span>Blocked</span>
                    {status === 'Done' && (
                      <small className="issue-detail__hint">(Auto-cleared when Done)</small>
                    )}
                  </label>

                  <button type="submit" className="btn btn--primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>

              <section className="comments-section" aria-label="Comments">
                <h2 className="comments-section__title">Comments ({comments.length})</h2>

                {comments.length === 0 ? (
                  <p className="comments-section__empty">No comments yet.</p>
                ) : (
                  <ul className="comments-section__list">
                    {comments.map((comment) => {
                      const commentAuthorId = comment.authorId?.id || comment.authorId;
                      const isCommentAuthor = Boolean(
                        commentAuthorId && user?.id && String(commentAuthorId) === String(user.id)
                      );
                      const canDeleteComment = isCommentAuthor || isOwner;
                      const isEditing = editingCommentId === comment.id;

                      return (
                        <li key={comment.id} className="comment-card">
                          <div className="comment-card__meta">
                            <DuckAvatar
                              avatar={comment.authorId?.avatar || 'shades'}
                              name={comment.authorId?.name || 'Duck Member'}
                              size={24}
                            />
                            <time className="comment-card__time" dateTime={comment.createdAt}>
                              {new Date(comment.createdAt).toLocaleString()}
                            </time>
                            <div className="comment-card__controls">
                              {isCommentAuthor && !isEditing && (
                                <button
                                  type="button"
                                  className="btn btn--ghost"
                                  onClick={() => {
                                    setEditingCommentId(comment.id);
                                    setEditingCommentText(comment.text);
                                  }}
                                >
                                  Edit
                                </button>
                              )}
                              {canDeleteComment && (
                                <button
                                  type="button"
                                  className="btn btn--ghost"
                                  onClick={() => handleDeleteComment(comment.id)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="comment-card__edit">
                              <textarea
                                className="input"
                                rows={2}
                                maxLength={1000}
                                value={editingCommentText}
                                onChange={(e) => setEditingCommentText(e.target.value)}
                              />
                              <div className="comment-card__edit-actions">
                                <button
                                  type="button"
                                  className="btn btn--primary"
                                  onClick={() => handleSaveCommentEdit(comment.id)}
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
                            <p className="comment-card__text">{comment.text}</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                <form className="comments-section__form" onSubmit={handleAddComment}>
                  <label htmlFor="new-comment" className="sr-only">
                    Add a comment
                  </label>
                  <textarea
                    id="new-comment"
                    className="input"
                    rows={3}
                    maxLength={1000}
                    placeholder="Write an update or blocker note..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <button type="submit" className="btn btn--primary" disabled={postingComment}>
                    {postingComment ? 'Posting...' : 'Post Comment'}
                  </button>
                </form>
              </section>
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
