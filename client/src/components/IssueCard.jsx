import { Link } from 'react-router-dom';
import DuckAvatar from './DuckAvatar.jsx';

const STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];

export default function IssueCard({ issue, onMove, onToggleBlocked }) {
  const currentIndex = STATUSES.indexOf(issue.status);
  const prevStatus = currentIndex > 0 ? STATUSES[currentIndex - 1] : null;
  const nextStatus =
    currentIndex >= 0 && currentIndex < STATUSES.length - 1
      ? STATUSES[currentIndex + 1]
      : null;

  const tagSlug = (issue.tag || 'Code').toLowerCase();
  const assignee =
    issue.assigneeId && typeof issue.assigneeId === 'object' ? issue.assigneeId : null;

  return (
    <article className={`issue-card ${issue.blocked ? 'issue-card--blocked' : ''}`}>
      <div className="issue-card__top">
        <span className={`tag-pill tag-pill--${tagSlug}`}>{issue.tag || 'Code'}</span>
        <button
          type="button"
          className={`blocked-toggle ${issue.blocked ? 'is-blocked' : ''}`}
          onClick={() => onToggleBlocked(issue)}
          aria-pressed={Boolean(issue.blocked)}
        >
          {issue.blocked ? 'Blocked' : 'Block'}
        </button>
      </div>

      <h3 className="issue-card__title">
        <Link to={`/rooms/${issue.roomId}/issues/${issue.id}`}>{issue.title}</Link>
      </h3>

      <div className="issue-card__footer">
        <div className="issue-card__assignee">
          {assignee ? (
            <DuckAvatar avatar={assignee.avatar} name={assignee.name} />
          ) : (
            <span className="issue-card__unassigned">Unassigned</span>
          )}
        </div>

        <div className="issue-card__moves">
          <button
            type="button"
            className="btn-move"
            disabled={!prevStatus}
            onClick={() => prevStatus && onMove(issue, prevStatus)}
            aria-label={prevStatus ? `Move to ${prevStatus}` : 'At first column'}
            title={prevStatus ? `Move to ${prevStatus}` : undefined}
          >
            &lt;-
          </button>
          <button
            type="button"
            className="btn-move"
            disabled={!nextStatus}
            onClick={() => nextStatus && onMove(issue, nextStatus)}
            aria-label={nextStatus ? `Move to ${nextStatus}` : 'At last column'}
            title={nextStatus ? `Move to ${nextStatus}` : undefined}
          >
            -&gt;
          </button>
        </div>
      </div>
    </article>
  );
}
