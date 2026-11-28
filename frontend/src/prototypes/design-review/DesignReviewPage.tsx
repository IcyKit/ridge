import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Info,
  Laptop,
  Maximize2,
  Moon,
  Smartphone,
  Sun,
  Tablet,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ChronicleApp } from '../chronicle/ChronicleApp';
import { CruxApp } from '../crux/CruxApp';
import { GraniteApp } from '../granite/GraniteApp';
import { PrototypeStoreProvider, usePrototypeStore } from '../shared/PrototypeStore';
import { ConceptId, ScreenId, ThemeMode, ViewportPreset } from '../shared/types';
import { TopoApp } from '../topo/TopoApp';

const SCREEN_LIST: { id: ScreenId; label: string }[] = [
  { id: 'dashboard', label: 'Сводка' },
  { id: 'active-workout', label: 'Активная силовая' },
  { id: 'exercise-select', label: 'Выбор упражнения' },
  { id: 'history', label: 'История' },
  { id: 'workout-details', label: 'Детали (25.11)' },
  { id: 'climbing', label: 'Скалолазание' },
  { id: 'analytics', label: 'Аналитика' },
  { id: 'recovery', label: 'Восстановление' },
];

const CONCEPT_META: Record<
  ConceptId,
  { tab: string; name: string; summary: string; highlights: string[] }
> = {
  topo: {
    tab: '01 TOPO',
    name: 'TOPO · Топографический дневник',
    summary:
      'Спокойная редакционная эстетика: лист Chalk и сланец Carbon, контурные линии высот, левый индекс-навигатор (01–07) на десктопе и крупные степперы в каждой строке подхода.',
    highlights: [
      'Левый индекс-рейл на десктопе + нижняя панель на смартфоне',
      'Крупные встроенные степперы (±5 см, ±2.5 кг, ±1 повт.) и правая кнопка зачёта',
      'Фокус на ясности заметок и контекста прошлой тренировки',
    ],
  },
  crux: {
    tab: '02 CRUX',
    name: 'CRUX · Тактический прибор',
    summary:
      'Индустриальная эстетика альпинистских приборов: верхняя командная панель, углы 2px, заголовки Oswald + моноширинная телеметрия, split-view инспектор и закреплённый пульт одноручного ввода.',
    highlights: [
      'Верхняя командная панель + split-view мастер-детали в «Журнале»',
      'Компактная матрица подходов + пульт одноручного ввода в нижней зоне пальца',
      'Группировка попыток скалолазания по трассам с маркерами пролазов',
    ],
  },
  granite: {
    tab: '03 GRANITE',
    name: 'GRANITE · Гранитная скала',
    summary:
      'Монолитные скруглённые формы (16–22px), шалфейный Forest в роли главной атмосферной поверхности, плавающий pill-док и пошаговая фокус-сцена («одно упражнение за раз» с крупными кольцами).',
    highlights: [
      'Пошаговая фокус-сцена без длинного вертикального скролла во время подхода',
      'Кольца недельной активности и плавающий pill-док на смартфоне и десктопе',
      'Максимальное ощущение спокойствия и тактильных «каменных» поверхностей',
    ],
  },
  chronicle: {
    tab: '04 CHRONICLE',
    name: 'CHRONICLE · Лента времени',
    summary:
      'Швейцарская бескарточная типографика и тонкие разделители: 12-недельная тепловая карта регулярности, непрерывная хронологическая ось и табличный логгер со встроенным таймером отдыха.',
    highlights: [
      'Минимум визуальных рамок — иерархия за счёт типографики, отступов и штрихов',
      '12-недельная тепловая карта регулярности и поток событий на главной',
      'Табличный логгер подходов со встроенным таймером отдыха (старт при зачёте подхода)',
    ],
  },
};

