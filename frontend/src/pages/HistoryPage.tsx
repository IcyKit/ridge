import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { WORKOUT_STATUS_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
import { cn } from '@/lib/utils';
import { api, result, type Schema } from '@/shared/api/client';
import { displayDay, durationLabel } from '@/shared/lib/dates';

export const HistoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const typeFilter = (searchParams.get('type') ?? 'all') as 'all' | Schema['Workout']['type'];
  const fromDate = searchParams.get('from') ?? '';
  const toDate = searchParams.get('to') ?? '';

  const workoutsQuery = useQuery({
    queryKey: ['workouts', 'history', fromDate, toDate],
    queryFn: async () =>
      result(
        await api.GET('/api/v1/workouts', {
          params: {
            query: {
              from: fromDate || undefined,
              to: toDate || undefined,
              limit: 100,
              sort: 'desc',
            },
          },
        })
      ),
  });

  const items = useMemo(() => {
    const all = workoutsQuery.data?.items ?? [];
    if (typeFilter === 'all') return all;
    return all.filter((w) => w.type === typeFilter);
  }, [workoutsQuery.data, typeFilter]);

  const setFilterParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (!val || val === 'all') next.delete(key);
    else next.set(key, val);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end sm:justify-between gap-3">
        <div className="hidden sm:block">
          <h1 className="font-topo-display text-2xl font-extrabold">Журнал тренировок</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Сохранённые силовые, скалолазание, кардио и выходы
          </p>
        </div>
        <Link to="/workouts/new" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto rounded-full">
            <Plus className="h-4 w-4" />
            <span>Новая запись</span>
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Все' },
            { id: 'strength', label: 'Силовые' },
            { id: 'climbing', label: 'Скалолазание' },
            { id: 'cardio', label: 'Кардио' },
            { id: 'hiking', label: 'Треккинг' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterParam('type', f.id)}
              className={cn(
                'h-10 px-4 rounded-full text-xs font-semibold border cursor-pointer',
                typeFilter === f.id
                  ? 'bg-[#647D6D] text-white border-[#647D6D]'
                  : 'border-[var(--border)] bg-[var(--background)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 max-w-md">
          <div>
            <label htmlFor="hist-from" className="text-[11px] text-[var(--muted-foreground)] block mb-1">
              С даты
            </label>
            <Input
              id="hist-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFilterParam('from', e.target.value)}
              className="rounded-full h-10 text-xs font-mono-tech"
            />
          </div>
          <div>
            <label htmlFor="hist-to" className="text-[11px] text-[var(--muted-foreground)] block mb-1">
              По дату
            </label>
            <Input
              id="hist-to"
              type="date"
              value={toDate}
              onChange={(e) => setFilterParam('to', e.target.value)}
              className="rounded-full h-10 text-xs font-mono-tech"
            />
          </div>
        </div>
      </div>

      {/* List */}
      {workoutsQuery.isLoading ? (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-6 text-xs text-[var(--muted-foreground)]">
          Загрузка истории...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-2">
          <p className="text-xs text-[var(--muted-foreground)]">По выбранным фильтрам тренировок не найдено.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {items.map((w) => {
            const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
            return (
              <Link
                key={w.id}
                to={`/workouts/${w.id}`}
                className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 hover:border-[#647D6D] transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                      {displayDay(w.workoutDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <Badge variant="outline" className="rounded-full text-[10px]">
                      {WORKOUT_TYPE_LABELS[w.type]}
                    </Badge>
                    {w.status !== 'completed' && (
                      <Badge variant="orange" className="rounded-full text-[10px]">
                        {WORKOUT_STATUS_LABELS[w.status]}
                      </Badge>
                    )}
                  </div>
                  <h2 className="font-bold text-lg mt-2">{w.title}</h2>
                  {w.location && <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{w.location}</div>}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)]">
                  <span>
                    {durationLabel(w.durationSeconds)}
                    {totalSets > 0 && ` · ${w.exercises.length} упр. · ${totalSets} подх.`}
                    {w.climbingAttempts.length > 0 && ` · ${w.climbingAttempts.length} поп.`}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#647D6D]" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
