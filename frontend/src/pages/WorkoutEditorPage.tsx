import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flag,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Undo2,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { SIDE_LABELS, WORKOUT_TYPE_LABELS } from '@/entities/labels';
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
import { cn } from '@/lib/utils';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';
import { readDraft, useOnline } from '@/shared/lib/offline';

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

  // Hydrate from IndexedDB draft first (survives reload/offline), then server record if newer/clean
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

  const moveExercise = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.exercises.length) return;
    mutateDraft((prev) => {
      const copy = [...prev.exercises];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return {
        ...prev,
        exercises: copy.map((e, i) => ({ ...e, position: i + 1 })),
      };
    });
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

  const cycleSide = (cur: Schema['ExerciseSet']['side']): Schema['ExerciseSet']['side'] =>
    cur === 'both' ? 'left' : cur === 'left' ? 'right' : 'both';

  const persist = async (targetStatus: Schema['Workout']['status']) => {
    setSaving(true);
    setErrorNotice(null);
    setStatusNotice(null);

    const resolvedTitle = draft.title.trim() || DEFAULT_WORKOUT_TITLES[draft.type];
    const nextPayload: Schema['WorkoutCreate'] = {
      ...draft,
      title: resolvedTitle,
      status: targetStatus,
      finishedAt: targetStatus === 'completed' ? new Date().toISOString() : draft.finishedAt,
    };
    setDraft(nextPayload);

    // Always store locally first so data is safe on offline or errors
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
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-6 text-xs text-[var(--muted-foreground)]">
        Загрузка тренировки...
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Header Metadata */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2">
            <Select
              aria-label="Тип тренировки"
              value={draft.type}
              onChange={(e) =>
                mutateDraft((prev) => ({
                  ...prev,
                  type: e.target.value as Schema['Workout']['type'],
                }))
              }
              wrapperClassName="w-full min-w-0 sm:w-auto"
              className="h-11 sm:h-9 text-xs font-semibold pr-9"
            >
              {(Object.keys(WORKOUT_TYPE_LABELS) as Schema['Workout']['type'][]).map((t) => (
                <option key={t} value={t}>
                  {WORKOUT_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
            <Input
              aria-label="Дата тренировки"
              type="date"
              value={draft.workoutDate}
              onChange={(e) => mutateDraft((prev) => ({ ...prev, workoutDate: e.target.value }))}
              className="h-11 sm:h-9 min-w-0 w-full sm:w-auto rounded-full font-mono-tech text-xs"
            />
            {!online && (
              <Badge variant="demo" className="col-span-2 w-fit rounded-full sm:col-span-1">
                <WifiOff className="h-3 w-3" /> Офлайн-режим
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => persist('draft')}
              className="rounded-full"
            >
              {online ? <Save className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
              <span>Черновик</span>
            </Button>
            <Button
              type="button"
              variant="forest"
              disabled={saving}
              onClick={() => persist('completed')}
              className="rounded-full"
            >
              <Flag className="h-4 w-4" />
              <span>Завершить</span>
            </Button>
          </div>
        </div>

        <Input
          value={draft.title}
          onChange={(e) => mutateDraft((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="Название тренировки"
          aria-label="Название тренировки"
          className="font-topo-display text-xl sm:text-2xl font-extrabold border-transparent px-0 h-auto rounded-none focus-visible:ring-0"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <Input
              value={draft.location ?? ''}
              onChange={(e) =>
                mutateDraft((prev) => ({ ...prev, location: e.target.value || null, placeId: null }))
              }
              placeholder="Место (зал, скалодром, парк)"
              aria-label="Место"
              className="rounded-full text-xs h-10"
            />
          </div>
          <Input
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
            className="rounded-full text-xs h-10 font-mono-tech"
          />
        </div>
      </div>

      {statusNotice && (
        <div className="rounded-2xl border border-[#647D6D]/40 bg-[#647D6D]/12 px-4 py-3 text-xs">
          {statusNotice}
        </div>
      )}
      {errorNotice && (
        <div
          role="alert"
          className="rounded-2xl border border-[#F2643B]/45 bg-[#F2643B]/10 px-4 py-3 text-xs text-[#C8441F] dark:text-[#FF8561]"
        >
          {errorNotice}
        </div>
      )}

      {/* Undo Exercise Removal Banner */}
      {undoSnapshot && (
        <div className="rounded-2xl border border-[#F2643B]/40 bg-[var(--card)] px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <span>
            Упражнение <strong>«{undoSnapshot.name}»</strong> удалено из тренировки
          </span>
          <button
            type="button"
            onClick={() => {
              mutateDraft((prev) => ({ ...prev, exercises: undoSnapshot.list }));
              setUndoSnapshot(null);
            }}
            className="inline-flex items-center gap-1 font-semibold text-[#F2643B] hover:underline cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Отменить</span>
          </button>
        </div>
      )}

      {/* Climbing Section when climbing */}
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

      {/* Strength Exercises Vertical Accordion */}
      {draft.type !== 'climbing' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-topo-display text-base font-bold">
              Упражнения ({draft.exercises.length})
            </h2>
            <Button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="rounded-full"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить упражнение</span>
            </Button>
          </div>

          {draft.exercises.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--card)] p-6 text-center space-y-3">
              <p className="text-xs text-[var(--muted-foreground)]">
                Добавьте упражнения из каталога или выберите кардио-сегмент ниже.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPickerOpen(true)}
                className="rounded-full"
              >
                <Plus className="h-4 w-4 text-[#F2643B]" />
                <span>Открыть каталог</span>
              </Button>
            </div>
          ) : (
            draft.exercises.map((row, idx) => {
              const def = exercises.find((e) => e.id === row.exerciseId);
              const isExpanded = expandedRowId === row.id;
              const doneCount = row.sets.filter((s) => s.isCompleted).length;
              const allDone = row.sets.length > 0 && doneCount === row.sets.length;
              const nextRow = draft.exercises[idx + 1];
              const allowed = def?.measurementConfig.allowed ?? ['repetitions', 'weightKg'];
              const isUnilateral = def?.measurementConfig.sideMode === 'unilateral';

              return (
                <div
                  key={row.id}
                  className={cn(
                    'rounded-[20px] border bg-[var(--card)] transition-all overflow-hidden',
                    isExpanded ? 'border-[#647D6D]/55 shadow-sm' : 'border-[var(--border)]'
                  )}
                >
                  <div className="p-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedRowId(isExpanded ? '' : row.id)}
                      className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                    >
                      <span
                        className={cn(
                          'h-9 w-9 rounded-full flex items-center justify-center font-mono-tech text-xs font-bold shrink-0',
                          allDone
                            ? 'bg-[#647D6D] text-white'
                            : isExpanded
                              ? 'bg-[var(--foreground)] text-[var(--background)]'
                              : 'bg-[var(--secondary)] text-[var(--muted-foreground)]'
                        )}
                      >
                        {allDone ? <Check className="h-4 w-4" /> : `0${idx + 1}`}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-topo-display text-base sm:text-lg font-bold leading-snug">
                            {def?.name ?? 'Упражнение'}
                          </h3>
                          <Badge
                            variant={allDone ? 'forest' : 'outline'}
                            className="rounded-full font-mono-tech text-[10px]"
                          >
                            {doneCount}/{row.sets.length}
                          </Badge>
                        </div>
                        <PreviousPerformanceHint exerciseId={row.exerciseId} />
                      </div>
                    </button>

                    {/* Top-right Delete + Reorder + Expand */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => moveExercise(idx, -1)}
                          aria-label="Переместить вверх"
                          className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] cursor-pointer hidden sm:flex"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {idx < draft.exercises.length - 1 && (
                        <button
                          type="button"
                          onClick={() => moveExercise(idx, 1)}
                          aria-label="Переместить вниз"
                          className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] cursor-pointer hidden sm:flex"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteExercise(row, def?.name ?? 'Упражнение', idx)}
                        aria-label={`Удалить упражнение ${def?.name ?? ''}`}
                        title="Удалить упражнение из тренировки"
                        className="h-10 w-10 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--secondary)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedRowId(isExpanded ? '' : row.id)}
                        aria-label={isExpanded ? 'Свернуть' : 'Раскрыть'}
                        className="h-10 w-10 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--secondary)] cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2 space-y-3 border-t border-[var(--border)]">
                      {row.sets.map((s) => (
                        <div
                          key={s.id}
                          className={cn(
                            'p-3 sm:p-3.5 rounded-2xl border space-y-2.5 transition-all',
                            s.isCompleted
                              ? 'bg-[#647D6D]/12 border-[#647D6D]/45'
                              : 'bg-[var(--background)]/75 border-[var(--border)]'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => updateSet(row.id, s.id, { isCompleted: !s.isCompleted })}
                                aria-label="Отметить подход выполненным"
                                className={cn(
                                  'h-11 w-11 rounded-full flex items-center justify-center font-mono-tech text-xs font-bold cursor-pointer shrink-0',
                                  s.isCompleted
                                    ? 'bg-[#647D6D] text-white'
                                    : 'border-2 border-[#F2643B] text-[#F2643B] hover:bg-[#F2643B] hover:text-white'
                                )}
                              >
                                {s.isCompleted ? <Check className="h-5 w-5" /> : s.setNumber}
                              </button>
                              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                                Подход {s.setNumber}
                              </span>
                              {(isUnilateral || allowed.includes('side')) && (
                                <button
                                  type="button"
                                  onClick={() => updateSet(row.id, s.id, { side: cycleSide(s.side) })}
                                  className="h-9 px-3 rounded-full border border-[var(--border)] bg-[var(--card)] text-xs font-semibold cursor-pointer"
                                >
                                  {SIDE_LABELS[s.side]}
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => duplicateSet(row.id, s)}
                                aria-label="Дублировать подход"
                                className="h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              {row.sets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeSet(row.id, s.id)}
                                  aria-label="Удалить подход"
                                  className="h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:text-[var(--destructive)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {allowed.includes('platformHeightCm') && (
                              <MetricStepperInput
                                label="Высота (см)"
                                value={s.platformHeightCm ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'platformHeightCm', -5, 5)}
                                onPlus={() => bumpSetNumber(row.id, s, 'platformHeightCm', 5, 5)}
                                onChange={(val) => updateSet(row.id, s.id, { platformHeightCm: val })}
                              />
                            )}
                            {allowed.includes('weightKg') && (
                              <MetricStepperInput
                                label="Доп. вес (кг)"
                                value={s.weightKg ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'weightKg', -2.5, 0)}
                                onPlus={() => bumpSetNumber(row.id, s, 'weightKg', 2.5, 0)}
                                onChange={(val) => updateSet(row.id, s.id, { weightKg: val })}
                              />
                            )}
                            {allowed.includes('repetitions') && (
                              <MetricStepperInput
                                label="Повторы"
                                value={s.repetitions ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'repetitions', -1, 1)}
                                onPlus={() => bumpSetNumber(row.id, s, 'repetitions', 1, 1)}
                                onChange={(val) => updateSet(row.id, s.id, { repetitions: val })}
                              />
                            )}
                            {allowed.includes('durationSeconds') && (
                              <MetricStepperInput
                                label="Время (сек)"
                                value={s.durationSeconds ?? ''}
                                onMinus={() => bumpSetNumber(row.id, s, 'durationSeconds', -5, 1)}
                                onPlus={() => bumpSetNumber(row.id, s, 'durationSeconds', 5, 1)}
                                onChange={(val) => updateSet(row.id, s.id, { durationSeconds: val })}
                              />
                            )}
                            {allowed.includes('distanceMeters') && (
                              <MetricStepperInput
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

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => addSet(row.id)}
                          className="rounded-full w-full sm:w-auto"
                        >
                          <Plus className="h-4 w-4 text-[#F2643B]" />
                          <span>Добавить подход</span>
                        </Button>
                        {nextRow && (
                          <Button
                            type="button"
                            onClick={() => setExpandedRowId(nextRow.id)}
                            className="rounded-full w-full sm:w-auto"
                          >
                            <span>Следующее упражнение</span>
                            <ArrowDown className="h-4 w-4" />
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
                        className="rounded-2xl min-h-[52px] text-xs"
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Cardio Segments */}
      {draft.type !== 'climbing' && (
        <CardioSegmentList
          segments={draft.cardioSegments}
          defaultActivity={draft.type === 'hiking' ? 'hiking' : 'treadmill_walk'}
          onChange={(cardioSegments) =>
            mutateDraft((prev) => ({ ...prev, cardioSegments }))
          }
        />
      )}

      {/* General Workout Notes */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
        <label htmlFor="workout-notes" className="text-xs font-semibold block">
          Заметка к тренировке
        </label>
        <Textarea
          id="workout-notes"
          value={draft.notes ?? ''}
          onChange={(e) =>
            mutateDraft((prev) => ({ ...prev, notes: e.target.value || null }))
          }
          placeholder="Самочувствие, условия, общий комментарий..."
          className="rounded-2xl min-h-[60px]"
        />
      </div>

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
    <div className="text-xs font-mono-tech text-[#647D6D] mt-0.5 truncate">
      Пред ({last.date}): {summary}
    </div>
  );
};

interface MetricStepperInputProps {
  label: string;
  value: number | '';
  onMinus: () => void;
  onPlus: () => void;
  onChange: (val: number | null) => void;
}

const MetricStepperInput: React.FC<MetricStepperInputProps> = ({
  label,
  value,
  onMinus,
  onPlus,
  onChange,
}) => (
  <div className="flex items-center justify-between rounded-full border border-[var(--border)] bg-[var(--card)] h-11 px-1.5">
    <button
      type="button"
      onClick={onMinus}
      aria-label={`Уменьшить ${label}`}
      className="h-9 w-10 rounded-full flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer shrink-0"
    >
      <Minus className="h-4 w-4" />
    </button>
    <div className="flex flex-col items-center justify-center flex-1 min-w-0">
      <span className="text-[9px] uppercase tracking-wider text-[var(--muted-foreground)] leading-none">
        {label}
      </span>
      <input
        aria-label={label}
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
        className="w-20 text-center bg-transparent font-mono-tech text-xs font-bold outline-none mt-0.5"
      />
    </div>
    <button
      type="button"
      onClick={onPlus}
      aria-label={`Увеличить ${label}`}
      className="h-9 w-10 rounded-full flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer shrink-0"
    >
      <Plus className="h-4 w-4" />
    </button>
  </div>
);
