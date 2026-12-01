import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExerciseCatalogPage } from './pages/ExerciseCatalogPage';
import { HistoryPage } from './pages/HistoryPage';
import { LoginPage } from './pages/LoginPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkoutDetailsPage } from './pages/WorkoutDetailsPage';
import { WorkoutEditorPage } from './pages/WorkoutEditorPage';
import { AppShell } from './app/AppShell';
import { AuthProvider, useAuth } from './app/auth';
import { getStoredTheme } from './shared/lib/theme';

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
      <div className="min-h-screen bg-background text-muted-foreground flex items-center justify-center text-sm">
        Загрузка RIDGE...
      </div>
    );
  }

  if (error && session === undefined) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-sm w-full">
          <CardHeader className="text-center">
            <CardTitle className="text-base">Не удалось связаться с сервером</CardTitle>
            <CardDescription>Проверьте подключение к сети или состояние API.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button onClick={reload} className="min-h-11">
              Повторить
            </Button>
          </CardContent>
        </Card>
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
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme={getStoredTheme()}
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AuthProvider>
              <AuthenticatedApp />
            </AuthProvider>
          </BrowserRouter>
          <Toaster />
        </QueryClientProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;
