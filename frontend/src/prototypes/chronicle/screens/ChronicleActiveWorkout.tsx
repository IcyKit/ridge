import React, { useEffect, useState } from 'react';
import { Check, Copy, Flag, Pause, Play, Plus, RotateCcw, Timer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { SIDE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { ExerciseSet, SideValue } from '../../shared/types';

export const ChronicleActiveWorkout: React.FC = () => {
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

  // Integrated Rest Timer
  const [restSeconds, setRestSeconds] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setRestSeconds((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 90;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const bump = (rowId: string, set: ExerciseSet, field: keyof ExerciseSet, delta: number, min = 0) => {
    const cur = Number(set[field] ?? 0);
    const next = Math.max(min, Math.round((cur + delta) * 10) / 10);
    updateSetField(rowId, set.id, { [field]: next });
  };

  const cycleSide = (s?: SideValue): SideValue =>
    s === 'both' ? 'left' : s === 'left' ? 'right' : 'both';

  const mins = String(Math.floor(restSeconds / 60)).padStart(2, '0');
  const secs = String(restSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-7">
      {/* Header + Integrated Rest Timer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--foreground)]/18">
        <div className="flex-1 min-w-0">
          <div className="font-mono-tech text-xs text-[#F2643B]">ТАБЛИЦА АКТИВНОЙ ТРЕНИРОВКИ</div>
          <Input
            value={activeWorkout.title}
            onChange={(e) => updateActiveTitle(e.target.value)}
            className="mt-1 text-2xl font-bold border-transparent px-0 h-auto rounded-none focus-visible:ring-0"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Rest Timer Pill */}
          <div className="h-11 px-3 rounded-[3px] border border-[var(--border)] bg-[var(--card)] inline-flex items-center gap-2 font-mono-tech text-xs">
            <Timer className="h-3.5 w-3.5 text-[#647D6D]" />
            <span>Отдых {mins}:{secs}</span>
            <button
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? 'Пауза таймера' : 'Запуск таймера'}
              className="h-7 w-7 rounded-[2px] bg-[var(--secondary)] flex items-center justify-center cursor-pointer"
            >
              {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            <button
              onClick={() => {
                setTimerRunning(false);
                setRestSeconds(90);
              }}
              aria-label="Сброс таймера"
              className="h-7 w-7 rounded-[2px] hover:bg-[var(--secondary)] flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <Button variant="forest" onClick={completeActiveWorkout} className="rounded-[3px]">
            <Flag className="h-4 w-4" />
            <span>Завершить</span>
          </Button>
        </div>
      </div>

      {/* Hairline Table Sections */}
      <div className="space-y-8">
        {activeWorkout.exercises.map((row, idx) => {
          const def = exercises.find((e) => e.id === row.exerciseId);
          if (!def) return null;

          return (
            <section key={row.id} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--foreground)]/15">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-tech text-xs text-[#F2643B] font-semibold">0{idx + 1}</span>
                  <h2 className="text-lg font-bold">{def.name}</h2>
                </div>
                {row.previousSummary && (
                  <span className="font-mono-tech text-xs text-[#647D6D]">{row.previousSummary}</span>
                )}
              </div>

              {/* Clean Table */}
              <div className="divide-y divide-[var(--border)]">
                {row.sets.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      'py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 transition-colors',
                      s.isCompleted && 'opacity-75'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-[70px]">
                      <span className="font-mono-tech text-xs text-[var(--muted-foreground)] w-6">
                        #{s.setNumber}
                      </span>
                      {def.metrics.includes('side') && (
                        <button
                          onClick={() => updateSetField(row.id, s.id, { side: cycleSide(s.side) })}
                          className="h-9 px-2 rounded-[2px] border border-[var(--border)] font-mono-tech text-xs cursor-pointer"
                        >
                          {SIDE_LABELS[s.side ?? 'both']}
                        </button>
                      )}
                    </div>

                    {/* Direct Tap-to-Increment Chips */}
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      {def.metrics.includes('platform_height_cm') && (
                        <InlineChip
                          label="Тумба"
                          value={`${s.platformHeightCm ?? 0} см`}
                          onDec={() => bump(row.id, s, 'platformHeightCm', -5, 10)}
                          onInc={() => bump(row.id, s, 'platformHeightCm', 5, 10)}
                        />
                      )}
                      {def.metrics.includes('weight_kg') && (
                        <InlineChip
                          label="Вес"
                          value={`+${s.weightKg ?? 0} кг`}
                          onDec={() => bump(row.id, s, 'weightKg', -2.5, 0)}
                          onInc={() => bump(row.id, s, 'weightKg', 2.5, 0)}
                        />
                      )}
                      {def.metrics.includes('repetitions') && (
                        <InlineChip
                          label="Повт."
                          value={`${s.repetitions ?? 0}`}
                          onDec={() => bump(row.id, s, 'repetitions', -1, 1)}
                          onInc={() => bump(row.id, s, 'repetitions', 1, 1)}
                        />
                      )}
                      {def.metrics.includes('duration_seconds') && (
                        <InlineChip
                          label="Время"
                          value={`${s.durationSeconds ?? 0} с`}
                          onDec={() => bump(row.id, s, 'durationSeconds', -5, 5)}
                          onInc={() => bump(row.id, s, 'durationSeconds', 5, 5)}
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        onClick={() => duplicateSet(row.id, s.id)}
                        aria-label="Дублировать"
                        className="h-10 w-9 rounded-[2px] border border-[var(--border)] flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {row.sets.length > 1 && (
                        <button
                          onClick={() => removeSet(row.id, s.id)}
                          aria-label="Удалить"
                          className="h-10 w-9 rounded-[2px] border border-[var(--border)] flex items-center justify-center hover:text-[var(--destructive)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          toggleSetCompleted(row.id, s.id);
                          if (!s.isCompleted) setTimerRunning(true);
                        }}
                        aria-label="Зачесть подход"
                        className={cn(
                          'h-10 px-3 rounded-[2px] font-mono-tech text-xs font-semibold flex items-center gap-1 cursor-pointer',
                          s.isCompleted
                            ? 'bg-[#647D6D] text-white'
                            : 'bg-[#F2643B] text-white'
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{s.isCompleted ? 'Ок' : 'Зачет'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => addSet(row.id)}
                  className="text-xs font-mono-tech text-[#F2643B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>+1 подход</span>
                </button>
                <Textarea
                  value={row.notes ?? ''}
                  onChange={(e) => updateExerciseNotes(row.id, e.target.value)}
                  placeholder="Заметка по технике..."
                  className="min-h-[38px] h-[38px] py-1.5 text-xs flex-1 min-w-[200px] rounded-[2px]"
                />
              </div>
            </section>
          );
        })}
      </div>

      <Button
        variant="outline"
        className="w-full h-12 rounded-[3px] border-dashed"
        onClick={() => setScreen('exercise-select')}
      >
        <Plus className="h-4 w-4 text-[#F2643B]" />
        <span>Добавить упражнение в таблицу</span>
      </Button>
    </div>
  );
};

const InlineChip: React.FC<{
  label: string;
  value: string;
  onDec: () => void;
  onInc: () => void;
}> = ({ label, value, onDec, onInc }) => (
  <div className="inline-flex items-center h-10 rounded-[2px] border border-[var(--border)] bg-[var(--card)] font-mono-tech text-xs">
    <button onClick={onDec} className="h-full px-2.5 hover:bg-[var(--secondary)] cursor-pointer">
      −
    </button>
    <div className="px-1.5 text-center">
      <span className="text-[10px] text-[var(--muted-foreground)] mr-1">{label}</span>
      <span className="font-bold">{value}</span>
    </div>
    <button onClick={onInc} className="h-full px-2.5 hover:bg-[var(--secondary)] cursor-pointer">
      +
    </button>
  </div>
);
