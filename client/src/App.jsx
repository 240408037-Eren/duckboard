import { BrowserRouter, Routes, Route } from 'react-router-dom';
import IssueDetailPage from './pages/IssueDetailPage.jsx';

function HomePlaceholder() {
  return (
    <main className="app-shell">
      <span className="badge">DuckBoard</span>
      <h1>Sprint &amp; Jam Room Workspace</h1>
      <p>Phase 1 project scaffold is ready.</p>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePlaceholder />} />
        <Route path="/rooms/:id/issues/:issueId" element={<IssueDetailPage />} />
      </Routes>
    </BrowserRouter>
  );
}
