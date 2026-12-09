import { Link } from 'react-router-dom';
import DuckAvatar from './DuckAvatar.jsx';

const STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];

export default function IssueCard({ issue, onMove, onToggleBlocked, onClaim, onSelectIssue }) {
  const currentIndex = STATUSES.indexOf(issue.status);
  const prevStatus = currentIndex > 0 ? STATUSES[currentIndex - 1] : null;
  const nextStatus =
    currentIndex >= 0 && currentIndex < STATUSES.length - 1
      ? STATUSES[currentIndex + 1]
      : null;

  const tagSlug = (issue.tag || 'Code').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const prioritySlug = (issue.priority || 'Medium').toLowerCase();
  const assignee =
    issue.assigneeId && typeof issue.assigneeId === 'object' ? issue.assigneeId : null;
  const checklist = Array.isArray(issue.checklist) ? issue.checklist : [];
  const checklistDone = checklist.filter((item) => item.done).length;
  const isDone = issue.status === 'Done';

  function handleDragStart(e) {
    e.dataTransfer.setData('text/plain', issue.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  return (
    <article
      className={`issue-card issue-card--priority-${prioritySlug} ${
        issue.blocked ? 'issue-card--blocked' : ''
      } ${isDone ? 'issue-card--done' : ''}`.trim()}
      draggable
      onDragStart={handleDragStart}
    >
      <div className="issue-card__top">
        <div className="issue-card__badges">
          <span className={`tag-pill tag-pill--${tagSlug}`}>{issue.tag || 'Code'}</span>
          <span className={`priority-pill priority-pill--${prioritySlug}`}>
            {issue.priority || 'Medium'}
          </span>
        </div>
        <button
          type="button"
          className={`blocked-toggle ${issue.blocked ? 'is-blocked' : ''}`}
          disabled={isDone}
          title={isDone ? 'Done tasks cannot be blocked' : 'Toggle blocked status'}
          onClick={() => onToggleBlocked(issue)}
          aria-pressed={Boolean(issue.blocked)}
        >
          {issue.blocked ? 'Blocked' : 'Block'}
        </button>
      </div>

      <h3 className="issue-card__title">
        <Link
          to={`/rooms/${issue.roomId}/issues/${issue.id}`}
          onClick={(e) => {
            if (onSelectIssue && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
              e.preventDefault();
              onSelectIssue(issue);
            }
          }}
        >
          {issue.title}
        </Link>
      </h3>

      {issue.blocked && issue.blockerNote && (
        <p className="issue-card__blocker-note">{issue.blockerNote}</p>
      )}

      {(checklist.length > 0 || (issue.commentCount ?? 0) > 0) && (
        <div className="issue-card__meta-counts">
          {checklist.length > 0 && (
            <span className="issue-card__count">
              Checklist {checklistDone}/{checklist.length}
            </span>
          )}
          {(issue.commentCount ?? 0) > 0 && (
            <span className="issue-card__count">
              {issue.commentCount} {issue.commentCount === 1 ? 'comment' : 'comments'}
            </span>
          )}
        </div>
      )}

      <div className="issue-card__footer">
        <div className="issue-card__assignee">
          {assignee ? (
            <DuckAvatar avatar={assignee.avatar} name={assignee.name} />
          ) : (
            <div className="issue-card__unassigned-row">
              <span className="issue-card__unassigned">Unassigned</span>
              {onClaim && (
                <button
                  type="button"
                  className="btn-claim"
                  onClick={() => onClaim(issue)}
                >
                  Claim
                </button>
              )}
            </div>
          )}
        </div>

        <div className="issue-card__moves">
          <button
            type="button"
            className="btn-move"
            disabled={!prevStatus}
            onClick={() => prevStatus && onMove(issue, prevStatus)}
            aria-label={`Move ${issue.title} to ${prevStatus || 'previous column'}`}
            title={prevStatus ? `Move to ${prevStatus}` : 'At first column'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="btn-move"
            disabled={!nextStatus}
            onClick={() => nextStatus && onMove(issue, nextStatus)}
            aria-label={`Move ${issue.title} to ${nextStatus || 'next column'}`}
            title={nextStatus ? `Move to ${nextStatus}` : 'At last column'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 18l6-6-6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
