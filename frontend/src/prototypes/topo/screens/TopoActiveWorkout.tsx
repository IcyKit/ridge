import React, { useState } from 'react';
import {
  Check,
  Copy,
  Flag,
  MessageSquare,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { SIDE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { ExerciseSet, SideValue } from '../../shared/types';

export const TopoActiveWorkout: React.FC = () => {
  const {
    activeWorkout,
    updateActiveTitle,
    exercises,
    toggleSetCompleted,
    updateSetField,
    duplicateSet,
    addSet,
    removeSet,
    updateExerciseNotes,
    completeActiveWorkout,
    resetActiveWorkout,
    setScreen,
  } = usePrototypeStore();

  const [openNotesId, setOpenNotesId] = useState<string | null>('awe-2');

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const cycleSide = (current?: SideValue): SideValue => {
    if (current === 'both') return 'left';
    if (current === 'left') return 'right';
    return 'both';
  };

  const stepValue = (
    exerciseRowId: string,
    set: ExerciseSet,
    field: keyof ExerciseSet,
    delta: number,
    min = 0
  ) => {
    const cur = Number(set[field] ?? 0);
    const next = Math.max(min, Math.round((cur + delta) * 10) / 10);
    updateSetField(exerciseRowId, set.id, { [field]: next });
  };

  return (
    <div className="space-y-5">
      {/* Top Session Control Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-[#F2643B]">
            <span>● Идёт тренировка</span>
            <span className="text-[var(--muted-foreground)]">·</span>
            <span className="text-[var(--muted-foreground)]">{completedSets}/{totalSets} подходов</span>
          </div>
          <Input
            value={activeWorkout.title}
            onChange={(e) => updateActiveTitle(e.target.value)}
            aria-label="Название тренировки"
            className="mt-1.5 font-topo-display text-xl sm:text-2xl font-bold border-transparent px-0 h-auto focus-visible:ring-0 focus-visible:border-b focus-visible:border-[#F2643B] rounded-none"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="icon" onClick={resetActiveWorkout} title="Сбросить демо-подходы">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button variant="forest" onClick={completeActiveWorkout} className="rounded-[5px]">
            <Flag className="h-4 w-4" />
            <span>Завершить</span>
          </Button>
        </div>
      </div>

      {/* Exercises List */}
      <div className="space-y-4">
        {activeWorkout.exercises.map((row, idx) => {
          const def = exercises.find((e) => e.id === row.exerciseId);
          if (!def) return null;
          const doneCount = row.sets.filter((s) => s.isCompleted).length;
          const isNotesOpen = openNotesId === row.id || Boolean(row.notes);

          return (
            <Card key={row.id} className="rounded-[6px] overflow-hidden">
              {/* Card Header */}
              <div className="p-4 bg-[var(--secondary)]/35 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                      0{idx + 1}
                    </span>
                    <h2 className="font-bold text-base">{def.name}</h2>
                    <Badge variant={doneCount === row.sets.length ? 'forest' : 'outline'} className="rounded-[3px] font-mono-tech text-[10px]">
                      {doneCount}/{row.sets.length}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[var(--muted-foreground)]">
                    <span>{def.muscleGroups.slice(0, 2).join(' · ')}</span>
                    {row.previousSummary && (
                      <>
                        <span>·</span>
                        <span className="font-mono-tech text-[#647D6D] font-medium">{row.previousSummary}</span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setOpenNotesId(openNotesId === row.id ? null : row.id)}
                  className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] cursor-pointer min-h-[36px]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Заметка</span>
                </button>
              </div>

              {/* Exercise Note */}
              {isNotesOpen && (
                <div className="px-4 py-2.5 bg-[var(--background)]/50 border-b border-[var(--border)]">
                  <Textarea
                    value={row.notes ?? ''}
                    onChange={(e) => updateExerciseNotes(row.id, e.target.value)}
                    placeholder="Техника, ощущения, высота опоры..."
                    className="min-h-[48px] text-xs py-2"
                  />
                </div>
              )}

              {/* Sets Rows — Adaptive per Exercise Metrics, One-Handed Gym Friendly */}
              <div className="divide-y divide-[var(--border)]">
                {row.sets.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      'p-3 sm:px-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors',
                      s.isCompleted && 'bg-[#647D6D]/10'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'h-8 w-8 rounded-[4px] flex items-center justify-center font-mono-tech text-xs font-semibold border',
                          s.isCompleted
                            ? 'bg-[#647D6D] text-white border-[#647D6D]'
                            : 'bg-[var(--secondary)] text-[var(--muted-foreground)] border-transparent'
                        )}
                      >
                        {s.setNumber}
                      </span>

                      {def.metrics.includes('side') && (
                        <button
                          onClick={() => updateSetField(row.id, s.id, { side: cycleSide(s.side) })}
                          className="h-11 px-2.5 rounded-[5px] border border-[var(--border)] bg-[var(--background)] text-xs font-medium hover:bg-[var(--secondary)] cursor-pointer"
                          title="Сменить сторону"
                        >
                          {SIDE_LABELS[s.side ?? 'both']}
                        </button>
                      )}
                    </div>

                    {/* Measurement Steppers */}
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      {def.metrics.includes('platform_height_cm') && (
                        <MetricStepper
                          label="Высота"
                          unit="см"
                          value={s.platformHeightCm ?? 0}
                          onMinus={() => stepValue(row.id, s, 'platformHeightCm', -5, 10)}
                          onPlus={() => stepValue(row.id, s, 'platformHeightCm', 5, 10)}
                        />
                      )}

                      {def.metrics.includes('weight_kg') && (
                        <MetricStepper
                          label="Доп. вес"
                          unit="кг"
                          value={s.weightKg ?? 0}
                          onMinus={() => stepValue(row.id, s, 'weightKg', -2.5, 0)}
                          onPlus={() => stepValue(row.id, s, 'weightKg', 2.5, 0)}
                        />
                      )}

                      {def.metrics.includes('repetitions') && (
                        <MetricStepper
                          label="Повторы"
                          unit="раз"
                          value={s.repetitions ?? 0}
                          onMinus={() => stepValue(row.id, s, 'repetitions', -1, 1)}
                          onPlus={() => stepValue(row.id, s, 'repetitions', 1, 1)}
                        />
                      )}

                      {def.metrics.includes('duration_seconds') && (
                        <MetricStepper
                          label="Время"
                          unit="сек"
                          value={s.durationSeconds ?? 0}
                          onMinus={() => stepValue(row.id, s, 'durationSeconds', -5, 5)}
                          onPlus={() => stepValue(row.id, s, 'durationSeconds', 5, 5)}
                        />
                      )}

                      {def.metrics.includes('distance_meters') && (
                        <MetricStepper
                          label="Дист."
                          unit="м"
                          value={s.distanceMeters ?? 0}
                          onMinus={() => stepValue(row.id, s, 'distanceMeters', -5, 5)}
                          onPlus={() => stepValue(row.id, s, 'distanceMeters', 5, 5)}
                        />
                      )}
                    </div>

                    {/* Right-Thumb Zone Actions */}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        onClick={() => duplicateSet(row.id, s.id)}
                        aria-label="Дублировать подход"
                        title="Дублировать подход"
                        className="h-11 w-10 rounded-[5px] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      {row.sets.length > 1 && (
                        <button
                          onClick={() => removeSet(row.id, s.id)}
                          aria-label="Удалить подход"
                          title="Удалить подход"
                          className="h-11 w-10 rounded-[5px] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--secondary)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => toggleSetCompleted(row.id, s.id)}
                        aria-label={s.isCompleted ? 'Снять отметку' : 'Отметить подход выполненным'}
                        className={cn(
                          'h-11 w-12 rounded-[5px] flex items-center justify-center transition-all cursor-pointer font-semibold',
                          s.isCompleted
                            ? 'bg-[#647D6D] text-white'
                            : 'bg-[#F2643B] text-white hover:opacity-90'
                        )}
                      >
                        <Check className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Card Footer */}
              <div className="px-4 py-2.5 bg-[var(--background)]/40 border-t border-[var(--border)] flex items-center justify-between">
                <button
                  onClick={() => addSet(row.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2643B] hover:underline py-1.5 cursor-pointer min-h-[36px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Добавить подход</span>
                </button>
                <span className="text-[11px] text-[var(--muted-foreground)] font-mono-tech">
                  {def.unilateralMode !== 'none' ? 'Унилатеральный учёт' : 'Билатерально'}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add Exercise CTA */}
      <Button
        variant="outline"
        size="lg"
        className="w-full rounded-[6px] border-dashed h-14 text-base"
        onClick={() => setScreen('exercise-select')}
      >
        <Plus className="h-5 w-5 text-[#F2643B]" />
        <span>Добавить упражнение из каталога</span>
      </Button>
    </div>
  );
};

interface MetricStepperProps {
  label: string;
  unit: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
}

const MetricStepper: React.FC<MetricStepperProps> = ({ label, unit, value, onMinus, onPlus }) => (
  <div className="inline-flex items-center rounded-[5px] border border-[var(--border)] bg-[var(--background)] h-11">
    <button
      type="button"
      onClick={onMinus}
      aria-label={`Уменьшить ${label}`}
      className="h-full w-9 flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] rounded-l-[5px] cursor-pointer"
    >
      <Minus className="h-3.5 w-3.5" />
    </button>
    <div className="px-2 text-center min-w-[66px]">
      <div className="text-[9px] uppercase tracking-wider text-[var(--muted-foreground)] leading-none">
        {label}
      </div>
      <div className="font-mono-tech text-sm font-semibold leading-tight mt-0.5">
        {value} <span className="text-[10px] font-normal text-[var(--muted-foreground)]">{unit}</span>
      </div>
    </div>
    <button
      type="button"
      onClick={onPlus}
      aria-label={`Увеличить ${label}`}
      className="h-full w-9 flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] rounded-r-[5px] cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
    </button>
  </div>
);
