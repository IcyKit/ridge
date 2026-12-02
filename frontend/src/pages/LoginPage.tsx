import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { cn } from 'cn';
import { AlertCircle, Eye, EyeOff, Lock, UserPlus } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, errorMessage } from '@/shared/api/client';
import { RidgeLogo } from '@/shared/ui/RidgeLogo';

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
    <div className="min-h-screen w-full bg-background text-foreground flex items-center justify-center p-4 max-sm:px-[16px]">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 max-sm:px-[16px]">
          <RidgeLogo />

          <div className="grid gap-1 rounded-lg @min-[14rem]/card-header:grid-cols-2 bg-muted p-1">
            {([
              { id: 'login', label: 'Вход' },
              { id: 'register', label: 'Регистрация' },
            ] as const).map((tab) => (
              <Button
                key={tab.id}
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => switchMode(tab.id)}
                aria-pressed={mode === tab.id}
                className={cn(
                  'min-h-[32px] w-full whitespace-normal',
                  mode === tab.id
                    ? 'bg-background text-foreground shadow-xs hover:bg-background'
                    : 'text-muted-foreground'
                )}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="space-y-1">
            <CardTitle className="text-xl">
              {mode === 'login' ? 'Вход в дневник' : 'Создать аккаунт'}
            </CardTitle>
            <CardDescription>
              {mode === 'login'
                ? 'Личный тренировочный журнал: силовые, скалолазание, кардио и восстановление.'
                : 'Зарегистрируйтесь, чтобы вести собственный тренировочный журнал и аналитику.'}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 max-sm:px-[16px]">
          {serverError && (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          {mode === 'login' ? (
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Электронная почта</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="athlete@example.com"
                  className="h-11"
                  {...loginForm.register('email')}
                />
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Пароль</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    className="h-11 pr-11"
                    {...loginForm.register('password')}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loginForm.formState.isSubmitting}
                className="w-full min-h-11"
              >
                <Lock className="size-4 mr-1.5" />
                <span>{loginForm.formState.isSubmitting ? 'Входим...' : 'Войти'}</span>
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Нет аккаунта?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-medium text-foreground underline underline-offset-4 cursor-pointer"
                >
                  Зарегистрироваться
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="reg-name">Имя</Label>
                <Input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Иван Петров"
                  className="h-11"
                  {...registerForm.register('displayName')}
                />
                {registerForm.formState.errors.displayName && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.displayName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Электронная почта</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="friend@example.com"
                  className="h-11"
                  {...registerForm.register('email')}
                />
                {registerForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-password">Пароль (минимум 12 символов)</Label>
                <div className="relative">
                  <Input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    className="h-11 pr-11"
                    {...registerForm.register('password')}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                </div>
                {registerForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm">Подтверждение пароля</Label>
                <Input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="••••••••••••"
                  className="h-11"
                  {...registerForm.register('confirmPassword')}
                />
                {registerForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-tz">Часовой пояс (IANA)</Label>
                <Input
                  id="reg-tz"
                  type="text"
                  placeholder="Europe/Moscow"
                  className="h-11"
                  {...registerForm.register('timezone')}
                />
                {registerForm.formState.errors.timezone && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.timezone.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={registerForm.formState.isSubmitting}
                className="w-full min-h-11"
              >
                <UserPlus className="size-4 mr-1.5" />
                <span>
                  {registerForm.formState.isSubmitting ? 'Создаём аккаунт...' : 'Создать аккаунт'}
                </span>
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Уже есть аккаунт?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-medium text-foreground underline underline-offset-4 cursor-pointer"
                >
                  Войти
                </button>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
