import React, { useState } from 'react';
import { Check, Copy, Flag, Minus, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { SIDE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { SideValue } from '../../shared/types';

type EditableMetricField = 'repetitions' | 'weightKg' | 'durationSeconds' | 'platformHeightCm' | 'distanceMeters';

interface ActiveCell {
  exerciseRowId: string;
  setId: string;
  field: EditableMetricField;
  label: string;
  unit: string;
  stepSmall: number;
  stepLarge: number;
  min: number;
}

export const CruxActiveWorkout: React.FC = () => {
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
    setScreen,
  } = usePrototypeStore();

  const firstEx = activeWorkout.exercises[0];
  const firstSet = firstEx?.sets[2] ?? firstEx?.sets[0];

  const [selectedCell, setSelectedCell] = useState<ActiveCell | null>(
    firstEx && firstSet
      ? {
          exerciseRowId: firstEx.id,
          setId: firstSet.id,
          field: 'weightKg',
          label: 'Доп. вес',
          unit: 'кг',
          stepSmall: 2.5,
          stepLarge: 5,
          min: 0,
        }
      : null
  );

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  // Locate live value for currently focused cell
  const currentSetObj = selectedCell
    ? activeWorkout.exercises
        .find((e) => e.id === selectedCell.exerciseRowId)
        ?.sets.find((s) => s.id === selectedCell.setId)
    : undefined;

  const currentVal = selectedCell && currentSetObj ? Number(currentSetObj[selectedCell?.field] ?? 0) : 0;

  const applyDelta = (delta: number) => {
    if (!selectedCell || !currentSetObj) return;
    const next = Math.max(selectedCell.min, Math.round((currentVal + delta) * 10) / 10);
    updateSetField(selectedCell.exerciseRowId, selectedCell.setId, { [selectedCell?.field]: next });
  };

  const cycleSide = (current?: SideValue): SideValue => {
    if (current === 'both') return 'left';
    if (current === 'left') return 'right';
    return 'both';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left 8 cols: Compact Set Matrix */}
      <div className="lg:col-span-8 space-y-4">
        <div className="border border-[var(--border)] bg-[var(--card)] p-3.5 rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1">
            <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#F2643B]">
              АКТИВНЫЙ ЛОГГЕР · НАЖМИТЕ НА ЯЧЕЙКУ ДЛЯ ВВОДА С ПУЛЬТА
            </div>
            <Input
              value={activeWorkout.title}
              onChange={(e) => updateActiveTitle(e.target.value)}
              className="mt-1 font-crux-display text-xl uppercase font-bold border-transparent px-0 h-auto rounded-none focus-visible:ring-0"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="outline" className="rounded-[2px] font-mono-tech">
              {completedSets}/{totalSets}
            </Badge>
            <Button variant="forest" onClick={completeActiveWorkout} className="rounded-[2px] font-mono-tech text-xs uppercase">
              <Flag className="h-3.5 w-3.5" />
              <span>Завершить</span>
            </Button>
          </div>
        </div>

        {activeWorkout.exercises.map((row, idx) => {
          const def = exercises.find((e) => e.id === row.exerciseId);
          if (!def) return null;

          return (
            <div key={row.id} className="border border-[var(--border)] bg-[var(--card)] rounded-[2px] overflow-hidden">
              <div className="px-3.5 py-2.5 bg-[var(--secondary)]/55 border-b border-[var(--border)] flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs text-[#F2643B] font-bold">#{idx + 1}</span>
                    <h2 className="font-bold text-sm uppercase tracking-wide">{def.name}</h2>
                  </div>
                  {row.previousSummary && (
                    <div className="text-[11px] font-mono-tech text-[#647D6D] mt-0.5">{row.previousSummary}</div>
                  )}
                </div>
                <button
                  onClick={() => addSet(row.id)}
                  className="h-9 px-2.5 rounded-[2px] border border-[var(--border)] bg-[var(--card)] text-xs font-mono-tech hover:border-[#F2643B] cursor-pointer"
                >
                  + Подход
                </button>
              </div>

              {/* Compact Matrix Rows */}
              <div className="divide-y divide-[var(--border)]">
                {row.sets.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      'px-3 py-2 flex items-center gap-2 transition-colors',
                      s.isCompleted && 'bg-[#647D6D]/10'
                    )}
                  >
                    <span className="w-6 font-mono-tech text-xs text-[var(--muted-foreground)] font-semibold">
                      П{s.setNumber}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5 flex-1">
                      {def.metrics.includes('platform_height_cm') && (
                        <CellButton
                          label="Высота"
                          value={`${s.platformHeightCm ?? 0} см`}
                          active={selectedCell?.setId === s.id && selectedCell?.field === 'platformHeightCm'}
                          onClick={() =>
                            setSelectedCell({
                              exerciseRowId: row.id,
                              setId: s.id,
                              field: 'platformHeightCm',
                              label: 'Высота тумбы',
                              unit: 'см',
                              stepSmall: 5,
                              stepLarge: 10,
                              min: 10,
                            })
                          }
                        />
                      )}
                      {def.metrics.includes('weight_kg') && (
                        <CellButton
                          label="Вес"
                          value={`+${s.weightKg ?? 0} кг`}
                          active={selectedCell?.setId === s.id && selectedCell?.field === 'weightKg'}
                          onClick={() =>
                            setSelectedCell({
                              exerciseRowId: row.id,
                              setId: s.id,
                              field: 'weightKg',
                              label: 'Доп. вес',
                              unit: 'кг',
                              stepSmall: 2.5,
                              stepLarge: 5,
                              min: 0,
                            })
                          }
                        />
                      )}
                      {def.metrics.includes('repetitions') && (
                        <CellButton
                          label="Повт."
                          value={`${s.repetitions ?? 0}`}
                          active={selectedCell?.setId === s.id && selectedCell?.field === 'repetitions'}
                          onClick={() =>
                            setSelectedCell({
                              exerciseRowId: row.id,
                              setId: s.id,
                              field: 'repetitions',
                              label: 'Повторения',
                              unit: 'раз',
                              stepSmall: 1,
                              stepLarge: 2,
                              min: 1,
                            })
                          }
                        />
                      )}
                      {def.metrics.includes('duration_seconds') && (
                        <CellButton
                          label="Время"
                          value={`${s.durationSeconds ?? 0} с`}
                          active={selectedCell?.setId === s.id && selectedCell?.field === 'durationSeconds'}
                          onClick={() =>
                            setSelectedCell({
                              exerciseRowId: row.id,
                              setId: s.id,
                              field: 'durationSeconds',
                              label: 'Удержание',
                              unit: 'сек',
                              stepSmall: 5,
                              stepLarge: 15,
                              min: 5,
                            })
                          }
                        />
                      )}
                      {def.metrics.includes('side') && (
                        <button
                          onClick={() => updateSetField(row.id, s.id, { side: cycleSide(s.side) })}
                          className="h-11 px-2.5 rounded-[2px] border border-[var(--border)] bg-[var(--background)] font-mono-tech text-xs cursor-pointer"
                        >
                          {SIDE_LABELS[s.side ?? 'both']}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => duplicateSet(row.id, s.id)}
                        aria-label="Дублировать"
                        className="h-11 w-9 rounded-[2px] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {row.sets.length > 1 && (
                        <button
                          onClick={() => removeSet(row.id, s.id)}
                          aria-label="Удалить"
                          className="h-11 w-9 rounded-[2px] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => toggleSetCompleted(row.id, s.id)}
                        aria-label="Выполнено"
                        className={cn(
                          'h-11 w-11 rounded-[2px] flex items-center justify-center cursor-pointer transition-colors',
                          s.isCompleted ? 'bg-[#647D6D] text-white' : 'bg-[#F2643B] text-white'
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-3.5 py-2 border-t border-[var(--border)] bg-[var(--background)]/40">
                <Textarea
                  value={row.notes ?? ''}
                  onChange={(e) => updateExerciseNotes(row.id, e.target.value)}
                  placeholder="Заметка по технике..."
                  className="min-h-[38px] text-xs py-1.5 rounded-[2px]"
                />
              </div>
            </div>
          );
        })}

        <Button
          variant="outline"
          className="w-full h-12 rounded-[2px] border-dashed font-mono-tech text-xs uppercase"
          onClick={() => setScreen('exercise-select')}
        >
          <Plus className="h-4 w-4 text-[#F2643B]" />
          <span>Добавить упражнение из каталога</span>
        </Button>
      </div>

      {/* Right 4 cols (Desktop) / Sticky Bottom Thumb Deck (Mobile): Single-Thumb Control Pad */}
      <div className="lg:col-span-4 sticky bottom-[54px] z-10 lg:top-20 lg:bottom-auto">
        <div className="border-2 border-[var(--foreground)] bg-[var(--card)] p-4 rounded-[2px] space-y-3 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono-tech uppercase tracking-widest text-[#F2643B] font-bold">
              ПУЛЬТ ОДНОРУЧНОГО ВВОДА
            </span>
            <span className="text-[10px] font-mono-tech text-[var(--muted-foreground)]">
              {selectedCell ? selectedCell.label : 'Выберите ячейку'}
            </span>
          </div>

          {selectedCell && currentSetObj ? (
            <>
              <div className="p-3 rounded-[2px] bg-[var(--secondary)] flex items-baseline justify-between">
                <span className="text-xs text-[var(--muted-foreground)]">Подход #{currentSetObj.setNumber}</span>
                <span className="font-mono-tech text-2xl font-bold">
                  {currentVal}{' '}
                  <span className="text-xs font-normal text-[var(--muted-foreground)]">{selectedCell.unit}</span>
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <button
                  onClick={() => applyDelta(-selectedCell.stepLarge)}
                  className="h-12 rounded-[2px] border border-[var(--border)] bg-[var(--background)] font-mono-tech text-sm font-semibold hover:bg-[var(--secondary)] cursor-pointer"
                >
                  -{selectedCell.stepLarge}
                </button>
                <button
                  onClick={() => applyDelta(-selectedCell.stepSmall)}
                  className="h-12 rounded-[2px] border border-[var(--border)] bg-[var(--background)] font-mono-tech text-sm font-semibold hover:bg-[var(--secondary)] cursor-pointer flex items-center justify-center"
                >
                  <Minus className="h-4 w-4 mr-0.5" />
                  {selectedCell.stepSmall}
                </button>
                <button
                  onClick={() => applyDelta(selectedCell.stepSmall)}
                  className="h-12 rounded-[2px] border border-[var(--border)] bg-[var(--background)] font-mono-tech text-sm font-semibold hover:bg-[var(--secondary)] cursor-pointer flex items-center justify-center"
                >
                  <Plus className="h-4 w-4 mr-0.5" />
                  {selectedCell.stepSmall}
                </button>
                <button
                  onClick={() => applyDelta(selectedCell.stepLarge)}
                  className="h-12 rounded-[2px] border border-[var(--border)] bg-[var(--background)] font-mono-tech text-sm font-semibold hover:bg-[var(--secondary)] cursor-pointer"
                >
                  +{selectedCell.stepLarge}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => duplicateSet(selectedCell.exerciseRowId, selectedCell.setId)}
                  className="h-12 rounded-[2px] font-mono-tech text-xs uppercase"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Дублировать</span>
                </Button>
                <Button
                  variant={currentSetObj.isCompleted ? 'forest' : 'default'}
                  onClick={() => toggleSetCompleted(selectedCell.exerciseRowId, selectedCell.setId)}
                  className="h-12 rounded-[2px] font-mono-tech text-xs uppercase"
                >
                  <Check className="h-4 w-4" />
                  <span>{currentSetObj.isCompleted ? 'Выполнено' : 'Зачесть подход'}</span>
                </Button>
              </div>
            </>
          ) : (
            <div className="text-xs text-[var(--muted-foreground)] py-4">
              Нажмите на любую цифру в таблице слева для быстрой корректировки одним пальцем.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CellButton: React.FC<{
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
}> = ({ label, value, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      'h-11 px-2.5 rounded-[2px] border text-left transition-colors cursor-pointer min-w-[68px]',
      active
        ? 'border-[#F2643B] bg-[#F2643B]/15 ring-1 ring-[#F2643B]'
        : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--foreground)]/40'
    )}
  >
    <div className="text-[9px] font-mono-tech uppercase text-[var(--muted-foreground)] leading-none">{label}</div>
    <div className="font-mono-tech text-xs font-bold mt-0.5">{value}</div>
  </button>
);
