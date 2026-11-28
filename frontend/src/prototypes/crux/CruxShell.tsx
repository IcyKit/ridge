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

interface CruxShellProps {
  children: React.ReactNode;
  isNarrowPreview?: boolean;
}

const TOP_TABS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Пульт', icon: Activity },
  { id: 'active-workout', label: 'Логгер', icon: Dumbbell },
  { id: 'climbing', label: 'Скалы', icon: Mountain },
  { id: 'history', label: 'Журнал', icon: CalendarDays },
  { id: 'analytics', label: 'Метрики', icon: BarChart3 },
  { id: 'recovery', label: 'Ресурс', icon: HeartPulse },
];

export const CruxShell: React.FC<CruxShellProps> = ({ children, isNarrowPreview = false }) => {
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
    <div className="font-crux-sans min-h-full bg-[var(--background)] text-[var(--foreground)] bg-crux-grid flex flex-col">
      {/* Horizontal Command Header */}
      <header className="sticky top-0 z-20 border-b-2 border-[var(--foreground)]/20 bg-[var(--card)]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-5">
            <RidgeLogo variant="crux" />

            {!isNarrowPreview && (
              <nav className="hidden lg:flex items-center gap-1" aria-label="Навигация CRUX">
                {TOP_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setScreen(tab.id)}
                      className={cn(
                        'h-14 px-3.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer',
                        active
                          ? 'border-[#F2643B] text-[var(--foreground)] bg-[var(--secondary)]/45'
                          : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                      )}
                    >
                      <Icon className={cn('h-3.5 w-3.5', active && 'text-[#F2643B]')} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right Telemetry Pill & Quick Action */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setScreen('active-workout')}
              className="h-9 px-2.5 rounded-[2px] border border-[#F2643B]/45 bg-[#F2643B]/10 flex items-center gap-2 text-xs font-mono-tech cursor-pointer hover:bg-[#F2643B]/20"
            >
              <span className="h-2 w-2 rounded-full bg-[#F2643B] animate-pulse" />
              <span className="hidden sm:inline font-semibold">СЕССИЯ</span>
              <span>
                {completedSets}/{totalSets}
              </span>
            </button>
            <button
              onClick={() => setScreen('exercise-select')}
              aria-label="Добавить упражнение"
              className="h-9 px-2.5 rounded-[2px] bg-[var(--foreground)] text-[var(--background)] text-xs font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#F2643B]" />
              <span className="hidden sm:inline">Упр.</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className={cn('flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6', isNarrowPreview ? 'pb-24' : 'pb-24 lg:pb-8')}>
        {children}
      </main>

      {/* Mobile Hardware Dock */}
      <nav
        aria-label="Нижняя навигация CRUX"
        className={cn(
          'sticky bottom-0 z-20 border-t-2 border-[var(--foreground)]/20 bg-[var(--card)] grid grid-cols-5',
          !isNarrowPreview && 'lg:hidden'
        )}
      >
        {[
          { id: 'dashboard' as ScreenId, label: 'Пульт', icon: Activity },
          { id: 'active-workout' as ScreenId, label: 'Логгер', icon: Dumbbell },
          { id: 'climbing' as ScreenId, label: 'Скалы', icon: Mountain },
          { id: 'history' as ScreenId, label: 'Журнал', icon: CalendarDays },
          { id: 'recovery' as ScreenId, label: 'Ресурс', icon: HeartPulse },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id || (item.id === 'recovery' && activeTab === 'analytics');
          return (
            <button
              key={item.id}
              onClick={() => setScreen(item.id)}
              className={cn(
                'flex flex-col items-center justify-center py-2 min-h-[50px] border-t-2 -mt-[2px] cursor-pointer transition-colors',
                active
                  ? 'border-[#F2643B] text-[var(--foreground)] bg-[var(--secondary)]/40'
                  : 'border-transparent text-[var(--muted-foreground)]'
              )}
            >
              <Icon className={cn('h-4 w-4', active && 'text-[#F2643B]')} />
              <span className="text-[10px] font-mono-tech uppercase tracking-wider mt-1">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
