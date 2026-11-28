import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CARDIO_TYPE_LABELS, CLIMBING_TYPE_LABELS, GRADING_SYSTEM_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
import { useExerciseCatalog } from '@/features/workouts/useWorkouts';
import { api, result, type Schema } from '@/shared/api/client';
import { durationLabel, startOfWeek } from '@/shared/lib/dates';

const CHART_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' };
const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: '12px',
  fontSize: '12px',
};

function shortDate(value: string): string {
  const dayPart = value.slice(0, 10);
  const [, month, day] = dayPart.split('-');
  return month && day ? `${day}.${month}` : value.slice(5, 10);
}

export const AnalyticsPage: React.FC = () => {
  const catalogQuery = useExerciseCatalog();
  const exercises = catalogQuery.data ?? [];
  const [selectedExId, setSelectedExId] = useState<string>('');

  const activeExId = selectedExId || exercises[0]?.id || '';

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: async () => result(await api.GET('/api/v1/analytics/overview')),
  });

  const completedWorkoutsQuery = useQuery({
    queryKey: ['analytics', 'completed-workouts'],
    queryFn: async () => {
      const items: Schema['Workout'][] = [];
      let cursor: string | undefined;
      for (let i = 0; i < 5; i++) {
        const page = result(
          await api.GET('/api/v1/workouts', {
            params: { query: { status: 'completed', limit: 100, sort: 'desc', cursor } },
          })
        );
        items.push(...page.items);
        if (!page.nextCursor) break;
        cursor = page.nextCursor;
      }
      return items;
    },
  });

  const exerciseAnalyticsQuery = useQuery({
    queryKey: ['analytics', 'exercise', activeExId],
    enabled: Boolean(activeExId),
    queryFn: async () =>
      result(
        await api.GET('/api/v1/analytics/exercises/{id}', {
          params: { path: { id: activeExId }, query: { limit: 30 } },
        })
      ),
  });

  const climbingQuery = useQuery({
    queryKey: ['analytics', 'climbing'],
    queryFn: async () => result(await api.GET('/api/v1/analytics/climbing')),
  });

  const cardioQuery = useQuery({
    queryKey: ['analytics', 'cardio'],
    queryFn: async () => result(await api.GET('/api/v1/analytics/cardio')),
  });

  const recoveryAnalyticsQuery = useQuery({
    queryKey: ['analytics', 'recovery'],
    queryFn: async () => result(await api.GET('/api/v1/analytics/recovery')),
  });

  const bodyAnalyticsQuery = useQuery({
    queryKey: ['analytics', 'body-metrics'],
    queryFn: async () => result(await api.GET('/api/v1/analytics/body-metrics')),
  });

  const overview = overviewQuery.data;
  const exData = exerciseAnalyticsQuery.data;
  const climbing = climbingQuery.data;
  const cardio = cardioQuery.data;
  const recoveryItems = recoveryAnalyticsQuery.data?.items ?? [];
  const bodyData = bodyAnalyticsQuery.data;

  const exChartRows = (exData?.items ?? [])
    .slice()
    .reverse()
    .map((item) => {
      const maxW = Math.max(0, ...item.sets.map((s) => s.weightKg ?? 0));
      const maxReps = Math.max(0, ...item.sets.map((s) => s.repetitions ?? 0));
      const maxDur = Math.max(0, ...item.sets.map((s) => s.durationSeconds ?? 0));
      const maxH = Math.max(0, ...item.sets.map((s) => s.platformHeightCm ?? 0));
      return {
        date: shortDate(item.date),
        weight: maxW || null,
        reps: maxReps || null,
        duration: maxDur || null,
        height: maxH || null,
      };
    });

  const recChartRows = recoveryItems
    .slice()
    .reverse()
    .map((r) => ({
      date: shortDate(r.date),
      sleep: r.sleepDurationMinutes != null ? Number((r.sleepDurationMinutes / 60).toFixed(1)) : null,
      fatigue: r.fatigueLevel,
    }))
    .filter((r) => r.sleep != null);

  const bodyChartRows = (bodyData?.items ?? [])
    .slice()
    .reverse()
    .map((b) => ({
      date: shortDate(b.measuredAt),
      weight: b.weightKg,
    }));

  const overviewCharts = useMemo(() => {
    const chrono = (completedWorkoutsQuery.data ?? [])
      .slice()
      .sort((a, b) => a.workoutDate.localeCompare(b.workoutDate));

    const durationByDay = new Map<string, { date: string; minutes: number; labels: string[] }>();
    const rpeRows: Array<{ date: string; rpe: number; title: string }> = [];
    const byWeek = new Map<string, { week: string; count: number; minutes: number }>();

    for (const w of chrono) {
      if (w.durationSeconds != null) {
        const mins = Math.round(w.durationSeconds / 60);
        const existing = durationByDay.get(w.workoutDate);
        if (existing) {
          existing.minutes += mins;
          existing.labels.push(w.title);
        } else {
          durationByDay.set(w.workoutDate, {
            date: shortDate(w.workoutDate),
            minutes: mins,
            labels: [w.title],
          });
        }
      }

      if (w.perceivedExertion != null) {
        rpeRows.push({
          date: shortDate(w.workoutDate),
          rpe: Number(w.perceivedExertion.toFixed(1)),
          title: w.title,
        });
      }

      const weekStart = startOfWeek(w.workoutDate);
      const weekBucket = byWeek.get(weekStart) ?? {
        week: shortDate(weekStart),
        count: 0,
        minutes: 0,
      };
      weekBucket.count += 1;
      if (w.durationSeconds != null) {
        weekBucket.minutes += Math.round(w.durationSeconds / 60);
      }
      byWeek.set(weekStart, weekBucket);
    }

    const durationRows = Array.from(durationByDay.values()).map((d) => ({
      date: d.date,
      minutes: d.minutes,
      title: d.labels.join(', '),
    }));

    const weeklyRows = Array.from(byWeek.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([, v]) => v);

    const typeRows = (overview?.distribution ?? []).map((d) => ({
      type: WORKOUT_TYPE_LABELS[d.type],
      count: d.count,
    }));

    return { durationRows, rpeRows, weeklyRows, typeRows };
  }, [completedWorkoutsQuery.data, overview]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-topo-display text-2xl font-extrabold">Аналитика и прогресс</h1>
        <p className="text-xs text-[var(--muted-foreground)]">
          Статистика рассчитывается только по фактически сохранённым записям
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="w-full flex flex-wrap h-auto gap-1 rounded-2xl p-1.5">
          <TabsTrigger value="overview" className="rounded-full">Обзор</TabsTrigger>
          <TabsTrigger value="strength" className="rounded-full">Силовая</TabsTrigger>
          <TabsTrigger value="climbing" className="rounded-full">Скалы</TabsTrigger>
          <TabsTrigger value="cardio" className="rounded-full">Кардио</TabsTrigger>
          <TabsTrigger value="body" className="rounded-full">Сон и тело</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {!overview ? (
            <EmptyBox text="Загрузка сводной статистики..." />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="За неделю" val={String(overview.weekCount)} />
                <StatCard label="За месяц" val={String(overview.monthCount)} />
                <StatCard label="Серия дней" val={String(overview.trainingStreakDays)} />
                <StatCard label="Выполнено подходов" val={String(overview.completedWorkingSets)} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ChartCard
                  title="Динамика веса тела (кг)"
                  right={
                    bodyData?.weightChangeKg != null
                      ? `Δ ${bodyData.weightChangeKg > 0 ? `+${bodyData.weightChangeKg}` : bodyData.weightChangeKg} кг`
                      : bodyChartRows.length > 0
                        ? `${bodyChartRows[bodyChartRows.length - 1].weight} кг`
                        : undefined
                  }
                  isEmpty={bodyChartRows.length === 0}
                  emptyText="Записей веса пока нет — добавьте первый замер в разделе «Восстановление»."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bodyChartRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tick={CHART_TICK} />
                      <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={CHART_TICK} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="weight"
                        name="Вес (кг)"
                        stroke="#647D6D"
                        fill="#647D6D"
                        fillOpacity={0.2}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                  title="Длительность тренировок (мин)"
                  right={`Учтённое время: ${durationLabel(overview.durationSeconds)}`}
                  isEmpty={overviewCharts.durationRows.length === 0}
                  emptyText="Нет тренировок с указанной длительностью."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewCharts.durationRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tick={CHART_TICK} />
                      <YAxis tick={CHART_TICK} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Bar dataKey="minutes" name="Минуты" fill="#647D6D" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                  title="Субъективная тяжесть (RPE)"
                  right="Шкала 0–10"
                  isEmpty={overviewCharts.rpeRows.length === 0}
                  emptyText="Оценки RPE ещё не заполнялись."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overviewCharts.rpeRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tick={CHART_TICK} />
                      <YAxis domain={[0, 10]} tick={CHART_TICK} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="rpe"
                        name="RPE"
                        stroke="#F2643B"
                        fill="#F2643B"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                  title="Регулярность по неделям"
                  right={`Среднее: ${overview.workoutsPerWeek.toFixed(1)} / нед.`}
                  isEmpty={overviewCharts.weeklyRows.length === 0}
                  emptyText="Завершённых тренировок пока нет."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewCharts.weeklyRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="week" tick={CHART_TICK} />
                      <YAxis allowDecimals={false} tick={CHART_TICK} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Тренировок" fill="var(--foreground)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                  title="Распределение по видам"
                  isEmpty={overviewCharts.typeRows.length === 0}
                  emptyText="Тренировок пока нет — добавьте первую сессию, чтобы увидеть распределение."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewCharts.typeRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="type" tick={CHART_TICK} />
                      <YAxis allowDecimals={false} tick={CHART_TICK} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Тренировок" fill="#F2643B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                  title="Динамика сна (часы)"
                  isEmpty={recChartRows.length === 0}
                  emptyText="Нет чек-инов сна — заполните запись в разделе «Восстановление»."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={recChartRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tick={CHART_TICK} />
                      <YAxis domain={[0, 10]} tick={CHART_TICK} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Bar dataKey="sleep" name="Сон (ч)" fill="#647D6D" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="strength" className="space-y-4">
          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <label htmlFor="analytics-ex-select" className="text-xs font-semibold shrink-0">
              Упражнение:
            </label>
            <Select
              id="analytics-ex-select"
              value={activeExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              wrapperClassName="flex-1"
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </Select>
          </div>

          {exData && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {exData.records.maxWeightKg != null && (
                  <StatCard label="Макс. доп. вес" val={`${exData.records.maxWeightKg} кг`} />
                )}
                {exData.records.maxRepetitions != null && (
                  <StatCard label="Макс. повторы" val={String(exData.records.maxRepetitions)} />
                )}
                {exData.records.maxDurationSeconds != null && (
                  <StatCard label="Макс. удержание" val={`${exData.records.maxDurationSeconds} с`} />
                )}
                {exData.records.maxPlatformHeightCm != null && (
                  <StatCard label="Макс. тумба" val={`${exData.records.maxPlatformHeightCm} см`} />
                )}
              </div>

              {exChartRows.length === 0 ? (
                <EmptyBox text="Недостаточно данных по этому упражнению для построения графика." />
              ) : (
                <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={exChartRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                      <Area
                        type="monotone"
                        dataKey={
                          exData.exercise.measurementConfig.allowed.includes('weightKg')
                            ? 'weight'
                            : exData.exercise.measurementConfig.allowed.includes('durationSeconds')
                              ? 'duration'
                              : exData.exercise.measurementConfig.allowed.includes('platformHeightCm')
                                ? 'height'
                                : 'reps'
                        }
                        name="Показатель"
                        stroke="#F2643B"
                        fill="#F2643B"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="climbing" className="space-y-4">
          {!climbing || climbing.attempts === 0 ? (
            <EmptyBox text="Записей скалолазания пока нет." />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Всего попыток" val={String(climbing.attempts)} />
                <StatCard label="Пройдено" val={String(climbing.completed)} />
                <StatCard
                  label="Реализация"
                  val={climbing.successRate != null ? `${Math.round(climbing.successRate * 100)}%` : '—'}
                />
              </div>
              {climbing.groups.map((g, i) => (
                <div key={i} className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-xs">
                      {CLIMBING_TYPE_LABELS[g.climbingType]} ·{' '}
                      {g.gradingSystem ? GRADING_SYSTEM_LABELS[g.gradingSystem] : 'Без шкалы'}
                    </span>
                    {g.highestGrade && (
                      <Badge variant="orange" className="rounded-full font-mono-tech">
                        Макс: {g.highestGrade}
                      </Badge>
                    )}
                  </div>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={g.gradeDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="grade" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                        <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                        <Bar dataKey="attempts" name="Попыток" fill="var(--secondary)" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="completed" name="Пройдено" fill="#F2643B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
            </>
          )}
        </TabsContent>

        <TabsContent value="cardio" className="space-y-4">
          {!cardio || cardio.items.length === 0 ? (
            <EmptyBox text="Кардио и outdoor-сегменты ещё не добавлялись." />
          ) : (
            <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 divide-y divide-[var(--border)] text-xs">
              {cardio.items.map((c) => (
                <div key={c.segment.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs">{CARDIO_TYPE_LABELS[c.segment.activityType]}</div>
                    <div className="text-[var(--muted-foreground)] font-mono-tech">{c.date}</div>
                  </div>
                  <div className="font-mono-tech">
                    {durationLabel(c.segment.durationSeconds)}
                    {c.segment.distanceMeters != null && ` · ${(c.segment.distanceMeters / 1000).toFixed(2)} км`}
                    {c.segment.elevationGainMeters != null && ` · +${c.segment.elevationGainMeters} м`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="body" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-2">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-xs">Вес тела (кг)</h2>
              {bodyData?.weightChangeKg != null && (
                <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                  Δ {bodyData.weightChangeKg > 0 ? `+${bodyData.weightChangeKg}` : bodyData.weightChangeKg} кг
                </span>
              )}
            </div>
            {bodyChartRows.length === 0 ? (
              <EmptyBox text="Нет записей веса." />
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bodyChartRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                    <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="weight" name="Вес (кг)" stroke="#647D6D" fill="#647D6D" fillOpacity={0.2} strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-2">
            <h2 className="font-bold text-xs">Длительность сна (часы)</h2>
            {recChartRows.length === 0 ? (
              <EmptyBox text="Нет чек-инов сна." />
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={recChartRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="sleep" name="Сон (ч)" fill="#647D6D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const ChartCard: React.FC<{
  title: string;
  right?: string;
  isEmpty: boolean;
  emptyText: string;
  children: React.ReactNode;
}> = ({ title, right, isEmpty, emptyText, children }) => (
  <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold text-xs">{title}</h2>
      {right && (
        <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">{right}</span>
      )}
    </div>
    {isEmpty ? <EmptyBox text={emptyText} /> : <div className="h-56">{children}</div>}
  </div>
);

const StatCard: React.FC<{ label: string; val: string }> = ({ label, val }) => (
  <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4">
    <div className="text-[11px] text-[var(--muted-foreground)]">{label}</div>
    <div className="font-mono-tech text-xl font-bold mt-1">{val}</div>
  </div>
);

const EmptyBox: React.FC<{ text: string }> = ({ text }) => (
  <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--muted-foreground)]">
    {text}
  </div>
);
