import React, { useMemo, useState } from 'react';
import { ArrowLeft, Copy, Edit3 } from 'lucide-react';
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

export const ChronicleHistory: React.FC = () => {
  const { workouts, openWorkoutDetails } = usePrototypeStore();
  const [filter, setFilter] = useState<'all' | WorkoutType>('all');

  const filtered = useMemo(
    () => (filter === 'all' ? workouts : workouts.filter((w) => w.type === filter)),
    [workouts, filter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[var(--foreground)]/18">
        <div>
          <h1 className="text-2xl font-bold">Хроника тренировок</h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Сплошной табличный реестр</p>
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
                'px-3 py-1.5 rounded-[2px] border text-xs font-medium cursor-pointer',
                filter === f.id
                  ? 'border-[#F2643B] text-[#F2643B] bg-[#F2643B]/8'
                  : 'border-[var(--border)] text-[var(--muted-foreground)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {filtered.map((w) => {
          const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
          return (
            <button
              key={w.id}
              onClick={() => openWorkoutDetails(w.id)}
              className="w-full py-3.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-[var(--secondary)]/45 cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono-tech text-xs text-[var(--muted-foreground)] w-24 shrink-0">
                  {formatShortDateRu(w.workoutDate)}
                </span>
                <span className="font-bold text-sm">{w.title}</span>
                {!w.isSynthetic ? (
                  <Badge variant="forest" className="rounded-[2px] text-[10px]">Реальный факт</Badge>
                ) : (
                  <Badge variant="demo" className="rounded-[2px] text-[10px]">Демо</Badge>
                )}
              </div>
              <div className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                {WORKOUT_TYPE_LABELS[w.type]} · {formatDurationRu(w.durationSeconds)}
                {totalSets > 0 && ` · ${totalSets} подх.`}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ChronicleWorkoutDetails: React.FC = () => {
  const { workouts, selectedWorkoutId, exercises, setScreen, duplicateWorkoutToActive } =
    usePrototypeStore();
  const workout = workouts.find((w) => w.id === selectedWorkoutId) ?? workouts[0];
  if (!workout) return null;

  const totalSets = workout.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--foreground)]/18">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" onClick={() => setScreen('history')} className="rounded-[3px]">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs text-[var(--muted-foreground)]">
              <span>{formatShortDateRu(workout.workoutDate)}</span>
              <span>·</span>
              <span>{WORKOUT_TYPE_LABELS[workout.type]}</span>
              {!workout.isSynthetic ? (
                <Badge variant="forest" className="rounded-[2px]">Реальный пример (25.11)</Badge>
              ) : (
                <Badge variant="demo" className="rounded-[2px]">Демо-данные</Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold mt-1">{workout.title}</h1>
            <div className="text-xs font-mono-tech text-[var(--muted-foreground)] mt-1">
              Время: {formatDurationRu(workout.durationSeconds)} · Упр.: {workout.exercises.length || '—'} · Подх.: {totalSets || '—'}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => duplicateWorkoutToActive(workout)} className="rounded-[3px]">
            <Copy className="h-4 w-4" />
            <span>Повторить</span>
          </Button>
          <Button onClick={() => duplicateWorkoutToActive(workout)} className="rounded-[3px]">
            <Edit3 className="h-4 w-4" />
            <span>Править</span>
          </Button>
        </div>
      </div>

      {workout.cardioSegments.map((c) => (
        <div key={c.id} className="py-3 border-y border-[var(--border)] flex flex-wrap justify-between text-sm">
          <span className="font-semibold">{c.activityLabel}</span>
          <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
            {formatDurationRu(c.durationSeconds)}
            {c.averageSpeedKmh != null && ` · ${c.averageSpeedKmh} км/ч`}
            {c.inclineValue != null && ` · Наклон ${c.inclineValue} (ед. не указана)`}
          </span>
        </div>
      ))}

      <div className="space-y-6">
        {workout.exercises.map((ex, i) => {
          const def = exercises.find((e) => e.id === ex.exerciseId);
          return (
            <div key={ex.id} className="space-y-2">
              <div className="flex justify-between items-baseline border-b border-[var(--border)] pb-1.5">
                <h2 className="font-bold text-base">
                  {i + 1}. {def?.name ?? ex.exerciseId}
                </h2>
                <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">{ex.sets.length} подх.</span>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {ex.sets.map((s) => (
                  <div key={s.id} className="py-1.5 flex justify-between font-mono-tech text-xs">
                    <span className="text-[var(--muted-foreground)]">Подход {s.setNumber}</span>
                    <span>
                      {[
                        s.platformHeightCm != null ? `${s.platformHeightCm} см` : null,
                        s.weightKg != null ? `+${s.weightKg} кг` : null,
                        s.repetitions != null ? `${s.repetitions} повт.` : null,
                        s.durationSeconds != null ? `${s.durationSeconds} с` : null,
                        s.side && s.side !== 'not_applicable' ? SIDE_LABELS[s.side] : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                ))}
              </div>
              {ex.notes && <p className="text-xs text-[var(--muted-foreground)] italic">«{ex.notes}»</p>}
            </div>
          );
        })}
      </div>

      {workout.climbingAttempts && workout.climbingAttempts.length > 0 && (
        <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {workout.climbingAttempts.map((a) => (
            <div key={a.id} className="py-2 flex justify-between text-xs">
              <span>
                <strong className="font-mono-tech mr-2">{a.grade}</strong>
                {a.routeName} ({CLIMBING_TYPE_LABELS[a.climbingType]})
              </span>
              <span className={a.result === 'completed' ? 'text-[#647D6D] font-bold' : 'text-[var(--muted-foreground)]'}>
                {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
