import React, { useState } from 'react';
import { Check, MapPin, Mountain, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CLIMBING_TYPE_LABELS, GRADING_SYSTEM_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { AscentStyle, ClimbingType, GradingSystem } from '../../shared/types';

const GRADE_PRESETS: Record<GradingSystem, string[]> = {
  font: ['5C', '6A', '6A+', '6B', '6B+', '6C', '7A'],
  french: ['5c', '6a', '6a+', '6b', '6b+', '6c', '7a'],
  v_scale: ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
  yds: ['5.10a', '5.10c', '5.11a', '5.11c', '5.12a'],
};

const ROUTE_COLORS = [
  { label: 'Оранжевый', hex: '#F2643B' },
  { label: 'Шалфей', hex: '#647D6D' },
  { label: 'Бирюзовый', hex: '#2B9EB3' },
  { label: 'Жёлтый', hex: '#E5B23E' },
  { label: 'Графит', hex: '#555555' },
];

export const TopoClimbing: React.FC = () => {
  const {
    climbingSession,
    addClimbingAttempt,
    toggleClimbingAttemptResult,
    updateClimbingLocation,
  } = usePrototypeStore();

  const [climbingType, setClimbingType] = useState<ClimbingType>('bouldering');
  const [gradingSystem, setGradingSystem] = useState<GradingSystem>('font');
  const [grade, setGrade] = useState('6B');
  const [routeName, setRouteName] = useState('');
  const [routeColor, setRouteColor] = useState('#F2643B');
  const [style, setStyle] = useState<AscentStyle>('redpoint');
  const [notes, setNotes] = useState('');

  const attempts = climbingSession.climbingAttempts ?? [];
  const completedCount = attempts.filter((a) => a.result === 'completed').length;
  const successRate = attempts.length > 0 ? Math.round((completedCount / attempts.length) * 100) : 0;

  const handleAddAttempt = (result: 'completed' | 'incomplete') => {
    const existingForRoute = attempts.filter(
      (a) => routeName.trim() && a.routeName?.toLowerCase() === routeName.trim().toLowerCase()
    ).length;

    addClimbingAttempt({
      routeName: routeName.trim() || `Трасса ${grade}`,
      routeColor,
      gradingSystem,
      grade,
      climbingType,
      attemptNumber: existingForRoute + 1,
      result,
      style: result === 'completed' ? style : undefined,
      notes: notes.trim() || undefined,
    });
    setNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="orange" className="rounded-[3px]">Сессия скалолазания</Badge>
            <Badge variant="demo" className="rounded-[3px]">Демо-данные</Badge>
          </div>
          <h1 className="font-topo-display text-2xl font-bold mt-1.5">{climbingSession.title}</h1>
        </div>
        <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--border)] rounded-[5px] px-3 py-1.5">
          <MapPin className="h-4 w-4 text-[#F2643B] shrink-0" />
          <input
            value={climbingSession.location ?? ''}
            onChange={(e) => updateClimbingLocation(e.target.value)}
            aria-label="Локация скалодрома или скал"
            className="bg-transparent text-sm font-medium outline-none w-48"
          />
        </div>
      </div>

      {/* Session KPIs */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Всего попыток</div>
          <div className="font-mono-tech text-xl font-bold mt-0.5">{attempts.length}</div>
        </Card>
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Пройдено</div>
          <div className="font-mono-tech text-xl font-bold text-[#647D6D] mt-0.5">
            {completedCount} ({successRate}%)
          </div>
        </Card>
        <Card className="rounded-[6px] p-3.5">
          <div className="text-[11px] text-[var(--muted-foreground)]">Макс. трасса</div>
          <div className="font-mono-tech text-xl font-bold text-[#F2643B] mt-0.5">6B+</div>
        </Card>
      </div>

      {/* Quick Attempt Logger */}
      <Card className="rounded-[6px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Mountain className="h-4 w-4 text-[#F2643B]" />
            <span>Быстрая запись попытки</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Type & System */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="text-xs text-[var(--muted-foreground)] block mb-1.5">Дисциплина</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['bouldering', 'auto_belay', 'top_rope', 'lead'] as ClimbingType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setClimbingType(t)}
                    className={cn(
                      'px-2.5 py-2 rounded-[5px] border text-xs font-medium cursor-pointer min-h-[40px]',
                      climbingType === t
                        ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                        : 'border-[var(--border)] hover:bg-[var(--secondary)]'
                    )}
                  >
                    {CLIMBING_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-[var(--muted-foreground)] block mb-1.5">Шкала категорий</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['font', 'french', 'v_scale', 'yds'] as GradingSystem[]).map((gs) => (
                  <button
                    key={gs}
                    type="button"
                    onClick={() => {
                      setGradingSystem(gs);
                      setGrade(GRADE_PRESETS[gs][2]);
                    }}
                    className={cn(
                      'px-2.5 py-2 rounded-[5px] border text-xs font-medium cursor-pointer min-h-[40px]',
                      gradingSystem === gs
                        ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                        : 'border-[var(--border)] hover:bg-[var(--secondary)]'
                    )}
                  >
                    {GRADING_SYSTEM_LABELS[gs]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Grade Pills */}
          <div>
            <span className="text-xs text-[var(--muted-foreground)] block mb-1.5">Категория</span>
            <div className="flex flex-wrap gap-1.5">
              {GRADE_PRESETS[gradingSystem].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(g)}
                  className={cn(
                    'h-11 px-3.5 rounded-[5px] border font-mono-tech text-sm font-semibold cursor-pointer',
                    grade === g
                      ? 'bg-[#F2643B] text-white border-[#F2643B]'
                      : 'border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)]'
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Route Name, Color, Style */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <span className="text-xs text-[var(--muted-foreground)] block mb-1">Название / ориентир трассы</span>
              <Input
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                placeholder="Например: Серый пассив"
                className="rounded-[5px]"
              />
            </div>
            <div>
              <span className="text-xs text-[var(--muted-foreground)] block mb-1">Цвет зацепов</span>
              <div className="flex items-center gap-2 h-11">
                {ROUTE_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    onClick={() => setRouteColor(c.hex)}
                    className={cn(
                      'h-8 w-8 rounded-full border-2 cursor-pointer transition-transform',
                      routeColor === c.hex ? 'scale-110 border-[var(--foreground)]' : 'border-transparent'
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Заметка: ключ, срыв, техника ног..."
                className="rounded-[5px]"
              />
            </div>
            <div className="flex gap-1.5">
              {([
                { id: 'flash', label: 'Флеш' },
                { id: 'onsight', label: 'Онсайт' },
                { id: 'redpoint', label: 'Редпоинт' },
              ] as { id: AscentStyle; label: string }[]).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStyle(st.id)}
                  className={cn(
                    'flex-1 h-11 px-2 rounded-[5px] border text-xs font-medium cursor-pointer',
                    style === st.id
                      ? 'border-[#647D6D] bg-[#647D6D]/15 text-[var(--foreground)] font-semibold'
                      : 'border-[var(--border)] text-[var(--muted-foreground)]'
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Two large one-tap logging buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => handleAddAttempt('incomplete')}
              className="rounded-[5px] h-12"
            >
              <X className="h-4 w-4 text-[#F2643B]" />
              <span>Срыв / попытка</span>
            </Button>
            <Button
              type="button"
              variant="forest"
              size="lg"
              onClick={() => handleAddAttempt('completed')}
              className="rounded-[5px] h-12"
            >
              <Check className="h-4 w-4" />
              <span>Трасса пройдена</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Attempts Feed */}
      <Card className="rounded-[6px]">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Попытки в сессии</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--border)]">
          {attempts.map((a) => (
            <div key={a.id} className="py-3 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="h-4 w-4 rounded-full mt-1 shrink-0 border border-black/15"
                  style={{ backgroundColor: a.routeColor ?? '#647D6D' }}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech font-bold text-sm">{a.grade}</span>
                    <span className="font-semibold text-sm">{a.routeName || 'Маршрут'}</span>
                    <span className="text-[11px] font-mono-tech text-[var(--muted-foreground)]">
                      #{a.attemptNumber} · {CLIMBING_TYPE_LABELS[a.climbingType]}
                    </span>
                  </div>
                  {a.notes && <p className="text-xs text-[var(--muted-foreground)] mt-1">{a.notes}</p>}
                </div>
              </div>
              <button
                onClick={() => toggleClimbingAttemptResult(a.id)}
                className={cn(
                  'h-9 px-3 rounded-[5px] text-xs font-medium shrink-0 cursor-pointer border transition-colors',
                  a.result === 'completed'
                    ? 'bg-[#647D6D]/15 border-[#647D6D]/40 text-[#496052] dark:text-[#98B4A2]'
                    : 'bg-[var(--secondary)] border-[var(--border)] text-[var(--muted-foreground)]'
                )}
                title="Нажмите, чтобы переключить результат"
              >
                {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Session Context / Coach Notes */}
      {climbingSession.climbingMeta && (
        <Card className="rounded-[6px] p-4 space-y-2 bg-[var(--secondary)]/30">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Технический контекст и ощущения
          </div>
          {climbingSession.climbingMeta.coachFeedback && (
            <p className="text-sm">{climbingSession.climbingMeta.coachFeedback}</p>
          )}
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-mono-tech text-[var(--muted-foreground)]">
            <span>Усталость пальцев: {climbingSession.climbingMeta.fingerFatigue}/5</span>
            <span>Усталость предплечий: {climbingSession.climbingMeta.forearmFatigue}/5</span>
            <span>Страх высоты: {climbingSession.climbingMeta.fearOfHeight}/5</span>
          </div>
        </Card>
      )}
    </div>
  );
};
