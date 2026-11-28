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
import { Workout, WorkoutType } from '../../shared/types';

export const CruxHistory: React.FC = () => {
  const { workouts, selectedWorkoutId, openWorkoutDetails, setScreen } = usePrototypeStore();
  const [filter, setFilter] = useState<'all' | WorkoutType>('all');
  const [inspectorId, setInspectorId] = useState<string>(selectedWorkoutId || 'w-2026-11-25-core');

  const filtered = useMemo(
    () => (filter === 'all' ? workouts : workouts.filter((w) => w.type === filter)),
    [workouts, filter]
  );

  const activeDetail = workouts.find((w) => w.id === inspectorId) ?? filtered[0] ?? workouts[0];

  const handleSelectRow = (id: string) => {
    setInspectorId(id);
    if (window.innerWidth < 1024) {
      openWorkoutDetails(id);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-crux-display text-2xl font-bold uppercase">ЖУРНАЛ ТРЕНИРОВОК</h1>
          <div className="text-xs font-mono-tech text-[var(--muted-foreground)]">
            Выберите запись для просмотра протокола подходов
          </div>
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
                'h-9 px-3 rounded-[2px] border font-mono-tech text-xs uppercase cursor-pointer',
                filter === f.id
                  ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                  : 'border-[var(--border)] bg-[var(--background)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Split Master-Detail Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 border border-[var(--border)] bg-[var(--card)] rounded-[2px] divide-y divide-[var(--border)]">
          {filtered.map((w) => {
            const selected = activeDetail?.id === w.id;
            return (
              <button
                key={w.id}
                onClick={() => handleSelectRow(w.id)}
                className={cn(
                  'w-full p-3.5 text-left transition-colors cursor-pointer border-l-4',
                  selected
                    ? 'border-l-[#F2643B] bg-[var(--secondary)]/55'
                    : 'border-l-transparent hover:bg-[var(--secondary)]/30'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                    {formatShortDateRu(w.workoutDate)}
                  </span>
                  {!w.isSynthetic ? (
                    <Badge variant="forest" className="rounded-[2px] text-[10px]">Реальный факт</Badge>
                  ) : (
                    <Badge variant="demo" className="rounded-[2px] text-[10px]">Демо</Badge>
                  )}
                </div>
                <div className="font-bold text-sm mt-1">{w.title}</div>
                <div className="text-[11px] font-mono-tech text-[var(--muted-foreground)] mt-1">
                  {WORKOUT_TYPE_LABELS[w.type]} · {formatDurationRu(w.durationSeconds)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Desktop Live Inspector */}
        <div className="hidden lg:block lg:col-span-7">
          {activeDetail && <CruxDetailPanel workout={activeDetail} onBack={() => setScreen('history')} showBack={false} />}
        </div>
      </div>
    </div>
  );
};

export const CruxWorkoutDetails: React.FC = () => {
  const { workouts, selectedWorkoutId, setScreen } = usePrototypeStore();
  const workout = workouts.find((w) => w.id === selectedWorkoutId) ?? workouts[0];
  if (!workout) return null;
  return <CruxDetailPanel workout={workout} onBack={() => setScreen('history')} showBack />;
};

const CruxDetailPanel: React.FC<{ workout: Workout; onBack: () => void; showBack: boolean }> = ({
  workout,
  onBack,
  showBack,
}) => {
  const { exercises, duplicateWorkoutToActive } = usePrototypeStore();
  const totalSets = workout.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <div className="border border-[var(--border)] bg-[var(--card)] rounded-[2px] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="flex items-start gap-2.5">
          {showBack && (
            <Button variant="outline" size="icon" onClick={onBack} className="rounded-[2px]">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs text-[var(--muted-foreground)]">
              <span>{formatShortDateRu(workout.workoutDate)}</span>
              <span>·</span>
              <span>{WORKOUT_TYPE_LABELS[workout.type]}</span>
              {!workout.isSynthetic ? (
                <Badge variant="forest" className="rounded-[2px]">Реальный пример</Badge>
              ) : (
                <Badge variant="demo" className="rounded-[2px]">Демо</Badge>
              )}
            </div>
            <h2 className="font-crux-display text-2xl font-bold uppercase mt-1">{workout.title}</h2>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => duplicateWorkoutToActive(workout)}
            className="rounded-[2px] font-mono-tech text-xs uppercase"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Дубль</span>
          </Button>
          <Button
            onClick={() => duplicateWorkoutToActive(workout)}
            className="rounded-[2px] font-mono-tech text-xs uppercase"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Править</span>
          </Button>
        </div>
      </div>

      {/* Telemetry Row */}
      <div className="grid grid-cols-3 gap-2 font-mono-tech text-xs">
        <div className="p-2.5 bg-[var(--secondary)]/60 rounded-[2px]">
          <div className="text-[10px] text-[var(--muted-foreground)]">ВРЕМЯ</div>
          <div className="font-bold mt-0.5">{formatDurationRu(workout.durationSeconds)}</div>
        </div>
        <div className="p-2.5 bg-[var(--secondary)]/60 rounded-[2px]">
          <div className="text-[10px] text-[var(--muted-foreground)]">УПРАЖНЕНИЙ</div>
          <div className="font-bold mt-0.5">{workout.exercises.length || '—'}</div>
        </div>
        <div className="p-2.5 bg-[var(--secondary)]/60 rounded-[2px]">
          <div className="text-[10px] text-[var(--muted-foreground)]">ПОДХОДЫ</div>
          <div className="font-bold mt-0.5">{totalSets || '—'}</div>
        </div>
      </div>

      {workout.cardioSegments.map((c) => (
        <div key={c.id} className="p-3 border border-[#647D6D]/40 bg-[#647D6D]/10 rounded-[2px] text-xs font-mono-tech flex flex-wrap justify-between gap-2">
          <span className="font-bold">{c.activityLabel}</span>
          <span>
            {formatDurationRu(c.durationSeconds)}
            {c.averageSpeedKmh != null && ` · ${c.averageSpeedKmh} км/ч`}
            {c.inclineValue != null && ` · Наклон ${c.inclineValue}`}
            {c.elevationGainMeters != null && ` · +${c.elevationGainMeters} м`}
          </span>
        </div>
      ))}

      {workout.exercises.map((ex, i) => {
        const def = exercises.find((e) => e.id === ex.exerciseId);
        return (
          <div key={ex.id} className="border border-[var(--border)] rounded-[2px]">
            <div className="px-3 py-2 bg-[var(--secondary)]/45 border-b border-[var(--border)] flex justify-between text-xs font-bold">
              <span>
                {i + 1}. {def?.name ?? ex.exerciseId}
              </span>
              <span className="font-mono-tech text-[var(--muted-foreground)]">{ex.sets.length} подх.</span>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {ex.sets.map((s) => (
                <div key={s.id} className="px-3 py-1.5 flex justify-between font-mono-tech text-xs">
                  <span className="text-[var(--muted-foreground)]">П{s.setNumber}</span>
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
            {ex.notes && (
              <div className="px-3 py-2 text-xs text-[var(--muted-foreground)] border-t border-[var(--border)] italic">
                {ex.notes}
              </div>
            )}
          </div>
        );
      })}

      {workout.climbingAttempts && workout.climbingAttempts.length > 0 && (
        <div className="border border-[var(--border)] rounded-[2px] divide-y divide-[var(--border)]">
          {workout.climbingAttempts.map((a) => (
            <div key={a.id} className="px-3 py-2 flex items-center justify-between text-xs">
              <span>
                <strong className="font-mono-tech mr-2">{a.grade}</strong>
                {a.routeName} ({CLIMBING_TYPE_LABELS[a.climbingType]})
              </span>
              <Badge variant={a.result === 'completed' ? 'forest' : 'outline'} className="rounded-[2px]">
                {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
