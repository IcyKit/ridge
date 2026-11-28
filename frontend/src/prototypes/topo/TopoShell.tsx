import React from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Dumbbell,
  HeartPulse,
  Mountain,
  Plus,
  Search,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RidgeLogo } from '../shared/RidgeBrand';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { ScreenId } from '../shared/types';

interface TopoShellProps {
  children: React.ReactNode;
  isNarrowPreview?: boolean;
}

const NAV_ITEMS: { id: ScreenId; num: string; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', num: '01', label: 'Сводка дня', shortLabel: 'Сводка', icon: Activity },
  { id: 'active-workout', num: '02', label: 'Силовая сессия', shortLabel: 'Сессия', icon: Dumbbell },
  { id: 'climbing', num: '03', label: 'Скалолазание', shortLabel: 'Скалы', icon: Mountain },
  { id: 'history', num: '04', label: 'Журнал и архив', shortLabel: 'Журнал', icon: CalendarDays },
  { id: 'analytics', num: '05', label: 'Аналитика', shortLabel: 'Прогресс', icon: BarChart3 },
  { id: 'recovery', num: '06', label: 'Восстановление', shortLabel: 'Ресурс', icon: HeartPulse },
];

export const TopoShell: React.FC<TopoShellProps> = ({ children, isNarrowPreview = false }) => {
  const { screen, setScreen, activeWorkout } = usePrototypeStore();

  const completedSets = activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const activeNavId: ScreenId =
    screen === 'exercise-select'
      ? 'active-workout'
      : screen === 'workout-details'
        ? 'history'
        : screen;

  return (
    <div className="font-topo-sans min-h-full bg-[var(--background)] text-[var(--foreground)] bg-topo-contours flex flex-col lg:flex-row">
      {/* Desktop Left Architectural Index Rail */}
      {!isNarrowPreview && (
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm">
          <div className="p-5 border-b border-[var(--border)]">
            <RidgeLogo variant="topo" />
            <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
              Топографический дневник · Личная система контроля нагрузки и восхождения.
            </p>
          </div>

          <nav className="flex-1 p-3 space-y-1" aria-label="Основная навигация TOPO">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNavId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setScreen(item.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-[5px] text-left text-sm transition-colors cursor-pointer min-h-[44px]',
                    isActive
                      ? 'bg-[var(--foreground)] text-[var(--background)] font-medium'
                      : 'text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]'
                  )}
                >
                  <span className={cn('font-mono-tech text-[10px]', isActive ? 'text-[#F2643B]' : 'opacity-60')}>
                    {item.num}
                  </span>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

            <button
              onClick={() => setScreen('exercise-select')}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-[5px] text-left text-sm transition-colors cursor-pointer min-h-[44px]',
                screen === 'exercise-select'
                  ? 'bg-[var(--foreground)] text-[var(--background)] font-medium'
                  : 'text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]'
              )}
            >
              <span className="font-mono-tech text-[10px] opacity-60">07</span>
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Каталог упражнений</span>
            </button>
          </nav>

          {/* Active session mini-card */}
          <div className="p-4 border-t border-[var(--border)]">
            <button
              onClick={() => setScreen('active-workout')}
              className="w-full text-left p-3 rounded-[6px] border border-[#F2643B]/35 bg-[#F2643B]/8 hover:bg-[#F2643B]/14 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono-tech uppercase tracking-wider text-[#F2643B] font-semibold">
                  ● В процессе
                </span>
                <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
                  {completedSets}/{totalSets}
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold truncate">{activeWorkout.title}</div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--secondary)] overflow-hidden">
                <div
                  className="h-full bg-[#F2643B] transition-all"
                  style={{ width: `${totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0}%` }}
                />
              </div>
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile / Tablet Top Header */}
        <header className={cn('sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--background)]/92 backdrop-blur-md px-4 py-3 flex items-center justify-between', !isNarrowPreview && 'lg:hidden')}>
          <RidgeLogo variant="topo" />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setScreen('exercise-select')}
              aria-label="Каталог упражнений"
              className="h-10 w-10 rounded-[5px] border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:bg-[var(--secondary)] cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              onClick={() => setScreen('active-workout')}
              className="h-10 px-3 rounded-[5px] bg-[#F2643B] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Сессия</span>
            </button>
          </div>
        </header>

        <main className={cn('flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto', isNarrowPreview ? 'pb-24' : 'pb-24 lg:pb-10')}>
          {children}
        </main>

        {/* Mobile / Tablet Bottom Dock */}
        <nav
          aria-label="Нижняя навигация TOPO"
          className={cn(
            'sticky bottom-0 z-20 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-md px-2 py-1.5 grid grid-cols-5 gap-1',
            !isNarrowPreview && 'lg:hidden'
          )}
        >
          {[
            { id: 'dashboard' as ScreenId, label: 'Сводка', icon: Activity },
            { id: 'active-workout' as ScreenId, label: 'Силовая', icon: Dumbbell },
            { id: 'climbing' as ScreenId, label: 'Скалы', icon: Mountain },
            { id: 'history' as ScreenId, label: 'Журнал', icon: CalendarDays },
            { id: 'analytics' as ScreenId, label: 'Ещё', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeNavId === item.id || (item.id === 'analytics' && activeNavId === 'recovery');
            return (
              <button
                key={item.id}
                onClick={() => setScreen(item.id)}
                className={cn(
                  'flex flex-col items-center justify-center py-1.5 rounded-[5px] min-h-[46px] transition-colors cursor-pointer',
                  isActive ? 'text-[#F2643B]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="text-[10px] mt-1 font-medium truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
