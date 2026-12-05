import { NavLink } from 'react-router-dom';

export default function Sidebar({ roomId = null, joinCode = '' }) {
  return (
    <aside className="sidebar" aria-label="Workspace navigation">
      <div className="sidebar__section">
        <p className="sidebar__heading">Workspace</p>
        <NavLink to="/rooms" end className="sidebar__link">Rooms</NavLink>
        <NavLink to="/profile" className="sidebar__link">Duck Profile</NavLink>
      </div>

      {roomId && (
        <div className="sidebar__section">
          <p className="sidebar__heading">Current Room</p>
          <NavLink to={`/rooms/${roomId}`} className="sidebar__link">Kanban Board</NavLink>
          {joinCode && (
            <p className="sidebar__code">
              Code: <code>{joinCode}</code>
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
