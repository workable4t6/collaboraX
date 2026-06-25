import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Tasks } from './pages/Tasks';
import { Team } from './pages/Team';
import { Calendar } from './pages/Calendar';
import { Settings } from './pages/Settings';
import { Analytics } from './pages/Analytics';
import { Chat } from './pages/Chat';
import { PrivacyPolicy, TermsOfService, AboutPage } from './pages/StaticPages';
import { TrialPage } from './pages/TrialPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ToastProvider } from './context/ToastContext';
import type { User } from './types';

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.user) setUser(d.user); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleAuthSuccess = (userData: User) => { setUser(userData); navigate('/dashboard'); };
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null); navigate('/');
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
        <p className="text-sm font-medium text-secondary-400">Loading CollaboraX...</p>
      </div>
    </div>
  );

  const auth = (el: React.ReactElement) => user ? el : <Navigate to="/login" />;

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage user={user} />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<TermsOfService />} />
      <Route path="/trial" element={<TrialPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <AuthPage initialType="login" onSuccess={handleAuthSuccess} />} />
      <Route path="/signup" element={user ? <Navigate to="/dashboard" /> : <AuthPage initialType="signup" onSuccess={handleAuthSuccess} />} />
      {/* Protected */}
      <Route path="/dashboard" element={auth(<Dashboard user={user} onLogout={handleLogout} />)} />
      <Route path="/tasks" element={auth(<Tasks user={user} onLogout={handleLogout} />)} />
      <Route path="/team" element={auth(<Team user={user} onLogout={handleLogout} />)} />
      <Route path="/chat" element={auth(<Chat user={user} onLogout={handleLogout} />)} />
      <Route path="/calendar" element={auth(<Calendar user={user} onLogout={handleLogout} />)} />
      <Route path="/analytics" element={auth(<Analytics user={user} onLogout={handleLogout} />)} />
      <Route path="/settings" element={auth(<Settings user={user} onLogout={handleLogout} onUserUpdate={setUser} />)} />
      {/* 404 fallback */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </BrowserRouter>
  );
}
