import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { AuthProvider, useAuth } from './app/auth';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExerciseCatalogPage } from './pages/ExerciseCatalogPage';
import { HistoryPage } from './pages/HistoryPage';
import { LoginPage } from './pages/LoginPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkoutDetailsPage } from './pages/WorkoutDetailsPage';
import { WorkoutEditorPage } from './pages/WorkoutEditorPage';
import { DesignReviewPage } from './prototypes/design-review/DesignReviewPage';
import { applyTheme, getStoredTheme } from './shared/lib/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const AuthenticatedApp: React.FC = () => {
  const { session, loading, error, reload } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2F1EC] dark:bg-[#141514] flex items-center justify-center text-xs text-[var(--muted-foreground)]">
        Загрузка RIDGE...
      </div>
    );
  }

  if (error && session === undefined) {
    return (
      <div className="min-h-screen bg-[#F2F1EC] dark:bg-[#141514] flex items-center justify-center p-4">
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-6 max-w-sm text-center space-y-3">
          <p className="text-xs font-semibold">Не удалось связаться с сервером</p>
          <button
            onClick={reload}
            className="h-10 px-5 rounded-full bg-[#F2643B] text-white text-xs font-semibold cursor-pointer"
          >
            Повторить
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/register" element={<LoginPage initialMode="register" />} />
        <Route path="*" element={<LoginPage initialMode="login" />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/workouts/new" element={<WorkoutEditorPage defaultType="strength" />} />
        <Route path="/climbing/new" element={<WorkoutEditorPage defaultType="climbing" />} />
        <Route path="/workouts/:id/edit" element={<WorkoutEditorPage />} />
        <Route path="/workouts/:id" element={<WorkoutDetailsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/exercises" element={<ExerciseCatalogPage />} />
        <Route path="/recovery" element={<RecoveryPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
  useEffect(() => {
    applyTheme(getStoredTheme());
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/design-review" element={<DesignReviewPage />} />
          <Route
            path="/*"
            element={
              <AuthProvider>
                <AuthenticatedApp />
              </AuthProvider>
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
