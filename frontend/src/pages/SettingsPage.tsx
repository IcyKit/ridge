import React, { useState } from 'react';
import { Download, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme as useNextTheme } from 'next-themes';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api, errorMessage, result } from '@/shared/api/client';
import { applyTheme, useTheme, type ThemePreference } from '@/shared/lib/theme';

const CSV_TABLES = [
  { id: 'workouts', label: 'Тренировки (CSV)' },
  { id: 'exercise_sets', label: 'Подходы упражнений (CSV)' },
  { id: 'climbing_attempts', label: 'Скалолазание (CSV)' },
  { id: 'recovery', label: 'Восстановление (CSV)' },
  { id: 'body_metrics', label: 'Замеры тела (CSV)' },
] as const;

export const SettingsPage: React.FC = () => {
  const { session, setSession, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { setTheme: setNextTheme } = useNextTheme();

  const [displayName, setDisplayName] = useState(session?.user.displayName ?? '');
  const [timezone, setTimezone] = useState(session?.user.timezone ?? 'Europe/Moscow');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated = result(
        await api.PATCH('/api/v1/auth/me', {
          body: { displayName: displayName.trim(), timezone: timezone.trim() },
        })
      );
      setSession(updated);
      setMessage('Профиль обновлён.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = (next: ThemePreference) => {
    setTheme(next);
    setNextTheme(next);
    applyTheme(next);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Настройки и экспорт</h1>
        <p className="text-sm text-muted-foreground">{session?.user.email}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Профиль</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {message && (
              <Alert>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="set-name">Имя</Label>
                <Input
                  id="set-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-tz">Часовой пояс (IANA)</Label>
                <Input
                  id="set-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="h-11"
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={saving} className="min-h-11">
              {saving ? 'Сохранение...' : 'Сохранить профиль'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Тема оформления</CardTitle>
        </CardHeader>
        <CardContent>
          <ToggleGroup
            type="single"
            value={theme}
            onValueChange={(v) => v && handleThemeChange(v as ThemePreference)}
            variant="outline"
            className="grid grid-cols-3 gap-2 w-full"
          >
            <ToggleGroupItem value="light" className="min-h-11 gap-1.5">
              <Sun className="size-4" />
              <span>Светлая</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="dark" className="min-h-11 gap-1.5">
              <Moon className="size-4" />
              <span>Тёмная</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="system" className="min-h-11 gap-1.5">
              <Monitor className="size-4" />
              <span>Системная</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Экспорт данных</CardTitle>
          <CardDescription>
            Полная выгрузка ваших тренировок, подходов, трасс и замеров с сохранением единиц измерения.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-10">
            <a href="/api/v1/export/json" download>
              <Download className="size-4 mr-1.5" />
              Полный архив (JSON)
            </a>
          </Button>
          {CSV_TABLES.map((t) => (
            <Button key={t.id} asChild variant="outline" className="min-h-10">
              <a href={`/api/v1/export/csv?table=${t.id}`} download>
                <Download className="size-3.5 mr-1.5" />
                {t.label}
              </a>
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardContent className="flex-row items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-medium text-sm">Сессия аккаунта</div>
            <div className="text-xs text-muted-foreground">Завершить сессию на этом устройстве</div>
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void logout().catch((e) => setError(errorMessage(e)))}
            className="min-h-10 shrink-0"
          >
            <LogOut className="size-4 mr-1.5" />
            Выйти
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
