import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Footprints,
  HeartPulse,
  Mountain,
  Play,
  Plus,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  TODAY_LABEL,
  WEEKLY_ACTIVITY_DEMO,
  WORKOUT_TYPE_LABELS,
  formatDurationRu,
  formatShortDateRu,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

export const TopoDashboard: React.FC = () => {
  const {
    setScreen,
    activeWorkout,
    workouts,
    openWorkoutDetails,
    todayRecovery,
    bodyMetrics,
  } = usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const latestWeight = bodyMetrics[bodyMetrics.length - 1];

  return (
    <div className="space-y-6">
      {/* Editorial Masthead */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            <span>{TODAY_LABEL}</span>
            <span>·</span>
            <span className="text-[#647D6D] font-medium">Неделя 48</span>
          </div>
          <h1 className="font-topo-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
            Сводка тренировочного цикла
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setScreen('recovery')} className="rounded-[5px]">
            <HeartPulse className="h-4 w-4 text-[#647D6D]" />
            <span>Чек-ин сна</span>
          </Button>
          <Button onClick={() => setScreen('active-workout')} className="rounded-[5px]">
            <Plus className="h-4 w-4" />
            <span>Начать тренировку</span>
          </Button>
        </div>
      </div>

      {/* Active Workout Continuation Banner */}
      <Card className="rounded-[6px] border-[#F2643B]/40 bg-[#F2643B]/[0.06] overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="orange" className="rounded-[3px] font-mono-tech text-[10px] uppercase">
                Активный черновик
              </Badge>
              <span className="text-xs text-[var(--muted-foreground)] font-mono-tech">
                {activeWorkout.location}
              </span>
            </div>
            <h2 className="text-lg font-bold">{activeWorkout.title}</h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Выполнено {completedSets} из {totalSets} подходов · {activeWorkout.exercises.length} упражнения
            </p>
          </div>
          <Button onClick={() => setScreen('active-workout')} size="lg" className="rounded-[5px] shrink-0">
            <Play className="h-4 w-4 fill-current" />
            <span>Продолжить в зале</span>
          </Button>
        </div>
        <div className="h-1 w-full bg-[var(--secondary)]">
          <div
            className="h-full bg-[#F2643B] transition-all"
            style={{ width: `${totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0}%` }}
          />
        </div>
      </Card>

      {/* Main Editorial Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 cols: Weekly Rhythm + Recent Workouts */}
        <div className="lg:col-span-8 space-y-6">
          {/* Weekly Activity Overview */}
          <Card className="rounded-[6px]">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Недельный ритм нагрузки</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  23–29 ноября · 4 сессии · ~5 ч 26 мин
                </p>
              </div>
              <Badge variant="demo" className="rounded-[3px]">Демо-данные</Badge>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 pt-2">
                {WEEKLY_ACTIVITY_DEMO.map((d) => {
                  const barHeight = d.minutes > 0 ? Math.max(18, Math.min(88, Math.round((d.minutes / 150) * 88))) : 6;
                  const isToday = d.date === '28.11';
                  return (
                    <div
                      key={d.date}
                      className={cn(
                        'flex flex-col items-center p-2 rounded-[5px] border transition-colors',
                        isToday
                          ? 'border-[#F2643B]/60 bg-[#F2643B]/5'
                          : 'border-[var(--border)] bg-[var(--background)]/50'
                      )}
                    >
                      <div className="h-24 w-full flex items-end justify-center pb-1">
                        <div
                          className={cn(
                            'w-full max-w-[24px] rounded-t-[3px] transition-all',
                            d.type === 'hiking' && 'bg-[#647D6D]',
                            d.type === 'strength' && 'bg-[var(--foreground)]',
                            d.type === 'climbing' && 'bg-[#F2643B]',
                            d.type === 'active' && 'bg-[#F2643B]/55 border border-dashed border-[#F2643B]',
                            d.type === 'rest' && 'bg-[var(--border)]'
                          )}
                          style={{ height: `${barHeight}px` }}
                        />
                      </div>
                      <span className={cn('text-xs font-semibold', isToday && 'text-[#F2643B]')}>{d.day}</span>
                      <span className="text-[10px] font-mono-tech text-[var(--muted-foreground)]">
                        {d.minutes > 0 ? `${d.minutes}м` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-4 pt-3 border-t border-[var(--border)] flex flex-wrap gap-4 text-xs text-[var(--muted-foreground)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--foreground)]" /> Силовая
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#F2643B]" /> Скалолазание
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#647D6D]" /> Треккинг / Кардио
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Workout Creation */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: 'Силовая', sub: 'Подходы и веса', icon: Dumbbell, target: 'active-workout' as const, accent: true },
              { label: 'Скалолазание', sub: 'Трассы и попытки', icon: Mountain, target: 'climbing' as const },
              { label: 'Треккинг', sub: 'Набор и дистанция', icon: Footprints, target: 'history' as const },
              { label: 'Восстановление', sub: 'Сон и пальцы', icon: HeartPulse, target: 'recovery' as const },
            ].map((q) => {
              const Icon = q.icon;
              return (
                <button
                  key={q.label}
                  onClick={() => setScreen(q.target)}
                  className={cn(
                    'flex flex-col items-start p-3.5 rounded-[6px] border text-left transition-all hover:-translate-y-0.5 cursor-pointer min-h-[84px]',
                    q.accent
                      ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                      : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--foreground)]/40'
                  )}
                >
                  <Icon className={cn('h-4 w-4 mb-2', q.accent ? 'text-[#F2643B]' : 'text-[#647D6D]')} />
                  <span className="text-sm font-semibold">{q.label}</span>
                  <span className={cn('text-[11px] mt-0.5', q.accent ? 'opacity-75' : 'text-[var(--muted-foreground)]')}>
                    {q.sub}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Recent Workouts */}
          <Card className="rounded-[6px]">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Недавние тренировки</CardTitle>
              <button
                onClick={() => setScreen('history')}
                className="text-xs font-medium text-[#F2643B] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Весь журнал</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)]">
              {workouts.slice(0, 4).map((w) => {
                const setCount = w.exercises.reduce((a, e) => a + e.sets.length, 0);
                const attemptCount = w.climbingAttempts?.length ?? 0;
                return (
                  <button
                    key={w.id}
                    onClick={() => openWorkoutDetails(w.id)}
                    className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                          {formatShortDateRu(w.workoutDate)}
                        </span>
                        <Badge variant={w.type === 'climbing' ? 'orange' : w.type === 'hiking' ? 'forest' : 'secondary'} className="rounded-[3px] text-[10px]">
                          {WORKOUT_TYPE_LABELS[w.type]}
                        </Badge>
                        {!w.isSynthetic ? (
                          <Badge variant="forest" className="rounded-[3px] text-[10px]">
                            Реальный пример
                          </Badge>
                        ) : (
                          <span className="text-[10px] text-[var(--muted-foreground)]">· Демо</span>
                        )}
                      </div>
                      <div className="font-semibold text-sm mt-1 truncate">{w.title}</div>
                      <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        {w.exercises.length > 0 && `${w.exercises.length} упр. · ${setCount} подх.`}
                        {attemptCount > 0 && `${attemptCount} попыток · ${w.location ?? ''}`}
                        {w.cardioSegments.length > 0 &&
                          w.exercises.length === 0 &&
                          `${formatDurationRu(w.cardioSegments[0].durationSeconds)} · ${
                            w.cardioSegments[0].distanceMeters
                              ? `${(w.cardioSegments[0].distanceMeters / 1000).toFixed(1)} км`
                              : ''
                          }`}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right 4 cols: Recovery Shortcut + Stats + Body Metrics */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="rounded-[6px]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Утренний чек-ин</CardTitle>
                <Badge variant="forest" className="rounded-[3px]">28 ноя</Badge>
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">
                Быстрая оценка состояния перед нагрузкой
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 text-sm">
                <div className="p-3 rounded-[5px] bg-[var(--secondary)]/60">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Сон</div>
                  <div className="font-mono-tech text-lg font-semibold mt-0.5">
                    {todayRecovery.sleepDurationMinutes
                      ? `${Math.floor(todayRecovery.sleepDurationMinutes / 60)}ч ${todayRecovery.sleepDurationMinutes % 60}м`
                      : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-[5px] bg-[var(--secondary)]/60">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Пальцы</div>
                  <div className="text-sm font-semibold mt-1 text-[#647D6D]">
                    {todayRecovery.fingerCondition === 'normal'
                      ? 'Норма'
                      : todayRecovery.fingerCondition === 'fatigued'
                        ? 'Усталость'
                        : 'Дискомфорт'}
                  </div>
                </div>
              </div>
              <Button variant="outline" className="w-full rounded-[5px]" onClick={() => setScreen('recovery')}>
                <CheckCircle2 className="h-4 w-4 text-[#647D6D]" />
                <span>Заполнить / обновить</span>
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-[6px]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Статистика ноября</CardTitle>
              <Badge variant="demo" className="rounded-[3px]">Демо</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline justify-between py-2 border-b border-[var(--border)]">
                <span className="text-xs text-[var(--muted-foreground)]">Тренировок в месяце</span>
                <span className="font-mono-tech text-xl font-bold">14</span>
              </div>
              <div className="flex items-baseline justify-between py-2 border-b border-[var(--border)]">
                <span className="text-xs text-[var(--muted-foreground)]">Пройдено трасс (боулдер)</span>
                <span className="font-mono-tech text-xl font-bold text-[#F2643B]">20</span>
              </div>
              <div className="flex items-baseline justify-between py-2 border-b border-[var(--border)]">
                <span className="text-xs text-[var(--muted-foreground)]">Набор высоты</span>
                <span className="font-mono-tech text-xl font-bold text-[#647D6D]">1 420 м</span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-xs text-[var(--muted-foreground)]">Вес тела ({formatShortDateRu(latestWeight.measuredAt)})</span>
                <span className="font-mono-tech text-lg font-semibold">{latestWeight.weightKg} кг</span>
              </div>
              <Button variant="secondary" className="w-full rounded-[5px] mt-2" onClick={() => setScreen('analytics')}>
                <span>Открыть аналитику</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
