import React, { useState } from 'react';
import {
  ArrowDown,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flag,
  Minus,
  Plus,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { SIDE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { ExerciseSet, SideValue, WorkoutExercise } from '../../shared/types';

export const GraniteActiveWorkout: React.FC = () => {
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
    removeExerciseFromActive,
    restoreWorkoutExercises,
    completeActiveWorkout,
    setScreen,
  } = usePrototypeStore();

  const [expandedId, setExpandedId] = useState<string>(
    activeWorkout.exercises[0]?.id ?? ''
  );
  const [undoSnapshot, setUndoSnapshot] = useState<{
    name: string;
    exercises: WorkoutExercise[];
  } | null>(null);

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

  const cycleSide = (current?: SideValue): SideValue =>
    current === 'both' ? 'left' : current === 'left' ? 'right' : 'both';

  const handleDeleteExercise = (row: WorkoutExercise, name: string, idx: number) => {
    setUndoSnapshot({ name, exercises: activeWorkout.exercises });
    const remaining = activeWorkout.exercises.filter((e) => e.id !== row.id);
    removeExerciseFromActive(row.id);
    if (expandedId === row.id) {
      const nextTarget = remaining[idx] ?? remaining[idx - 1];
      setExpandedId(nextTarget?.id ?? '');
    }
  };

  const handleUndoDelete = () => {
    if (!undoSnapshot) return;
    restoreWorkoutExercises(undoSnapshot.exercises);
    setUndoSnapshot(null);
  };

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-[#F2643B]">
            <span>● Активная тренировка</span>
            <span className="text-[var(--muted-foreground)]">
              · {completedSets}/{totalSets} подх.
            </span>
          </div>
          <Input
            value={activeWorkout.title}
            onChange={(e) => updateActiveTitle(e.target.value)}
            aria-label="Название тренировки"
            className="mt-1 font-topo-display text-xl sm:text-2xl font-extrabold border-transparent px-0 h-auto rounded-none focus-visible:ring-0"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={() => setScreen('exercise-select')}
            className="rounded-full bg-[var(--card)]"
          >
            <Plus className="h-4 w-4 text-[#F2643B]" />
            <span>Упражнение</span>
          </Button>
          <Button variant="forest" onClick={completeActiveWorkout} className="rounded-full">
            <Flag className="h-4 w-4" />
            <span>Завершить</span>
          </Button>
        </div>
      </div>

      {/* Undo Exercise Removal Banner */}
      {undoSnapshot && (
        <div className="rounded-2xl border border-[#F2643B]/40 bg-[var(--card)] px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <span>
            Упражнение <strong>«{undoSnapshot.name}»</strong> удалено из тренировки
          </span>
          <button
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1.5 font-semibold text-[#F2643B] hover:underline cursor-pointer shrink-0 py-1 px-2"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Отменить</span>
          </button>
        </div>
      )}

      {/* Vertical Accordion Exercise List (Zero Horizontal Scroll) */}
      {activeWorkout.exercises.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-3">
          <p className="text-sm text-[var(--muted-foreground)]">
            В тренировке пока нет упражнений
          </p>
          <Button onClick={() => setScreen('exercise-select')} className="rounded-full">
            <Plus className="h-4 w-4" />
            <span>Добавить из каталога</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {activeWorkout.exercises.map((row, idx) => {
            const def = exercises.find((e) => e.id === row.exerciseId);
            if (!def) return null;
            const isExpanded = expandedId === row.id;
            const doneCount = row.sets.filter((s) => s.isCompleted).length;
            const allDone = doneCount === row.sets.length && row.sets.length > 0;
            const nextRow = activeWorkout.exercises[idx + 1];

            return (
              <div
                key={row.id}
                className={cn(
                  'rounded-[20px] border bg-[var(--card)] transition-all overflow-hidden',
                  isExpanded
                    ? 'border-[#647D6D]/55 shadow-sm'
                    : 'border-[var(--border)] hover:border-[#647D6D]/40'
                )}
              >
                {/* Card Header with Top-Right Delete Icon */}
                <div className="p-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? '' : row.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                  >
                    <span
                      className={cn(
                        'h-9 w-9 rounded-full flex items-center justify-center font-mono-tech text-xs font-bold shrink-0',
                        allDone
                          ? 'bg-[#647D6D] text-white'
                          : isExpanded
                            ? 'bg-[var(--foreground)] text-[var(--background)]'
                            : 'bg-[var(--secondary)] text-[var(--muted-foreground)]'
                      )}
                    >
                      {allDone ? <Check className="h-4 w-4" /> : `0${idx + 1}`}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-topo-display text-base sm:text-lg font-bold leading-snug">
                          {def.name}
                        </h2>
                        <Badge
                          variant={allDone ? 'forest' : 'outline'}
                          className="rounded-full font-mono-tech text-[10px]"
                        >
                          {doneCount}/{row.sets.length}
                        </Badge>
                      </div>
                      <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                        {row.previousSummary ? (
                          <span className="font-mono-tech text-[#647D6D]">{row.previousSummary}</span>
                        ) : (
                          def.equipment
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Top-right controls: Delete exercise + Expand/Collapse */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDeleteExercise(row, def.name, idx)}
                      aria-label={`Удалить упражнение ${def.name}`}
                      title="Удалить упражнение из тренировки"
                      className="h-10 w-10 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--secondary)] cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? '' : row.id)}
                      aria-label={isExpanded ? 'Свернуть упражнение' : 'Раскрыть упражнение'}
                      className="h-10 w-10 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Stage */}
                {isExpanded && (
                  <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-1 space-y-3 border-t border-[var(--border)]">
                    <div className="space-y-2.5 pt-2">
                      {row.sets.map((s) => (
                        <div
                          key={s.id}
                          className={cn(
                            'p-3 sm:p-3.5 rounded-2xl border transition-all space-y-2.5',
                            s.isCompleted
                              ? 'bg-[#647D6D]/12 border-[#647D6D]/45'
                              : 'bg-[var(--background)]/75 border-[var(--border)]'
                          )}
                        >
                          {/* Row 1: Complete circle, Set #, Side pill, Duplicate/Delete Set */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => toggleSetCompleted(row.id, s.id)}
                                aria-label="Отметить подход выполненным"
                                className={cn(
                                  'h-11 w-11 rounded-full flex items-center justify-center font-mono-tech text-sm font-bold cursor-pointer transition-all shrink-0',
                                  s.isCompleted
                                    ? 'bg-[#647D6D] text-white'
                                    : 'border-2 border-[#F2643B] text-[#F2643B] hover:bg-[#F2643B] hover:text-white'
                                )}
                              >
                                {s.isCompleted ? <Check className="h-5 w-5" /> : s.setNumber}
                              </button>
                              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                                Подход {s.setNumber}
                              </span>
                              {def.metrics.includes('side') && (
                                <button
                                  type="button"
                                  onClick={() => updateSetField(row.id, s.id, { side: cycleSide(s.side) })}
                                  className="h-9 px-3 rounded-full border border-[var(--border)] bg-[var(--card)] text-xs font-semibold cursor-pointer"
                                >
                                  {SIDE_LABELS[s.side ?? 'both']}
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => duplicateSet(row.id, s.id)}
                                aria-label="Дублировать подход"
                                className="h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              {row.sets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeSet(row.id, s.id)}
                                  aria-label="Удалить подход"
                                  className="h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:text-[var(--destructive)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Full-width ergonomic metric steppers */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {def.metrics.includes('platform_height_cm') && (
                              <PillStepper
                                label="Высота"
                                val={`${s.platformHeightCm ?? 0} см`}
                                onMinus={() => stepValue(row.id, s, 'platformHeightCm', -5, 10)}
                                onPlus={() => stepValue(row.id, s, 'platformHeightCm', 5, 10)}
                              />
                            )}
                            {def.metrics.includes('weight_kg') && (
                              <PillStepper
                                label="Доп. вес"
                                val={`+${s.weightKg ?? 0} кг`}
                                onMinus={() => stepValue(row.id, s, 'weightKg', -2.5, 0)}
                                onPlus={() => stepValue(row.id, s, 'weightKg', 2.5, 0)}
                              />
                            )}
                            {def.metrics.includes('repetitions') && (
                              <PillStepper
                                label="Повторы"
                                val={`${s.repetitions ?? 0}`}
                                onMinus={() => stepValue(row.id, s, 'repetitions', -1, 1)}
                                onPlus={() => stepValue(row.id, s, 'repetitions', 1, 1)}
                              />
                            )}
                            {def.metrics.includes('duration_seconds') && (
                              <PillStepper
                                label="Время"
                                val={`${s.durationSeconds ?? 0} с`}
                                onMinus={() => stepValue(row.id, s, 'durationSeconds', -5, 5)}
                                onPlus={() => stepValue(row.id, s, 'durationSeconds', 5, 5)}
                              />
                            )}
                            {def.metrics.includes('distance_meters') && (
                              <PillStepper
                                label="Дистанция"
                                val={`${s.distanceMeters ?? 0} м`}
                                onMinus={() => stepValue(row.id, s, 'distanceMeters', -5, 5)}
                                onPlus={() => stepValue(row.id, s, 'distanceMeters', 5, 5)}
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => addSet(row.id)}
                        className="rounded-full w-full sm:w-auto"
                      >
                        <Plus className="h-4 w-4 text-[#F2643B]" />
                        <span>Добавить подход</span>
                      </Button>

                      {nextRow && (
                        <Button
                          type="button"
                          onClick={() => setExpandedId(nextRow.id)}
                          className="rounded-full w-full sm:w-auto"
                        >
                          <span>Следующее упражнение</span>
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <Textarea
                      value={row.notes ?? ''}
                      onChange={(e) => updateExerciseNotes(row.id, e.target.value)}
                      placeholder="Заметка по технике и ощущениям..."
                      className="rounded-2xl min-h-[56px]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const PillStepper: React.FC<{
  label: string;
  val: string;
  onMinus: () => void;
  onPlus: () => void;
}> = ({ label, val, onMinus, onPlus }) => (
  <div className="flex items-center justify-between rounded-full border border-[var(--border)] bg-[var(--card)] h-11 px-1.5">
    <button
      type="button"
      onClick={onMinus}
      aria-label={`Уменьшить ${label}`}
      className="h-9 w-10 rounded-full flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer shrink-0"
    >
      <Minus className="h-4 w-4" />
    </button>
    <div className="px-2 text-center">
      <div className="text-[9px] uppercase tracking-wider text-[var(--muted-foreground)] leading-none">
        {label}
      </div>
      <div className="font-mono-tech text-xs font-bold mt-0.5">{val}</div>
    </div>
    <button
      type="button"
      onClick={onPlus}
      aria-label={`Увеличить ${label}`}
      className="h-9 w-10 rounded-full flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer shrink-0"
    >
      <Plus className="h-4 w-4" />
    </button>
  </div>
);
