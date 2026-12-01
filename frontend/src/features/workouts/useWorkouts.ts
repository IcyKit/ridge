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

export function useExerciseCatalog() {
  const { session } = useAuth();
  const owner = session?.user.id ?? '';

  const query = useQuery({
    queryKey: ['exercises', owner],
    enabled: Boolean(owner),
    networkMode: 'always',
    queryFn: async () => {
      try {
        const items: Schema['Exercise'][] = [];
        let cursor: string | undefined;
        for (let i = 0; i < 10; i++) {
          const page = result(
            await api.GET('/api/v1/exercises', {
              params: { query: { limit: 100, cursor } },
            })
          );
          items.push(...page.items);
          if (!page.nextCursor) break;
          cursor = page.nextCursor;
        }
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
    pendingCreate: pendingCreate ?? (revision === undefined ? input : undefined),
    dirty: true,
    updated: Date.now(),
  };
  await writeDraft(owner, draft);
  return draft;
}

export async function syncWorkoutToServer(
  owner: string,
  input: Schema['WorkoutCreate'],
  revision?: number,
  pendingCreate?: Schema['WorkoutCreate']
): Promise<Schema['Workout']> {
  // If never created on server yet (or pendingCreate exists), use idempotent POST
  if (revision === undefined) {
    const payload = pendingCreate ?? input;
    const created = result(await api.POST('/api/v1/workouts', { body: payload }));
    // If user modified input further while pendingCreate was queued, apply PATCH
    if (pendingCreate && JSON.stringify(pendingCreate) !== JSON.stringify(input)) {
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
