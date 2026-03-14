import { useState } from 'react';
import ChatScreen from './components/ChatScreen';
import AdminScreen from './components/AdminScreen';
import { AuthProvider, useAuth } from './AuthContext';

type Tab = 'chat' | 'admin';

function AppContent() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const { user, login, logout, isAdmin, loading } = useAuth();

  // No longer block the entire app with a loading screen.
  // This allows the App shell (and thus guest mode) to render immediately
  // while the authentication state is being determined.
  /*
  if (loading) {
    return <div className="loading-screen">Authenticating...</div>;
  }
  */

  return (
    <div className="app-shell">
      {/* ── Top Nav ── */}
      <header className="top-nav">
        <div className="nav-brand">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="brand-icon">
            <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" fill="currentColor" opacity="0.15"/>
            <circle cx="12" cy="12" r="9" strokeOpacity="0.5" />
            <path d="M12 7V17M7 12H17" strokeOpacity="0.8" />
          </svg>
          <span>Reflection Guide</span>
        </div>

        <nav className="nav-tabs">
          <button
            id="tab-chat"
            className={`nav-tab ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            Chat
          </button>
          {isAdmin && (
            <button
              id="tab-admin"
              className={`nav-tab ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')}
            >
              Admin
            </button>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <div className="user-profile">
              <span className="user-email-tag">{user.displayName || user.email}</span>
              <button className="btn-logout" onClick={logout}>
                Sign Out
              </button>
            </div>
          ) : (
            <button className="login-btn" onClick={login}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                <polyline points="10 17 15 12 10 7"/>
                <line x1="15" y1="12" x2="3" y2="12"/>
              </svg>
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* ── Screen ── */}
      <div className="screen-container">
        {activeTab === 'chat' ? <ChatScreen /> : <AdminScreen />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
