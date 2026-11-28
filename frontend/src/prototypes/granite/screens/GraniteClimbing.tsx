import React, { useState } from 'react';
import { Check, MapPin, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CLIMBING_TYPE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { ClimbingType, GradingSystem } from '../../shared/types';

export const GraniteClimbing: React.FC = () => {
  const { climbingSession, addClimbingAttempt, toggleClimbingAttemptResult, updateClimbingLocation } =
    usePrototypeStore();

  const [type, setType] = useState<ClimbingType>('bouldering');
  const [system, setSystem] = useState<GradingSystem>('font');
  const [grade, setGrade] = useState('6B');
  const [route, setRoute] = useState('');

  const attempts = climbingSession.climbingAttempts ?? [];
  const completed = attempts.filter((a) => a.result === 'completed').length;

  const log = (result: 'completed' | 'incomplete') => {
    addClimbingAttempt({
      routeName: route.trim() || `Маршрут ${grade}`,
      routeColor: '#647D6D',
      gradingSystem: system,
      grade,
      climbingType: type,
      attemptNumber: 1,
      result,
      style: result === 'completed' ? 'redpoint' : undefined,
    });
    setRoute('');
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="rounded-[20px] bg-[#151515] dark:bg-[#212421] text-[#F4F2ED] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="demo" className="rounded-full mb-2">Демо-сессия</Badge>
          <h1 className="font-topo-display text-2xl font-extrabold">{climbingSession.title}</h1>
          <p className="text-xs text-white/70 mt-1">
            Попыток: {attempts.length} · Пройдено: {completed}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
          <MapPin className="h-4 w-4 text-[#F2643B]" />
          <input
            value={climbingSession.location ?? ''}
            onChange={(e) => updateClimbingLocation(e.target.value)}
            className="bg-transparent text-sm outline-none w-44"
          />
        </div>
      </div>

      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {(['bouldering', 'auto_belay', 'top_rope', 'lead'] as ClimbingType[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={cn(
                'px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer',
                type === t ? 'bg-[#647D6D] text-white border-[#647D6D]' : 'border-[var(--border)]'
              )}
            >
              {CLIMBING_TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['5C', '6A', '6A+', '6B', '6B+', '6C', '7A'].map((g) => (
            <button
              key={g}
              onClick={() => {
                setSystem('font');
                setGrade(g);
              }}
              className={cn(
                'h-11 px-4 rounded-full border font-mono-tech text-sm font-bold cursor-pointer',
                grade === g ? 'bg-[#F2643B] text-white border-[#F2643B]' : 'border-[var(--border)]'
              )}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Input
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            placeholder="Название трассы или ориентир..."
            className="rounded-full flex-1"
          />
          <Button variant="outline" onClick={() => log('incomplete')} className="rounded-full">
            <X className="h-4 w-4 text-[#F2643B]" />
            <span>Срыв</span>
          </Button>
          <Button variant="forest" onClick={() => log('completed')} className="rounded-full">
            <Check className="h-4 w-4" />
            <span>Пройдено</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {attempts.map((a) => (
          <div
            key={a.id}
            onClick={() => toggleClimbingAttemptResult(a.id)}
            className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-[#647D6D]"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech font-bold px-2 py-0.5 rounded-full bg-[var(--secondary)] text-xs">
                  {a.grade}
                </span>
                <span className="font-bold text-sm">{a.routeName}</span>
              </div>
              <div className="text-xs text-[var(--muted-foreground)] mt-1">
                {CLIMBING_TYPE_LABELS[a.climbingType]} · Попытка #{a.attemptNumber}
              </div>
            </div>
            <Badge variant={a.result === 'completed' ? 'forest' : 'outline'} className="rounded-full">
              {a.result === 'completed' ? 'Топ' : 'Срыв'}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
};
