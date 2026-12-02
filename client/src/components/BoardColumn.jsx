import QuickAddForm from './QuickAddForm.jsx';
import IssueCard from './IssueCard.jsx';

function DoneDuckBadge({ count }) {
  return (
    <span className="done-duck-badge" title={`${count} done`}>
      🦆 {count}
    </span>
  );
}

export default function BoardColumn({
  status,
  issues,
  onQuickAdd,
  onMoveIssue,
  onToggleBlocked,
}) {
  return (
    <section className="board-column" aria-label={status}>
      <header className="board-column__header">
        <h2 className="board-column__title">{status}</h2>
        {status === 'Done' ? (
          <DoneDuckBadge count={issues.length} />
        ) : (
          <span className="board-column__count">{issues.length}</span>
        )}
      </header>

      {status === 'To Do' && <QuickAddForm onAdd={onQuickAdd} />}

      <div className="board-column__list">
        {issues.length === 0 ? (
          <p className="board-column__empty">No issues here yet.</p>
        ) : (
          issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onMove={onMoveIssue}
              onToggleBlocked={onToggleBlocked}
            />
          ))
        )}
      </div>
    </section>
  );
}
