import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Dumbbell,
  Footprints,
  HeartPulse,
  Mountain,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FINGER_CONDITION_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
import {
  syncWorkoutToServer,
  useInvalidateWorkouts,
  useLocalDrafts,
} from '@/features/workouts/useWorkouts';
import { cn } from '@/lib/utils';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';
import { addDays, displayDay, durationLabel, localDay, startOfWeek } from '@/shared/lib/dates';

const DAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function barColorClass(type: Schema['Workout']['type']): string {
  if (type === 'climbing') return 'bg-[#F2643B]';
  if (type === 'strength') return 'bg-[var(--foreground)]';
  return 'bg-[#647D6D]';
}

export const DashboardPage: React.FC = () => {
  const { session } = useAuth();
  const navigate = useNavigate();
  const invalidate = useInvalidateWorkouts();
  const timezone = session?.user.timezone ?? 'Europe/Moscow';
  const today = localDay(timezone);
  const weekStart = startOfWeek(today);
  const weekEnd = addDays(weekStart, 6);

  const localDraftsQuery = useLocalDrafts();
  const dirtyDrafts = (localDraftsQuery.data ?? []).filter((d) => d.dirty);

  const weekWorkoutsQuery = useQuery({
    queryKey: ['workouts', 'week', weekStart, weekEnd],
    queryFn: async () =>
      result(
        await api.GET('/api/v1/workouts', {
          params: { query: { from: weekStart, to: weekEnd, limit: 50, sort: 'desc' } },
        })
      ),
  });

  const recentWorkoutsQuery = useQuery({
    queryKey: ['workouts', 'recent'],
    queryFn: async () =>
      result(
        await api.GET('/api/v1/workouts', {
          params: { query: { limit: 6, sort: 'desc' } },
        })
      ),
  });

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: async () => result(await api.GET('/api/v1/analytics/overview')),
  });

  const recoveryTodayQuery = useQuery({
    queryKey: ['recovery', today],
    queryFn: async () => {
      const res = await api.GET('/api/v1/recovery/{date}', { params: { path: { date: today } } });
      if (res.response.status === 404) return null;
      return result(res);
    },
  });

  const [syncing, setSyncing] = React.useState(false);
  const [syncError, setSyncError] = React.useState<string | null>(null);

  const handleSyncAll = async () => {
    if (!session?.user.id || dirtyDrafts.length === 0) return;
    setSyncing(true);
    setSyncError(null);
    try {
      for (const d of dirtyDrafts) {
        await syncWorkoutToServer(session.user.id, d.input, d.revision, d.pendingCreate);
      }
      invalidate();
    } catch (err) {
      setSyncError(errorMessage(err));
    } finally {
      setSyncing(false);
    }
  };

  const recent = recentWorkoutsQuery.data?.items ?? [];
  const activeRemoteDraft = recent.find((w) => w.status === 'in_progress' || w.status === 'draft');
  const activeLocalDraft = dirtyDrafts[0];
  const weekItems = weekWorkoutsQuery.data?.items ?? [];
  const overview = overviewQuery.data;

  const weekDays = DAY_SHORT.map((label, idx) => {
    const date = addDays(weekStart, idx);
    const matches = weekItems.filter((w) => w.workoutDate === date);
    const totalMinutes = matches.reduce(
      (acc, w) => acc + (w.durationSeconds ? Math.round(w.durationSeconds / 60) : 45),
      0
    );
    const knownMinutes = matches.reduce(
      (acc, w) => acc + (w.durationSeconds ? Math.round(w.durationSeconds / 60) : 0),
      0
    );
    return {
      label,
      date,
      isToday: date === today,
      count: matches.length,
      minutes: matches.length > 0 ? totalMinutes : 0,
      knownMinutes,
      workouts: matches,
    };
  });

  return (
    <div className="space-y-5">
      {/* Unsynced Offline Drafts Banner */}
      {dirtyDrafts.length > 0 && (
        <div className="rounded-[20px] border border-amber-500/40 bg-amber-500/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-bold text-xs">
              Несинхронизированные локальные черновики ({dirtyDrafts.length})
            </div>
            <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
              Сохранены на этом устройстве. Нажмите «Синхронизировать» при наличии сети.
            </p>
            {syncError && <p className="text-xs text-[var(--destructive)] mt-1">{syncError}</p>}
          </div>
          <Button
            type="button"
            variant="forest"
            disabled={syncing || !navigator.onLine}
            onClick={handleSyncAll}
            className="rounded-full shrink-0"
          >
            <RefreshCw className={cn('h-4 w-4', syncing && 'animate-spin')} />
            <span>{syncing ? 'Синхронизация...' : 'Синхронизировать'}</span>
          </Button>
        </div>
      )}

      {/* Monolith Forest Hero Card */}
      <div className="rounded-[20px] bg-[#647D6D] text-white p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="text-xs font-mono-tech uppercase tracking-[0.14em] text-white/80">
              {displayDay(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
            <h1 className="font-topo-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {session?.user.displayName ? `Привет, ${session.user.displayName}` : 'RIDGE — Дневник'}
            </h1>
            {activeLocalDraft ? (
              <p className="text-xs text-white/90">
                Локальный черновик:{' '}
                <strong>
                  {activeLocalDraft.input.title || WORKOUT_TYPE_LABELS[activeLocalDraft.input.type]}
                </strong>
              </p>
            ) : activeRemoteDraft ? (
              <p className="text-xs text-white/90">
                Незавершённая сессия:{' '}
                <strong>{activeRemoteDraft.title || WORKOUT_TYPE_LABELS[activeRemoteDraft.type]}</strong>
              </p>
            ) : (
              <p className="text-xs text-white/85">
                {overview
                  ? `За эту неделю: ${overview.weekCount} трен. · За месяц: ${overview.monthCount}`
                  : 'Готов к новой тренировочной сессии.'}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <Link
              to="/recovery"
              className="h-12 px-5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <HeartPulse className="h-4 w-4" />
              <span>Чек-ин</span>
            </Link>
            {activeLocalDraft ? (
              <Link
                to={`/workouts/${activeLocalDraft.input.id}/edit`}
                className="h-12 px-6 rounded-full bg-[#F2643B] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-md"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Продолжить черновик</span>
              </Link>
            ) : activeRemoteDraft ? (
              <Link
                to={`/workouts/${activeRemoteDraft.id}/edit`}
                className="h-12 px-6 rounded-full bg-[#F2643B] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-md"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Продолжить сессию</span>
              </Link>
            ) : (
              <Link
                to="/workouts/new"
                className="h-12 px-6 rounded-full bg-[#F2643B] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-md"
              >
                <Plus className="h-4 w-4" />
                <span>Начать тренировку</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Weekly Activity Bars */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-base">Активность текущей недели</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {displayDay(weekStart)} — {displayDay(weekEnd)}
            </p>
          </div>
          {overview && (
            <Badge variant="outline" className="rounded-full font-mono-tech">
              {overview.weekCount} трен.
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 pt-2">
          {weekDays.map((d, idx) => {
            const barHeight =
              d.minutes > 0 ? Math.max(18, Math.min(88, Math.round((d.minutes / 120) * 88))) : 6;
            const hasWorkouts = d.workouts.length > 0;

            return (
              <div
                key={d.date}
                tabIndex={hasWorkouts ? 0 : undefined}
                className={cn(
                  'relative group flex flex-col items-center p-1.5 sm:p-2 rounded-2xl border transition-colors outline-none',
                  hasWorkouts && 'cursor-pointer',
                  d.isToday
                    ? 'border-[#F2643B]/60 bg-[#F2643B]/10'
                    : 'border-[var(--border)] bg-[var(--secondary)]/35'
                )}
              >
                {hasWorkouts && (
                  <div
                    role="tooltip"
                    className={cn(
                      'invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100',
                      'transition-opacity duration-150 pointer-events-none',
                      'absolute bottom-full mb-2 z-30 w-max max-w-[220px] rounded-xl bg-[var(--foreground)] text-[var(--background)] px-3 py-2 shadow-lg text-left',
                      idx <= 1 ? 'left-0' : idx >= 5 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                    )}
                  >
                    <div className="text-[10px] font-mono-tech opacity-70 mb-1">
                      {displayDay(d.date, { day: 'numeric', month: 'short' })}
                    </div>
                    <div className="space-y-1.5">
                      {d.workouts.map((w) => (
                        <div key={w.id} className="leading-snug">
                          <div className="text-xs font-semibold truncate max-w-[196px]">
                            {w.title}
                          </div>
                          <div className="text-[11px] opacity-80 font-mono-tech">
                            {w.durationSeconds != null
                              ? durationLabel(w.durationSeconds)
                              : 'Длительность не указана'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="h-24 w-full flex items-end justify-center pb-1.5">
                  {hasWorkouts ? (
                    <div
                      className="w-full max-w-[26px] rounded-t-md overflow-hidden flex flex-col-reverse gap-[1px] transition-all"
                      style={{ height: `${barHeight}px` }}
                    >
                      {d.workouts.map((w) => {
                        const mins = w.durationSeconds ? Math.round(w.durationSeconds / 60) : 45;
                        const share = d.minutes > 0 ? (mins / d.minutes) * 100 : 100 / d.workouts.length;
                        return (
                          <div
                            key={w.id}
                            className={cn('w-full', barColorClass(w.type))}
                            style={{ height: `${share}%` }}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="w-full max-w-[26px] rounded-t-[3px] bg-[var(--border)] h-[6px]" />
                  )}
                </div>

                <span className={cn('text-xs font-semibold', d.isToday && 'text-[#F2643B]')}>
                  {d.label}
                </span>
                <span className="text-[10px] font-mono-tech text-[var(--muted-foreground)]">
                  {d.count > 0 ? (d.knownMinutes > 0 ? `${d.knownMinutes}м` : `${d.count} тр.`) : '—'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-wrap gap-4 text-xs text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--foreground)]" /> Силовая
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#F2643B]" /> Скалолазание
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#647D6D]" /> Кардио / Треккинг
          </span>
        </div>
      </div>

      {/* Main Split: Recent Workouts & Quick Launch + Recovery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Недавние тренировки</h2>
            <Link to="/history" className="text-xs font-semibold text-[#647D6D] hover:underline">
              Весь журнал →
            </Link>
          </div>

          {recentWorkoutsQuery.isLoading ? (
            <div className="py-6 text-xs text-[var(--muted-foreground)]">Загрузка тренировок...</div>
          ) : recent.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center space-y-2">
              <p className="text-xs text-[var(--muted-foreground)]">Записей пока нет</p>
              <Button onClick={() => navigate('/workouts/new')} className="rounded-full">
                Создать первую тренировку
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recent.map((w) => {
                const setsCount = w.exercises.reduce((a, e) => a + e.sets.length, 0);
                return (
                  <Link
                    key={w.id}
                    to={`/workouts/${w.id}`}
                    className="w-full p-3.5 rounded-2xl bg-[var(--secondary)]/45 hover:bg-[var(--secondary)] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                          {displayDay(w.workoutDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <Badge variant="outline" className="rounded-full text-[10px]">
                          {WORKOUT_TYPE_LABELS[w.type]}
                        </Badge>
                        {w.status !== 'completed' && (
                          <Badge variant="orange" className="rounded-full text-[10px]">
                            Черновик
                          </Badge>
                        )}
                      </div>
                      <div className="font-bold text-xs mt-1 truncate">{w.title}</div>
                      <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        {durationLabel(w.durationSeconds)}
                        {setsCount > 0 && ` · ${w.exercises.length} упр. · ${setsCount} подх.`}
                        {w.climbingAttempts.length > 0 && ` · ${w.climbingAttempts.length} попыток`}
                      </div>
                    </div>
                    <span className="h-9 w-9 rounded-full bg-[var(--card)] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/workouts/new?type=strength"
              className="p-4 rounded-[20px] bg-[var(--foreground)] text-[var(--background)] hover:opacity-95 min-h-[104px] flex flex-col justify-between"
            >
              <Dumbbell className="h-5 w-5 text-[#F2643B]" />
              <div>
                <div className="font-bold text-xs">Силовая</div>
                <div className="text-[11px] opacity-75">Упражнения и подходы</div>
              </div>
            </Link>
            <Link
              to="/climbing/new"
              className="p-4 rounded-[20px] border border-[var(--border)] bg-[var(--card)] hover:border-[#F2643B] min-h-[104px] flex flex-col justify-between"
            >
              <Mountain className="h-5 w-5 text-[#647D6D]" />
              <div>
                <div className="font-bold text-xs">Скалолазание</div>
                <div className="text-[11px] text-[var(--muted-foreground)]">Трассы и попытки</div>
              </div>
            </Link>
            <Link
              to="/workouts/new?type=hiking"
              className="p-4 rounded-[20px] border border-[var(--border)] bg-[var(--card)] hover:border-[#647D6D] min-h-[96px] flex flex-col justify-between"
            >
              <Footprints className="h-5 w-5 text-[#647D6D]" />
              <div>
                <div className="font-bold text-xs">Кардио / Хайк</div>
                <div className="text-[11px] text-[var(--muted-foreground)]">Дистанция и набор</div>
              </div>
            </Link>
            <Link
              to="/analytics"
              className="p-4 rounded-[20px] border border-[var(--border)] bg-[var(--card)] hover:border-[#647D6D] min-h-[96px] flex flex-col justify-between"
            >
              <HeartPulse className="h-5 w-5 text-[#F2643B]" />
              <div>
                <div className="font-bold text-xs">Статистика</div>
                <div className="text-[11px] text-[var(--muted-foreground)]">Рекорды и графики</div>
              </div>
            </Link>
          </div>

          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-xs">Восстановление сегодня</h2>
              <Badge variant="forest" className="rounded-full">
                {displayDay(today, { day: 'numeric', month: 'short' })}
              </Badge>
            </div>
            {recoveryTodayQuery.data ? (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[var(--secondary)]/50">
                  <div className="text-[var(--muted-foreground)]">Сон</div>
                  <div className="font-mono-tech text-base font-bold mt-0.5">
                    {recoveryTodayQuery.data.sleepDurationMinutes != null
                      ? `${Math.floor(recoveryTodayQuery.data.sleepDurationMinutes / 60)}ч ${recoveryTodayQuery.data.sleepDurationMinutes % 60}м`
                      : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[var(--secondary)]/50">
                  <div className="text-[var(--muted-foreground)]">Пальцы</div>
                  <div className="font-bold text-xs mt-0.5 text-[#647D6D]">
                    {recoveryTodayQuery.data.fingerCondition
                      ? FINGER_CONDITION_LABELS[recoveryTodayQuery.data.fingerCondition]
                      : '—'}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--muted-foreground)]">
                Чек-ин за сегодня ещё не заполнен.
              </p>
            )}
            <Link to="/recovery" className="block">
              <Button variant="outline" className="w-full rounded-full">
                {recoveryTodayQuery.data ? 'Обновить чек-ин' : 'Заполнить за 20 сек'}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
