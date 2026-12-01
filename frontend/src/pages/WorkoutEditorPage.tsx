import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  ArrowDown,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  Flag,
  GripVertical,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Undo2,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { WORKOUT_TYPE_LABELS } from '@/entities/labels';
import { ClimbingEditorSection } from '@/features/climbing/ClimbingEditorSection';
import { CardioSegmentList } from '@/features/workouts/CardioSegmentList';
import { ExercisePickerDialog } from '@/features/workouts/ExercisePickerDialog';
import {
  createBlankWorkout,
  DEFAULT_WORKOUT_TITLES,
  saveDraftLocally,
  syncWorkoutToServer,
  useExerciseCatalog,
  useInvalidateWorkouts,
} from '@/features/workouts/useWorkouts';
import { api, ApiError, errorMessage, result, type Schema } from '@/shared/api/client';
import { forgetDraft, readDraft, useOnline } from '@/shared/lib/offline';

interface WorkoutEditorPageProps {
  defaultType?: Schema['Workout']['type'];
}

export const WorkoutEditorPage: React.FC<WorkoutEditorPageProps> = ({
  defaultType = 'strength',
}) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const owner = session?.user.id ?? '';
  const timezone = session?.user.timezone ?? 'Europe/Moscow';
  const online = useOnline();
  const invalidate = useInvalidateWorkouts();

  const initialType =
    (searchParams.get('type') as Schema['Workout']['type'] | null) ?? defaultType;

  const catalogQuery = useExerciseCatalog();
  const exercises = catalogQuery.data ?? [];

  const remoteQuery = useQuery({
    queryKey: ['workout', id],
    enabled: Boolean(id),
    queryFn: async () =>
      result(
        await api.GET('/api/v1/workouts/{id}', {
          params: { path: { id: id! } },
        })
      ),
  });

  const [draft, setDraft] = useState<Schema['WorkoutCreate']>(() =>
    createBlankWorkout(initialType, timezone)
  );
  const placeSearch = React.useDeferredValue(draft.location?.trim() ?? '');
  const placesQuery = useQuery({
    queryKey: ['places', owner, placeSearch],
    enabled: Boolean(owner && session?.csrfToken),
    queryFn: async ({ signal }) =>
      result(await api.GET('/api/v1/places', {
        signal,
        params: { query: { q: placeSearch, limit: 20 } },
      })),
    staleTime: 60_000,
  });
  const [revision, setRevision] = useState<number | undefined>(undefined);
  const [pendingCreate, setPendingCreate] = useState<Schema['WorkoutCreate'] | undefined>(undefined);
  const [hydratedKey, setHydratedKey] = useState<string>('');
  const [expandedRowId, setExpandedRowId] = useState<string>('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    name: string;
    list: Schema['WorkoutExercise'][];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [dragState, setDragState] = useState<{
    id: string;
    fromIdx: number;
    overIdx: number;
  } | null>(null);

  useEffect(() => {
    const targetKey = id ?? `new-${initialType}`;
    if (!owner || hydratedKey === targetKey) return;

    let cancelled = false;
    (async () => {
      if (id) {
        const local = await readDraft(owner, id).catch(() => undefined);
        if (cancelled) return;
        if (local && local.dirty) {
          setDraft(local.input);
          setRevision(local.revision);
          setPendingCreate(local.pendingCreate);
          setExpandedRowId(local.input.exercises[0]?.id ?? '');
          setStatusNotice('Восстановлен несинхронизированный локальный черновик.');
          setHydratedKey(targetKey);
          return;
        }
        if (remoteQuery.data) {
          const w = remoteQuery.data;
          setDraft({
            id: w.id,
            type: w.type,
            status: w.status,
            title: w.title,
            workoutDate: w.workoutDate,
            startedAt: w.startedAt ?? null,
            finishedAt: w.finishedAt ?? null,
            durationSeconds: w.durationSeconds ?? null,
            placeId: w.placeId ?? null,
            location: w.location ?? null,
            perceivedExertion: w.perceivedExertion ?? null,
            notes: w.notes ?? null,
            exercises: w.exercises,
            climbingDetails: w.climbingDetails ?? null,
            climbingAttempts: w.climbingAttempts,
            cardioSegments: w.cardioSegments,
          });
          setRevision(w.revision);
          setPendingCreate(undefined);
          setExpandedRowId(w.exercises[0]?.id ?? '');
          setHydratedKey(targetKey);
        }
      } else {
        const blank = createBlankWorkout(initialType, timezone);
        setDraft(blank);
        setRevision(undefined);
        setPendingCreate(undefined);
        setHydratedKey(targetKey);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, initialType, owner, timezone, remoteQuery.data, hydratedKey]);

  const mutateDraft = (updater: (prev: Schema['WorkoutCreate']) => Schema['WorkoutCreate']) => {
    setDraft((prev) => {
      const next = updater(prev);
      if (owner) {
        void saveDraftLocally(owner, next, revision, pendingCreate).catch(() => undefined);
      }
      return next;
    });
  };

  const handleAddExercise = (ex: Schema['Exercise']) => {
    const allowed = ex.measurementConfig.allowed;
    const defaultSet: Schema['ExerciseSet'] = {
      id: crypto.randomUUID(),
      setNumber: 1,
      repetitions: allowed.includes('repetitions') ? 10 : null,
      weightKg: allowed.includes('weightKg') ? 0 : null,
      durationSeconds: allowed.includes('durationSeconds') ? 30 : null,
      platformHeightCm: allowed.includes('platformHeightCm') ? 50 : null,
      distanceMeters: allowed.includes('distanceMeters') ? 20 : null,
      side: ex.measurementConfig.sideMode === 'unilateral' ? 'both' : 'not_applicable',
      rpe: null,
      restSeconds: null,
      isWarmup: false,
      isCompleted: false,
      notes: null,
    };
    const rowId = crypto.randomUUID();
    mutateDraft((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          id: rowId,
          exerciseId: ex.id,
          position: prev.exercises.length + 1,
          notes: null,
          sets: [defaultSet],
        },
      ],
    }));
    setExpandedRowId(rowId);
  };

  const handleDeleteExercise = (row: Schema['WorkoutExercise'], name: string, idx: number) => {
    setUndoSnapshot({ name, list: draft.exercises });
    const remaining = draft.exercises
      .filter((e) => e.id !== row.id)
      .map((e, i) => ({ ...e, position: i + 1 }));
    mutateDraft((prev) => ({ ...prev, exercises: remaining }));
    if (expandedRowId === row.id) {
      const next = remaining[idx] ?? remaining[idx - 1];
      setExpandedRowId(next?.id ?? '');
    }
  };

  const reorderExercises = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= draft.exercises.length ||
      toIdx >= draft.exercises.length
    ) {
      return;
    }
    mutateDraft((prev) => {
      const copy = [...prev.exercises];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return {
        ...prev,
        exercises: copy.map((e, i) => ({ ...e, position: i + 1 })),
      };
    });
  };

  const startExerciseDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    rowId: string,
    fromIdx: number
  ) => {
    if (e.button !== 0 || draft.exercises.length < 2) return;
    e.preventDefault();

    const midpoints = draft.exercises.map((ex) => {
      const rect = cardRefs.current[ex.id]?.getBoundingClientRect();
      return rect ? rect.top + rect.height / 2 : null;
    });

    let latestOverIdx = fromIdx;
    setDragState({ id: rowId, fromIdx, overIdx: fromIdx });

    const computeTarget = (clientY: number) => {
      let target = fromIdx;
      for (let i = 0; i < midpoints.length; i++) {
        const mid = midpoints[i];
        if (mid == null) continue;
        if (i < fromIdx && clientY < mid) {
          target = i;
          break;
        }
        if (i > fromIdx && clientY > mid) {
          target = i;
        }
      }
      return target;
    };

    const handleMove = (ev: PointerEvent) => {
      const nextOver = computeTarget(ev.clientY);
      if (nextOver !== latestOverIdx) {
        latestOverIdx = nextOver;
        setDragState({ id: rowId, fromIdx, overIdx: nextOver });
      }
    };

    const finishDrag = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      setDragState(null);
      if (latestOverIdx !== fromIdx) {
        reorderExercises(fromIdx, latestOverIdx);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  };

  const updateSet = (
    rowId: string,
    setId: string,
    patch: Partial<Schema['ExerciseSet']>
  ) => {
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) =>
        ex.id !== rowId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
      ),
    }));
  };

  const bumpSetNumber = (
    rowId: string,
    s: Schema['ExerciseSet'],
    field: 'repetitions' | 'weightKg' | 'durationSeconds' | 'platformHeightCm' | 'distanceMeters',
    delta: number,
    min: number
  ) => {
    const cur = Number(s[field] ?? 0);
    const next = Math.max(min, Math.round((cur + delta) * 10) / 10);
    updateSet(rowId, s.id, { [field]: next });
  };

  const addSet = (rowId: string) => {
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== rowId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        const nextSet: Schema['ExerciseSet'] = last
          ? { ...last, id: crypto.randomUUID(), setNumber: ex.sets.length + 1, isCompleted: false }
          : {
              id: crypto.randomUUID(),
              setNumber: 1,
              repetitions: 10,
              side: 'not_applicable',
              isWarmup: false,
              isCompleted: false,
            };
        return { ...ex, sets: [...ex.sets, nextSet] };
      }),
    }));
  };

  const duplicateSet = (rowId: string, source: Schema['ExerciseSet']) => {
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== rowId) return ex;
        const clone: Schema['ExerciseSet'] = {
          ...source,
          id: crypto.randomUUID(),
          setNumber: ex.sets.length + 1,
          isCompleted: false,
        };
        return { ...ex, sets: [...ex.sets, clone] };
      }),
    }));
  };

  const removeSet = (rowId: string, setId: string) => {
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== rowId) return ex;
        return {
          ...ex,
          sets: ex.sets
            .filter((s) => s.id !== setId)
            .map((s, idx) => ({ ...s, setNumber: idx + 1 })),
        };
      }),
    }));
  };

  const handleDeleteWorkout = async () => {
    const hasServerRecord = Boolean(id && revision !== undefined);
    const confirmed = window.confirm(
      hasServerRecord
        ? `Удалить тренировку «${draft.title || DEFAULT_WORKOUT_TITLES[draft.type]}» безвозвратно?`
        : 'Удалить текущую тренировку и очистить черновик?'
    );
    if (!confirmed) return;

    setSaving(true);
    setErrorNotice(null);
    setStatusNotice(null);
    try {
      if (hasServerRecord && id) {
        const res = await api.DELETE('/api/v1/workouts/{id}', {
          params: {
            path: { id },
            header: { 'If-Match': `"${revision}"` },
          },
        });
        if (!res.response.ok) {
          throw new ApiError(res.response.status, res.error);
        }
      }
      if (owner) {
        await forgetDraft(owner, draft.id).catch(() => undefined);
      }
      invalidate();
      navigate('/history');
    } catch (err) {
      setErrorNotice(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const persist = async (targetStatus: Schema['Workout']['status']) => {
    setSaving(true);
    setErrorNotice(null);
    setStatusNotice(null);

    const resolvedTitle = draft.title.trim() || DEFAULT_WORKOUT_TITLES[draft.type];
    const nextPayload: Schema['WorkoutCreate'] = {
      ...draft,
      title: resolvedTitle,
      location: draft.location?.trim() || null,
      status: targetStatus,
      finishedAt: targetStatus === 'completed' ? new Date().toISOString() : draft.finishedAt,
    };
    setDraft(nextPayload);

    if (owner) {
      await saveDraftLocally(owner, nextPayload, revision, pendingCreate);
    }

    if (!navigator.onLine || !session?.csrfToken) {
      setStatusNotice('Нет подключения к сети — тренировка сохранена локально на устройстве.');
      setSaving(false);
      return;
    }

    try {
      const saved = await syncWorkoutToServer(owner, nextPayload, revision, pendingCreate);
      setRevision(saved.revision);
      setPendingCreate(undefined);
      invalidate();
      if (targetStatus === 'completed') {
        navigate(`/workouts/${saved.id}`);
      } else {
        setStatusNotice('Черновик синхронизирован с сервером.');
        if (!id) navigate(`/workouts/${saved.id}/edit`, { replace: true });
      }
    } catch (err) {
      setErrorNotice(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (id && remoteQuery.isLoading && !draft.title) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardContent className="py-8 text-sm text-muted-foreground">
          Загрузка тренировки...
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16 sm:pb-6">
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-md:flex-col max-md:items-stretch">
            <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-2">
              <Select
                value={draft.type}
                onValueChange={(v) =>
                  mutateDraft((prev) => ({
                    ...prev,
                    type: v as Schema['Workout']['type'],
                  }))
                }
              >
                <SelectTrigger
                  className="h-10 w-[160px] max-md:min-w-0 max-md:w-full max-md:data-[size=default]:h-11"
                  aria-label="Тип тренировки"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(WORKOUT_TYPE_LABELS) as Schema['Workout']['type'][]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {WORKOUT_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                aria-label="Дата тренировки"
                type="date"
                value={draft.workoutDate}
                onChange={(e) => mutateDraft((prev) => ({ ...prev, workoutDate: e.target.value }))}
                className="h-10 w-auto tabular-nums max-md:h-11 max-md:min-w-0 max-md:w-full"
              />

              {!online && (
                <Badge variant="outline" className="gap-1 max-md:col-span-2">
                  <WifiOff className="size-3" /> Офлайн-режим
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2 max-md:grid max-md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => persist('draft')}
                className="min-h-10 flex-1 sm:flex-initial max-md:min-h-11 max-md:px-2"
              >
                {online ? (
                  <Save className="size-4 mr-1.5 max-md:mr-0 max-[380px]:hidden" />
                ) : (
                  <RefreshCw className="size-4 mr-1.5 max-md:mr-0 max-[380px]:hidden" />
                )}
                <span>Черновик</span>
              </Button>
              <Button
                type="button"
                disabled={saving}
                onClick={() => persist('completed')}
                className="min-h-10 flex-1 sm:flex-initial max-md:min-h-11 max-md:px-2"
              >
                <Flag className="size-4 mr-1.5 max-md:mr-0 max-[380px]:hidden" />
                <span>Завершить</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="icon"
                disabled={saving}
                onClick={handleDeleteWorkout}
                aria-label="Удалить тренировку"
                className="h-10 w-10 shrink-0 max-md:size-11"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="workout-title">Название тренировки</Label>
              <Input
                id="workout-title"
                value={draft.title}
                onChange={(e) => mutateDraft((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Название тренировки"
                aria-label="Название тренировки"
                className="h-11 text-base font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="workout-location">Место</Label>
                <Input
                  id="workout-location"
                  list="workout-saved-places"
                  autoComplete="off"
                  maxLength={160}
                  value={draft.location ?? ''}
                  onChange={(e) => {
                    const location = e.target.value || null;
                    mutateDraft((prev) => ({ ...prev, location, placeId: null }));
                  }}
                  placeholder="Место (зал, скалодром, парк)"
                  aria-label="Место"
                  className="h-11"
                />
                <datalist id="workout-saved-places">
                  {placesQuery.data?.items.map((place) => <option key={place.id} value={place.name} />)}
                </datalist>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="workout-duration">Длительность (мин, опционально)</Label>
                <Input
                  id="workout-duration"
                  inputMode="numeric"
                  value={draft.durationSeconds != null ? Math.round(draft.durationSeconds / 60) : ''}
                  onChange={(e) => {
                    const v = e.target.value.trim();
                    mutateDraft((prev) => ({
                      ...prev,
                      durationSeconds: v ? Math.max(0, Math.round(Number(v) * 60)) : null,
                    }));
                  }}
                  placeholder="Общая длительность (мин, опционально)"
                  aria-label="Длительность в минутах"
                  className="h-11 tabular-nums"
                />
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {statusNotice && (
        <Alert>
          <AlertDescription>{statusNotice}</AlertDescription>
        </Alert>
      )}

      {errorNotice && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{errorNotice}</AlertDescription>
        </Alert>
      )}

      {undoSnapshot && (
        <Alert>
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              Упражнение <strong>«{undoSnapshot.name}»</strong> удалено из тренировки
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                mutateDraft((prev) => ({ ...prev, exercises: undoSnapshot.list }));
                setUndoSnapshot(null);
              }}
            >
              <Undo2 className="size-3.5 mr-1" />
              Отменить
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {draft.type === 'climbing' && (
        <ClimbingEditorSection
          attempts={draft.climbingAttempts}
          details={draft.climbingDetails}
          onChangeAttempts={(attempts) =>
            mutateDraft((prev) => ({ ...prev, climbingAttempts: attempts }))
          }
          onChangeDetails={(details) =>
            mutateDraft((prev) => ({ ...prev, climbingDetails: details }))
          }
        />
      )}

      {draft.type !== 'climbing' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between max-md:flex-col max-md:items-stretch max-md:gap-2 max-md:px-6">
            <h2 className="text-lg font-semibold">Упражнения ({draft.exercises.length})</h2>
            <Button type="button" onClick={() => setPickerOpen(true)} className="min-h-11">
              <Plus className="size-4 mr-1.5" />
              Добавить упражнение
            </Button>
          </div>

          {draft.exercises.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center space-y-3">
                <Dumbbell className="size-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Добавьте упражнения из каталога или выберите кардио-сегмент ниже.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPickerOpen(true)}
                  className="min-h-11"
                >
                  <Plus className="size-4 mr-1.5" />
                  Открыть каталог
                </Button>
              </CardContent>
            </Card>
          ) : (
            draft.exercises.map((row, idx) => {
              const def = exercises.find((e) => e.id === row.exerciseId);
              const isExpanded = expandedRowId === row.id;
              const doneCount = row.sets.filter((s) => s.isCompleted).length;
              const allDone = row.sets.length > 0 && doneCount === row.sets.length;
              const nextRow = draft.exercises[idx + 1];
              const allowed = def?.measurementConfig.allowed ?? ['repetitions', 'weightKg'];
              const isUnilateral = def?.measurementConfig.sideMode === 'unilateral';

              const isDragging = dragState?.id === row.id;
              const isDropBefore =
                dragState !== null &&
                dragState.overIdx === idx &&
                dragState.fromIdx > idx;
              const isDropAfter =
                dragState !== null &&
                dragState.overIdx === idx &&
                dragState.fromIdx < idx;

              return (
                <Card
                  key={row.id}
                  ref={(el) => {
                    cardRefs.current[row.id] = el;
                  }}
                  className={cn(
                    !isExpanded && 'py-4',
                    isDragging && 'opacity-60 ring-2 ring-primary',
                    isDropBefore && 'border-t-2 border-t-primary',
                    isDropAfter && 'border-b-2 border-b-primary'
                  )}
                >
                  <CardHeader className="pb-0">
                    <div className="flex items-start justify-between gap-2 max-md:items-center">
                      <button
                        type="button"
                        onPointerDown={(e) => startExerciseDrag(e, row.id, idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowUp' && idx > 0) {
                            e.preventDefault();
                            reorderExercises(idx, idx - 1);
                          } else if (e.key === 'ArrowDown' && idx < draft.exercises.length - 1) {
                            e.preventDefault();
                            reorderExercises(idx, idx + 1);
                          }
                        }}
                        aria-label={`Перетащить упражнение ${def?.name ?? ''}`}
                        title="Перетащите, чтобы изменить порядок"
                        className="mt-0.5 inline-flex h-8 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing touch-none max-md:mt-0 max-md:h-11"
                      >
                        <GripVertical className="size-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedRowId(isExpanded ? '' : row.id)}
                        className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={allDone ? 'default' : 'outline'} className="tabular-nums">
                            #{idx + 1}
                          </Badge>
                          <CardTitle className="text-base">{def?.name ?? 'Упражнение'}</CardTitle>
                          <Badge variant={allDone ? 'secondary' : 'outline'} className="tabular-nums">
                            {doneCount}/{row.sets.length}
                          </Badge>
                        </div>
                        <PreviousPerformanceHint exerciseId={row.exerciseId} />
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 text-destructive max-md:size-11"
                          onClick={() => handleDeleteExercise(row, def?.name ?? 'Упражнение', idx)}
                          aria-label={`Удалить упражнение ${def?.name ?? ''}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 max-md:size-11"
                          onClick={() => setExpandedRowId(isExpanded ? '' : row.id)}
                          aria-label={isExpanded ? 'Свернуть' : 'Раскрыть'}
                        >
                          {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="space-y-3 pt-0">
                      {row.sets.map((s) => (
                        <div
                          key={s.id}
                          className={`rounded-lg border p-3 space-y-3 ${
                            s.isCompleted ? 'bg-muted/50' : 'bg-card'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="icon"
                                variant={s.isCompleted ? 'default' : 'outline'}
                                onClick={() =>
                                  updateSet(row.id, s.id, { isCompleted: !s.isCompleted })
                                }
                                aria-label="Отметить подход выполненным"
                                className="h-11 w-11 shrink-0"
                              >
                                {s.isCompleted ? <Check className="size-4" /> : s.setNumber}
                              </Button>
                              <span className="text-xs font-medium text-muted-foreground">
                                Подход {s.setNumber}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 max-md:size-11"
                                onClick={() => duplicateSet(row.id, s)}
                                aria-label="Дублировать подход"
                              >
                                <Copy className="size-4" />
                              </Button>
                              {row.sets.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-10 w-10 text-destructive max-md:size-11"
                                  onClick={() => removeSet(row.id, s.id)}
                                  aria-label="Удалить подход"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {(isUnilateral || allowed.includes('side')) && (
                              <div className="space-y-1">
                                <Label htmlFor={`${s.id}-side`} className="text-xs">
                                  Сторона
                                </Label>
                                <Select
                                  value={s.side === 'not_applicable' ? 'both' : s.side}
                                  onValueChange={(val) =>
                                    updateSet(row.id, s.id, {
                                      side: val as Schema['ExerciseSet']['side'],
                                    })
                                  }
                                >
                                  <SelectTrigger
                                    id={`${s.id}-side`}
                                    className="h-11 w-full"
                                    aria-label="Сторона"
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="left">Левая</SelectItem>
                                    <SelectItem value="right">Правая</SelectItem>
                                    <SelectItem value="both">Обе</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            )}
                            {allowed.includes('platformHeightCm') && (
                              <MetricStepperInput
                                id={`${s.id}-height`}
                                label="Высота (см)"
                                value={s.platformHeightCm ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'platformHeightCm', -5, 5)}
                                onPlus={() => bumpSetNumber(row.id, s, 'platformHeightCm', 5, 5)}
                                onChange={(val) =>
                                  updateSet(row.id, s.id, { platformHeightCm: val })
                                }
                              />
                            )}
                            {allowed.includes('weightKg') && (
                              <MetricStepperInput
                                id={`${s.id}-weight`}
                                label="Доп. вес (кг)"
                                value={s.weightKg ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'weightKg', -2.5, 0)}
                                onPlus={() => bumpSetNumber(row.id, s, 'weightKg', 2.5, 0)}
                                onChange={(val) => updateSet(row.id, s.id, { weightKg: val })}
                              />
                            )}
                            {allowed.includes('repetitions') && (
                              <MetricStepperInput
                                id={`${s.id}-reps`}
                                label="Повторы"
                                value={s.repetitions ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'repetitions', -1, 1)}
                                onPlus={() => bumpSetNumber(row.id, s, 'repetitions', 1, 1)}
                                onChange={(val) => updateSet(row.id, s.id, { repetitions: val })}
                              />
                            )}
                            {allowed.includes('durationSeconds') && (
                              <MetricStepperInput
                                id={`${s.id}-dur`}
                                label="Время (сек)"
                                value={s.durationSeconds ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'durationSeconds', -5, 1)}
                                onPlus={() => bumpSetNumber(row.id, s, 'durationSeconds', 5, 1)}
                                onChange={(val) =>
                                  updateSet(row.id, s.id, { durationSeconds: val })
                                }
                              />
                            )}
                            {allowed.includes('distanceMeters') && (
                              <MetricStepperInput
                                id={`${s.id}-dist`}
                                label="Дистанция (м)"
                                value={s.distanceMeters ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'distanceMeters', -5, 1)}
                                onPlus={() => bumpSetNumber(row.id, s, 'distanceMeters', 5, 1)}
                                onChange={(val) => updateSet(row.id, s.id, { distanceMeters: val })}
                              />
                            )}
                          </div>
                        </div>
                      ))}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 max-md:flex-col max-md:items-stretch">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => addSet(row.id)}
                          className="min-h-11 w-full sm:w-auto"
                        >
                          <Plus className="size-4 mr-1.5" />
                          Добавить подход
                        </Button>
                        {nextRow && (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setExpandedRowId(nextRow.id)}
                            className="min-h-11 w-full sm:w-auto"
                          >
                            Следующее упражнение
                            <ArrowDown className="size-4 ml-1.5" />
                          </Button>
                        )}
                      </div>

                      <Textarea
                        value={row.notes ?? ''}
                        onChange={(e) =>
                          mutateDraft((prev) => ({
                            ...prev,
                            exercises: prev.exercises.map((ex) =>
                              ex.id === row.id ? { ...ex, notes: e.target.value || null } : ex
                            ),
                          }))
                        }
                        placeholder="Заметка по технике и ощущениям..."
                        rows={2}
                      />
                    </CardContent>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {draft.type !== 'climbing' && (
        <CardioSegmentList
          segments={draft.cardioSegments}
          defaultActivity={draft.type === 'hiking' ? 'hiking' : 'treadmill_walk'}
          onChange={(cardioSegments) =>
            mutateDraft((prev) => ({ ...prev, cardioSegments }))
          }
        />
      )}

      <Card>
        <CardHeader className="pb-2">
          <Label htmlFor="workout-notes">Заметка к тренировке</Label>
        </CardHeader>
        <CardContent>
          <Textarea
            id="workout-notes"
            value={draft.notes ?? ''}
            onChange={(e) =>
              mutateDraft((prev) => ({ ...prev, notes: e.target.value || null }))
            }
            placeholder="Самочувствие, условия, общий комментарий..."
            rows={2}
          />
        </CardContent>
      </Card>

      <ExercisePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        exercises={exercises}
        onSelect={handleAddExercise}
      />
    </div>
  );
};

const PreviousPerformanceHint: React.FC<{ exerciseId: string }> = ({ exerciseId }) => {
  const query = useQuery({
    queryKey: ['analytics', 'exercise-prev', exerciseId],
    queryFn: async () =>
      result(
        await api.GET('/api/v1/analytics/exercises/{id}', {
          params: { path: { id: exerciseId }, query: { limit: 1 } },
        })
      ),
    staleTime: 60_000,
    retry: false,
  });

  const last = query.data?.items?.[0];
  if (!last) return null;
  const summary = last.sets
    .slice(0, 3)
    .map((s) =>
      [
        s.platformHeightCm != null ? `${s.platformHeightCm} см` : null,
        s.weightKg != null && s.weightKg > 0 ? `+${s.weightKg} кг` : null,
        s.repetitions != null ? `${s.repetitions}` : null,
        s.durationSeconds != null ? `${s.durationSeconds}с` : null,
      ]
        .filter(Boolean)
        .join('×')
    )
    .join(', ');

  if (!summary) return null;
  return (
    <CardDescription className="text-xs truncate">
      Прошлый раз ({last.date}): {summary}
    </CardDescription>
  );
};

interface MetricStepperInputProps {
  id: string;
  label: string;
  value: number | '';
  onMinus: () => void;
  onPlus: () => void;
  onChange: (val: number | null) => void;
}

const MetricStepperInput: React.FC<MetricStepperInputProps> = ({
  id,
  label,
  value,
  onMinus,
  onPlus,
  onChange,
}) => (
  <div className="space-y-1">
    <Label htmlFor={id} className="text-xs">
      {label}
    </Label>
    <div className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={onMinus}
        aria-label={`Уменьшить ${label}`}
        className="h-11 w-11 shrink-0"
      >
        <Minus className="size-4" />
      </Button>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => {
          const raw = e.target.value.trim();
          if (!raw) {
            onChange(null);
            return;
          }
          const n = Number(raw.replace(',', '.'));
          if (Number.isFinite(n)) onChange(n);
        }}
        className="h-11 text-center font-medium tabular-nums"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={onPlus}
        aria-label={`Увеличить ${label}`}
        className="h-11 w-11 shrink-0"
      >
        <Plus className="size-4" />
      </Button>
    </div>
  </div>
);
