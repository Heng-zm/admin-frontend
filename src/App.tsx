import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLayout } from './components/layout/AppLayout';
import { getMe } from './lib/api';
import { authSucceeded, extractAuthUser } from './lib/authUser';
import { useAuthStore } from './hooks/useAuth';
import { toast } from './components/ui/Toast';
import { BackendUnavailableScreen } from './components/dashboard/BackendUnavailableScreen';
import LoginPage from './routes/LoginPage';
import DashboardPage from './routes/DashboardPage';
import LiveMonitorPage from './routes/LiveMonitorPage';
import PerformancePage from './routes/PerformancePage';
import ErrorsPage from './routes/ErrorsPage';
import BroadcastJobsPage from './routes/BroadcastJobsPage';
import ReportsPage from './routes/ReportsPage';
import SettingsPage from './routes/SettingsPage';
import ApiExplorerPage from './routes/ApiExplorerPage';
import DiagnosticsPage from './routes/DiagnosticsPage';
import NotFoundPage from './routes/NotFoundPage';

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const { setUser, clear, setHydrated } = useAuthStore();
  const authQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getMe,
    retry: false,
  });

  useEffect(() => {
    if (authQuery.data) {
      const user = extractAuthUser(authQuery.data);
      if (authSucceeded(authQuery.data) && user) setUser(user);
      else clear();
    }
  }, [authQuery.data, clear, setUser]);

  useEffect(() => {
    if (authQuery.isError) {
      clear();
      setHydrated(true);
    }
  }, [authQuery.isError, clear, setHydrated]);

  return <>{children}</>;
}

function ProtectedRoute() {
  const { isAuthenticated, hydrated } = useAuthStore();
  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Checking admin session...
      </div>
    );
  }
  return isAuthenticated ? <AppLayout /> : <Navigate to="/login" replace />;
}

function AuthEvents({ onBackendUnavailable }: { onBackendUnavailable: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clear = useAuthStore((state) => state.clear);

  useEffect(() => {
    const onUnauthorized = () => {
      clear();
      queryClient.clear();
      toast.warning('Session expired', 'Please login again.');
      navigate('/login', { replace: true });
    };
    const onUnavailable = () => onBackendUnavailable();
    window.addEventListener('api:unauthorized', onUnauthorized);
    window.addEventListener('api:backend-unavailable', onUnavailable);
    return () => {
      window.removeEventListener('api:unauthorized', onUnauthorized);
      window.removeEventListener('api:backend-unavailable', onUnavailable);
    };
  }, [clear, navigate, onBackendUnavailable, queryClient]);

  return null;
}

export default function App() {
  const [backendUnavailable, setBackendUnavailable] = useState(false);

  if (backendUnavailable) {
    return <BackendUnavailableScreen onRecovered={() => setBackendUnavailable(false)} />;
  }

  return (
    <AuthBootstrap>
      <AuthEvents onBackendUnavailable={() => setBackendUnavailable(true)} />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route index element={<DashboardPage />} />
          <Route path="live" element={<LiveMonitorPage />} />
          <Route path="performance" element={<PerformancePage />} />
          <Route path="errors" element={<ErrorsPage />} />
          <Route path="broadcast" element={<BroadcastJobsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="api-explorer" element={<ApiExplorerPage />} />
          <Route path="diagnostics" element={<DiagnosticsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthBootstrap>
  );
}
