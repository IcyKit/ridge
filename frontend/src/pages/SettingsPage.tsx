import React, { useState } from 'react';
import { Download, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { api, errorMessage, result } from '@/shared/api/client';
import { useTheme, type ThemePreference } from '@/shared/lib/theme';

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

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h1 className="font-topo-display text-2xl font-extrabold">Настройки и экспорт</h1>
        <p className="text-xs text-[var(--muted-foreground)]">{session?.user.email}</p>
      </div>

      {/* Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4"
      >
        <h2 className="font-bold text-base">Профиль</h2>
        {message && <div className="text-xs text-[#647D6D] font-semibold">{message}</div>}
        {error && <div className="text-xs text-[var(--destructive)]">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="set-name" className="text-xs font-semibold block mb-1">
              Имя
            </label>
            <Input
              id="set-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="rounded-full"
            />
          </div>
          <div>
            <label htmlFor="set-tz" className="text-xs font-semibold block mb-1">
              Часовой пояс (IANA)
            </label>
            <Input
              id="set-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="rounded-full font-mono-tech text-xs"
            />
          </div>
        </div>
        <Button type="submit" disabled={saving} className="rounded-full">
          {saving ? 'Сохранение...' : 'Сохранить профиль'}
        </Button>
      </form>

      {/* Theme */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
        <h2 className="font-bold text-base">Тема оформления</h2>
        <div className="grid grid-cols-3 gap-2">
          {([
            { id: 'light', label: 'Светлая', icon: Sun },
            { id: 'dark', label: 'Тёмная', icon: Moon },
            { id: 'system', label: 'Системная', icon: Sun },
          ] as { id: ThemePreference; label: string; icon: typeof Sun }[]).map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={cn(
                  'h-11 rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer',
                  theme === opt.id
                    ? 'bg-[#647D6D] text-white border-[#647D6D]'
                    : 'border-[var(--border)]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Export */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
        <h2 className="font-bold text-base">Экспорт данных</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Полная выгрузка ваших тренировок, подходов, трасс и замеров с сохранением единиц измерения.
        </p>
        <div className="flex flex-wrap gap-2">
          <a href="/api/v1/export/json" download>
            <Button type="button" variant="forest" className="rounded-full">
              <Download className="h-4 w-4" />
              <span>Полный архив (JSON)</span>
            </Button>
          </a>
          {CSV_TABLES.map((t) => (
            <a key={t.id} href={`/api/v1/export/csv?table=${t.id}`} download>
              <Button type="button" variant="outline" className="rounded-full">
                <Download className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </Button>
            </a>
          ))}
        </div>
      </div>

      {/* Logout */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 flex items-center justify-between">
        <div>
          <div className="font-bold text-xs">Сессия аккаунта</div>
          <div className="text-xs text-[var(--muted-foreground)]">Завершить сессию на этом устройстве</div>
        </div>
        <Button
          type="button"
          variant="destructive"
          onClick={() => void logout().catch((e) => setError(errorMessage(e)))}
          className="rounded-full"
        >
          <LogOut className="h-4 w-4" />
          <span>Выйти</span>
        </Button>
      </div>
    </div>
  );
};
