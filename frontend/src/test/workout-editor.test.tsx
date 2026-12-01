import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { WorkoutEditorPage } from '@/pages/WorkoutEditorPage';
import type { Schema } from '@/shared/api/client';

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

function renderEditor() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/workouts/new']}>
        <Routes>
          <Route path="/workouts/new" element={<WorkoutEditorPage defaultType="strength" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('WorkoutEditorPage Granite interactions', () => {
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

    // Duplicate set
    await user.click(screen.getByRole('button', { name: 'Дублировать подход' }));
    expect(screen.getAllByText(/Подход/)).toHaveLength(2);

    // Mark set 1 completed
    const completeBtns = screen.getAllByRole('button', { name: 'Отметить подход выполненным' });
    await user.click(completeBtns[0]);
    expect(screen.getByText('1/2')).toBeInTheDocument();

    // Top-right delete exercise & undo
    await user.click(screen.getByRole('button', { name: /Удалить упражнение Зашагивания на тумбу/i }));
    expect(screen.getByRole('button', { name: /Отменить/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Отменить/i }));
    expect(screen.getByText('Зашагивания на тумбу')).toBeInTheDocument();
  });
});
