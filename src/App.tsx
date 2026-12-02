import { useCallback, useEffect, useState } from 'react';
import { AppHeader, type AppRoute } from './components/AppHeader';
import { AuthProvider, useAuth } from './components/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastContext';
import { AdminReviewPage } from './pages/AdminReviewPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportDetailPage } from './pages/ReportDetailPage';
import { ReportEditorPage } from './pages/ReportEditorPage';

function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/auth') return { name: 'landing' };
  if (clean === '/dashboard') return { name: 'dashboard' };
  if (clean === '/reports/new') return { name: 'new' };
  if (clean === '/admin') return { name: 'admin' };
  if (clean === '/profile') return { name: 'profile' };

  const editMatch = /^\/reports\/([^/]+)\/edit$/.exec(clean);
  if (editMatch) return { name: 'edit', id: decodeURIComponent(editMatch[1]) };

  const viewMatch = /^\/reports\/([^/]+)$/.exec(clean);
  if (viewMatch) return { name: 'view', id: decodeURIComponent(viewMatch[1]) };

  return { name: 'dashboard' };
}

function AppShell() {
  const { ready, user } = useAuth();
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const current = window.location.pathname + window.location.search;
    if (current !== path) {
      window.history.pushState({}, '', path);
    }
    setPathname(window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const route = parseRoute(pathname);

  useEffect(() => {
    if (!ready) return;
    if (!user && route.name !== 'landing') {
      navigate('/');
    } else if (user && route.name === 'landing') {
      navigate('/dashboard');
    }
  }, [navigate, ready, route.name, user]);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#FAF8F4]">
        <div className="text-center">
          <p className="font-serif text-xl font-bold text-[#1E5643]">ወርሃዊ ሪፖርት</p>
          <p className="mt-1 text-xs text-[#5B6B65]">በመጫን ላይ · Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <AppHeader route={route} onNavigate={navigate} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {route.name === 'dashboard' ? <DashboardPage onNavigate={navigate} /> : null}
        {route.name === 'new' ? <ReportEditorPage reportId={null} onNavigate={navigate} /> : null}
        {route.name === 'edit' ? (
          <ReportEditorPage reportId={route.id} onNavigate={navigate} />
        ) : null}
        {route.name === 'view' ? (
          <ReportDetailPage reportId={route.id} onNavigate={navigate} />
        ) : null}
        {route.name === 'admin' ? <AdminReviewPage onNavigate={navigate} /> : null}
        {route.name === 'profile' ? <ProfilePage onNavigate={navigate} /> : null}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
