import { BrowserRouter, Link, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import JoinRoomPage from './pages/JoinRoomPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RoomsPage from './pages/RoomsPage.jsx';
import BoardPage from './pages/BoardPage.jsx';
import IssueDetailPage from './pages/IssueDetailPage.jsx';

function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <>
      <Navbar user={user} onLogout={logout} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/join/:code" element={<JoinRoomPage />} />
        <Route
          path="/rooms"
          element={
            <ProtectedRoute>
              <RoomsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rooms/:id"
          element={
            <ProtectedRoute>
              <BoardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rooms/:id/issues/:issueId"
          element={
            <ProtectedRoute>
              <IssueDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/issues/:issueId"
          element={
            <ProtectedRoute>
              <IssueDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            user ? (
              <div className="workspace-layout">
                <div className="workspace-body">
                  <Sidebar />
                  <main className="workspace-main">
                    <div className="panel">
                      <h1>Page not found</h1>
                      <p className="muted-text">The page you requested does not exist.</p>
                      <Link to="/rooms" className="btn btn--primary" style={{ marginTop: 12 }}>
                        Back to My Rooms
                      </Link>
                    </div>
                  </main>
                </div>
              </div>
            ) : (
              <main className="app-shell">
                <h1>Page not found</h1>
                <p className="muted-text">The page you requested does not exist.</p>
                <Link to="/" className="btn btn--primary" style={{ marginTop: 12 }}>
                  Back to DuckBoard
                </Link>
              </main>
            )
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
