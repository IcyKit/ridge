import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Copy, Edit3, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-6 text-xs text-[var(--muted-foreground)]">
        Загрузка деталей тренировки...
      </div>
    );
  }

  if (!w) {
    return (
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
        <p className="text-xs">Тренировка не найдена.</p>
        <Link to="/history">
          <Button variant="outline" className="rounded-full">Вернуться к журналу</Button>
        </Link>
      </div>
    );
  }

  const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link to="/history">
            <Button variant="outline" size="icon" className="rounded-full shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                {displayDay(w.workoutDate, { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
              <Badge variant="outline" className="rounded-full">
                {WORKOUT_TYPE_LABELS[w.type]}
              </Badge>
              <Badge variant={w.status === 'completed' ? 'forest' : 'orange'} className="rounded-full">
                {WORKOUT_STATUS_LABELS[w.status]}
              </Badge>
            </div>
            <h1 className="font-topo-display text-2xl font-extrabold mt-1">{w.title}</h1>
            <div className="text-xs text-[var(--muted-foreground)] mt-1 flex flex-wrap gap-x-3 gap-y-1">
              <span>{durationLabel(w.durationSeconds)}</span>
              {w.location && <span>· {w.location}</span>}
              {w.exercises.length > 0 && <span>· {w.exercises.length} упр. · {totalSets} подх.</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={handleDuplicate} className="rounded-full">
            <Copy className="h-4 w-4" />
            <span>Повторить</span>
          </Button>
          <Link to={`/workouts/${w.id}/edit`}>
            <Button className="rounded-full">
              <Edit3 className="h-4 w-4" />
              <span>Редактировать</span>
            </Button>
          </Link>
          <Button
            variant="destructive"
            size="icon"
            disabled={busy}
            onClick={handleDelete}
            aria-label="Удалить тренировку"
            className="rounded-full"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-2xl border border-[#F2643B]/40 bg-[#F2643B]/10 p-3 text-xs text-[#C8441F] dark:text-[#FF8561]">
          {actionError}
        </div>
      )}

      {w.notes && (
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 text-xs">
          {w.notes}
        </div>
      )}

      {/* Cardio Segments */}
      {w.cardioSegments.map((c) => (
        <div
          key={c.id}
          className="rounded-[18px] bg-[#647D6D]/12 border border-[#647D6D]/30 p-4 flex flex-wrap justify-between gap-2 text-xs"
        >
          <span className="font-bold">{CARDIO_TYPE_LABELS[c.activityType]}</span>
          <span className="font-mono-tech text-xs">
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

      {/* Exercises */}
      {w.exercises.length > 0 && (
        <div className="space-y-3">
          {w.exercises.map((ex, i) => {
            const def = exercises.find((e) => e.id === ex.exerciseId);
            return (
              <div
                key={ex.id}
                className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5"
              >
                <div className="flex justify-between items-center">
                  <h2 className="font-bold text-base">
                    {i + 1}. {def?.name ?? ex.exerciseId}
                  </h2>
                  <Badge variant="outline" className="rounded-full">
                    {ex.sets.length} подх.
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ex.sets.map((s) => (
                    <div
                      key={s.id}
                      className="px-3 py-2 rounded-xl bg-[var(--secondary)]/60 font-mono-tech text-xs"
                    >
                      <span className="text-[var(--muted-foreground)] mr-1.5">#{s.setNumber}</span>
                      {[
                        s.platformHeightCm != null ? `${s.platformHeightCm} см` : null,
                        s.weightKg != null ? `+${s.weightKg} кг` : null,
                        s.repetitions != null ? `${s.repetitions} повт.` : null,
                        s.durationSeconds != null ? `${s.durationSeconds} с` : null,
                        s.distanceMeters != null ? `${s.distanceMeters} м` : null,
                        s.side !== 'not_applicable' ? SIDE_LABELS[s.side] : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  ))}
                </div>
                {ex.notes && (
                  <p className="text-xs text-[var(--muted-foreground)] italic">«{ex.notes}»</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Climbing Attempts */}
      {w.climbingAttempts.length > 0 && (
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
          <h2 className="font-bold text-base">Попытки на маршрутах</h2>
          {w.climbingAttempts.map((a) => (
            <div key={a.id} className="flex justify-between items-center py-1.5 text-xs border-b last:border-0 border-[var(--border)]">
              <div>
                <strong className="font-mono-tech mr-2">{a.grade ?? '—'}</strong>
                <span>{a.routeName ?? 'Маршрут'}</span>
                <span className="text-xs text-[var(--muted-foreground)] ml-2">
                  ({CLIMBING_TYPE_LABELS[a.climbingType]}
                  {a.style ? ` · ${ASCENT_STYLE_LABELS[a.style]}` : ''})
                </span>
              </div>
              <Badge variant={a.result === 'completed' ? 'forest' : 'outline'} className="rounded-full">
                {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
