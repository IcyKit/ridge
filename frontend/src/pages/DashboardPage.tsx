import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  HeartPulse,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FINGER_CONDITION_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
import {
  syncWorkoutToServer,
  useInvalidateWorkouts,
  useLocalDrafts,
} from '@/features/workouts/useWorkouts';
import { WeeklyActivityChart } from '@/features/workouts/WeeklyActivityChart';
import { cn } from '@/lib/utils';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';
import { useOnline } from '@/shared/lib/offline';
import { addDays, displayDay, durationLabel, localDay, startOfWeek } from '@/shared/lib/dates';

function OverviewRequestStatus({ query, label, online }: {
  query: {
    isError: boolean;
    isPending: boolean;
    isFetching: boolean;
    fetchStatus: 'fetching' | 'paused' | 'idle';
    refetch: () => void;
  };
  label: string;
  online: boolean;
}) {
  if (query.isError || query.fetchStatus === 'paused') {
    return (
      <div className="space-y-2" role="status">
        <p className="text-sm text-muted-foreground">
          {online ? `Не удалось загрузить: ${label}.` : `Офлайн. Подключитесь к сети, чтобы обновить: ${label}.`}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={query.refetch} disabled={!online || query.isFetching}>
          Повторить загрузку
        </Button>
      </div>
    );
  }
  return query.isPending ? <p className="text-sm text-muted-foreground" role="status">Загрузка…</p> : null;
}

