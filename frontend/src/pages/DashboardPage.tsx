import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  HeartPulse,
  Mountain,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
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
import { cn } from '@/lib/utils';
import { api, errorMessage, result } from '@/shared/api/client';
import { addDays, displayDay, durationLabel, localDay, startOfWeek } from '@/shared/lib/dates';

const DAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const weekChartConfig = {
  workouts: {
    label: 'Тренировок',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export const DashboardPage: React.FC = () => {
  const { session } = useAuth();
  const navigate = useNavigate();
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

  const handleDuplicate = async (workoutId: string) => {
    try {
      const copy = result(
        await api.POST('/api/v1/workouts/{id}/duplicate', {
          params: { path: { id: workoutId } },
          body: { id: crypto.randomUUID(), workoutDate: today },
        })
      );
      invalidate();
      navigate(`/workouts/${copy.id}/edit`);
    } catch {
      // Errors surface in workout details if needed
    }
  };

  const recent = recentWorkoutsQuery.data?.items ?? [];
  const activeRemoteDraft = recent.find((w) => w.status === 'in_progress' || w.status === 'draft');
  const activeLocalDraft = dirtyDrafts[0];
  const weekItems = weekWorkoutsQuery.data?.items ?? [];
  const overview = overviewQuery.data;

  const weekChartData = DAY_SHORT.map((day, idx) => {
    const date = addDays(weekStart, idx);
    const matches = weekItems.filter((w) => w.workoutDate === date);
    return {
      day,
      workouts: matches.length,
    };
  });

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
          <Button asChild className="min-h-11">
            <Link to="/workouts/new?type=strength">
              <Plus className="size-4 mr-1.5" />
              Силовая
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/climbing/new">
              <Mountain className="size-4 mr-1.5" />
              Скалолазание
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/recovery">
              <HeartPulse className="size-4 mr-1.5" />
              Чек-ин
            </Link>
          </Button>
        </div>
      </div>

      {dirtyDrafts.length > 0 && (
        <Alert>
          <RefreshCw className={cn('size-4', syncing && 'animate-spin')} />
          <AlertTitle>
            Несинхронизированные локальные черновики ({dirtyDrafts.length})
          </AlertTitle>
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-1">
            <div className="space-y-1">
              <p>Сохранены на этом устройстве. Синхронизируйте при появлении сети.</p>
              {syncError && <p className="text-destructive">{syncError}</p>}
            </div>
            <Button
              type="button"
              size="sm"
              disabled={syncing || !navigator.onLine}
              onClick={handleSyncAll}
              className="min-h-10 shrink-0"
            >
              {syncing ? 'Синхронизация...' : 'Синхронизировать'}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {(activeLocalDraft || activeRemoteDraft) && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge>{activeLocalDraft ? 'Локальный черновик' : 'В процессе'}</Badge>
                  <Badge variant="outline">
                    {
                      WORKOUT_TYPE_LABELS[
                        activeLocalDraft ? activeLocalDraft.input.type : activeRemoteDraft!.type
                      ]
                    }
                  </Badge>
                </div>
                <CardTitle className="text-lg">
                  {activeLocalDraft
                    ? activeLocalDraft.input.title || WORKOUT_TYPE_LABELS[activeLocalDraft.input.type]
                    : activeRemoteDraft!.title}
                </CardTitle>
                <CardDescription>
                  {activeLocalDraft
                    ? `${activeLocalDraft.input.exercises.length} упр. · ${displayDay(
                        activeLocalDraft.input.workoutDate
                      )}`
                    : `${activeRemoteDraft!.exercises.length} упр. · ${displayDay(
                        activeRemoteDraft!.workoutDate
                      )}`}
                </CardDescription>
              </div>
              <Button asChild className="min-h-11 w-full sm:w-auto">
                <Link
                  to={`/workouts/${activeLocalDraft ? activeLocalDraft.input.id : activeRemoteDraft!.id}/edit`}
                >
                  <Play className="size-4 mr-1.5" />
                  Продолжить тренировку
                </Link>
              </Button>
            </div>
          </CardHeader>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>За эту неделю</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {overview ? overview.weekCount : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Тренировок за 7 дней</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>За месяц</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {overview ? overview.monthCount : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Завершённых и активных</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Выполнено подходов</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {overview ? overview.completedWorkingSets : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Рабочие подходы в журнале</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Серия дней</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {overview ? overview.trainingStreakDays : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Дней подряд с активностью</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Недавние тренировки</CardTitle>
              <CardDescription>Нажмите на запись для просмотра подходов и заметок</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/history">
                Вся история
                <ArrowRight className="size-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentWorkoutsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground py-6">Загрузка тренировок...</p>
            ) : recent.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center space-y-3">
                <p className="text-sm text-muted-foreground">Записей тренировок пока нет.</p>
                <Button asChild className="min-h-11">
                  <Link to="/workouts/new">Создать первую тренировку</Link>
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Дата</TableHead>
                    <TableHead>Тренировка</TableHead>
                    <TableHead className="hidden sm:table-cell">Тип</TableHead>
                    <TableHead className="hidden md:table-cell">Объём</TableHead>
                    <TableHead className="text-right">Повтор</TableHead>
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
                      <TableRow
                        key={w.id}
                        className="cursor-pointer"
                        onClick={() => navigate(`/workouts/${w.id}`)}
                      >
                        <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                          {displayDay(w.workoutDate, { day: 'numeric', month: 'short' })}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{w.title}</span>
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
                            className="h-9 w-9"
                            aria-label="Дублировать тренировку"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDuplicate(w.id);
                            }}
                          >
                            <Copy className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Восстановление сегодня</CardTitle>
              <CardDescription>
                {recoveryTodayQuery.data
                  ? `Чек-ин на ${displayDay(today)} сохранён`
                  : `Чек-ин на ${displayDay(today)} ещё не заполнен`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {recoveryTodayQuery.data && (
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
              )}
            </CardContent>
            <CardFooter>
              <Button
                asChild
                variant={recoveryTodayQuery.data ? 'outline' : 'default'}
                className="w-full min-h-11"
              >
                <Link to="/recovery">
                  <HeartPulse className="size-4 mr-1.5" />
                  {recoveryTodayQuery.data ? 'Обновить чек-ин' : 'Заполнить чек-ин'}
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
              <ChartContainer config={weekChartConfig} className="h-[160px] w-full">
                <BarChart data={weekChartData}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis allowDecimals={false} hide />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="workouts" fill="var(--color-workouts)" radius={4} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
