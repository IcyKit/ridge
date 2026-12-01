import React, { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WORKOUT_STATUS_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
import { api, result, type Schema } from '@/shared/api/client';
import { displayDay, durationLabel } from '@/shared/lib/dates';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Журнал тренировок</h1>
          <p className="text-sm text-muted-foreground">
            Сохранённые силовые, скалолазание, кардио и выходы на маршрут
          </p>
        </div>
        <Button asChild className="min-h-11 w-full sm:w-auto">
          <Link to="/workouts/new">
            <Plus className="size-4 mr-1.5" />
            Новая запись
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="overflow-x-auto pb-1">
            <ToggleGroup
              type="single"
              value={typeFilter}
              onValueChange={(v) => v && setFilterParam('type', v)}
              variant="outline"
              className="flex-nowrap justify-start"
            >
              <ToggleGroupItem value="all" className="min-h-10 px-3">
                Все
              </ToggleGroupItem>
              <ToggleGroupItem value="strength" className="min-h-10 px-3">
                Силовые
              </ToggleGroupItem>
              <ToggleGroupItem value="climbing" className="min-h-10 px-3">
                Скалолазание
              </ToggleGroupItem>
              <ToggleGroupItem value="cardio" className="min-h-10 px-3">
                Кардио
              </ToggleGroupItem>
              <ToggleGroupItem value="hiking" className="min-h-10 px-3">
                Треккинг
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="hist-from" className="text-xs">
                С даты
              </Label>
              <Input
                id="hist-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFilterParam('from', e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hist-to" className="text-xs">
                По дату
              </Label>
              <Input
                id="hist-to"
                type="date"
                value={toDate}
                onChange={(e) => setFilterParam('to', e.target.value)}
                className="h-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {workoutsQuery.isLoading ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">
            Загрузка истории...
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            По выбранным фильтрам тренировок не найдено.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((w) => {
            const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
            return (
              <Card
                key={w.id}
                className="cursor-pointer transition-colors hover:bg-muted/40"
                onClick={() => navigate(`/workouts/${w.id}`)}
              >
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {displayDay(w.workoutDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{WORKOUT_TYPE_LABELS[w.type]}</Badge>
                      {w.status !== 'completed' && (
                        <Badge variant="secondary">{WORKOUT_STATUS_LABELS[w.status]}</Badge>
                      )}
                    </div>
                  </div>
                  <CardTitle className="text-base pt-1">{w.title}</CardTitle>
                  {w.location && <CardDescription>{w.location}</CardDescription>}
                </CardHeader>
                <CardContent className="pt-0 text-xs text-muted-foreground">
                  {durationLabel(w.durationSeconds)}
                  {totalSets > 0 && ` · ${w.exercises.length} упр. · ${totalSets} подх.`}
                  {w.climbingAttempts.length > 0 && ` · ${w.climbingAttempts.length} поп.`}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