const DesignReviewInner: React.FC = () => {
  const { screen, setScreen, openWorkoutDetails } = usePrototypeStore();
  const [concept, setConcept] = useState<ConceptId>('granite');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [viewport, setViewport] = useState<ViewportPreset>('responsive');
  const [showBrief, setShowBrief] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleScreenSelect = (id: ScreenId) => {
    if (id === 'workout-details') {
      openWorkoutDetails('w-2026-11-25-core');
    } else {
      setScreen(id);
    }
  };

  const isFramed = viewport !== 'responsive';
  const frameWidth =
    viewport === 'mobile-390'
      ? 390
      : viewport === 'mobile-430'
        ? 430
        : viewport === 'tablet-768'
          ? 768
          : 1440;
  const isNarrowPreview = viewport === 'mobile-390' || viewport === 'mobile-430' || viewport === 'tablet-768';

  return (
    <div className="min-h-screen flex flex-col bg-neutral-200 dark:bg-neutral-950 text-[var(--foreground)]">
      {!toolbarCollapsed ? (
        <div className="sticky top-0 z-50 border-b border-neutral-300 dark:border-neutral-800 bg-neutral-900 text-neutral-100 px-3 sm:px-5 py-2 shadow-md">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-2">
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial">
                <Badge className="bg-[#F2643B] text-white border-0 rounded-sm text-[10px] font-mono-tech uppercase tracking-wider shrink-0 px-1.5 sm:px-2">
                  <span className="sm:hidden">S0</span>
                  <span className="hidden sm:inline">STAGE 0</span>
                </Badge>
                {/* Mobile compact selectors */}
                <select
                  aria-label="Выбор концепта"
                  value={concept}
                  onChange={(e) => setConcept(e.target.value as ConceptId)}
                  className="sm:hidden h-8 px-1.5 rounded bg-neutral-800 text-[11px] font-semibold text-white border border-neutral-700 min-w-0 flex-1 truncate"
                >
                  {(['granite', 'topo', 'crux', 'chronicle'] as ConceptId[]).map((c) => (
                    <option key={c} value={c}>
                      {CONCEPT_META[c].tab}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Выбор экрана"
                  value={screen}
                  onChange={(e) => handleScreenSelect(e.target.value as ScreenId)}
                  className="sm:hidden h-8 px-1.5 rounded bg-neutral-800 text-[11px] text-neutral-100 border border-neutral-700 min-w-0 flex-1 truncate"
                >
                  {SCREEN_LIST.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Desktop 4-Concept Switcher */}
              <div className="hidden sm:flex flex-wrap items-center gap-1 bg-neutral-800 p-1 rounded-md">
                {(['granite', 'topo', 'crux', 'chronicle'] as ConceptId[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setConcept(c)}
                    className={cn(
                      'px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer',
                      concept === c
                        ? 'bg-[#F2643B] text-white'
                        : 'text-neutral-300 hover:text-white'
                    )}
                  >
                    {CONCEPT_META[c].tab}
                  </button>
                ))}
              </div>

              {/* Theme, Viewport, Brief */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                  className="h-8 px-2.5 rounded bg-neutral-800 hover:bg-neutral-700 text-xs flex items-center gap-1.5 cursor-pointer"
                  title="Переключить тему"
                >
                  {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5 text-amber-400" />}
                  <span className="hidden md:inline">{theme === 'light' ? 'Chalk' : 'Carbon'}</span>
                </button>

                <div className="hidden md:flex items-center bg-neutral-800 p-0.5 rounded">
                  {[
                    { id: 'responsive' as ViewportPreset, label: 'Авто', icon: Maximize2 },
                    { id: 'mobile-390' as ViewportPreset, label: '390', icon: Smartphone },
                    { id: 'mobile-430' as ViewportPreset, label: '430', icon: Smartphone },
                    { id: 'tablet-768' as ViewportPreset, label: '768', icon: Tablet },
                    { id: 'desktop-1440' as ViewportPreset, label: '1440', icon: Laptop },
                  ].map((vp) => {
                    const Icon = vp.icon;
                    return (
                      <button
                        key={vp.id}
                        onClick={() => setViewport(vp.id)}
                        className={cn(
                          'px-2 py-1 rounded text-[11px] font-mono-tech flex items-center gap-1 cursor-pointer',
                          viewport === vp.id ? 'bg-neutral-600 text-white' : 'text-neutral-400 hover:text-white'
                        )}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{vp.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setShowBrief((v) => !v)}
                  className={cn(
                    'hidden sm:flex h-8 px-2.5 rounded text-xs items-center gap-1 cursor-pointer',
                    showBrief ? 'bg-[#647D6D] text-white' : 'bg-neutral-800 hover:bg-neutral-700'
                  )}
                >
                  <Info className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">О концепте</span>
                </button>

                <button
                  onClick={() => setToolbarCollapsed(true)}
                  aria-label="Скрыть панель ревью"
                  className="h-8 w-8 rounded bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Desktop Screen Jump Strip */}
            <div className="hidden sm:flex items-center gap-1 overflow-x-auto pb-0.5">
              <span className="text-[10px] font-mono-tech uppercase text-neutral-400 mr-1.5 shrink-0">
                Экраны:
              </span>
              {SCREEN_LIST.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleScreenSelect(s.id)}
                  className={cn(
                    'px-2.5 py-1 rounded text-[11px] whitespace-nowrap transition-colors cursor-pointer',
                    screen === s.id
                      ? 'bg-neutral-100 text-neutral-900 font-semibold'
                      : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-700'
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {showBrief && (
              <div className="p-3 rounded bg-neutral-800/90 border border-neutral-700 text-xs space-y-1.5">
                <div className="font-bold text-sm text-white">{CONCEPT_META[concept].name}</div>
                <p className="text-neutral-300 leading-relaxed">{CONCEPT_META[concept].summary}</p>
                <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1 text-neutral-300">
                  {CONCEPT_META[concept].highlights.map((h) => (
                    <li key={h} className="bg-neutral-900/70 p-2 rounded border border-neutral-700/70">
                      • {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setToolbarCollapsed(false)}
          className="fixed top-3 right-3 z-50 h-9 px-3 rounded-full bg-neutral-900 text-white text-xs shadow-lg flex items-center gap-1.5 border border-neutral-700 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-[#F2643B]" />
          <span>Панель ревью</span>
        </button>
      )}

      {/* Prototype Canvas */}
      <div className={cn('flex-1 flex flex-col', isFramed && 'p-4 sm:p-8 items-center overflow-x-auto')}>
        <div
          className={cn(
            'w-full flex-1 flex flex-col bg-[var(--background)]',
            isFramed &&
              'rounded-xl border-2 border-neutral-400 dark:border-neutral-700 shadow-2xl overflow-hidden flex-none min-h-[760px]'
          )}
          style={isFramed ? { width: `${frameWidth}px`, maxWidth: '100%' } : undefined}
        >
          {concept === 'topo' && <TopoApp isNarrowPreview={isNarrowPreview} />}
          {concept === 'crux' && <CruxApp isNarrowPreview={isNarrowPreview} />}
          {concept === 'granite' && <GraniteApp isNarrowPreview={isNarrowPreview} />}
          {concept === 'chronicle' && <ChronicleApp isNarrowPreview={isNarrowPreview} />}
        </div>
      </div>
    </div>
  );
};

export const DesignReviewPage: React.FC = () => (
  <PrototypeStoreProvider>
    <DesignReviewInner />
  </PrototypeStoreProvider>
);
