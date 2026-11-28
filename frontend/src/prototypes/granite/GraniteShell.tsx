import React from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Dumbbell,
  HeartPulse,
  Mountain,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RidgeLogo } from '../shared/RidgeBrand';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { ScreenId } from '../shared/types';

interface GraniteShellProps {
  children: React.ReactNode;
  isNarrowPreview?: boolean;
}

const PILL_NAV: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Обзор', icon: Activity },
  { id: 'active-workout', label: 'Сессия', icon: Dumbbell },
  { id: 'climbing', label: 'Скалы', icon: Mountain },
  { id: 'history', label: 'Лента', icon: CalendarDays },
  { id: 'analytics', label: 'Тренды', icon: BarChart3 },
  { id: 'recovery', label: 'Ресурс', icon: HeartPulse },
];

export const GraniteShell: React.FC<GraniteShellProps> = ({ children, isNarrowPreview = false }) => {
  const { screen, setScreen, activeWorkout } = usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const activeNav: ScreenId =
    screen === 'exercise-select'
      ? 'active-workout'
      : screen === 'workout-details'
        ? 'history'
        : screen;

  return (
    <div className="font-topo-sans flex-1 min-h-full w-full bg-[#F2F1EC] dark:bg-[#141514] text-[var(--foreground)] flex flex-col">
      {/* Top Header + Centered Pill Nav (Desktop) */}
      <header className="sticky top-0 z-20 px-3 sm:px-6 pt-2.5 pb-2 bg-[#F2F1EC]/92 dark:bg-[#141514]/92 backdrop-blur-md border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2.5">
          <button
            onClick={() => setScreen('dashboard')}
            className="flex items-center gap-2 bg-[var(--card)] border border-[var(--border)] px-3 py-1.5 rounded-2xl shadow-xs cursor-pointer"
          >
            <RidgeLogo variant="topo" compact />
            <div className="leading-none text-left">
              <div className="font-topo-display font-bold tracking-[0.14em] text-sm">RIDGE</div>
              <div className="text-[9px] text-[#647D6D] font-semibold tracking-wider mt-0.5">GRANITE</div>
            </div>
          </button>

          {!isNarrowPreview && (
            <nav
              aria-label="Навигация GRANITE"
              className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-xs"
            >
              {PILL_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setScreen(item.id)}
                    className={cn(
                      'px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                      active
                        ? 'bg-[#647D6D] text-white shadow-xs'
                        : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2">
            {/* Mobile quick link to Trends */}
            <button
              onClick={() => setScreen('analytics')}
              aria-label="Тренды и аналитика"
              className={cn(
                'h-11 w-11 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center cursor-pointer',
                !isNarrowPreview && 'lg:hidden',
                activeNav === 'analytics' && 'border-[#647D6D] text-[#647D6D]'
              )}
            >
              <BarChart3 className="h-4 w-4" />
            </button>

            <button
              onClick={() => setScreen('active-workout')}
              className="h-11 px-3.5 sm:px-4 rounded-full bg-[#F2643B] text-white text-xs font-semibold flex items-center gap-2 shadow-sm hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Сессия</span>
              <span className="font-mono-tech bg-black/20 px-2 py-0.5 rounded-full text-[11px]">
                {completedSets}/{totalSets}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className={cn('flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 pt-4', isNarrowPreview ? 'pb-6' : 'pb-6 lg:pb-10')}>
        {children}
      </main>

      {/* Docked Mobile Bottom Bar (no awkward floating gap underneath) */}
      <nav
        aria-label="Мобильная навигация GRANITE"
        className={cn(
          'sticky bottom-0 z-20 border-t border-[var(--border)] bg-[var(--card)]/96 backdrop-blur-md px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1',
          !isNarrowPreview && 'lg:hidden'
        )}
      >
        {[
          { id: 'dashboard' as ScreenId, label: 'Обзор', icon: Activity },
          { id: 'active-workout' as ScreenId, label: 'Сессия', icon: Dumbbell },
          { id: 'climbing' as ScreenId, label: 'Скалы', icon: Mountain },
          { id: 'history' as ScreenId, label: 'Лента', icon: CalendarDays },
          { id: 'recovery' as ScreenId, label: 'Ресурс', icon: HeartPulse },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setScreen(item.id)}
              className={cn(
                'flex flex-col items-center justify-center py-1.5 rounded-xl min-h-[48px] cursor-pointer transition-colors',
                active ? 'bg-[#647D6D] text-white' : 'text-[var(--muted-foreground)]'
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
