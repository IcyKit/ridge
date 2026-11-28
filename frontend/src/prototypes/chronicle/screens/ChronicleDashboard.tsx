import React from 'react';
import { ArrowRight, HeartPulse, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  TODAY_LABEL,
  WORKOUT_TYPE_LABELS,
  formatDurationRu,
  formatShortDateRu,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

// Deterministic 12-week synthetic consistency heatmap (84 days, demo only)
const HEATMAP_CELLS = Array.from({ length: 84 }, (_, i) => {
  if (i === 82) return 3; // 27.11 climbing
  if (i === 80) return 3; // 25.11 real fixture
  if (i === 78) return 2; // 23.11 hiking
  if (i === 83) return 2; // 28.11 active
  const v = (i * 7 + 3) % 11;
  if (v === 0 || v === 4) return 3;
  if (v === 2 || v === 6 || v === 9) return 2;
  if (v === 1) return 1;
  return 0;
});

export const ChronicleDashboard: React.FC = () => {
  const { setScreen, activeWorkout, workouts, openWorkoutDetails, todayRecovery, bodyMetrics } =
    usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const latestWeight = bodyMetrics[bodyMetrics.length - 1];

  return (
    <div className="space-y-8">
      {/* Typographic Editorial Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--foreground)]/18">
        <div>
          <div className="font-mono-tech text-xs text-[var(--muted-foreground)]">{TODAY_LABEL}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-1">
            Тренировочная хроника
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setScreen('recovery')}
            className="h-11 px-4 rounded-[3px] border border-[var(--border)] text-xs font-medium inline-flex items-center gap-2 hover:bg-[var(--secondary)] cursor-pointer"
          >
            <HeartPulse className="h-4 w-4 text-[#647D6D]" />
            <span>
              Сон {todayRecovery.sleepDurationMinutes ? `${(todayRecovery.sleepDurationMinutes / 60).toFixed(1)}ч` : '—'} · Пальцы ок
            </span>
          </button>
          <button
            onClick={() => setScreen('active-workout')}
            className="h-11 px-5 rounded-[3px] bg-[#F2643B] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-95"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Продолжить ({completedSets}/{totalSets})</span>
          </button>
        </div>
      </section>

      {/* 12-Week Consistency Heatmap (Swiss Grid, zero card chrome) */}
      <section className="space-y-3 pb-6 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wider">Регулярность за 12 недель</h2>
            <Badge variant="demo" className="rounded-[2px]">Демо-сетка</Badge>
          </div>
          <div className="font-mono-tech text-xs text-[var(--muted-foreground)]">
            Вес: {latestWeight.weightKg} кг · 14 сессий за месяц
          </div>
        </div>

        <div className="overflow-x-auto py-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {HEATMAP_CELLS.map((lvl, idx) => (
              <div
                key={idx}
                className={cn(
                  'h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-[2px]',
                  lvl === 0 && 'bg-[var(--secondary)]',
                  lvl === 1 && 'bg-[#647D6D]/35',
                  lvl === 2 && 'bg-[#647D6D]',
                  lvl === 3 && 'bg-[#F2643B]'
                )}
                title={lvl === 0 ? 'Отдых' : 'Тренировочный день'}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[var(--secondary)] inline-block rounded-[1px]" /> Отдых
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[#647D6D] inline-block rounded-[1px]" /> Силовая / Треккинг
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[#F2643B] inline-block rounded-[1px]" /> Ключевая сессия
          </span>
        </div>
      </section>

      {/* Hairline Chronological Stream */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider">Поток событий</h2>
          <button
            onClick={() => setScreen('history')}
            className="text-xs font-medium text-[#F2643B] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Открыть всю хронику</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="border-l-2 border-[var(--border)] pl-5 space-y-6 ml-1.5">
          {/* Active Draft Node */}
          <div className="relative">
            <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-[#F2643B] ring-4 ring-[var(--background)]" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono-tech text-[#F2643B]">СЕЙЧАС · В ПРОЦЕССЕ</div>
                <button
                  onClick={() => setScreen('active-workout')}
                  className="text-lg font-bold hover:text-[#F2643B] text-left cursor-pointer"
                >
                  {activeWorkout.title}
                </button>
                <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  {completedSets} из {totalSets} подходов · {activeWorkout.location}
                </div>
              </div>
              <button
                onClick={() => setScreen('active-workout')}
                className="text-xs font-mono-tech underline hover:text-[#F2643B] cursor-pointer"
              >
                Открыть таблицу →
              </button>
            </div>
          </div>

          {workouts.map((w) => {
            const setCount = w.exercises.reduce((a, e) => a + e.sets.length, 0);
            return (
              <div key={w.id} className="relative">
                <span
                  className={cn(
                    'absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-[var(--background)]',
                    !w.isSynthetic ? 'bg-[#647D6D]' : 'bg-[var(--muted-foreground)]/50'
                  )}
                />
                <div
                  onClick={() => openWorkoutDetails(w.id)}
                  className="group cursor-pointer flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 py-1"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech text-[var(--muted-foreground)]">
                      <span>{formatShortDateRu(w.workoutDate)}</span>
                      <span>·</span>
                      <span>{WORKOUT_TYPE_LABELS[w.type]}</span>
                      {!w.isSynthetic ? (
                        <Badge variant="forest" className="rounded-[2px] text-[10px]">Реальный пример</Badge>
                      ) : (
                        <span>· Демо</span>
                      )}
                    </div>
                    <div className="text-base font-bold group-hover:text-[#F2643B] transition-colors mt-0.5">
                      {w.title}
                    </div>
                  </div>
                  <div className="font-mono-tech text-xs text-[var(--muted-foreground)] shrink-0">
                    {w.exercises.length > 0 && `${w.exercises.length} упр. / ${setCount} подх.`}
                    {w.climbingAttempts && `${w.climbingAttempts.length} поп.`}
                    {w.cardioSegments.length > 0 && ` · ${formatDurationRu(w.cardioSegments[0].durationSeconds)}`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
