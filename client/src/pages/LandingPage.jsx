import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import DuckAvatar from '../components/DuckAvatar.jsx';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <main className="app-shell">
      <div className="landing-hero">
        <div className="landing-ducks" aria-hidden="true">
          <DuckAvatar variant="shades" size={48} label="Duck with shades" />
          <DuckAvatar variant="cap" size={48} label="Duck with cap" />
          <DuckAvatar variant="coffee" size={48} label="Duck with coffee" />
        </div>
        <span className="badge">DuckBoard</span>
        <h1>Sprint &amp; Jam Room Workspace for Small Indie Teams</h1>
        <p className="landing-copy">
          Create a Jam Room, share a join code in seconds, pin your GitHub and Figma links,
          flag active blockers, and move tasks across a fast 4-column board.
        </p>
        <div className="landing-cta">
          {user ? (
            <Link to="/rooms" className="btn btn--primary">Open My Rooms</Link>
          ) : (
            <>
              <Link to="/register" className="btn btn--primary">Get Started</Link>
              <Link to="/login" className="btn">Log in</Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
