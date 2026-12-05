import { Link } from 'react-router-dom';
import DuckAvatar from './DuckAvatar.jsx';

export default function Navbar({ user = null, onLogout }) {
  return (
    <header className="navbar">
      <Link to="/" className="navbar__brand">
        <span className="badge">DuckBoard</span>
        <span className="navbar__subtitle">Sprint &amp; Jam Room Workspace</span>
      </Link>

      <nav className="navbar__actions" aria-label="Primary">
        {user ? (
          <>
            <Link to="/rooms" className="nav-link">Rooms</Link>
            <Link to="/profile" className="nav-link navbar__user-link">
              <DuckAvatar avatar={user.avatar} size={24} label={user.name} />
              <span>{user.name}</span>
            </Link>
            {onLogout && (
              <button type="button" className="btn btn--ghost" onClick={onLogout}>
                Log out
              </button>
            )}
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Log in</Link>
            <Link to="/register" className="btn btn--primary">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
