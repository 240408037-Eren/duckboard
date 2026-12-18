import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getIssueTags, getTagStyle } from '../utils/tagColors.js';
import DuckAvatar from './DuckAvatar.jsx';
import DropdownMenu from './DropdownMenu.jsx';

const STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
const SHORT_STATUS = {
  'To Do': 'To Do',
  'In Progress': 'Doing',
  Review: 'Review',
  Done: 'Done',
};
const STATUS_DOTS = {
  'To Do': '#9aa7bd',
  'In Progress': '#38bdf8',
  Review: '#f59e0b',
  Done: '#10b981',
};
const PRIORITIES = [
  { value: 'Low', label: 'Low', dot: '#64748b' },
  { value: 'Medium', label: 'Medium', dot: '#38bdf8' },
  { value: 'High', label: 'High', dot: '#f59e0b' },
  { value: 'Critical', label: 'Critical', dot: '#ef4444' },
];

export default function IssueCard({
  issue,
  allIssues = [],
  members = [],
  currentUserId = '',
  onMove,
  onPatchIssue,
  onSelectIssue,
}) {
  const [assignOpen, setAssignOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [selectedBlockedBy, setSelectedBlockedBy] = useState(
    issue.blockedBy?.id || issue.blockedBy || ''
  );
  const [blockNoteInput, setBlockNoteInput] = useState(issue.blockerNote || '');
  const [blockSearch, setBlockSearch] = useState('');

  const cardRef = useRef(null);

  useEffect(() => {
    setSelectedBlockedBy(issue.blockedBy?.id || issue.blockedBy || '');
    setBlockNoteInput(issue.blockerNote || '');
  }, [issue.blockedBy, issue.blockerNote]);

  useEffect(() => {
    if (!assignOpen && !blockOpen && !priorityOpen) return;
    function handleOutside(e) {
      if (cardRef.current && !cardRef.current.contains(e.target)) {
        setAssignOpen(false);
        setBlockOpen(false);
        setPriorityOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [assignOpen, blockOpen, priorityOpen]);

  const currentIndex = STATUSES.indexOf(issue.status);
  const prevStatus = currentIndex > 0 ? STATUSES[currentIndex - 1] : null;
  const nextStatus =
    currentIndex >= 0 && currentIndex < STATUSES.length - 1
      ? STATUSES[currentIndex + 1]
      : null;

  const issueTags = getIssueTags(issue);
  const prioritySlug = (issue.priority || 'Medium').toLowerCase();
  const assignees = Array.isArray(issue.assignees)
    ? issue.assignees.filter((a) => a && typeof a === 'object')
    : [];
  const assigneeIds = assignees.map((a) => String(a.id));
  const checklist = Array.isArray(issue.checklist) ? issue.checklist : [];
  const checklistDone = checklist.filter((item) => item.done).length;
  const isDone = issue.status === 'Done';
  const prereqObj = issue.blockedBy && typeof issue.blockedBy === 'object' ? issue.blockedBy : null;
  const prereqChoices = allIssues.filter((item) => item.id !== issue.id && item.status !== 'Done');

  function handleToggleAssignee(memberId) {
    const idStr = String(memberId);
    const nextIds = assigneeIds.includes(idStr)
      ? assigneeIds.filter((id) => id !== idStr)
      : [...assigneeIds, idStr];
    onPatchIssue?.(issue, { assignees: nextIds });
  }

  function handleConfirmBlock(e) {
    e.preventDefault();
    onPatchIssue?.(issue, {
      blocked: true,
      blockedBy: selectedBlockedBy || null,
      blockerNote: blockNoteInput.trim(),
    });
    setBlockOpen(false);
  }

  function handleUnblock() {
    onPatchIssue?.(issue, { blocked: false, blockedBy: null, blockerNote: '' });
    setBlockOpen(false);
  }

  return (
    <article
      ref={cardRef}
      className={`issue-card issue-card--priority-${prioritySlug} ${
        issue.blocked ? 'issue-card--blocked' : ''
      } ${isDone ? 'issue-card--done' : ''} ${
        assignOpen || blockOpen || priorityOpen ? 'issue-card--popover-open' : ''
      }`.trim()}
    >
      <div className="issue-card__top">
        <div className="issue-card__badges">
          {issueTags.map((t) => {
            const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            return (
              <span key={t} className={`tag-pill tag-pill--${slug}`} style={getTagStyle(t)}>
                {t}
              </span>
            );
          })}
          <button
            type="button"
            className={`priority-pill priority-pill--${prioritySlug} priority-pill--btn`}
            onClick={() => {
              setAssignOpen(false);
              setBlockOpen(false);
              setPriorityOpen((prev) => !prev);
            }}
            title="Select priority"
            aria-expanded={priorityOpen}
          >
            {issue.priority || 'Medium'}
          </button>
        </div>

        <button
          type="button"
          className={`blocked-toggle ${issue.blocked ? 'is-blocked' : ''}`}
          disabled={isDone}
          title={isDone ? 'Done tasks cannot be blocked' : 'Set blocker or prerequisite task'}
          onClick={() => {
            setAssignOpen(false);
            setPriorityOpen(false);
            setBlockOpen((prev) => !prev);
          }}
          aria-expanded={blockOpen}
        >
          {issue.blocked ? 'Blocked' : 'Block'}
        </button>
      </div>

      {priorityOpen && (
        <div className="card-popover card-popover--priority" role="listbox" aria-label="Select priority">
          <div className="card-popover__title">Priority</div>
          {PRIORITIES.map((p) => {
            const active = (issue.priority || 'Medium') === p.value;
            return (
              <button
                key={p.value}
                type="button"
                role="option"
                aria-selected={active}
                className={`card-popover__item ${active ? 'is-selected' : ''}`}
                onClick={() => {
                  onPatchIssue?.(issue, { priority: p.value });
                  setPriorityOpen(false);
                }}
              >
                <span className="dd-dot" style={{ background: p.dot }} />
                <span>{p.label}</span>
                {active && <span className="card-popover__check">✓</span>}
              </button>
            );
          })}
        </div>
      )}

      {blockOpen && !isDone && (
        <form className="card-popover card-popover--block" onSubmit={handleConfirmBlock}>
          <div className="card-popover__title">
            {issue.blocked ? 'Edit Blocker' : 'What does this wait on?'}
          </div>
          {prereqChoices.length > 0 && (() => {
            const qLower = blockSearch.trim().toLowerCase();
            const filteredPrereqs = prereqChoices.filter(
              (p) =>
                !qLower ||
                String(p.id) === String(selectedBlockedBy) ||
                p.title.toLowerCase().includes(qLower)
            );
            return (
              <div className="field">
                <span className="field__label">Opens after task</span>
                <input
                  type="search"
                  className="input"
                  placeholder="Search tasks..."
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  aria-label="Search blocking tasks"
                />
                <DropdownMenu
                  value={selectedBlockedBy}
                  onChange={setSelectedBlockedBy}
                  options={[
                    { value: '', label: 'None (manual note)' },
                    ...filteredPrereqs.map((p) => ({
                      value: p.id,
                      label: p.title,
                      dot: STATUS_DOTS[p.status],
                    })),
                  ]}
                />
              </div>
            );
          })()}
          <input
            type="text"
            className="input"
            placeholder="Optional blocker note..."
            value={blockNoteInput}
            maxLength={140}
            onChange={(e) => setBlockNoteInput(e.target.value)}
          />
          <div className="card-popover__actions">
            <button type="submit" className="btn btn--primary">
              Save Block
            </button>
            {issue.blocked && (
              <button type="button" className="btn" onClick={handleUnblock}>
                Unblock
              </button>
            )}
          </div>
        </form>
      )}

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

      {issue.blocked && (prereqObj || issue.blockerNote) && (
        <div className="issue-card__blocker-box">
          {prereqObj && (
            <button
              type="button"
              className="issue-card__prereq-link"
              onClick={() => onSelectIssue?.({ id: prereqObj.id })}
              title="Open prerequisite task"
            >
              After: {prereqObj.title}
            </button>
          )}
          {issue.blockerNote && <p className="issue-card__blocker-note">{issue.blockerNote}</p>}
        </div>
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
        <div className="issue-card__footer-row">
          <div className="issue-card__assignee">
            <button
              type="button"
              className="assign-trigger"
              onClick={() => {
                setBlockOpen(false);
                setPriorityOpen(false);
                setAssignOpen((prev) => !prev);
              }}
              title="Assign or unassign teammates"
              aria-expanded={assignOpen}
            >
              {assignees.length > 0 ? (
                <span className="avatar-stack">
                  {assignees.slice(0, 3).map((a) => (
                    <span key={a.id} className="avatar-stack__item">
                      <DuckAvatar variant={a.avatar} size={22} label={a.name} />
                    </span>
                  ))}
                  {assignees.length > 3 && (
                    <span className="avatar-stack__more">+{assignees.length - 3}</span>
                  )}
                </span>
              ) : (
                <span className="assign-trigger__empty">+ Assign</span>
              )}
            </button>

            {assignOpen && (
              <div className="card-popover card-popover--left" role="dialog" aria-label="Assign teammates">
                <div className="card-popover__head">
                  <span className="card-popover__title">Assignees</span>
                  {assigneeIds.length > 0 && (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => onPatchIssue?.(issue, { assignees: [] })}
                    >
                      Clear
                    </button>
                  )}
                </div>
                {members.map((m) => {
                  const isMe = currentUserId && String(m.id) === String(currentUserId);
                  const checked = assigneeIds.includes(String(m.id));
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`card-popover__item ${checked ? 'is-selected' : ''}`}
                      onClick={() => handleToggleAssignee(m.id)}
                    >
                      <DuckAvatar variant={m.avatar} size={18} label={m.name} />
                      <span>{isMe ? `${m.name} (You)` : m.name}</span>
                      {checked && <span className="card-popover__check">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="issue-card__moves">
            {prevStatus && (
              <button
                type="button"
                className="btn-move"
                onClick={() => onMove(issue, prevStatus)}
                title={`Back to ${prevStatus}`}
                aria-label={`Move ${issue.title} back to ${prevStatus}`}
              >
                ←
              </button>
            )}
            {nextStatus && (
              <button
                type="button"
                className="btn-move btn-move--next"
                onClick={() => onMove(issue, nextStatus)}
                title={`Move to ${nextStatus}`}
                aria-label={`Move ${issue.title} to ${nextStatus}`}
              >
                <span className="dd-dot" style={{ background: STATUS_DOTS[nextStatus] }} />
                <span>{SHORT_STATUS[nextStatus]} →</span>
              </button>
            )}
          </div>
        </div>

        <div className="stage-dots" role="group" aria-label="Jump to stage">
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`stage-dot ${issue.status === st ? 'is-current' : ''}`}
              style={{ '--dot-color': STATUS_DOTS[st] }}
              title={`Move to ${st}`}
              aria-label={`Move to ${st}`}
              onClick={() => issue.status !== st && onMove(issue, st)}
            />
          ))}
        </div>
      </div>
    </article>
  );
}
