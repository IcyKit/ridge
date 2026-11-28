import React from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Dumbbell,
  Mountain,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RidgeLogo } from '../shared/RidgeBrand';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { ScreenId } from '../shared/types';

interface ChronicleShellProps {
  children: React.ReactNode;
  isNarrowPreview?: boolean;
}

const STREAM_NAV: { id: ScreenId; label: string }[] = [
  { id: 'dashboard', label: 'Поток' },
  { id: 'active-workout', label: 'Таблица сессии' },
  { id: 'climbing', label: 'Скалолазание' },
  { id: 'history', label: 'Хроника' },
  { id: 'analytics', label: 'Аналитика' },
  { id: 'recovery', label: 'Чек-ин' },
];

export const ChronicleShell: React.FC<ChronicleShellProps> = ({ children, isNarrowPreview = false }) => {
  const { screen, setScreen, activeWorkout } = usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const activeTab: ScreenId =
    screen === 'exercise-select'
      ? 'active-workout'
      : screen === 'workout-details'
        ? 'history'
        : screen;

  return (
    <div className="font-crux-sans min-h-full bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      {/* Swiss Hairline Top Strip */}
      <header className="sticky top-0 z-20 border-b border-[var(--foreground)]/18 bg-[var(--background)]/94 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <RidgeLogo variant="topo" />
            {!isNarrowPreview && (
              <nav className="hidden lg:flex items-center gap-5" aria-label="Навигация CHRONICLE">
                {STREAM_NAV.map((n) => {
                  const active = activeTab === n.id;
                  return (
                    <button
                      key={n.id}
                      onClick={() => setScreen(n.id)}
                      className={cn(
                        'text-xs font-medium py-4 border-b-2 transition-colors cursor-pointer',
                        active
                          ? 'border-[#F2643B] text-[var(--foreground)] font-semibold'
                          : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                      )}
                    >
                      {n.label}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <button
            onClick={() => setScreen('active-workout')}
            className="h-9 px-3.5 rounded-[3px] border border-[var(--foreground)] text-xs font-mono-tech font-semibold hover:bg-[var(--foreground)] hover:text-[var(--background)] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#F2643B]" />
            <span>Сессия {completedSets}/{totalSets}</span>
          </button>
        </div>
      </header>

      <main className={cn('flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-6', isNarrowPreview ? 'pb-24' : 'pb-24 lg:pb-12')}>
        {children}
      </main>

      {/* Mobile Minimalist Hairline Bar */}
      <nav
        aria-label="Мобильная навигация CHRONICLE"
        className={cn(
          'sticky bottom-0 z-20 border-t border-[var(--foreground)]/18 bg-[var(--background)] grid grid-cols-5',
          !isNarrowPreview && 'lg:hidden'
        )}
      >
        {[
          { id: 'dashboard' as ScreenId, label: 'Поток', icon: Activity },
          { id: 'active-workout' as ScreenId, label: 'Сессия', icon: Dumbbell },
          { id: 'climbing' as ScreenId, label: 'Скалы', icon: Mountain },
          { id: 'history' as ScreenId, label: 'Хроника', icon: CalendarDays },
          { id: 'analytics' as ScreenId, label: 'Графики', icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id || (item.id === 'analytics' && activeTab === 'recovery');
          return (
            <button
              key={item.id}
              onClick={() => setScreen(item.id)}
              className={cn(
                'flex flex-col items-center justify-center py-2 min-h-[48px] cursor-pointer',
                active ? 'text-[#F2643B]' : 'text-[var(--muted-foreground)]'
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
