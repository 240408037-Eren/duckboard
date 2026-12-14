import { useState } from 'react';
import QuickAddForm from './QuickAddForm.jsx';
import IssueCard from './IssueCard.jsx';
import { DoneDuckBadge } from './DuckAvatar.jsx';

export default function BoardColumn({
  status,
  issues,
  allIssues = [],
  tags = [],
  members = [],
  currentUserId = '',
  onQuickAdd,
  onMoveIssue,
  onPatchIssue,
  onSelectIssue,
  isMobileHidden = false,
}) {
  const [dragOver, setDragOver] = useState(false);
  const statusSlug = status.toLowerCase().replace(/\s+/g, '_');

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!dragOver) setDragOver(true);
  }

  function handleDragLeave() {
    setDragOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const issueId = e.dataTransfer.getData('text/plain');
    if (issueId) {
      onMoveIssue({ id: issueId }, status);
    }
  }

  return (
    <section
      className={`board-column ${dragOver ? 'board-column--drag-over' : ''} ${
        isMobileHidden ? 'is-mobile-hidden' : ''
      }`.trim()}
      aria-label={status}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="board-column__header">
        <h2 className="board-column__title" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <span className={`col-dot col-dot--${statusSlug}`} aria-hidden="true" />
          <span>{status}</span>
        </h2>
        {status === 'Done' ? (
          <DoneDuckBadge count={issues.length} />
        ) : (
          <span className="board-column__count">{issues.length}</span>
        )}
      </header>

      {status === 'To Do' && (
        <QuickAddForm tags={tags} members={members} onAdd={onQuickAdd} />
      )}

      <div className="board-column__list">
        {issues.length === 0 ? (
          <p className="board-column__empty">No issues here yet.</p>
        ) : (
          issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              allIssues={allIssues}
              members={members}
              currentUserId={currentUserId}
              onMove={onMoveIssue}
              onPatchIssue={onPatchIssue}
              onSelectIssue={onSelectIssue}
            />
          ))
        )}
      </div>
    </section>
  );
}
