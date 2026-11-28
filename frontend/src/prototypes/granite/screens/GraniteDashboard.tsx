import React from 'react';
import {
  ArrowUpRight,
  Dumbbell,
  HeartPulse,
  Mountain,
  Play,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  TODAY_LABEL,
  WEEKLY_ACTIVITY_DEMO,
  WORKOUT_TYPE_LABELS,
  formatDurationRu,
  formatShortDateRu,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

export const GraniteDashboard: React.FC = () => {
  const { setScreen, activeWorkout, workouts, openWorkoutDetails, todayRecovery, bodyMetrics } =
    usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const latestWeight = bodyMetrics[bodyMetrics.length - 1];

  return (
    <div className="space-y-5">
      {/* Monolith Forest Hero Card */}
      <div className="rounded-[20px] bg-[#647D6D] text-white p-5 sm:p-7 shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="text-xs font-mono-tech uppercase tracking-[0.15em] text-white/80">
              {TODAY_LABEL}
            </div>
            <h1 className="font-topo-display text-2xl sm:text-4xl font-extrabold tracking-tight">
              Спокойный темп. Чёткий прогресс.
            </h1>
            <p className="text-sm text-white/85 max-w-xl">
              В работе: <strong>{activeWorkout.title}</strong> ({completedSets} из {totalSets} подходов). Сон сегодня:{' '}
              {todayRecovery.sleepDurationMinutes
                ? `${Math.floor(todayRecovery.sleepDurationMinutes / 60)}ч ${todayRecovery.sleepDurationMinutes % 60}м`
                : 'не указан'}.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => setScreen('recovery')}
              className="h-12 px-5 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 backdrop-blur-xs cursor-pointer transition-colors"
            >
              <HeartPulse className="h-4 w-4" />
              <span>Чек-ин</span>
            </button>
            <button
              onClick={() => setScreen('active-workout')}
              className="h-12 px-6 rounded-full bg-[#F2643B] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-md cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Открыть фокус-сессию</span>
            </button>
          </div>
        </div>
      </div>

      {/* Weekly Completion Rings */}
      <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-base">Кольца активности недели</h2>
            <p className="text-xs text-[var(--muted-foreground)]">23–29 ноября · Демо-ритм</p>
          </div>
          <Badge variant="demo" className="rounded-full">Демо-данные</Badge>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {WEEKLY_ACTIVITY_DEMO.map((d) => {
            const pct = Math.min(100, Math.round((d.minutes / 140) * 100));
            const r = 18;
            const c = 2 * Math.PI * r;
            const dashOffset = c - (pct / 100) * c;
            const strokeColor =
              d.type === 'climbing'
                ? '#F2643B'
                : d.type === 'hiking'
                  ? '#647D6D'
                  : d.type === 'active'
                    ? '#F2643B'
                    : 'currentColor';
            return (
              <div
                key={d.date}
                className={cn(
                  'flex flex-col items-center p-2 rounded-2xl transition-colors',
                  d.date === '28.11' ? 'bg-[#F2643B]/10' : 'bg-[var(--secondary)]/40'
                )}
              >
                <div className="relative h-11 w-11 sm:h-12 sm:w-12 flex items-center justify-center">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 44 44">
                    <circle cx="22" cy="22" r={r} fill="none" stroke="var(--border)" strokeWidth="4" />
                    {d.minutes > 0 && (
                      <circle
                        cx="22"
                        cy="22"
                        r={r}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={c}
                        strokeDashoffset={dashOffset}
                      />
                    )}
                  </svg>
                  <span className="absolute text-[10px] font-mono-tech font-bold">
                    {d.minutes > 0 ? `${d.minutes}` : '—'}
                  </span>
                </div>
                <span className="text-xs font-semibold mt-1">{d.day}</span>
                <span className="text-[10px] text-[var(--muted-foreground)] truncate max-w-full">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two-Column Monolith Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Последние тренировки</h2>
            <button
              onClick={() => setScreen('history')}
              className="text-xs font-semibold text-[#647D6D] hover:underline cursor-pointer"
            >
              Вся лента →
            </button>
          </div>
          <div className="space-y-2.5">
            {workouts.slice(0, 4).map((w) => (
              <button
                key={w.id}
                onClick={() => openWorkoutDetails(w.id)}
                className="w-full p-3.5 rounded-2xl bg-[var(--secondary)]/45 hover:bg-[var(--secondary)] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0">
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
                      <span className="text-[10px] text-[var(--muted-foreground)]">Демо</span>
                    )}
                  </div>
                  <div className="font-bold text-sm mt-1 truncate">{w.title}</div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {w.exercises.length > 0 && `${w.exercises.length} упр.`}
                    {w.climbingAttempts && `${w.climbingAttempts.length} попыток`}
                    {w.cardioSegments.length > 0 && ` · ${formatDurationRu(w.cardioSegments[0].durationSeconds)}`}
                  </div>
                </div>
                <div className="h-9 w-9 rounded-full bg-[var(--card)] flex items-center justify-center shrink-0">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setScreen('active-workout')}
              className="p-4 rounded-[18px] bg-[var(--foreground)] text-[var(--background)] text-left cursor-pointer hover:opacity-95 min-h-[104px] flex flex-col justify-between"
            >
              <Dumbbell className="h-5 w-5 text-[#F2643B]" />
              <div>
                <div className="font-bold text-sm">Силовая</div>
                <div className="text-[11px] opacity-75">Пошаговая сцена</div>
              </div>
            </button>
            <button
              onClick={() => setScreen('climbing')}
              className="p-4 rounded-[18px] border border-[var(--border)] bg-[var(--card)] text-left cursor-pointer hover:border-[#F2643B] min-h-[104px] flex flex-col justify-between"
            >
              <Mountain className="h-5 w-5 text-[#647D6D]" />
              <div>
                <div className="font-bold text-sm">Скалолазание</div>
                <div className="text-[11px] text-[var(--muted-foreground)]">Маршруты и срывы</div>
              </div>
            </button>
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#647D6D]" />
                <span>Баланс и замеры</span>
              </span>
              <Badge variant="demo" className="rounded-full">Демо</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[var(--secondary)]/50">
                <div className="text-[11px] text-[var(--muted-foreground)]">Вес</div>
                <div className="font-mono-tech text-lg font-bold mt-0.5">{latestWeight.weightKg} кг</div>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--secondary)]/50">
                <div className="text-[11px] text-[var(--muted-foreground)]">Пальцы</div>
                <div className="text-sm font-bold text-[#647D6D] mt-1">
                  {todayRecovery.fingerCondition === 'normal' ? 'Норма' : 'Усталость'}
                </div>
              </div>
            </div>
            <Button variant="outline" className="w-full rounded-full" onClick={() => setScreen('analytics')}>
              Перейти к графикам
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
