import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import DuckAvatar from '../components/DuckAvatar.jsx';
import DuckLogo from '../components/DuckLogo.jsx';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <main className="app-shell">
      <div className="landing-hero">
        <div className="landing-brand-lockup">
          <DuckLogo size={64} variant="accent" />
          <div className="landing-ducks" aria-hidden="true">
            <DuckAvatar variant="shades" size={44} label="Cool Shades" />
            <DuckAvatar variant="bow" size={44} label="Pink Bow" />
            <DuckAvatar variant="coffee" size={44} label="Coffee Duck" />
          </div>
        </div>
        <span className="badge">DuckBoard Studio</span>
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

        <section className="landing-pillars" aria-label="Workspace pillars">
          <div className="landing-pillar-card">
            <span className="tag-pill tag-pill--art">Art &amp; Design</span>
            <h3>Shared Jam Context</h3>
            <p>Pin Figma boards, asset drives, and design docs right above the sprint columns.</p>
          </div>
          <div className="landing-pillar-card">
            <span className="tag-pill tag-pill--code">Code &amp; Sprints</span>
            <h3>Fast 4-Column Flow</h3>
            <p>Claim tasks in one click, drag across To Do to Done, and track sub-checklists.</p>
          </div>
          <div className="landing-pillar-card">
            <span className="tag-pill tag-pill--audio">Updates &amp; Blockers</span>
            <h3>Zero Silent Stalls</h3>
            <p>Flag blockers with notes, filter active issues, and keep teammates aligned.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
