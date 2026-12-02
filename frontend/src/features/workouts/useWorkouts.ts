import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/app/auth';
import { api, ApiError, result, type Schema } from '@/shared/api/client';
import { localDay } from '@/shared/lib/dates';
import {
  forgetDraft,
  listDrafts,
  readCatalog,
  writeCatalog,
  writeDraft,
  type LocalDraft,
} from '@/shared/lib/offline';

const activeExercises = (items: Schema['Exercise'][]) => items.filter((exercise) => !exercise.isArchived);

export function useExerciseCatalog(includeArchived = false) {
  const { session } = useAuth();
  const owner = session?.user.id ?? '';

  const query = useQuery({
    queryKey: ['exercises', owner],
    enabled: Boolean(owner),
    networkMode: 'always',
    queryFn: async ({ signal }) => {
      try {
        const items: Schema['Exercise'][] = [];
        let cursor: string | undefined;
        do {
          const page = result(
            await api.GET('/api/v1/exercises', {
              signal,
              params: { query: { limit: 100, cursor, includeArchived: true } },
            })
          );
          items.push(...page.items);
          cursor = page.nextCursor ?? undefined;
        } while (cursor);
        await writeCatalog(owner, items).catch(() => undefined);
        return items;
      } catch (err) {
        if (err instanceof TypeError) {
          const cached = await readCatalog(owner).catch(() => undefined);
          if (cached) return cached;
        }
        throw err;
      }
    },
    staleTime: 60_000,
    select: includeArchived ? undefined : activeExercises,
  });

  return query;
}

export function useLocalDrafts() {
  const { session } = useAuth();
  const owner = session?.user.id ?? '';

  return useQuery({
    queryKey: ['local-drafts', owner],
    enabled: Boolean(owner),
    networkMode: 'always',
    queryFn: () => listDrafts(owner),
  });
}

export const DEFAULT_WORKOUT_TITLES: Record<Schema['Workout']['type'], string> = {
  strength: 'Силовая тренировка',
  climbing: 'Сессия скалолазания',
  cardio: 'Кардио-тренировка',
  hiking: 'Выход на маршрут',
  recovery: 'Восстановительная сессия',
  other: 'Тренировка',
};

export function createBlankWorkout(
  type: Schema['Workout']['type'],
  timezone: string
): Schema['WorkoutCreate'] {
  return {
    id: crypto.randomUUID(),
    type,
    status: 'in_progress',
    title: '',
    workoutDate: localDay(timezone),
    startedAt: new Date().toISOString(),
    finishedAt: null,
    durationSeconds: null,
    placeId: null,
    location: null,
    perceivedExertion: null,
    notes: null,
    exercises: [],
    climbingDetails: type === 'climbing' ? {} : null,
    climbingAttempts: [],
    cardioSegments: [],
  };
}

export async function saveDraftLocally(
  owner: string,
  input: Schema['WorkoutCreate'],
  revision?: number,
  pendingCreate?: Schema['WorkoutCreate']
): Promise<LocalDraft> {
  const draft: LocalDraft = {
    input,
    revision,
    pendingCreate,
    dirty: true,
    updated: Date.now(),
  };
  await writeDraft(owner, draft);
  return draft;
}

// A draft may remember the selected unit before the user enters an incline.
function omitUnusedInclineUnits(input: Schema['WorkoutCreate']) {
  if (!input.cardioSegments.some(s => s.inclineValue == null && s.inclineUnit != null)) return input;
  return {
    ...input,
    cardioSegments: input.cardioSegments.map(s => s.inclineValue == null ? { ...s, inclineUnit: null } : s),
  };
}

export async function syncWorkoutToServer(
  owner: string,
  input: Schema['WorkoutCreate'],
  revision?: number,
  pendingCreate?: Schema['WorkoutCreate']
): Promise<Schema['Workout']> {
  input = omitUnusedInclineUnits(input);
  if (revision === undefined) {
    // Older local drafts may contain an unsent blank title in their pending payload.
    input = { ...input, title: input.title.trim() || DEFAULT_WORKOUT_TITLES[input.type] };
    const payload = pendingCreate?.id === input.id && pendingCreate.title.trim()
      ? omitUnusedInclineUnits(pendingCreate) : input;
    await saveDraftLocally(owner, input, undefined, payload);
    const response = await api.POST('/api/v1/workouts', { body: payload });
    if (response.response.status === 422) {
      // Validation rejected this create, so the next attempt can use corrected measurements.
      await saveDraftLocally(owner, input).catch(() => undefined);
    }
    const created = result(response);
    // If user modified input further while pendingCreate was queued, apply PATCH
    if (payload !== input && JSON.stringify(payload) !== JSON.stringify(input)) {
      const updated = result(
        await api.PATCH('/api/v1/workouts/{id}', {
          params: { path: { id: created.id } },
          body: {
            type: input.type,
            status: input.status,
            title: input.title,
            workoutDate: input.workoutDate,
            startedAt: input.startedAt,
            finishedAt: input.finishedAt,
            durationSeconds: input.durationSeconds,
            placeId: input.placeId,
            location: input.location,
            perceivedExertion: input.perceivedExertion,
            notes: input.notes,
            exercises: input.exercises,
            climbingDetails: input.climbingDetails,
            climbingAttempts: input.climbingAttempts,
            cardioSegments: input.cardioSegments,
            revision: created.revision,
          },
        })
      );
      await forgetDraft(owner, input.id).catch(() => undefined);
      return updated;
    }
    await forgetDraft(owner, input.id).catch(() => undefined);
    return created;
  }

  // Existing workout: optimistic revision PATCH
  try {
    const updated = result(
      await api.PATCH('/api/v1/workouts/{id}', {
        params: { path: { id: input.id } },
        body: {
          type: input.type,
          status: input.status,
          title: input.title,
          workoutDate: input.workoutDate,
          startedAt: input.startedAt,
          finishedAt: input.finishedAt,
          durationSeconds: input.durationSeconds,
          placeId: input.placeId,
          location: input.location,
          perceivedExertion: input.perceivedExertion,
          notes: input.notes,
          exercises: input.exercises,
          climbingDetails: input.climbingDetails,
          climbingAttempts: input.climbingAttempts,
          cardioSegments: input.cardioSegments,
          revision,
        },
      })
    );
    await forgetDraft(owner, input.id).catch(() => undefined);
    return updated;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 409 || err.status === 412)) {
      throw new ApiError(err.status, {
        code: 'conflict',
        message: 'Тренировка была изменена в другом окне или на сервере. Локальный черновик сохранён.',
        requestId: err.problem?.requestId ?? '',
      });
    }
    throw err;
  }
}

export function useInvalidateWorkouts() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['workouts'] });
    void queryClient.invalidateQueries({ queryKey: ['workout'] });
    void queryClient.invalidateQueries({ queryKey: ['places'] });
    void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    void queryClient.invalidateQueries({ queryKey: ['local-drafts'] });
  };
}

export function useRefreshLocalDraftsOnMount() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const owner = session?.user.id ?? '';
  useEffect(() => {
    if (owner) void queryClient.invalidateQueries({ queryKey: ['local-drafts', owner] });
  }, [owner, queryClient]);
}
