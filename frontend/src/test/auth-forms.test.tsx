import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from '@/pages/LoginPage';

const mockLogin = vi.fn();
const mockRegister = vi.fn();

vi.mock('@/app/auth', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
  }),
}));

describe('LoginPage & registration', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockRegister.mockReset();
  });

  it('switches to registration, validates password rules, and submits register payload', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Регистрация' }));

    await user.type(screen.getByLabelText('Имя'), 'Иван Петров');
    await user.type(screen.getByLabelText('Электронная почта'), 'friend@example.test');
    await user.type(screen.getByLabelText('Пароль (минимум 12 символов)'), 'short');
    await user.type(screen.getByLabelText('Подтверждение пароля'), 'mismatch');
    await user.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    expect(
      await screen.findByText('Пароль должен содержать минимум 12 символов')
    ).toBeInTheDocument();
    expect(screen.getByText('Пароли не совпадают')).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();

    const pwInput = screen.getByLabelText('Пароль (минимум 12 символов)');
    const confirmInput = screen.getByLabelText('Подтверждение пароля');
    await user.clear(pwInput);
    await user.type(pwInput, 'strong-passphrase-123');
    await user.clear(confirmInput);
    await user.type(confirmInput, 'strong-passphrase-123');
    await user.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    await waitFor(() => expect(mockRegister).toHaveBeenCalledTimes(1));
    expect(mockRegister).toHaveBeenCalledWith({
      displayName: 'Иван Петров',
      email: 'friend@example.test',
      timezone: expect.any(String),
      password: 'strong-passphrase-123',
    });
  });
});
