import React, { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  ArrowDown,
  Check,
  Circle,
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
import { METRIC_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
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

type UndoDeletion =
  | { kind: 'exercise'; row: Schema['WorkoutExercise']; name: string; index: number }
  | { kind: 'set'; rowId: string; set: Schema['ExerciseSet']; index: number };

function createBlankSet(setNumber: number, side: Schema['ExerciseSet']['side']): Schema['ExerciseSet'] {
  return {
    id: crypto.randomUUID(),
    setNumber,
    repetitions: null,
    weightKg: null,
    durationSeconds: null,
    platformHeightCm: null,
    distanceMeters: null,
    rpe: null,
    restSeconds: null,
    side,
    isWarmup: false,
    isCompleted: false,
  };
}

export const WorkoutEditorPage: React.FC<WorkoutEditorPageProps> = ({ defaultType = 'strength' }) => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { session } = useAuth();
  const requestedType = searchParams.get('type');
  const initialType = requestedType && Object.hasOwn(WORKOUT_TYPE_LABELS, requestedType)
    ? requestedType as Schema['Workout']['type']
    : defaultType;

  const key = JSON.stringify([session?.user.id, id ?? initialType]);
  return id ? <ExistingWorkoutEditor key={key} id={id} /> : <WorkoutEditor key={key} initialType={initialType} />;
};

function ExistingWorkoutEditor({ id }: { id: string }) {
  const { session } = useAuth();
  const owner = session?.user.id ?? '';
  const online = useOnline();
  const localDraftQuery = useQuery({
    queryKey: ['workout-editor-draft', owner, id],
    enabled: Boolean(owner),
    queryFn: async () => (await readDraft(owner, id)) ?? null,
    networkMode: 'always',
    retry: false,
    gcTime: 0,
  });
  const remoteQuery = useQuery({
    queryKey: ['workout', id],
    queryFn: async ({ signal }) =>
      result(await api.GET('/api/v1/workouts/{id}', { params: { path: { id } }, signal })),
    retry: (count, error) => count === 0 && !(error instanceof ApiError && error.status === 404),
  });

  if (!localDraftQuery.isPending) {
    const local = localDraftQuery.data;
    const remote = remoteQuery.data;
    if (local?.dirty && local.input.id === id) {
      return <WorkoutEditor id={id} initialType={local.input.type} initialDraft={local.input}
        initialRevision={local.revision} initialPendingCreate={local.pendingCreate} restoredLocally />;
    }
    if (remote?.id === id) {
      const { revision, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = remote;
      return <WorkoutEditor id={id} initialType={input.type} initialDraft={input} initialRevision={revision} />;
    }
  }

  const resolving = localDraftQuery.isPending || (online && remoteQuery.isFetching);
  const notFound = remoteQuery.error instanceof ApiError && remoteQuery.error.status === 404;
  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle role="heading" aria-level={1}>
          {resolving ? 'Загрузка тренировки…' : notFound ? 'Тренировка не найдена' : 'Не удалось загрузить тренировку'}
        </CardTitle>
      </CardHeader>
      {!resolving && (
        <CardContent className="items-start">
          <p className="text-sm text-muted-foreground" role="status">
            {!online ? 'Подключитесь к сети, чтобы открыть тренировку.' :
              notFound ? 'Эта запись недоступна. Другие тренировки можно открыть в журнале.' :
              'Повторите загрузку или вернитесь в журнал.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {!notFound && (
              <Button type="button" variant="secondary" disabled={!online}
                onClick={() => { void remoteQuery.refetch(); }}>
                Повторить загрузку
              </Button>
            )}
            <Button asChild variant="outline"><Link to="/history">Открыть журнал</Link></Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function WorkoutEditor({
  id, initialType, initialDraft, initialRevision, initialPendingCreate, restoredLocally = false,
}: {
  id?: string;
  initialType: Schema['Workout']['type'];
  initialDraft?: Schema['WorkoutCreate'];
  initialRevision?: number;
  initialPendingCreate?: Schema['WorkoutCreate'];
  restoredLocally?: boolean;
}) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const owner = session?.user.id ?? '';
  const timezone = session?.user.timezone ?? 'Europe/Moscow';
  const online = useOnline();
  const invalidate = useInvalidateWorkouts();
  const catalogQuery = useExerciseCatalog(true);
  const exercises = catalogQuery.data ?? [];
  const [draft, setDraft] = useState(() => initialDraft ?? createBlankWorkout(initialType, timezone));
  const draftRef = useRef(draft);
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
  const [revision, setRevision] = useState(initialRevision);
  const [pendingCreate, setPendingCreate] = useState(initialPendingCreate);
  const [expandedRowId, setExpandedRowId] = useState(draft.exercises[0]?.id ?? '');
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerTrigger = useRef<HTMLButtonElement | null>(null);
  const [undoDeletion, setUndoDeletion] = useState<UndoDeletion | null>(null);
  const [setError, setSetError] = useState<{ id: string; message: string } | null>(null);
  const operationInProgress = useRef(false);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(
    restoredLocally ? 'Восстановлен несинхронизированный локальный черновик.' : null
  );
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [dragState, setDragState] = useState<{
    id: string;
    fromIdx: number;
    overIdx: number;
  } | null>(null);

  const changeDraft = (next: Schema['WorkoutCreate']) => {
    draftRef.current = next;
    setDraft(next);
  };

  const mutateDraft = (updater: (prev: Schema['WorkoutCreate']) => Schema['WorkoutCreate']) => {
    if (operationInProgress.current) return;
    const next = updater(draftRef.current);
    changeDraft(next);
    if (owner) {
      void saveDraftLocally(owner, next, revision, pendingCreate).catch(() => {
        setErrorNotice('Не удалось сохранить черновик на устройстве.');
      });
    }
  };

  const handleAddExercise = (ex: Schema['Exercise']) => {
    const defaultSet = createBlankSet(1, ex.measurementConfig.sideMode === 'unilateral' ? 'both' : 'not_applicable');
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
    setUndoDeletion({ kind: 'exercise', row, name, index: idx });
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
    setSetError((error) => error?.id === setId ? null : error);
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
    field: 'repetitions' | 'weightKg' | 'durationSeconds' | 'platformHeightCm' | 'distanceMeters' | 'rpe' | 'restSeconds',
    delta: number,
    min: number
  ) => {
    if (s[field] == null && delta < 0) return;
    const cur = s[field] ?? 0;
    const next = Math.max(min, Math.round((cur + delta) * 100) / 100);
    updateSet(rowId, s.id, { [field]: field === 'rpe' ? Math.min(10, next) : next });
  };

  const nextSetNumber = (row: Schema['WorkoutExercise']) => {
    const removedNumber = undoDeletion?.kind === 'set' && undoDeletion.rowId === row.id
      ? undoDeletion.set.setNumber
      : 0;
    return Math.max(removedNumber, ...row.sets.map((set) => set.setNumber)) + 1;
  };

  const addSet = (rowId: string, side: Schema['ExerciseSet']['side']) => {
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((row) => row.id === rowId
        ? { ...row, sets: [...row.sets, createBlankSet(nextSetNumber(row), side)] }
        : row),
    }));
  };

  const duplicateSet = (rowId: string, source: Schema['ExerciseSet']) => {
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((row) => row.id === rowId
        ? { ...row, sets: [...row.sets, {
            ...source,
            id: crypto.randomUUID(),
            setNumber: nextSetNumber(row),
            isCompleted: false,
          }] }
        : row),
    }));
  };

  const toggleCompleted = (rowId: string, set: Schema['ExerciseSet'], config?: Schema['MeasurementConfig']) => {
    if (!set.isCompleted) {
      if (!config) {
        setSetError({ id: set.id, message: 'Загрузите каталог, чтобы проверить параметры подхода.' });
        return;
      }
      const missing = config.required.filter((metric) =>
        metric === 'side' ? set.side === 'not_applicable' : set[metric] == null
      );
      if (missing.length) {
        setSetError({ id: set.id, message: `Заполните обязательные поля: ${missing.map((metric) => METRIC_LABELS[metric]).join(', ')}.` });
        return;
      }
      if ((set.repetitions != null && set.repetitions < 1) ||
          (set.durationSeconds != null && set.durationSeconds < 1) ||
          (set.platformHeightCm != null && set.platformHeightCm <= 0) ||
          (set.distanceMeters != null && set.distanceMeters <= 0)) {
        setSetError({ id: set.id, message: 'Повторы, время, высота и дистанция должны быть больше нуля.' });
        return;
      }
      if (set.rpe != null && set.rpe > 10) {
        setSetError({ id: set.id, message: 'Укажите RPE от 0 до 10.' });
        return;
      }
    }
    updateSet(rowId, set.id, { isCompleted: !set.isCompleted });
  };

  const removeSet = (rowId: string, set: Schema['ExerciseSet'], index: number) => {
    setUndoDeletion({ kind: 'set', rowId, set, index });
    mutateDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((row) => row.id === rowId
        ? { ...row, sets: row.sets.filter((item) => item.id !== set.id) }
        : row),
    }));
  };

  const undoRemove = () => {
    if (!undoDeletion) return;
    mutateDraft((prev) => {
      const insert = <T,>(items: T[], item: T) => [
        ...items.slice(0, undoDeletion.index), item, ...items.slice(undoDeletion.index),
      ];
      if (undoDeletion.kind === 'exercise') {
        return {
          ...prev,
          exercises: insert(prev.exercises, undoDeletion.row).map((row, index) => ({ ...row, position: index + 1 })),
        };
      }
      return {
        ...prev,
        exercises: prev.exercises.map((row) => row.id === undoDeletion.rowId
          ? { ...row, sets: insert(row.sets, undoDeletion.set) }
          : row),
      };
    });
    setExpandedRowId(undoDeletion.kind === 'set' ? undoDeletion.rowId : undoDeletion.row.id);
    setUndoDeletion(null);
  };

  const handleDeleteWorkout = async () => {
    if (operationInProgress.current) return;
    const hasServerRecord = Boolean(id && revision !== undefined);
    const confirmed = window.confirm(
      hasServerRecord
        ? `Удалить тренировку «${draft.title || DEFAULT_WORKOUT_TITLES[draft.type]}» безвозвратно?`
        : 'Удалить текущую тренировку и очистить черновик?'
    );
    if (!confirmed) return;

    operationInProgress.current = true;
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
      operationInProgress.current = false;
      setSaving(false);
    }
  };

  const persist = async (targetStatus: Schema['Workout']['status']) => {
    if (operationInProgress.current) return;
    operationInProgress.current = true;
    setSaving(true);
    setErrorNotice(null);
    setStatusNotice(null);

    const current = draftRef.current;
    const resolvedTitle = current.title.trim() || DEFAULT_WORKOUT_TITLES[current.type];
    const nextPayload: Schema['WorkoutCreate'] = {
      ...current,
      title: resolvedTitle,
      location: current.location?.trim() || null,
      status: targetStatus,
      finishedAt: targetStatus === 'completed' ? current.finishedAt ?? new Date().toISOString() : current.finishedAt,
    };
    changeDraft(nextPayload);

    try {
      if (owner) {
        try {
          await saveDraftLocally(owner, nextPayload, revision, pendingCreate);
        } catch {
          setErrorNotice('Не удалось сохранить черновик на устройстве. Повторите сохранение.');
          return;
        }
      }

      if (!navigator.onLine || !session?.csrfToken) {
        setStatusNotice('Нет подключения к сети. Тренировка сохранена на устройстве.');
        return;
      }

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
      const local = await readDraft(owner, nextPayload.id).catch(() => undefined);
      setPendingCreate(local?.pendingCreate);
      setErrorNotice(errorMessage(err));
    } finally {
      operationInProgress.current = false;
      setSaving(false);
    }
  };

  const openPicker = (event: React.MouseEvent<HTMLButtonElement>) => {
    pickerTrigger.current = event.currentTarget;
    setPickerOpen(true);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16 sm:pb-6" inert={saving}>
      <Card>
        <CardHeader className="min-w-0 space-y-4 max-sm:px-[16px]">
          <div className="flex flex-col gap-3 @xl/card-header:flex-row @xl/card-header:flex-wrap @xl/card-header:items-center @xl/card-header:justify-between">
            <div className="grid min-w-0 items-center gap-2 @min-[14rem]/card-header:grid-cols-2 @xl/card-header:flex @xl/card-header:flex-wrap">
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
                  className="min-w-0 w-full data-[size=default]:h-11 @xl/card-header:w-40"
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
                className="h-11 min-w-0 w-full tabular-nums max-sm:px-[8px] @xl/card-header:w-auto"
              />

              {!online && (
                <Badge variant="outline" className="col-span-2 gap-1">
                  <WifiOff className="size-3" /> Офлайн-режим
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => persist('draft')}
                className="min-h-[44px] grow whitespace-normal px-2"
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
                className="min-h-[44px] grow whitespace-normal px-2"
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
                className="size-[44px] shrink-0"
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

      {undoDeletion && (
        <Alert className="sticky top-14 z-10 shadow-sm">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span role="status">
              {undoDeletion.kind === 'exercise'
                ? `Удалено упражнение «${undoDeletion.name}».`
                : `Удалён подход ${undoDeletion.set.setNumber}.`}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={undoRemove} disabled={saving}>
              <Undo2 className="size-3.5" />
              Отменить удаление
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
          <div className="flex flex-wrap items-center justify-between gap-2 max-md:px-[16px]">
            <h2 className="text-lg font-semibold">Упражнения ({draft.exercises.length})</h2>
            <Button type="button" onClick={openPicker} className="min-h-[44px] whitespace-normal max-md:w-full">
              <Plus className="size-4 mr-1.5" />
              Добавить упражнение
            </Button>
          </div>

          {draft.exercises.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center space-y-3 max-sm:px-[16px]">
                <Dumbbell className="size-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Добавьте упражнения из каталога или выберите кардио-сегмент ниже.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={openPicker}
                  className="min-h-[44px] whitespace-normal"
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
                  <CardHeader className="pb-0 max-sm:px-[16px]">
                    <div className="flex flex-wrap items-start gap-2 max-md:items-center">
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
                        className="min-w-[min(7rem,100%)] flex-1 space-y-1 text-left cursor-pointer focus-visible:outline-2"
                        aria-expanded={isExpanded}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-base wrap-anywhere">{def?.name ?? 'Упражнение'}</CardTitle>
                          <Badge variant={allDone ? 'default' : 'outline'} className="h-auto tabular-nums"
                            aria-label={`Выполнено подходов: ${doneCount} из ${row.sets.length}`}>
                            {doneCount}/{row.sets.length}
                          </Badge>
                        </div>
                        <PreviousPerformanceHint exerciseId={row.exerciseId} />
                      </button>

                      <div className="ml-auto flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-[44px] text-destructive"
                          onClick={() => handleDeleteExercise(row, def?.name ?? 'Упражнение', idx)}
                          aria-label={`Удалить упражнение ${def?.name ?? ''}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-[44px]"
                          onClick={() => setExpandedRowId(isExpanded ? '' : row.id)}
                          aria-label={isExpanded ? 'Свернуть' : 'Раскрыть'}
                        >
                          {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="space-y-3 pt-0 max-sm:px-[16px]">
                      {row.sets.map((s, setIndex) => (
                        <div
                          key={s.id}
                          className={`rounded-lg border p-3 space-y-3 max-sm:px-[12px] ${
                            s.isCompleted ? 'bg-muted/50' : 'bg-card'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="icon"
                                variant={s.isCompleted ? 'default' : 'outline'}
                                onClick={() => toggleCompleted(row.id, s, def?.measurementConfig)}
                                aria-pressed={s.isCompleted}
                                aria-describedby={setError?.id === s.id ? `${s.id}-error` : undefined}
                                aria-label="Отметить подход выполненным"
                                className="size-[44px] shrink-0"
                              >
                                {s.isCompleted ? <Check className="size-4" /> : <Circle className="size-4" />}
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
                                className="size-[44px]"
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
                                  className="size-[44px] text-destructive"
                                  onClick={() => removeSet(row.id, s, setIndex)}
                                  aria-label="Удалить подход"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              )}
                            </div>
                          </div>

                          {setError?.id === s.id && (
                            <p id={`${s.id}-error`} role="alert" className="text-sm text-destructive">
                              {setError.message}
                            </p>
                          )}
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
                                integer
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
                                integer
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
                            {def?.measurementConfig.required.includes('rpe') && (
                              <MetricStepperInput
                                id={`${s.id}-rpe`}
                                label={METRIC_LABELS.rpe}
                                value={s.rpe ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'rpe', -1, 0)}
                                onPlus={() => bumpSetNumber(row.id, s, 'rpe', 1, 0)}
                                onChange={(val) => updateSet(row.id, s.id, { rpe: val })}
                              />
                            )}
                            {def?.measurementConfig.required.includes('restSeconds') && (
                              <MetricStepperInput
                                id={`${s.id}-rest`}
                                label={METRIC_LABELS.restSeconds}
                                value={s.restSeconds ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'restSeconds', -5, 0)}
                                onPlus={() => bumpSetNumber(row.id, s, 'restSeconds', 5, 0)}
                                onChange={(val) => updateSet(row.id, s.id, { restSeconds: val })}
                                integer
                              />
                            )}
                          </div>
                        </div>
                      ))}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 max-md:flex-col max-md:items-stretch">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => addSet(row.id, isUnilateral ? 'both' : 'not_applicable')}
                          className="min-h-[44px] w-full whitespace-normal sm:w-auto"
                        >
                          <Plus className="size-4 mr-1.5" />
                          Добавить подход
                        </Button>
                        {nextRow && (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setExpandedRowId(nextRow.id)}
                            className="min-h-[44px] w-full whitespace-normal sm:w-auto"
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
        <CardHeader className="pb-2 max-sm:px-[16px]">
          <Label htmlFor="workout-notes">Заметка к тренировке</Label>
        </CardHeader>
        <CardContent className="max-sm:px-[16px]">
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
        onCloseAutoFocus={(event) => {
          const trigger = pickerTrigger.current;
          if (!trigger?.isConnected) return;
          event.preventDefault();
          trigger.focus();
        }}
        exercises={exercises}
        catalogPending={catalogQuery.isPending}
        catalogError={catalogQuery.isError}
        catalogFetching={catalogQuery.isFetching}
        onRetryCatalog={() => { void catalogQuery.refetch(); }}
        onSelect={handleAddExercise}
      />
    </div>
  );
}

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
  integer?: boolean;
}

const MetricStepperInput: React.FC<MetricStepperInputProps> = ({
  id,
  label,
  value,
  onMinus,
  onPlus,
  onChange,
  integer = false,
}) => {
  const [text, setText] = useState<string | null>(null);
  return (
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
          className="size-[44px] shrink-0"
        >
          <Minus className="size-4" />
        </Button>
        <Input
          id={id}
          type="text"
          inputMode={integer ? 'numeric' : 'decimal'}
          value={text ?? value}
          onChange={(event) => {
            const raw = event.target.value.trim();
            const pattern = integer ? /^\d*$/ : /^\d*(?:[.,]\d*)?$/;
            if (!pattern.test(raw)) return;
            const parsed = Number(raw.replace(',', '.'));
            setText(raw);
            onChange(raw && Number.isFinite(parsed) ? parsed : null);
          }}
          onBlur={() => setText(null)}
          className="h-11 min-w-0 px-1 text-center font-medium tabular-nums"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onPlus}
          aria-label={`Увеличить ${label}`}
          className="size-[44px] shrink-0"
        >
          <Plus className="size-4" />
        </Button>
      </div>
    </div>
  );
};
