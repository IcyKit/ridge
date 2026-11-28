import React, { useMemo, useState } from 'react';
import { Check, MapPin, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CLIMBING_TYPE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { ClimbingAttempt, ClimbingType, GradingSystem } from '../../shared/types';

export const CruxClimbing: React.FC = () => {
  const { climbingSession, addClimbingAttempt, toggleClimbingAttemptResult, updateClimbingLocation } =
    usePrototypeStore();

  const [type, setType] = useState<ClimbingType>('bouldering');
  const [system, setSystem] = useState<GradingSystem>('font');
  const [grade, setGrade] = useState('6B+');
  const [route, setRoute] = useState('Серый пассив');

  const attempts = useMemo(() => climbingSession.climbingAttempts ?? [], [climbingSession.climbingAttempts]);

  // Group attempts by route name + grade for CRUX route-matrix display
  const groupedRoutes = useMemo(() => {
    const map = new Map<string, ClimbingAttempt[]>();
    attempts.forEach((a) => {
      const key = `${a.routeName ?? 'Маршрут'}::${a.grade}`;
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    });
    return Array.from(map.entries()).map(([key, list]) => ({
      key,
      routeName: list[0].routeName || 'Без названия',
      grade: list[0].grade,
      color: list[0].routeColor ?? '#647D6D',
      climbingType: list[0].climbingType,
      attempts: list,
    }));
  }, [attempts]);

  const sendCount = attempts.filter((a) => a.result === 'completed').length;

  const logAttempt = (result: 'completed' | 'incomplete') => {
    const count = attempts.filter((a) => a.routeName === route).length;
    addClimbingAttempt({
      routeName: route || `Линия ${grade}`,
      routeColor: '#F2643B',
      gradingSystem: system,
      grade,
      climbingType: type,
      attemptNumber: count + 1,
      result,
      style: result === 'completed' ? 'redpoint' : undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#F2643B]">
              ПРОТОКОЛ ЛАЗАНИЯ
            </span>
            <Badge variant="demo" className="rounded-[2px]">Демо-данные</Badge>
          </div>
          <h1 className="font-crux-display text-2xl font-bold uppercase mt-0.5">{climbingSession.title}</h1>
        </div>

        <div className="flex items-center gap-2 border border-[var(--border)] px-3 h-10 rounded-[2px] bg-[var(--background)]">
          <MapPin className="h-3.5 w-3.5 text-[#F2643B]" />
          <input
            value={climbingSession.location ?? ''}
            onChange={(e) => updateClimbingLocation(e.target.value)}
            className="bg-transparent text-xs font-mono-tech outline-none w-44"
          />
        </div>
      </div>

      {/* Quick Entry Instrument Bar */}
      <div className="border-2 border-[var(--foreground)] bg-[var(--card)] p-4 rounded-[2px] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <Input
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            placeholder="Название трассы"
            className="sm:col-span-2 rounded-[2px]"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ClimbingType)}
            className="h-11 rounded-[2px] border border-[var(--input)] bg-[var(--card)] px-3 text-xs font-mono-tech"
          >
            {(['bouldering', 'auto_belay', 'top_rope', 'lead'] as ClimbingType[]).map((t) => (
              <option key={t} value={t}>
                {CLIMBING_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <select
            value={system}
            onChange={(e) => setSystem(e.target.value as GradingSystem)}
            className="h-11 rounded-[2px] border border-[var(--input)] bg-[var(--card)] px-3 text-xs font-mono-tech"
          >
            <option value="font">Font (боулд.)</option>
            <option value="french">Французская</option>
            <option value="v_scale">V-шкала</option>
            <option value="yds">YDS</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1">
            {['6A', '6A+', '6B', '6B+', '6C', '7A'].map((g) => (
              <button
                key={g}
                onClick={() => setGrade(g)}
                className={cn(
                  'h-10 px-3 rounded-[2px] border font-mono-tech text-xs font-bold cursor-pointer',
                  grade === g
                    ? 'bg-[#F2643B] text-white border-[#F2643B]'
                    : 'border-[var(--border)] bg-[var(--background)]'
                )}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => logAttempt('incomplete')} className="rounded-[2px] font-mono-tech text-xs uppercase">
              <X className="h-4 w-4 text-[#F2643B]" />
              <span>Срыв</span>
            </Button>
            <Button variant="forest" onClick={() => logAttempt('completed')} className="rounded-[2px] font-mono-tech text-xs uppercase">
              <Check className="h-4 w-4" />
              <span>Топ!</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Grouped Routes Matrix */}
      <div className="border border-[var(--border)] bg-[var(--card)] rounded-[2px] divide-y divide-[var(--border)]">
        <div className="px-4 py-2.5 bg-[var(--secondary)]/45 flex items-center justify-between font-mono-tech text-xs">
          <span>МАРШРУТЫ СЕССИИ ({groupedRoutes.length})</span>
          <span>
            РЕАЛИЗАЦИЯ: {sendCount}/{attempts.length}
          </span>
        </div>
        {groupedRoutes.map((group) => (
          <div key={group.key} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-10 rounded-[1px]" style={{ backgroundColor: group.color }} />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech font-bold text-sm px-1.5 py-0.5 bg-[var(--secondary)] rounded-[2px]">
                    {group.grade}
                  </span>
                  <span className="font-bold text-sm">{group.routeName}</span>
                </div>
                <div className="text-[11px] font-mono-tech text-[var(--muted-foreground)] mt-0.5">
                  {CLIMBING_TYPE_LABELS[group.climbingType]} · {group.attempts.length} поп.
                </div>
              </div>
            </div>

            {/* Attempt Dots (Tap to toggle result) */}
            <div className="flex items-center gap-1.5">
              {group.attempts.map((a) => (
                <button
                  key={a.id}
                  onClick={() => toggleClimbingAttemptResult(a.id)}
                  title={`Попытка #${a.attemptNumber}: ${a.result === 'completed' ? 'Пройдено' : 'Срыв'} (нажмите для смены)`}
                  className={cn(
                    'h-9 px-2.5 rounded-[2px] border font-mono-tech text-xs font-bold cursor-pointer',
                    a.result === 'completed'
                      ? 'bg-[#647D6D] text-white border-[#647D6D]'
                      : 'border-[#F2643B]/60 text-[#F2643B] bg-[#F2643B]/10'
                  )}
                >
                  #{a.attemptNumber} {a.result === 'completed' ? '✓' : '×'}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
