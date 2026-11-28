import React from 'react';
import {
  ArrowUpRight,
  Dumbbell,
  HeartPulse,
  Mountain,
  Play,
  Timer,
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

export const CruxDashboard: React.FC = () => {
  const { setScreen, activeWorkout, workouts, openWorkoutDetails, todayRecovery, bodyMetrics } =
    usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const latestWeight = bodyMetrics[bodyMetrics.length - 1];

  return (
    <div className="space-y-4">
      {/* Command Telemetry Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px]">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
            {TODAY_LABEL} · СИСТЕМНЫЙ ПУЛЬТ
          </div>
          <h1 className="font-crux-display text-2xl sm:text-3xl font-bold uppercase tracking-wide mt-0.5">
            ОПЕРАТИВНАЯ СВОДКА
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setScreen('recovery')} className="rounded-[2px] font-mono-tech text-xs uppercase">
            <HeartPulse className="h-4 w-4 text-[#647D6D]" />
            <span>Чек-ин</span>
          </Button>
          <Button onClick={() => setScreen('active-workout')} className="rounded-[2px] font-mono-tech text-xs uppercase">
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Продолжить сессию</span>
          </Button>
        </div>
      </div>

      {/* 4-Cell Hardware Bento KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-[var(--border)] bg-[var(--card)] p-3.5 rounded-[2px]">
          <div className="flex items-center justify-between text-[10px] font-mono-tech uppercase tracking-widest text-[var(--muted-foreground)]">
            <span>НЕДЕЛЯ 48</span>
            <span className="text-amber-600 dark:text-amber-400">ДЕМО</span>
          </div>
          <div className="font-mono-tech text-2xl font-bold mt-1.5">5ч 26м</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">4 активных дня</div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-3.5 rounded-[2px]">
          <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[var(--muted-foreground)]">
            АКТИВНЫЙ ЧЕРНОВИК
          </div>
          <div className="font-mono-tech text-2xl font-bold text-[#F2643B] mt-1.5">
            {completedSets}/{totalSets}
          </div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">{activeWorkout.title}</div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-3.5 rounded-[2px]">
          <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[var(--muted-foreground)]">
            СОН / ПАЛЬЦЫ
          </div>
          <div className="font-mono-tech text-2xl font-bold text-[#647D6D] mt-1.5">
            {todayRecovery.sleepDurationMinutes
              ? `${(todayRecovery.sleepDurationMinutes / 60).toFixed(1)}ч`
              : '—'}
          </div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Пальцы: {todayRecovery.fingerCondition === 'normal' ? 'Норма' : 'Усталость'}
          </div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-3.5 rounded-[2px]">
          <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[var(--muted-foreground)]">
            ВЕС ТЕЛА (ДЕМО)
          </div>
          <div className="font-mono-tech text-2xl font-bold mt-1.5">{latestWeight.weightKg} кг</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Талия: {latestWeight.waistCm ?? '—'} см
          </div>
        </div>
      </div>

      {/* Main Split Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Weekly Matrix + Quick Actions */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px]">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono-tech text-xs uppercase tracking-wider font-semibold">
                МАТРИЦА НАГРУЗКИ (ПН–ВС)
              </span>
              <Badge variant="demo" className="rounded-[2px]">Демо-данные</Badge>
            </div>
            <div className="space-y-2">
              {WEEKLY_ACTIVITY_DEMO.map((d) => {
                const pct = Math.min(100, Math.round((d.minutes / 150) * 100));
                return (
                  <div key={d.date} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <div className="col-span-4 flex items-center gap-1.5 min-w-0">
                      <span className="font-mono-tech font-semibold shrink-0">{d.day}</span>
                      <span className="text-[11px] text-[var(--muted-foreground)] truncate">{d.label}</span>
                    </div>
                    <div className="col-span-5 h-3.5 bg-[var(--secondary)] rounded-[2px] overflow-hidden">
                      <div
                        className={cn(
                          'h-full',
                          d.type === 'climbing'
                            ? 'bg-[#F2643B]'
                            : d.type === 'hiking'
                              ? 'bg-[#647D6D]'
                              : d.type === 'active'
                                ? 'bg-[#F2643B]/65'
                                : 'bg-[var(--foreground)]'
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="col-span-3 text-right font-mono-tech text-[var(--muted-foreground)]">
                      {d.minutes > 0 ? `${d.minutes} мин` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setScreen('active-workout')}
              className="p-3.5 rounded-[2px] bg-[#F2643B] text-white text-left cursor-pointer hover:opacity-95 min-h-[78px]"
            >
              <Dumbbell className="h-4 w-4 mb-2" />
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold">Силовая</div>
              <div className="text-[11px] opacity-85 mt-0.5">Открыть пульт</div>
            </button>
            <button
              onClick={() => setScreen('climbing')}
              className="p-3.5 rounded-[2px] border border-[var(--border)] bg-[var(--card)] text-left cursor-pointer hover:border-[#F2643B] min-h-[78px]"
            >
              <Mountain className="h-4 w-4 mb-2 text-[#647D6D]" />
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold">Скалодром</div>
              <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">Трассы и попытки</div>
            </button>
            <button
              onClick={() => setScreen('analytics')}
              className="p-3.5 rounded-[2px] border border-[var(--border)] bg-[var(--card)] text-left cursor-pointer hover:border-[#F2643B] min-h-[78px]"
            >
              <Timer className="h-4 w-4 mb-2 text-[#F2643B]" />
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold">Аналитика</div>
              <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">Графики и PR</div>
            </button>
            <button
              onClick={() => setScreen('recovery')}
              className="p-3.5 rounded-[2px] border border-[var(--border)] bg-[var(--card)] text-left cursor-pointer hover:border-[#647D6D] min-h-[78px]"
            >
              <HeartPulse className="h-4 w-4 mb-2 text-[#647D6D]" />
              <div className="text-xs font-mono-tech uppercase tracking-wider font-bold">Чек-ин</div>
              <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">Сон и связки</div>
            </button>
          </div>
        </div>

        {/* Right: Recent Workouts Log Table */}
        <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--card)] rounded-[2px] flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
            <span className="font-mono-tech text-xs uppercase tracking-wider font-semibold">
              ПОСЛЕДНИЕ ЗАПИСИ ЖУРНАЛА
            </span>
            <button
              onClick={() => setScreen('history')}
              className="text-xs font-mono-tech uppercase text-[#F2643B] hover:underline cursor-pointer"
            >
              Все записи →
            </button>
          </div>
          <div className="divide-y divide-[var(--border)] flex-1">
            {workouts.map((w) => {
              const setsCount = w.exercises.reduce((a, e) => a + e.sets.length, 0);
              return (
                <button
                  key={w.id}
                  onClick={() => openWorkoutDetails(w.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--secondary)]/45 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                        {formatShortDateRu(w.workoutDate)}
                      </span>
                      <span className="text-[10px] font-mono-tech uppercase px-1.5 py-0.5 border border-[var(--border)] rounded-[2px]">
                        {WORKOUT_TYPE_LABELS[w.type]}
                      </span>
                      {!w.isSynthetic ? (
                        <Badge variant="forest" className="rounded-[2px] text-[10px]">
                          Реальный пример
                        </Badge>
                      ) : (
                        <span className="text-[10px] font-mono-tech text-amber-600 dark:text-amber-400">
                          ДЕМО
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-sm mt-1 truncate">{w.title}</div>
                    <div className="text-xs font-mono-tech text-[var(--muted-foreground)] mt-0.5">
                      {w.exercises.length > 0 && `${w.exercises.length} упр. · ${setsCount} подх.`}
                      {w.climbingAttempts && `${w.climbingAttempts.length} попыток`}
                      {w.cardioSegments.length > 0 &&
                        ` · Кардио ${formatDurationRu(w.cardioSegments[0].durationSeconds)}`}
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
