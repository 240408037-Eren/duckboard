import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import DuckAvatar from '../components/DuckAvatar.jsx';
import DuckLogo from '../components/DuckLogo.jsx';

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');

  function handleCodeSubmit(e) {
    e.preventDefault();
    let clean = joinCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!clean) return;
    if (/^\d{4}$/.test(clean)) clean = `DUCK-${clean}`;
    else if (/^DUCK\d{4}$/.test(clean)) clean = `DUCK-${clean.slice(4)}`;
    navigate(`/join/${encodeURIComponent(clean)}`);
  }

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

        <form className="landing-join-bar" onSubmit={handleCodeSubmit}>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="Have a code? e.g. DUCK-0000"
            aria-label="Room join code"
          />
          <button type="submit" className="btn">Join Room</button>
        </form>

        <section className="landing-pillars" aria-label="Workspace pillars">
          <div className="landing-pillar-card">
            <span className="tag-pill tag-pill--art">Art &amp; Design</span>
            <h3>Shared Jam Context</h3>
            <p>Pin Figma boards, asset drives, and design docs right above the sprint columns.</p>
          </div>
          <div className="landing-pillar-card">
            <span className="tag-pill tag-pill--code">Code &amp; Sprints</span>
            <h3>Fast 4-Column Flow</h3>
            <p>Assign teammates in one click, move across To Do to Done, and track checklists.</p>
          </div>
          <div className="landing-pillar-card">
            <span className="tag-pill tag-pill--audio">Updates &amp; Blockers</span>
            <h3>Zero Silent Stalls</h3>
            <p>Link blockers to prerequisite tasks, auto-unblock on Done, and keep teams aligned.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
