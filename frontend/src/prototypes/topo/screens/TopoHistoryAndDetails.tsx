import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Copy,
  Edit3,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  CLIMBING_TYPE_LABELS,
  SIDE_LABELS,
  WORKOUT_TYPE_LABELS,
  formatDurationRu,
  formatShortDateRu,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { WorkoutType } from '../../shared/types';

export const TopoHistory: React.FC = () => {
  const { workouts, openWorkoutDetails } = usePrototypeStore();
  const [filterType, setFilterType] = useState<'all' | WorkoutType>('all');

  const filtered = useMemo(
    () => (filterType === 'all' ? workouts : workouts.filter((w) => w.type === filterType)),
    [workouts, filterType]
  );

  // November 2026 compact timeline strip (16..29 Nov)
  const calendarDays = Array.from({ length: 14 }, (_, i) => {
    const day = 16 + i;
    const dateStr = `2026-11-${String(day).padStart(2, '0')}`;
    const hasWorkout = workouts.find((w) => w.workoutDate === dateStr);
    return { day, dateStr, workout: hasWorkout };
  });

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border)]">
        <h1 className="font-topo-display text-2xl font-bold">Журнал тренировок</h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Хронология сессий и быстрый переход к деталям подходов
        </p>
      </div>

      {/* Two-week Calendar Strip */}
      <Card className="rounded-[6px] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            <Calendar className="h-3.5 w-3.5 text-[#647D6D]" />
            <span>Ноябрь 2026 (16–29)</span>
          </div>
          <span className="text-[11px] font-mono-tech text-[var(--muted-foreground)]">
            Нажмите дату с маркером
          </span>
        </div>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
          {calendarDays.map((c) => {
            const isToday = c.dateStr === '2026-11-28';
            return (
              <button
                key={c.dateStr}
                disabled={!c.workout}
                onClick={() => c.workout && openWorkoutDetails(c.workout.id)}
                className={cn(
                  'h-12 rounded-[5px] border flex flex-col items-center justify-center text-xs font-mono-tech transition-colors',
                  c.workout
                    ? 'border-[var(--foreground)]/35 bg-[var(--secondary)]/70 hover:border-[#F2643B] cursor-pointer font-semibold'
                    : 'border-[var(--border)] opacity-50 cursor-default',
                  isToday && 'ring-1 ring-[#F2643B]'
                )}
              >
                <span>{c.day}</span>
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full mt-1',
                    c.workout?.type === 'climbing'
                      ? 'bg-[#F2643B]'
                      : c.workout?.type === 'strength'
                        ? 'bg-[var(--foreground)]'
                        : c.workout
                          ? 'bg-[#647D6D]'
                          : 'bg-transparent'
                  )}
                />
              </button>
            );
          })}
        </div>
      </Card>

      {/* Type Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all' as const, label: 'Все записи' },
          { key: 'strength' as const, label: 'Силовые' },
          { key: 'climbing' as const, label: 'Скалолазание' },
          { key: 'hiking' as const, label: 'Треккинг' },
          { key: 'cardio' as const, label: 'Кардио' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilterType(f.key)}
            className={cn(
              'px-3.5 py-2 rounded-[5px] text-xs font-medium border transition-colors cursor-pointer min-h-[40px]',
              filterType === f.key
                ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Workout List */}
      <div className="space-y-3">
        {filtered.map((w) => {
          const totalSets = w.exercises.reduce((acc, e) => acc + e.sets.length, 0);
          return (
            <Card
              key={w.id}
              onClick={() => openWorkoutDetails(w.id)}
              className="rounded-[6px] p-4 hover:border-[#F2643B]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                      {formatShortDateRu(w.workoutDate)}
                    </span>
                    <Badge variant={w.type === 'climbing' ? 'orange' : w.type === 'hiking' ? 'forest' : 'secondary'}>
                      {WORKOUT_TYPE_LABELS[w.type]}
                    </Badge>
                    {!w.isSynthetic ? (
                      <Badge variant="forest">Реальный пример (25.11)</Badge>
                    ) : (
                      <Badge variant="demo">Демо-данные</Badge>
                    )}
                  </div>
                  <h2 className="text-base font-bold mt-1.5">{w.title}</h2>
                  <div className="text-xs text-[var(--muted-foreground)] mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    {w.location && <span>{w.location}</span>}
                    <span>Длительность: {formatDurationRu(w.durationSeconds)}</span>
                    {w.exercises.length > 0 && <span>{w.exercises.length} упр. · {totalSets} подходов</span>}
                    {w.cardioSegments.length > 0 && (
                      <span>Кардио: {formatDurationRu(w.cardioSegments[0].durationSeconds)}</span>
                    )}
                    {w.climbingAttempts && <span>{w.climbingAttempts.length} попыток</span>}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--muted-foreground)] shrink-0 mt-1" />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export const TopoWorkoutDetails: React.FC = () => {
  const {
    workouts,
    selectedWorkoutId,
    exercises,
    setScreen,
    duplicateWorkoutToActive,
  } = usePrototypeStore();

  const workout = workouts.find((w) => w.id === selectedWorkoutId) ?? workouts[0];
  if (!workout) return null;

  const totalSets = workout.exercises.reduce((acc, e) => acc + e.sets.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" onClick={() => setScreen('history')} className="rounded-[5px] shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                {formatShortDateRu(workout.workoutDate)}
              </span>
              <Badge variant={workout.type === 'climbing' ? 'orange' : 'secondary'}>
                {WORKOUT_TYPE_LABELS[workout.type]}
              </Badge>
              {!workout.isSynthetic ? (
                <Badge variant="forest">Реальный исторический пример</Badge>
              ) : (
                <Badge variant="demo">Демо-данные</Badge>
              )}
            </div>
            <h1 className="font-topo-display text-2xl font-bold mt-1">{workout.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => duplicateWorkoutToActive(workout)} className="rounded-[5px]">
            <Copy className="h-4 w-4" />
            <span>Повторить</span>
          </Button>
          <Button onClick={() => duplicateWorkoutToActive(workout)} className="rounded-[5px]">
            <Edit3 className="h-4 w-4" />
            <span>Редактировать</span>
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Длительность</div>
          <div className="font-mono-tech text-base font-semibold mt-1">
            {formatDurationRu(workout.durationSeconds)}
          </div>
        </Card>
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Упражнений</div>
          <div className="font-mono-tech text-base font-semibold mt-1">{workout.exercises.length || '—'}</div>
        </Card>
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Рабочих подходов</div>
          <div className="font-mono-tech text-base font-semibold mt-1">{totalSets || '—'}</div>
        </Card>
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Кардио-сегменты</div>
          <div className="font-mono-tech text-base font-semibold mt-1">
            {workout.cardioSegments.length > 0
              ? formatDurationRu(workout.cardioSegments.reduce((a, c) => a + (c.durationSeconds ?? 0), 0))
              : '—'}
          </div>
        </Card>
      </div>

      {workout.notes && (
        <Card className="rounded-[6px] p-4 bg-[var(--secondary)]/30">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Заметка к тренировке
          </div>
          <p className="text-sm mt-1 leading-relaxed">{workout.notes}</p>
        </Card>
      )}

      {/* Cardio Segments */}
      {workout.cardioSegments.length > 0 && (
        <Card className="rounded-[6px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Timer className="h-4 w-4 text-[#647D6D]" />
              <span>Кардио-блок</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {workout.cardioSegments.map((seg) => (
              <div key={seg.id} className="p-3 rounded-[5px] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{seg.activityLabel}</span>
                <div className="flex flex-wrap gap-3 font-mono-tech text-xs text-[var(--muted-foreground)]">
                  {seg.durationSeconds != null && <span>{formatDurationRu(seg.durationSeconds)}</span>}
                  {seg.distanceMeters != null && <span>{(seg.distanceMeters / 1000).toFixed(1)} км</span>}
                  {seg.averageSpeedKmh != null && <span>{seg.averageSpeedKmh} км/ч</span>}
                  {seg.inclineValue != null && (
                    <span>
                      Наклон: {seg.inclineValue} {seg.inclineUnit === 'unknown' ? '(ед. не указана)' : seg.inclineUnit === 'percent' ? '%' : '°'}
                    </span>
                  )}
                  {seg.elevationGainMeters != null && <span>Набор: +{seg.elevationGainMeters} м</span>}
                  {seg.backpackWeightKg != null && <span>Рюкзак: {seg.backpackWeightKg} кг</span>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Exercises Results */}
      {workout.exercises.length > 0 && (
        <div className="space-y-3">
          {workout.exercises.map((ex, idx) => {
            const def = exercises.find((e) => e.id === ex.exerciseId);
            return (
              <Card key={ex.id} className="rounded-[6px] overflow-hidden">
                <div className="px-4 py-3 bg-[var(--secondary)]/35 border-b border-[var(--border)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">0{idx + 1}</span>
                    <h3 className="font-bold text-sm">{def?.name ?? ex.exerciseId}</h3>
                  </div>
                  <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                    {ex.sets.length} подх.
                  </span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {ex.sets.map((s) => (
                    <div key={s.id} className="px-4 py-2.5 flex items-center justify-between text-sm font-mono-tech">
                      <span className="text-xs text-[var(--muted-foreground)]">Подход {s.setNumber}</span>
                      <div className="flex flex-wrap items-center gap-3">
                        {s.platformHeightCm != null && <span>{s.platformHeightCm} см</span>}
                        {s.weightKg != null && <span>+{s.weightKg} кг</span>}
                        {s.repetitions != null && (
                          <span>
                            {s.repetitions} повт.{s.side === 'both' ? ' / стор.' : ''}
                          </span>
                        )}
                        {s.durationSeconds != null && (
                          <span>
                            {s.durationSeconds} с{s.side && s.side !== 'not_applicable' ? ` (${SIDE_LABELS[s.side]})` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {ex.notes && (
                  <div className="px-4 py-2.5 bg-[var(--background)]/60 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)] italic">
                    «{ex.notes}»
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Climbing Results if climbing workout */}
      {workout.climbingAttempts && workout.climbingAttempts.length > 0 && (
        <Card className="rounded-[6px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Попытки на маршрутах</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--border)]">
            {workout.climbingAttempts.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: a.routeColor ?? '#647D6D' }} />
                  <div>
                    <div className="font-semibold">{a.routeName || 'Без названия'}</div>
                    <div className="text-xs text-[var(--muted-foreground)]">
                      {CLIMBING_TYPE_LABELS[a.climbingType]} · Попытка #{a.attemptNumber}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech font-bold">{a.grade}</span>
                  <Badge variant={a.result === 'completed' ? 'forest' : 'outline'}>
                    {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
