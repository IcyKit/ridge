import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  Dumbbell,
  HeartPulse,
  Mountain,
  Plus,
  Settings,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/app/auth';
import { cn } from '@/lib/utils';
import { useOnline } from '@/shared/lib/offline';

const DESKTOP_NAV = [
  { to: '/', label: 'Обзор', icon: Activity, end: true },
  { to: '/workouts/new', label: 'Тренировка', icon: Dumbbell, end: false },
  { to: '/climbing/new', label: 'Скалолазание', icon: Mountain, end: false },
  { to: '/history', label: 'Журнал', icon: CalendarDays, end: false },
  { to: '/analytics', label: 'Аналитика', icon: BarChart3, end: false },
  { to: '/recovery', label: 'Восстановление', icon: HeartPulse, end: false },
];

const MOBILE_NAV = [
  { to: '/', label: 'Обзор', icon: Activity, end: true },
  { to: '/workouts/new', label: 'Сессия', icon: Dumbbell, end: false },
  { to: '/climbing/new', label: 'Скалы', icon: Mountain, end: false },
  { to: '/history', label: 'Журнал', icon: CalendarDays, end: false },
  { to: '/recovery', label: 'Ресурс', icon: HeartPulse, end: false },
];

export const AppShell: React.FC = () => {
  const { session } = useAuth();
  const online = useOnline();
  const offlineReadOnly = Boolean(session && !session.csrfToken);

  return (
    <div className="font-topo-sans min-h-screen w-full bg-[#F2F1EC] dark:bg-[#141514] text-[var(--foreground)] flex flex-col">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 pt-2.5 pb-2 bg-[#F2F1EC]/92 dark:bg-[#141514]/92 backdrop-blur-md border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 bg-[var(--card)] border border-[var(--border)] px-3.5 py-1.5 rounded-2xl shadow-xs shrink-0"
          >
            <div className="h-7 w-7 rounded-[6px] border border-[var(--border)] bg-[var(--background)] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 28 28" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M3 21L10.5 9.5L15 16L19.5 7.5L25 21"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="square"
                />
                <circle cx="19.5" cy="7.5" r="2.3" fill="#F2643B" />
              </svg>
            </div>
            <span className="font-topo-display font-extrabold tracking-[0.18em] text-base leading-none pr-0.5">
              RIDGE
            </span>
          </Link>

          {/* Desktop Centered Floating Pill Navigation */}
          <nav
            aria-label="Основная навигация"
            className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-xs"
          >
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'px-3 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all',
                      isActive
                        ? 'bg-[#647D6D] text-white shadow-xs'
                        : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Utility & Quick Action */}
          <div className="flex items-center gap-1.5">
            {(!online || offlineReadOnly) && (
              <span
                title="Офлайн-режим: черновики сохраняются локально"
                className="h-10 px-2.5 rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Офлайн</span>
              </span>
            )}

            <NavLink
              to="/analytics"
              aria-label="Аналитика"
              className={({ isActive }) =>
                cn(
                  'lg:hidden h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center',
                  isActive && 'border-[#647D6D] text-[#647D6D]'
                )
              }
            >
              <BarChart3 className="h-4 w-4" />
            </NavLink>

            <NavLink
              to="/exercises"
              aria-label="Каталог упражнений"
              title="Каталог упражнений"
              className={({ isActive }) =>
                cn(
                  'h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:border-[#647D6D]',
                  isActive && 'border-[#647D6D] text-[#647D6D]'
                )
              }
            >
              <BookOpen className="h-4 w-4" />
            </NavLink>

            <NavLink
              to="/settings"
              aria-label="Настройки"
              title="Настройки и экспорт"
              className={({ isActive }) =>
                cn(
                  'h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:border-[#647D6D]',
                  isActive && 'border-[#647D6D] text-[#647D6D]'
                )
              }
            >
              <Settings className="h-4 w-4" />
            </NavLink>

            <Link
              to="/workouts/new"
              className="h-10 px-3.5 rounded-full bg-[#F2643B] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Запись</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 pt-4 pb-6 lg:pb-12">
        <Outlet />
      </main>

      {/* Docked Mobile Bottom Bar */}
      <nav
        aria-label="Мобильная навигация"
        className="lg:hidden sticky bottom-0 z-30 border-t border-[var(--border)] bg-[var(--card)]/96 backdrop-blur-md px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center py-1.5 rounded-xl min-h-[48px] transition-colors',
                  isActive ? 'bg-[#647D6D] text-white' : 'text-[var(--muted-foreground)]'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
