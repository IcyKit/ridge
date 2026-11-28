import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Eye, EyeOff, Lock, UserPlus } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ApiError, errorMessage } from '@/shared/api/client';

const loginSchema = z.object({
  email: z.string().email('Введите корректный адрес электронной почты'),
  password: z.string().min(1, 'Введите пароль'),
});

const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, 'Введите имя')
      .max(160, 'Имя не должно превышать 160 символов'),
    email: z.string().email('Введите корректный адрес электронной почты').max(254),
    timezone: z
      .string()
      .trim()
      .min(1, 'Укажите часовой пояс (IANA, например Europe/Moscow)')
      .max(160),
    password: z
      .string()
      .min(12, 'Пароль должен содержать минимум 12 символов')
      .max(1024, 'Пароль слишком длинный'),
    confirmPassword: z.string().min(1, 'Повторите пароль'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';
  } catch {
    return 'Europe/Moscow';
  }
}

function authErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 409) {
      return 'Аккаунт с такой электронной почтой уже зарегистрирован.';
    }
    if (err.status === 429) {
      return 'Слишком много попыток. Попробуйте через 15 минут.';
    }
    const fields = err.problem?.fields;
    if (fields?.email) return 'Проверьте адрес электронной почты.';
    if (fields?.password) return 'Пароль должен содержать не менее 12 символов.';
    if (fields?.displayName) return 'Укажите корректное имя (до 160 символов).';
    if (fields?.timezone) return 'Укажите корректный часовой пояс IANA (например, Europe/Moscow).';
  }
  return errorMessage(err);
}

interface LoginPageProps {
  initialMode?: 'login' | 'register';
}

export const LoginPage: React.FC<LoginPageProps> = ({ initialMode = 'login' }) => {
  const { login, register: registerAccount } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const mode: 'login' | 'register' = location.pathname === '/register' ? 'register' : initialMode;
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: '',
      email: '',
      timezone: detectTimezone(),
      password: '',
      confirmPassword: '',
    },
  });

  const switchMode = (next: 'login' | 'register') => {
    setServerError(null);
    navigate(next === 'register' ? '/register' : '/');
  };

  const onLoginSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
    } catch (err) {
      setServerError(authErrorMessage(err));
    }
  };

  const onRegisterSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerAccount({
        displayName: values.displayName.trim(),
        email: values.email.trim(),
        timezone: values.timezone.trim(),
        password: values.password,
      });
    } catch (err) {
      setServerError(authErrorMessage(err));
    }
  };

  return (
    <div className="font-topo-sans min-h-screen w-full bg-[#F2F1EC] dark:bg-[#141514] text-[var(--foreground)] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[22px] border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-[#647D6D] text-white flex items-center justify-center shrink-0">
            <svg viewBox="0 0 28 28" className="h-6 w-6" fill="none" aria-hidden="true">
              <path
                d="M3 21L10.5 9.5L15 16L19.5 7.5L25 21"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="square"
              />
              <circle cx="19.5" cy="7.5" r="2.3" fill="#F2643B" />
            </svg>
          </div>
          <div className="font-topo-display text-2xl font-extrabold tracking-[0.14em]">RIDGE</div>
        </div>

        <div className="grid grid-cols-2 rounded-full bg-[var(--secondary)] p-1">
          {([
            { id: 'login', label: 'Вход' },
            { id: 'register', label: 'Регистрация' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchMode(tab.id)}
              className={cn(
                'h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                mode === tab.id
                  ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div>
          <h1 className="font-topo-display text-2xl font-extrabold">
            {mode === 'login' ? 'Вход в дневник' : 'Создать аккаунт'}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {mode === 'login'
              ? 'Личный тренировочный журнал: силовые, скалолазание, кардио и восстановление.'
              : 'Зарегистрируйтесь, чтобы вести собственный тренировочный журнал и аналитику.'}
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-2xl border border-[#F2643B]/40 bg-[#F2643B]/10 px-4 py-3 text-xs text-[#C8441F] dark:text-[#FF8561]"
          >
            {serverError}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="text-xs font-semibold block mb-1.5">
                Электронная почта
              </label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="athlete@example.com"
                className="rounded-full"
                {...loginForm.register('email')}
              />
              {loginForm.formState.errors.email && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {loginForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="text-xs font-semibold block mb-1.5">
                Пароль
              </label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  className="rounded-full pr-11"
                  {...loginForm.register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {loginForm.formState.errors.password && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {loginForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loginForm.formState.isSubmitting}
              className="w-full h-12 rounded-full"
            >
              <Lock className="h-4 w-4" />
              <span>{loginForm.formState.isSubmitting ? 'Входим...' : 'Войти'}</span>
            </Button>

            <p className="text-center text-xs text-[var(--muted-foreground)]">
              Нет аккаунта?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-[#647D6D] hover:underline cursor-pointer"
              >
                Зарегистрироваться
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-3.5">
            <div>
              <label htmlFor="reg-name" className="text-xs font-semibold block mb-1.5">
                Имя
              </label>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Иван Петров"
                className="rounded-full"
                {...registerForm.register('displayName')}
              />
              {registerForm.formState.errors.displayName && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {registerForm.formState.errors.displayName.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-email" className="text-xs font-semibold block mb-1.5">
                Электронная почта
              </label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="friend@example.com"
                className="rounded-full"
                {...registerForm.register('email')}
              />
              {registerForm.formState.errors.email && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {registerForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-password" className="text-xs font-semibold block mb-1.5">
                Пароль (минимум 12 символов)
              </label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="••••••••••••"
                  className="rounded-full pr-11"
                  {...registerForm.register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {registerForm.formState.errors.password && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {registerForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="text-xs font-semibold block mb-1.5">
                Подтверждение пароля
              </label>
              <Input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="rounded-full"
                {...registerForm.register('confirmPassword')}
              />
              {registerForm.formState.errors.confirmPassword && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {registerForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-tz" className="text-xs font-semibold block mb-1.5">
                Часовой пояс (IANA)
              </label>
              <Input
                id="reg-tz"
                type="text"
                placeholder="Europe/Moscow"
                className="rounded-full font-mono-tech text-xs"
                {...registerForm.register('timezone')}
              />
              {registerForm.formState.errors.timezone && (
                <p className="text-xs text-[var(--destructive)] mt-1">
                  {registerForm.formState.errors.timezone.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="forest"
              disabled={registerForm.formState.isSubmitting}
              className="w-full h-12 rounded-full"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {registerForm.formState.isSubmitting ? 'Создаём аккаунт...' : 'Создать аккаунт'}
              </span>
            </Button>

            <p className="text-center text-xs text-[var(--muted-foreground)]">
              Уже есть аккаунт?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#647D6D] hover:underline cursor-pointer"
              >
                Войти
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
