import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import IssueEditor from './IssueEditor.jsx';

export default function IssueDrawer({
  issueId,
  roomId,
  roomIssues = [],
  currentUser,
  onClose,
  onIssueUpdated,
  onIssueDeleted,
}) {
  const [headerTitle, setHeaderTitle] = useState('Issue Details');

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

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
          <strong className="issue-drawer__title">{headerTitle}</strong>
          <div className="issue-drawer__header-actions">
            <Link
              to={`/rooms/${roomId}/issues/${issueId}`}
              className="btn btn--ghost"
              style={{ fontSize: '0.8rem', padding: '5px 9px' }}
            >
              Full page
            </Link>
            <button type="button" className="btn" onClick={onClose} aria-label="Close drawer">
              Close
            </button>
          </div>
        </header>

        <div className="issue-drawer__body">
          <IssueEditor
            issueId={issueId}
            roomIssues={roomIssues}
            currentUser={currentUser}
            onLoaded={(data) => {
              if (data?.issue?.title) setHeaderTitle(data.issue.title);
            }}
            onIssueUpdated={(updated, unblockedCount) => {
              if (updated?.title) setHeaderTitle(updated.title);
              onIssueUpdated?.(updated, unblockedCount);
            }}
            onIssueDeleted={(deletedId) => {
              onIssueDeleted?.(deletedId);
              onClose?.();
            }}
          />
        </div>
      </aside>
    </div>
  );
}