export const DashboardPage: React.FC = () => {
  const { session } = useAuth();
  const navigate = useNavigate();
  const online = useOnline();
  const invalidate = useInvalidateWorkouts();
  const timezone = session?.user.timezone ?? 'Europe/Moscow';
  const today = localDay(timezone);
  const [weekOffset, setWeekOffset] = React.useState(0);
  const weekStart = addDays(startOfWeek(today), weekOffset * 7);
  const weekEnd = addDays(weekStart, 6);

  const localDraftsQuery = useLocalDrafts();
  const dirtyDrafts = (localDraftsQuery.data ?? []).filter((d) => d.dirty);

  const weekWorkoutsQuery = useQuery({
    queryKey: ['workouts', 'week', weekStart, weekEnd],
    queryFn: async ({ signal }) => {
      const items: Schema['Workout'][] = [];
      let cursor: string | undefined;
      do {
        const page = result(await api.GET('/api/v1/workouts', {
          signal,
          params: { query: { from: weekStart, to: weekEnd, limit: 50, sort: 'desc', cursor } },
        }));
        items.push(...page.items);
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return items;
    },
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
  const duplicateRequests = React.useRef(new Map<string, { id: string; workoutDate: string }>());
  const duplicatePending = React.useRef(false);
  const [duplicating, setDuplicating] = React.useState(false);
  const [duplicateError, setDuplicateError] = React.useState<string | null>(null);

  const handleSyncAll = async () => {
    if (!session?.user.id || dirtyDrafts.length === 0 || syncing) return;
    setSyncing(true);
    setSyncError(null);
    try {
      for (const d of dirtyDrafts) {
        await syncWorkoutToServer(session.user.id, d.input, d.revision, d.pendingCreate);
      }
    } catch (err) {
      setSyncError(errorMessage(err));
    } finally {
      invalidate();
      setSyncing(false);
    }
  };

  const handleDuplicate = async (workoutId: string) => {
    if (duplicatePending.current) return;
    const payload = duplicateRequests.current.get(workoutId) ?? { id: crypto.randomUUID(), workoutDate: today };
    duplicateRequests.current.set(workoutId, payload);
    duplicatePending.current = true;
    setDuplicating(true);
    setDuplicateError(null);
    try {
      const copy = result(
        await api.POST('/api/v1/workouts/{id}/duplicate', {
          params: { path: { id: workoutId } },
          body: payload,
        })
      );
      duplicateRequests.current.delete(workoutId);
      invalidate();
      navigate(`/workouts/${copy.id}/edit`);
    } catch {
      setDuplicateError(workoutId);
    } finally {
      duplicatePending.current = false;
      setDuplicating(false);
    }
  };

  const recent = recentWorkoutsQuery.data?.items ?? [];
  const activeRemoteDraft = recent.find((w) => w.status === 'in_progress' || w.status === 'draft');
  const activeLocalDraft = dirtyDrafts[0];
  const activeWorkout = activeLocalDraft?.input ?? activeRemoteDraft;
  const weekItems = weekWorkoutsQuery.data;
  const overview = overviewQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {displayDay(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {session?.user.displayName ? `Обзор · ${session.user.displayName}` : 'Рабочий обзор'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/recovery">
              <HeartPulse className="size-4 mr-1.5" />
              Чек-ин
            </Link>
          </Button>
        </div>
      </div>

      {activeWorkout && (
        <div className={cn('grid gap-3 sm:gap-6', activeLocalDraft && 'grid-cols-2')}>
          <Card size="sm" className="min-w-0">
            <CardHeader className="max-sm:px-3">
              <div className="flex flex-wrap gap-1">
                <Badge variant={activeLocalDraft ? 'secondary' : 'default'} className="h-auto max-w-full whitespace-normal">
                  {activeLocalDraft ? 'Локальный черновик' : 'В процессе'}
                </Badge>
                <Badge variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                  {WORKOUT_TYPE_LABELS[activeWorkout.type]}
                </Badge>
              </div>
              <CardTitle className="wrap-anywhere">{activeWorkout.title || WORKOUT_TYPE_LABELS[activeWorkout.type]}</CardTitle>
              <CardDescription>
                {activeWorkout.exercises.length} упр. · {displayDay(activeWorkout.workoutDate)}
              </CardDescription>
            </CardHeader>
            <CardFooter className="mt-auto max-sm:px-3">
              <Button asChild className="h-auto min-h-11 w-full whitespace-normal">
                <Link to={`/workouts/${activeWorkout.id}/edit`}>
                  <Play className="hidden size-4 sm:block" />
                  Продолжить тренировку
                </Link>
              </Button>
            </CardFooter>
          </Card>

          {activeLocalDraft && (
            <Card size="sm" role="alert" className="min-w-0">
              <CardHeader className="max-sm:px-3">
                <CardTitle>Локальные черновики ({dirtyDrafts.length})</CardTitle>
                <CardDescription>Изменения сохранены только на этом устройстве.</CardDescription>
                {syncError && <p className="text-sm text-destructive wrap-anywhere">{syncError}</p>}
              </CardHeader>
              <CardFooter className="mt-auto max-sm:px-3">
                <Button
                  type="button"
                  disabled={syncing || !online || !session?.csrfToken}
                  onClick={handleSyncAll}
                  className="h-auto min-h-11 w-full whitespace-normal wrap-anywhere"
                >
                  <RefreshCw className={cn('hidden size-4 sm:block', syncing && 'motion-safe:animate-spin')} />
                  {syncing ? 'Синхронизация…' : 'Синхронизировать'}
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
      )}

      <section aria-label="Итоги тренировок" className="space-y-2">
        <OverviewRequestStatus query={overviewQuery} label="итоги тренировок" online={online} />
        {overview && (
          <Card size="sm">
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {([
                  ['Завершено за неделю', overview.weekCount],
                  ['Завершено за месяц', overview.monthCount],
                  ['Выполнено подходов', overview.completedWorkingSets],
                  ['Дней подряд', overview.trainingStreakDays],
                ] as const).map(([label, count]) => (
                  <div className="space-y-1" key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-semibold leading-none tabular-nums">{count}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Недавние тренировки</CardTitle>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/history">
                Вся история
                <ArrowRight className="size-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <OverviewRequestStatus query={recentWorkoutsQuery} label="недавние тренировки" online={online} />
            {duplicateError && (
              <Alert variant="destructive" role="alert">
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  Не удалось дублировать тренировку.
                  <Button type="button" variant="outline" size="sm" disabled={duplicating || !online}
                    onClick={() => { void handleDuplicate(duplicateError); }}>
                    Повторить дублирование
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {recentWorkoutsQuery.data && (recent.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center space-y-3">
                <p className="text-sm text-muted-foreground">Записей тренировок пока нет.</p>
                <Button asChild className="min-h-11">
                  <Link to="/workouts/new">Создать первую тренировку</Link>
                </Button>
              </div>
            ) : (
              <Table className="max-sm:table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/4 whitespace-normal sm:w-auto">Дата</TableHead>
                    <TableHead className="whitespace-normal wrap-anywhere">Тренировка</TableHead>
                    <TableHead className="hidden sm:table-cell">Тип</TableHead>
                    <TableHead className="hidden md:table-cell">Объём</TableHead>
                    <TableHead className="w-[52px] whitespace-normal text-right sm:w-auto"><span className="sr-only sm:not-sr-only">Повтор</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((w) => {
                    const setsCount = w.exercises.reduce((a, e) => a + e.sets.length, 0);
                    const volumeText =
                      w.exercises.length > 0
                        ? `${w.exercises.length} упр. · ${setsCount} подх.`
                        : w.climbingAttempts.length > 0
                          ? `${w.climbingAttempts.length} поп.`
                          : durationLabel(w.durationSeconds);

                    return (
                      <TableRow key={w.id}>
                        <TableCell className="whitespace-normal text-muted-foreground tabular-nums">
                          {displayDay(w.workoutDate, { day: 'numeric', month: 'short' })}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <Link to={`/workouts/${w.id}`}
                              className="whitespace-normal wrap-anywhere rounded-sm py-1 font-medium underline underline-offset-4 focus-visible:outline-2">
                              {w.title}
                            </Link>
                            {w.status !== 'completed' && <Badge variant="secondary">Черновик</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="outline">{WORKOUT_TYPE_LABELS[w.type]}</Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">
                          {volumeText}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-[36px]"
                            aria-label="Дублировать тренировку"
                            disabled={duplicating || !online}
                            onClick={() => { void handleDuplicate(w.id); }}
                          >
                            <Copy className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Восстановление сегодня</CardTitle>
              <OverviewRequestStatus query={recoveryTodayQuery} label="чек-ин" online={online} />
              {recoveryTodayQuery.data !== undefined && (
                <CardDescription>
                  {recoveryTodayQuery.data
                    ? `Чек-ин на ${displayDay(today)} сохранён`
                    : `Чек-ин на ${displayDay(today)} ещё не заполнен`}
                </CardDescription>
              )}
            </CardHeader>
            {recoveryTodayQuery.data && (
              <CardContent className="text-sm">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Сон</span>
                    <span className="font-medium tabular-nums">
                      {recoveryTodayQuery.data.sleepDurationMinutes != null
                        ? `${Math.floor(recoveryTodayQuery.data.sleepDurationMinutes / 60)}ч ${
                            recoveryTodayQuery.data.sleepDurationMinutes % 60
                          }м`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Пальцы</span>
                    <Badge variant="outline">
                      {recoveryTodayQuery.data.fingerCondition
                        ? FINGER_CONDITION_LABELS[recoveryTodayQuery.data.fingerCondition]
                        : '—'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            )}
            <CardFooter>
              <Button
                asChild
                variant={recoveryTodayQuery.data === null ? 'default' : 'outline'}
                className="w-full min-h-11"
              >
                <Link to="/recovery">
                  <HeartPulse className="size-4 mr-1.5" />
                  {recoveryTodayQuery.data === null ? 'Заполнить чек-ин' :
                    recoveryTodayQuery.data ? 'Обновить чек-ин' : 'Открыть чек-ин'}
                </Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">Активность недели</CardTitle>
                <CardDescription>
                  {displayDay(weekStart)} — {displayDay(weekEnd)}
                </CardDescription>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setWeekOffset((w) => w - 1)}
                  aria-label="Предыдущая неделя"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={weekOffset >= 0}
                  onClick={() => setWeekOffset((w) => Math.min(0, w + 1))}
                  aria-label="Следующая неделя"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <OverviewRequestStatus query={weekWorkoutsQuery} label="активность за неделю" online={online} />
              {weekItems && <WeeklyActivityChart weekStart={weekStart} workouts={weekItems} />}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
