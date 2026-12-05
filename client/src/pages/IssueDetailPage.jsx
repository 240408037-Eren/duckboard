import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import Sidebar from '../components/Sidebar.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import DuckAvatar from '../components/DuckAvatar.jsx';

const ISSUE_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
const ISSUE_TAGS = ['Code', 'Art', 'Audio', 'Design'];

export default function IssueDetailPage() {
  const { id: roomId, issueId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('duckboard_token') || '';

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
  const [blocked, setBlocked] = useState(false);
  const [assigneeId, setAssigneeId] = useState('');

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setErrorDetails([]);

    apiRequest(`/api/issues/${issueId}`, { token, signal: controller.signal })
      .then((data) => {
        const loadedIssue = data.issue;
        setIssue(loadedIssue);
        setRoom(data.room || null);
        setComments(data.comments || []);

        setTitle(loadedIssue.title || '');
        setDescription(loadedIssue.description || '');
        setStatus(loadedIssue.status || 'To Do');
        setTag(loadedIssue.tag || 'Code');
        setBlocked(Boolean(loadedIssue.blocked));
        setAssigneeId(loadedIssue.assigneeId?.id || loadedIssue.assigneeId || '');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load issue.');
        setErrorDetails(err.details || []);
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [issueId, token]);

  function handleStatusChange(nextStatus) {
    setStatus(nextStatus);
    if (nextStatus === 'Done') {
      setBlocked(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setErrorDetails([]);
    setSuccess('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Issue title is required.');
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        token,
        body: {
          title: trimmedTitle,
          description: description.trim(),
          status,
          tag,
          blocked: status === 'Done' ? false : blocked,
          assigneeId: assigneeId || null,
        },
      });
      setIssue(data.issue);
      setBlocked(Boolean(data.issue.blocked));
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
      await apiRequest(`/api/issues/${issueId}`, {
        method: 'DELETE',
        token,
      });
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
        token,
        body: { text: trimmed },
      });
      if (data?.comment) {
        setComments((prev) => [...prev, data.comment]);
      }
      setCommentText('');
    } catch (err) {
      setError(err.message || 'Failed to post comment.');
      setErrorDetails(err.details || []);
    } finally {
      setPostingComment(false);
    }
  }

  const members = room?.members || [];
  const activeRoomId = roomId || room?.id || issue?.roomId || '';

  return (
    <div className="page-layout">
      <div className="workspace-body">
        <Sidebar roomId={activeRoomId} joinCode={room?.joinCode || ''} />
        <main className="issue-detail">
          <div className="issue-detail__topbar">
            <Link to={activeRoomId ? `/rooms/${activeRoomId}` : '/rooms'} className="nav-link">
              &larr; Back to {room?.title || 'Room Board'}
            </Link>
            {issue && (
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
            <p className="issue-detail__loading">Loading issue...</p>
          ) : issue ? (
            <>
              <form className="issue-detail__form" onSubmit={handleSave}>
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
                      {ISSUE_TAGS.map((item) => (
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
                    {comments.map((comment) => (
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
                        </div>
                        <p className="comment-card__text">{comment.text}</p>
                      </li>
                    ))}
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
