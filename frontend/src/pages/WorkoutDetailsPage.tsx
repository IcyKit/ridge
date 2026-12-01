import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Copy, Edit3, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ASCENT_STYLE_LABELS,
  CARDIO_TYPE_LABELS,
  CLIMBING_TYPE_LABELS,
  INCLINE_UNIT_LABELS,
  SIDE_LABELS,
  WORKOUT_STATUS_LABELS,
  WORKOUT_TYPE_LABELS,
} from '@/entities/labels';
import { useExerciseCatalog, useInvalidateWorkouts } from '@/features/workouts/useWorkouts';
import { api, ApiError, errorMessage, result } from '@/shared/api/client';
import { displayDay, durationLabel, localDay } from '@/shared/lib/dates';

export const WorkoutDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const timezone = session?.user.timezone ?? 'Europe/Moscow';
  const invalidate = useInvalidateWorkouts();
  const catalogQuery = useExerciseCatalog();
  const exercises = catalogQuery.data ?? [];

  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const workoutQuery = useQuery({
    queryKey: ['workout', id],
    enabled: Boolean(id),
    queryFn: async () =>
      result(
        await api.GET('/api/v1/workouts/{id}', {
          params: { path: { id: id! } },
        })
      ),
  });

  const w = workoutQuery.data;

  const handleDuplicate = async () => {
    if (!w) return;
    setBusy(true);
    setActionError(null);
    try {
      const copy = result(
        await api.POST('/api/v1/workouts/{id}/duplicate', {
          params: { path: { id: w.id } },
          body: {
            id: crypto.randomUUID(),
            workoutDate: localDay(timezone),
          },
        })
      );
      invalidate();
      navigate(`/workouts/${copy.id}/edit`);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!w) return;
    if (!window.confirm(`Удалить тренировку «${w.title}» безвозвратно?`)) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.DELETE('/api/v1/workouts/{id}', {
        params: {
          path: { id: w.id },
          header: { 'If-Match': `"${w.revision}"` },
        },
      });
      if (!res.response.ok) {
        throw new ApiError(res.response.status, res.error);
      }
      invalidate();
      navigate('/history');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (workoutQuery.isLoading) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardContent className="py-8 text-sm text-muted-foreground">
          Загрузка деталей тренировки...
        </CardContent>
      </Card>
    );
  }

  if (!w) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="text-base">Тренировка не найдена.</CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link to="/history">Вернуться к журналу</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Button asChild variant="outline" size="icon" className="h-10 w-10 shrink-0">
                <Link to="/history" aria-label="Назад к истории">
                  <ArrowLeft className="size-4" />
                </Link>
              </Button>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{WORKOUT_TYPE_LABELS[w.type]}</Badge>
                  <Badge variant={w.status === 'completed' ? 'secondary' : 'default'}>
                    {WORKOUT_STATUS_LABELS[w.status]}
                  </Badge>
                </div>
                <CardTitle className="text-xl">{w.title}</CardTitle>
                <CardDescription>
                  {displayDay(w.workoutDate, { day: 'numeric', month: 'long', year: 'numeric' })}
                  {w.location ? ` · ${w.location}` : ''}
                </CardDescription>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={handleDuplicate}
                className="min-h-10"
              >
                <Copy className="size-4 mr-1.5" />
                Повторить
              </Button>
              <Button asChild size="sm" className="min-h-10">
                <Link to={`/workouts/${w.id}/edit`}>
                  <Edit3 className="size-4 mr-1.5" />
                  Редактировать
                </Link>
              </Button>
              <Button
                variant="destructive"
                size="icon"
                disabled={busy}
                onClick={handleDelete}
                aria-label="Удалить тренировку"
                className="h-10 w-10"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border p-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Длительность</div>
              <div className="font-medium mt-0.5">{durationLabel(w.durationSeconds)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Упражнений / подходов</div>
              <div className="font-medium mt-0.5 tabular-nums">
                {w.exercises.length > 0 ? `${w.exercises.length} упр. · ${totalSets} подх.` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Кардио-сегменты</div>
              <div className="font-medium mt-0.5 tabular-nums">{w.cardioSegments.length || '—'}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Оценка нагрузки (RPE)</div>
              <div className="font-medium mt-0.5">
                {w.perceivedExertion != null ? `${w.perceivedExertion}/10` : 'Не указано'}
              </div>
            </div>
          </div>

          {actionError && (
            <Alert variant="destructive">
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          )}

          {w.notes && (
            <div className="rounded-md border p-3 text-sm">
              <div className="text-xs font-medium text-muted-foreground mb-1">Заметка</div>
              <p>{w.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {w.cardioSegments.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Кардио и outdoor-сегменты</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {w.cardioSegments.map((c) => (
              <div key={c.id} className="rounded-lg border p-3 flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-medium">{CARDIO_TYPE_LABELS[c.activityType]}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {durationLabel(c.durationSeconds)}
                  {c.distanceMeters != null && ` · ${(c.distanceMeters / 1000).toFixed(2)} км`}
                  {c.averageSpeedKmh != null && ` · ${c.averageSpeedKmh} км/ч`}
                  {c.inclineValue != null &&
                    ` · Наклон ${c.inclineValue} (${INCLINE_UNIT_LABELS[c.inclineUnit ?? 'unknown']})`}
                  {c.elevationGainMeters != null && ` · +${c.elevationGainMeters} м`}
                  {c.backpackWeightKg != null && ` · Рюкзак ${c.backpackWeightKg} кг`}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {w.exercises.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Силовые упражнения</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {w.exercises.map((ex, i) => {
              const def = exercises.find((e) => e.id === ex.exerciseId);
              return (
                <div key={ex.id} className="space-y-2">
                  {i > 0 && <Separator />}
                  <div className="flex items-center justify-between pt-2">
                    <h2 className="font-medium text-sm">
                      {i + 1}. {def?.name ?? ex.exerciseId}
                    </h2>
                    <Badge variant="outline">{ex.sets.length} подх.</Badge>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[70px]">Подход</TableHead>
                        <TableHead>Результат</TableHead>
                        <TableHead>Сторона</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ex.sets.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="tabular-nums">#{s.setNumber}</TableCell>
                          <TableCell className="font-medium tabular-nums">
                            {[
                              s.platformHeightCm != null ? `${s.platformHeightCm} см` : null,
                              s.weightKg != null ? `+${s.weightKg} кг` : null,
                              s.repetitions != null ? `${s.repetitions} повт.` : null,
                              s.durationSeconds != null ? `${s.durationSeconds} с` : null,
                              s.distanceMeters != null ? `${s.distanceMeters} м` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {SIDE_LABELS[s.side]}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {ex.notes && (
                    <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                      Заметка: {ex.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {w.climbingAttempts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Попытки на маршрутах</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Маршрут</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Категория</TableHead>
                  <TableHead>Результат</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {w.climbingAttempts.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.routeName ?? 'Маршрут'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {CLIMBING_TYPE_LABELS[a.climbingType]}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{a.grade ?? '—'}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={a.result === 'completed' ? 'default' : 'secondary'}>
                        {a.result === 'completed'
                          ? a.style
                            ? ASCENT_STYLE_LABELS[a.style]
                            : 'Пройдено'
                          : 'Срыв'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
