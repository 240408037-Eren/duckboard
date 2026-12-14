import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';
import IssueEditor from '../components/IssueEditor.jsx';

export default function IssueDetailPage() {
  const { id: roomId, issueId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [roomMeta, setRoomMeta] = useState(null);

  const activeRoomId = roomId || roomMeta?.id || '';

  return (
    <div className="page-layout">
      <div className="workspace-body">
        <Sidebar roomId={activeRoomId} joinCode={roomMeta?.joinCode || ''} />
        <main className="issue-detail">
          <div className="issue-detail__topbar">
            <Link to={activeRoomId ? `/rooms/${activeRoomId}` : '/rooms'} className="nav-link back-link">
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M15 18l-6-6 6-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Back to {roomMeta?.title || 'Room Board'}</span>
            </Link>
          </div>

          <section className="panel issue-detail__panel">
            <h1 className="sr-only">Issue Details</h1>
            <IssueEditor
              issueId={issueId}
              currentUser={user}
              onLoaded={(data) => {
                if (data?.room) setRoomMeta(data.room);
              }}
              onIssueDeleted={() => {
                navigate(activeRoomId ? `/rooms/${activeRoomId}` : '/rooms', { replace: true });
              }}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
