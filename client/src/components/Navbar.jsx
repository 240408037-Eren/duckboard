import { Link, NavLink } from 'react-router-dom';
import DuckAvatar from './DuckAvatar.jsx';
import DuckLogo from './DuckLogo.jsx';

export default function Navbar({ user = null, onLogout }) {
  return (
    <header className="navbar">
      <Link to="/" className="navbar__brand">
        <DuckLogo size={28} variant="accent" />
        <span className="navbar__wordmark">DuckBoard</span>
        <span className="navbar__subtitle">Jam Workspace</span>
      </Link>

      <nav className="navbar__actions" aria-label="Primary">
        {user ? (
          <>
            <NavLink to="/rooms" className="nav-link">Rooms</NavLink>
            <NavLink to="/profile" className="nav-link navbar__user-link">
              <DuckAvatar avatar={user.avatar} size={24} label={user.name} />
              <span>{user.name}</span>
            </NavLink>
            {onLogout && (
              <button type="button" className="btn btn--ghost" onClick={onLogout}>
                Log out
              </button>
            )}
          </>
        ) : (
          <>
            <NavLink to="/login" className="nav-link">Log in</NavLink>
            <Link to="/register" className="btn btn--primary">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
