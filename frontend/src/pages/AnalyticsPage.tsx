import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CARDIO_TYPE_LABELS,
  CLIMBING_TYPE_LABELS,
  GRADING_SYSTEM_LABELS,
  WORKOUT_TYPE_LABELS,
} from '@/entities/labels';
import { useExerciseCatalog } from '@/features/workouts/useWorkouts';
import { api, result, type Schema } from '@/shared/api/client';
import { durationLabel, startOfWeek } from '@/shared/lib/dates';

function shortDate(value: string): string {
  const dayPart = value.slice(0, 10);
  const [, month, day] = dayPart.split('-');
  return month && day ? `${day}.${month}` : value.slice(5, 10);
}

const bodyChartConfig = {
  weight: { label: 'Вес (кг)', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const durationChartConfig = {
  minutes: { label: 'Минуты', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const rpeChartConfig = {
  rpe: { label: 'RPE', color: 'var(--chart-4)' },
} satisfies ChartConfig;

const weeklyChartConfig = {
  count: { label: 'Тренировок', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const typeChartConfig = {
  count: { label: 'Тренировок', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const sleepChartConfig = {
  sleep: { label: 'Сон (ч)', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const exChartConfig = {
  metric: { label: 'Показатель', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const climbChartConfig = {
  attempts: { label: 'Попыток', color: 'var(--chart-3)' },
  completed: { label: 'Пройдено', color: 'var(--chart-1)' },
} satisfies ChartConfig;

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
      const metricKey = exData?.exercise.measurementConfig.allowed.includes('weightKg')
        ? maxW || null
        : exData?.exercise.measurementConfig.allowed.includes('durationSeconds')
          ? maxDur || null
          : exData?.exercise.measurementConfig.allowed.includes('platformHeightCm')
            ? maxH || null
            : maxReps || null;
      return {
        date: shortDate(item.date),
        metric: metricKey,
      };
    });

  const recChartRows = recoveryItems
    .slice()
    .reverse()
    .map((r) => ({
      date: shortDate(r.date),
      sleep: r.sleepDurationMinutes != null ? Number((r.sleepDurationMinutes / 60).toFixed(1)) : null,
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

    const durationByDay = new Map<string, { date: string; minutes: number }>();
    const rpeRows: Array<{ date: string; rpe: number }> = [];
    const byWeek = new Map<string, { week: string; count: number }>();

    for (const w of chrono) {
      if (w.durationSeconds != null) {
        const mins = Math.round(w.durationSeconds / 60);
        const existing = durationByDay.get(w.workoutDate);
        if (existing) existing.minutes += mins;
        else durationByDay.set(w.workoutDate, { date: shortDate(w.workoutDate), minutes: mins });
      }
      if (w.perceivedExertion != null) {
        rpeRows.push({ date: shortDate(w.workoutDate), rpe: Number(w.perceivedExertion.toFixed(1)) });
      }
      const weekStart = startOfWeek(w.workoutDate);
      const weekBucket = byWeek.get(weekStart) ?? { week: shortDate(weekStart), count: 0 };
      weekBucket.count += 1;
      byWeek.set(weekStart, weekBucket);
    }

    return {
      durationRows: Array.from(durationByDay.values()),
      rpeRows,
      weeklyRows: Array.from(byWeek.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-12)
        .map(([, v]) => v),
      typeRows: (overview?.distribution ?? []).map((d) => ({
        type: WORKOUT_TYPE_LABELS[d.type],
        count: d.count,
      })),
    };
  }, [completedWorkoutsQuery.data, overview]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Аналитика и прогресс</h1>
        <p className="text-sm text-muted-foreground">
          Статистика рассчитывается только по фактически сохранённым записям
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="max-w-full flex-wrap gap-y-1 group-data-horizontal/tabs:h-auto">
          <TabsTrigger value="overview" className="h-auto min-h-10">Обзор</TabsTrigger>
          <TabsTrigger value="strength" className="h-auto min-h-10">Силовая</TabsTrigger>
          <TabsTrigger value="climbing" className="h-auto min-h-10">Скалы</TabsTrigger>
          <TabsTrigger value="cardio" className="h-auto min-h-10">Кардио</TabsTrigger>
          <TabsTrigger value="body" className="h-auto min-h-10">Сон и тело</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {!overview ? (
            <EmptyBox text="Загрузка сводной статистики..." />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard label="За неделю" val={String(overview.weekCount)} />
                <StatCard label="За месяц" val={String(overview.monthCount)} />
                <StatCard label="Серия дней" val={String(overview.trainingStreakDays)} />
                <StatCard label="Выполнено подходов" val={String(overview.completedWorkingSets)} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard
                  title="Динамика веса тела (кг)"
                  right={
                    bodyData?.weightChangeKg != null
                      ? `Δ ${bodyData.weightChangeKg > 0 ? `+${bodyData.weightChangeKg}` : bodyData.weightChangeKg} кг`
                      : undefined
                  }
                  isEmpty={bodyChartRows.length === 0}
                  emptyText="Записей веса пока нет — добавьте первый замер в разделе «Восстановление»."
                >
                  <ChartContainer config={bodyChartConfig} className="h-[220px] w-full">
                    <AreaChart data={bodyChartRows}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis domain={['dataMin - 1', 'dataMax + 1']} tickLine={false} axisLine={false} width={36} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="weight"
                        stroke="var(--color-weight)"
                        fill="var(--color-weight)"
                        fillOpacity={0.15}
                      />
                    </AreaChart>
                  </ChartContainer>
                </ChartCard>

                <ChartCard
                  title="Длительность тренировок (мин)"
                  right={`Учтённое время: ${durationLabel(overview.durationSeconds)}`}
                  isEmpty={overviewCharts.durationRows.length === 0}
                  emptyText="Нет тренировок с указанной длительностью."
                >
                  <ChartContainer config={durationChartConfig} className="h-[220px] w-full">
                    <BarChart data={overviewCharts.durationRows}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} width={36} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="minutes" fill="var(--color-minutes)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </ChartCard>

                <ChartCard
                  title="Субъективная тяжесть (RPE)"
                  right="Шкала 0–10"
                  isEmpty={overviewCharts.rpeRows.length === 0}
                  emptyText="Оценки RPE ещё не заполнялись."
                >
                  <ChartContainer config={rpeChartConfig} className="h-[220px] w-full">
                    <AreaChart data={overviewCharts.rpeRows}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis domain={[0, 10]} tickLine={false} axisLine={false} width={28} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="rpe"
                        stroke="var(--color-rpe)"
                        fill="var(--color-rpe)"
                        fillOpacity={0.15}
                      />
                    </AreaChart>
                  </ChartContainer>
                </ChartCard>

                <ChartCard
                  title="Регулярность по неделям"
                  right={`Среднее: ${overview.workoutsPerWeek.toFixed(1)} / нед.`}
                  isEmpty={overviewCharts.weeklyRows.length === 0}
                  emptyText="Завершённых тренировок пока нет."
                >
                  <ChartContainer config={weeklyChartConfig} className="h-[220px] w-full">
                    <BarChart data={overviewCharts.weeklyRows}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="week" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </ChartCard>

                <ChartCard
                  title="Распределение по видам"
                  isEmpty={overviewCharts.typeRows.length === 0}
                  emptyText="Тренировок пока нет — добавьте первую сессию."
                >
                  <ChartContainer config={typeChartConfig} className="h-[220px] w-full">
                    <BarChart data={overviewCharts.typeRows}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="type" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </ChartCard>

                <ChartCard
                  title="Динамика сна (часы)"
                  isEmpty={recChartRows.length === 0}
                  emptyText="Нет чек-инов сна — заполните запись в разделе «Восстановление»."
                >
                  <ChartContainer config={sleepChartConfig} className="h-[220px] w-full">
                    <BarChart data={recChartRows}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis domain={[0, 10]} tickLine={false} axisLine={false} width={28} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="sleep" fill="var(--color-sleep)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </ChartCard>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="strength" className="space-y-4">
          <Card>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Label htmlFor="analytics-ex-select">Упражнение</Label>
              <Select value={activeExId} onValueChange={setSelectedExId}>
                <SelectTrigger id="analytics-ex-select" className="h-11 w-full sm:w-[320px]">
                  <SelectValue placeholder="Выберите упражнение" />
                </SelectTrigger>
                <SelectContent>
                  {exercises.map((ex) => (
                    <SelectItem key={ex.id} value={ex.id}>
                      {ex.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {exData && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{exData.exercise.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={exChartConfig} className="h-[240px] w-full">
                      <AreaChart data={exChartRows}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} width={36} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Area
                          type="monotone"
                          dataKey="metric"
                          stroke="var(--color-metric)"
                          fill="var(--color-metric)"
                          fillOpacity={0.15}
                        />
                      </AreaChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="climbing" className="space-y-4">
          {!climbing || climbing.attempts === 0 ? (
            <EmptyBox text="Записей скалолазания пока нет." />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4">
                <StatCard label="Всего попыток" val={String(climbing.attempts)} />
                <StatCard label="Пройдено" val={String(climbing.completed)} />
                <StatCard
                  label="Реализация"
                  val={climbing.successRate != null ? `${Math.round(climbing.successRate * 100)}%` : '—'}
                />
              </div>
              {climbing.groups.map((g, i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-base">
                      {CLIMBING_TYPE_LABELS[g.climbingType]} ·{' '}
                      {g.gradingSystem ? GRADING_SYSTEM_LABELS[g.gradingSystem] : 'Без шкалы'}
                    </CardTitle>
                    {g.highestGrade && <Badge variant="secondary">Макс: {g.highestGrade}</Badge>}
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={climbChartConfig} className="h-[220px] w-full">
                      <BarChart data={g.gradeDistribution}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="grade" tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar dataKey="attempts" fill="var(--color-attempts)" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="completed" fill="var(--color-completed)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </TabsContent>

        <TabsContent value="cardio" className="space-y-4">
          {!cardio || cardio.items.length === 0 ? (
            <EmptyBox text="Кардио и outdoor-сегменты ещё не добавлялись." />
          ) : (
            <Card>
              <CardContent className="p-4 divide-y text-sm">
                {cardio.items.map((c) => (
                  <div key={c.segment.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{CARDIO_TYPE_LABELS[c.segment.activityType]}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">{c.date}</div>
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {durationLabel(c.segment.durationSeconds)}
                      {c.segment.distanceMeters != null &&
                        ` · ${(c.segment.distanceMeters / 1000).toFixed(2)} км`}
                      {c.segment.elevationGainMeters != null &&
                        ` · +${c.segment.elevationGainMeters} м`}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="body" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Вес тела (кг)"
            right={
              bodyData?.weightChangeKg != null
                ? `Δ ${bodyData.weightChangeKg > 0 ? `+${bodyData.weightChangeKg}` : bodyData.weightChangeKg} кг`
                : undefined
            }
            isEmpty={bodyChartRows.length === 0}
            emptyText="Нет записей веса."
          >
            <ChartContainer config={bodyChartConfig} className="h-[220px] w-full">
              <AreaChart data={bodyChartRows}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tickLine={false} axisLine={false} width={36} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--color-weight)"
                  fill="var(--color-weight)"
                  fillOpacity={0.15}
                />
              </AreaChart>
            </ChartContainer>
          </ChartCard>

          <ChartCard
            title="Длительность сна (часы)"
            isEmpty={recChartRows.length === 0}
            emptyText="Нет чек-инов сна."
          >
            <ChartContainer config={sleepChartConfig} className="h-[220px] w-full">
              <BarChart data={recChartRows}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis domain={[0, 10]} tickLine={false} axisLine={false} width={28} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="sleep" fill="var(--color-sleep)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </ChartCard>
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
  <Card>
    <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
      <CardTitle className="text-base">{title}</CardTitle>
      {right && <CardDescription className="tabular-nums">{right}</CardDescription>}
    </CardHeader>
    <CardContent>{isEmpty ? <EmptyBox text={emptyText} /> : children}</CardContent>
  </Card>
);

const StatCard: React.FC<{ label: string; val: string }> = ({ label, val }) => (
  <Card>
    <CardHeader className="pb-2">
      <CardDescription>{label}</CardDescription>
      <CardTitle className="text-2xl tabular-nums">{val}</CardTitle>
    </CardHeader>
  </Card>
);

const EmptyBox: React.FC<{ text: string }> = ({ text }) => (
  <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
    {text}
  </div>
);
