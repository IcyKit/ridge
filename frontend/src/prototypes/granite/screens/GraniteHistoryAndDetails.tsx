import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Copy, Edit3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

export const GraniteHistory: React.FC = () => {
  const { workouts, openWorkoutDetails } = usePrototypeStore();
  const [filter, setFilter] = useState<'all' | WorkoutType>('all');

  const filtered = useMemo(
    () => (filter === 'all' ? workouts : workouts.filter((w) => w.type === filter)),
    [workouts, filter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-topo-display text-2xl font-extrabold">Лента тренировок</h1>
          <p className="text-xs text-[var(--muted-foreground)]">Хронология сессий ноября 2026</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'Все' },
            { id: 'strength' as const, label: 'Силовые' },
            { id: 'climbing' as const, label: 'Скалы' },
            { id: 'hiking' as const, label: 'Треккинг' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                'px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer min-h-[40px]',
                filter === f.id
                  ? 'bg-[#647D6D] text-white border-[#647D6D]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((w) => {
          const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
          return (
            <button
              key={w.id}
              onClick={() => openWorkoutDetails(w.id)}
              className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 text-left hover:border-[#647D6D] transition-all flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                    {formatShortDateRu(w.workoutDate)}
                  </span>
                  <Badge variant="outline" className="rounded-full text-[10px]">
                    {WORKOUT_TYPE_LABELS[w.type]}
                  </Badge>
                  {!w.isSynthetic ? (
                    <Badge variant="forest" className="rounded-full text-[10px]">Реальный пример</Badge>
                  ) : (
                    <Badge variant="demo" className="rounded-full text-[10px]">Демо</Badge>
                  )}
                </div>
                <h2 className="font-bold text-lg mt-2">{w.title}</h2>
                {w.location && <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{w.location}</div>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)]">
                <span>
                  {w.exercises.length > 0 && `${w.exercises.length} упр. · ${totalSets} подх.`}
                  {w.climbingAttempts && `${w.climbingAttempts.length} попыток`}
                  {w.cardioSegments.length > 0 && ` · Кардио ${formatDurationRu(w.cardioSegments[0].durationSeconds)}`}
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#647D6D]" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const GraniteWorkoutDetails: React.FC = () => {
  const { workouts, selectedWorkoutId, exercises, setScreen, duplicateWorkoutToActive } =
    usePrototypeStore();
  const workout = workouts.find((w) => w.id === selectedWorkoutId) ?? workouts[0];
  if (!workout) return null;

  const totalSets = workout.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" onClick={() => setScreen('history')} className="rounded-full">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                {formatShortDateRu(workout.workoutDate)}
              </span>
              {!workout.isSynthetic ? (
                <Badge variant="forest" className="rounded-full">Реальный пример (25.11)</Badge>
              ) : (
                <Badge variant="demo" className="rounded-full">Демо-данные</Badge>
              )}
            </div>
            <h1 className="font-topo-display text-2xl font-extrabold mt-1">{workout.title}</h1>
            <div className="text-xs text-[var(--muted-foreground)] mt-1">
              Длительность: {formatDurationRu(workout.durationSeconds)} · Упражнений: {workout.exercises.length || '—'} · Подходов: {totalSets || '—'}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => duplicateWorkoutToActive(workout)} className="rounded-full">
            <Copy className="h-4 w-4" />
            <span>Повторить</span>
          </Button>
          <Button onClick={() => duplicateWorkoutToActive(workout)} className="rounded-full">
            <Edit3 className="h-4 w-4" />
            <span>Редактировать</span>
          </Button>
        </div>
      </div>

      {workout.cardioSegments.map((c) => (
        <div key={c.id} className="rounded-[18px] bg-[#647D6D]/12 border border-[#647D6D]/30 p-4 flex flex-wrap justify-between gap-2 text-sm">
          <span className="font-bold">{c.activityLabel}</span>
          <span className="font-mono-tech text-xs">
            {formatDurationRu(c.durationSeconds)}
            {c.averageSpeedKmh != null && ` · ${c.averageSpeedKmh} км/ч`}
            {c.inclineValue != null && ` · Наклон ${c.inclineValue} (ед. не указана)`}
          </span>
        </div>
      ))}

      <div className="space-y-3">
        {workout.exercises.map((ex, i) => {
          const def = exercises.find((e) => e.id === ex.exerciseId);
          return (
            <div key={ex.id} className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-base">
                  {i + 1}. {def?.name ?? ex.exerciseId}
                </h2>
                <Badge variant="outline" className="rounded-full">{ex.sets.length} подх.</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {ex.sets.map((s) => (
                  <div key={s.id} className="px-3 py-2 rounded-xl bg-[var(--secondary)]/60 font-mono-tech text-xs">
                    <span className="text-[var(--muted-foreground)] mr-1.5">#{s.setNumber}</span>
                    {[
                      s.platformHeightCm != null ? `${s.platformHeightCm} см` : null,
                      s.weightKg != null ? `+${s.weightKg} кг` : null,
                      s.repetitions != null ? `${s.repetitions} повт.` : null,
                      s.durationSeconds != null ? `${s.durationSeconds} с` : null,
                      s.side && s.side !== 'not_applicable' ? SIDE_LABELS[s.side] : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                ))}
              </div>
              {ex.notes && <p className="text-xs text-[var(--muted-foreground)] italic">«{ex.notes}»</p>}
            </div>
          );
        })}
      </div>

      {workout.climbingAttempts && workout.climbingAttempts.length > 0 && (
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
          {workout.climbingAttempts.map((a) => (
            <div key={a.id} className="flex justify-between items-center py-1.5 text-sm">
              <span>
                <strong className="font-mono-tech mr-2">{a.grade}</strong>
                {a.routeName} ({CLIMBING_TYPE_LABELS[a.climbingType]})
              </span>
              <Badge variant={a.result === 'completed' ? 'forest' : 'outline'} className="rounded-full">
                {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
