import React, { useState } from 'react';
import { Check, MapPin, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CLIMBING_TYPE_LABELS } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { ClimbingType } from '../../shared/types';

export const ChronicleClimbing: React.FC = () => {
  const { climbingSession, addClimbingAttempt, toggleClimbingAttemptResult, updateClimbingLocation } =
    usePrototypeStore();
  const [type, setType] = useState<ClimbingType>('bouldering');
  const [grade, setGrade] = useState('6B');
  const [route, setRoute] = useState('');

  const attempts = climbingSession.climbingAttempts ?? [];

  const log = (result: 'completed' | 'incomplete') => {
    addClimbingAttempt({
      routeName: route.trim() || `Линия ${grade}`,
      routeColor: '#F2643B',
      gradingSystem: 'font',
      grade,
      climbingType: type,
      attemptNumber: 1,
      result,
    });
    setRoute('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[var(--foreground)]/18">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tech text-xs text-[#F2643B]">СКАЛОЛАЗАНИЕ</span>
            <Badge variant="demo" className="rounded-[2px]">Демо-данные</Badge>
          </div>
          <h1 className="text-2xl font-bold mt-1">{climbingSession.title}</h1>
        </div>
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-1">
          <MapPin className="h-3.5 w-3.5 text-[#F2643B]" />
          <input
            value={climbingSession.location ?? ''}
            onChange={(e) => updateClimbingLocation(e.target.value)}
            className="bg-transparent text-xs outline-none w-44"
          />
        </div>
      </div>

      <div className="py-3 border-b border-[var(--border)] flex flex-wrap items-center gap-2">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as ClimbingType)}
          className="h-10 px-2.5 rounded-[2px] border border-[var(--input)] bg-[var(--background)] text-xs"
        >
          {(['bouldering', 'auto_belay', 'top_rope', 'lead'] as ClimbingType[]).map((t) => (
            <option key={t} value={t}>
              {CLIMBING_TYPE_LABELS[t]}
            </option>
          ))}
        </select>

        <div className="flex gap-1">
          {['6A', '6A+', '6B', '6B+', '6C'].map((g) => (
            <button
              key={g}
              onClick={() => setGrade(g)}
              className={cn(
                'h-10 px-2.5 rounded-[2px] border font-mono-tech text-xs font-bold cursor-pointer',
                grade === g ? 'bg-[#F2643B] text-white border-[#F2643B]' : 'border-[var(--border)]'
              )}
            >
              {g}
            </button>
          ))}
        </div>

        <Input
          value={route}
          onChange={(e) => setRoute(e.target.value)}
          placeholder="Трасса..."
          className="h-10 flex-1 min-w-[140px] rounded-[2px]"
        />
        <Button variant="outline" onClick={() => log('incomplete')} className="h-10 rounded-[2px]">
          <X className="h-4 w-4 text-[#F2643B]" />
          <span>Срыв</span>
        </Button>
        <Button variant="forest" onClick={() => log('completed')} className="h-10 rounded-[2px]">
          <Check className="h-4 w-4" />
          <span>Топ</span>
        </Button>
      </div>

      <div className="divide-y divide-[var(--border)]">
        {attempts.map((a) => (
          <div key={a.id} className="py-3 flex items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-3">
              <span className="font-mono-tech font-bold w-10">{a.grade}</span>
              <div>
                <div className="font-semibold">{a.routeName}</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  {CLIMBING_TYPE_LABELS[a.climbingType]} · Попытка #{a.attemptNumber}
                </div>
              </div>
            </div>
            <button
              onClick={() => toggleClimbingAttemptResult(a.id)}
              className={cn(
                'h-9 px-3 rounded-[2px] border font-mono-tech text-xs cursor-pointer',
                a.result === 'completed'
                  ? 'border-[#647D6D] text-[#647D6D] font-bold'
                  : 'border-[var(--border)] text-[var(--muted-foreground)]'
              )}
            >
              {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
