import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import JoinRoomPage from './pages/JoinRoomPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function RoutePlaceholder({ title }) {
  return (
    <main className="app-shell">
      <h1>{title}</h1>
      <p>This workspace route will be wired by its package branch.</p>
    </main>
  );
}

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
              <RoutePlaceholder title="Jam Rooms" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rooms/:id"
          element={
            <ProtectedRoute>
              <RoutePlaceholder title="Room Kanban Board" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rooms/:id/issues/:issueId"
          element={
            <ProtectedRoute>
              <RoutePlaceholder title="Issue Detail" />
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
