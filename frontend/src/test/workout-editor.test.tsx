import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorkoutEditorPage } from '@/pages/WorkoutEditorPage';
import { api, type Schema } from '@/shared/api/client';
import { createBlankWorkout } from '@/features/workouts/useWorkouts';
import { writeDraft } from '@/shared/lib/offline';

const workoutResponse = vi.hoisted(() => ({ status: 500, data: undefined as Schema['Workout'] | undefined }));
const owner = '00000000-0000-0000-0000-000000000010';

afterEach(cleanup);

const mockExercises: Schema['Exercise'][] = [
  {
    id: 'ex-step-ups',
    name: 'Зашагивания на тумбу',
    slug: 'step-ups',
    muscleGroups: ['Ноги'],
    equipment: ['Тумба'],
    measurementConfig: {
      allowed: ['platformHeightCm', 'repetitions', 'side'],
      required: ['repetitions'],
      sideMode: 'unilateral',
      externalLoadVolume: false,
    },
    ownerUserId: null,
    isArchived: false,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'ex-side-plank',
    name: 'Боковая планка',
    slug: 'side-plank',
    muscleGroups: ['Кор'],
    equipment: [],
    measurementConfig: {
      allowed: ['durationSeconds', 'side'],
      required: ['durationSeconds'],
      sideMode: 'unilateral',
      externalLoadVolume: false,
    },
    ownerUserId: null,
    isArchived: false,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
];

vi.mock('@/app/auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: '00000000-0000-0000-0000-000000000010',
        email: 'athlete@example.test',
        displayName: 'Атлет',
        timezone: 'Europe/Moscow',
      },
      csrfToken: 'test-csrf',
      expiresAt: '2027-01-01T00:00:00Z',
    },
    loading: false,
  }),
}));

vi.mock('@/shared/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/shared/api/client')>('@/shared/api/client');
  return {
    ...actual,
    api: {
      GET: vi.fn(async (url: string) => {
        if (url === '/api/v1/exercises') {
          return {
            response: new Response(null, { status: 200 }),
            data: { items: mockExercises, nextCursor: null },
          };
        }
        if (url === '/api/v1/workouts/{id}') {
          return {
            response: new Response(null, { status: workoutResponse.status }),
            data: workoutResponse.data,
          };
        }
        return {
          response: new Response(null, { status: 200 }),
          data: { items: [], records: {} },
        };
      }),
      POST: vi.fn(),
      PATCH: vi.fn(),
      DELETE: vi.fn(),
    },
  };
});

function renderEditor(path = '/workouts/new') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/workouts/new" element={<WorkoutEditorPage defaultType="strength" />} />
          <Route path="/workouts/:id/edit" element={<WorkoutEditorPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('WorkoutEditorPage', () => {
  it('adds exercises, shows exercise-specific inputs, duplicates sets, marks completed, and deletes with undo', async () => {
    const user = userEvent.setup();
    renderEditor();

    const titleInput = screen.getByPlaceholderText('Название тренировки');
    expect(titleInput).toHaveValue('');

    await user.click(screen.getByRole('button', { name: /Добавить упражнение/i }));
    await waitFor(() => expect(screen.getByText('Зашагивания на тумбу')).toBeInTheDocument());
    await user.click(screen.getByText('Зашагивания на тумбу'));

    // Step-ups displays Height, Repetitions, and Side select, NOT Weight
    expect(screen.getByLabelText('Высота (см)')).toBeInTheDocument();
    expect(screen.getByLabelText('Повторы')).toBeInTheDocument();
    expect(screen.getByLabelText('Сторона')).toBeInTheDocument();
    expect(screen.queryByLabelText('Доп. вес (кг)')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Удалить тренировку' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Перетащить упражнение Зашагивания на тумбу/i })).toBeInTheDocument();

    const height = screen.getByLabelText('Высота (см)');
    const reps = screen.getByLabelText('Повторы');
    expect(height).toHaveValue('');
    expect(reps).toHaveValue('');

    const complete = screen.getByRole('button', { name: 'Отметить подход выполненным' });
    await user.click(complete);
    expect(screen.getByRole('alert')).toHaveTextContent('Заполните обязательные поля');
    expect(complete).toHaveAttribute('aria-pressed', 'false');

    await user.type(height, '52,5');
    expect(height).toHaveValue('52,5');
    await user.type(reps, '8');
    expect(height).toHaveValue('52.5');
    await user.click(complete);
    expect(complete).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Дублировать подход' }));
    expect(screen.getAllByLabelText('Высота (см)')[1]).toHaveValue('52.5');
    expect(screen.getByText('1/2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Добавить подход' }));
    expect(screen.getAllByLabelText('Высота (см)')[2]).toHaveValue('');
    expect(screen.getAllByLabelText('Повторы')[2]).toHaveValue('');

    await user.click(screen.getAllByRole('button', { name: 'Удалить подход' })[1]);
    await user.clear(screen.getAllByLabelText('Повторы')[0]);
    await user.type(screen.getAllByLabelText('Повторы')[0], '9');
    await user.click(screen.getByRole('button', { name: 'Отменить удаление' }));
    expect(screen.getAllByLabelText('Повторы').map((input) => (input as HTMLInputElement).value)).toEqual(['9', '8', '']);

    // Top-right delete exercise & undo
    await user.click(screen.getByRole('button', { name: /Удалить упражнение Зашагивания на тумбу/i }));
    expect(screen.getByRole('button', { name: /Отменить/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Отменить/i }));
    expect(screen.getByText('Зашагивания на тумбу')).toBeInTheDocument();
  });

  it('only enables editing after retry loads the requested workout', async () => {
    const user = userEvent.setup();
    const workout = createBlankWorkout('strength', 'Europe/Moscow');
    workoutResponse.status = 500;
    workoutResponse.data = undefined;
    renderEditor(`/workouts/${workout.id}/edit`);

    await screen.findByRole('heading', { name: 'Не удалось загрузить тренировку' }, { timeout: 3500 });
    expect(screen.queryByRole('button', { name: 'Завершить' })).not.toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();

    workoutResponse.status = 200;
    workoutResponse.data = {
      ...workout, title: 'Вечерняя тренировка', revision: 3, createdAt: '', updatedAt: '',
    };
    await user.click(screen.getByRole('button', { name: 'Повторить загрузку' }));
    expect(await screen.findByLabelText('Название тренировки')).toHaveValue('Вечерняя тренировка');
  });

  it('opens the matching local draft even when the remote workout is missing', async () => {
    const workout = createBlankWorkout('strength', 'Europe/Moscow');
    workoutResponse.status = 404;
    workoutResponse.data = undefined;
    await writeDraft(owner, { input: { ...workout, title: 'Черновик без сети' }, dirty: true, updated: 1 });
    renderEditor(`/workouts/${workout.id}/edit`);

    expect(await screen.findByLabelText('Название тренировки')).toHaveValue('Черновик без сети');
    expect(screen.getByText('Восстановлен несинхронизированный локальный черновик.')).toBeInTheDocument();
  });
});
