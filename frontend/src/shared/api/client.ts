import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

export type Schema = components['schemas'];
let csrfToken = '';

export function setCSRF(value: string) {
  csrfToken = value;
}

export function getCSRF() {
  return csrfToken;
}

export const api = createClient<paths>({ credentials: 'same-origin' });
api.use({
  onRequest({ request }) {
    if (!['GET', 'HEAD'].includes(request.method) && csrfToken) {
      request.headers.set('X-CSRF-Token', csrfToken);
    }
    return request;
  },
});

const errors: Record<string, string> = {
  unauthenticated: 'Войдите в аккаунт или проверьте почту и пароль.',
  forbidden: 'Действие отклонено. Обновите страницу и попробуйте снова.',
  rate_limited: 'Слишком много попыток входа. Попробуйте через 15 минут.',
  not_found: 'Запись не найдена.',
  invalid_fields: 'Проверьте введённые значения.',
  conflict: 'Возник конфликт данных. Проверьте актуальную запись.',
  internal_error: 'Сервер не смог выполнить запрос. Попробуйте ещё раз.',
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public problem?: Schema['Error']
  ) {
    super(errors[problem?.code ?? ''] ?? problem?.message ?? 'Не удалось выполнить запрос.');
  }
}

export function result<T>({
  data,
  error,
  response,
}: {
  data?: T;
  error?: unknown;
  response: Response;
}): T {
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status, error as Schema['Error']);
  }
  return data;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) return 'Не удалось подключиться к серверу.';
  return error instanceof Error ? error.message : 'Что-то пошло не так.';
}
