import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TODAY_LABEL, formatShortDateRu } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { FingerCondition } from '../../shared/types';

export const ChronicleRecovery: React.FC = () => {
  const { todayRecovery, saveTodayRecovery, bodyMetrics, addBodyMetric } = usePrototypeStore();
  const [saved, setSaved] = useState(false);
  const [wInput, setWInput] = useState('73.7');
  const sleepMins = todayRecovery.sleepDurationMinutes ?? 450;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b border-[var(--foreground)]/18">
        <div>
          <div className="font-mono-tech text-xs text-[var(--muted-foreground)]">{TODAY_LABEL}</div>
          <h1 className="text-2xl font-bold mt-1">Ежедневный чек-ин и замеры</h1>
        </div>
        <Badge variant="demo" className="rounded-[2px]">Демо-данные</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="py-3 border-b border-[var(--border)] flex items-center justify-between">
            <span className="text-sm font-semibold">Сон</span>
            <div className="flex items-center gap-2 font-mono-tech">
              <button
                onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.max(120, sleepMins - 15) })}
                className="h-9 w-9 border border-[var(--border)] rounded-[2px] cursor-pointer"
              >
                −
              </button>
              <span className="w-20 text-center text-sm font-bold">
                {Math.floor(sleepMins / 60)}ч {String(sleepMins % 60).padStart(2, '0')}м
              </span>
              <button
                onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.min(720, sleepMins + 15) })}
                className="h-9 w-9 border border-[var(--border)] rounded-[2px] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {[
            { label: 'Качество сна', val: todayRecovery.sleepQuality ?? 4, key: 'sleepQuality' as const },
            { label: 'Усталость', val: todayRecovery.fatigueLevel ?? 2, key: 'fatigueLevel' as const },
            { label: 'Крепатура', val: todayRecovery.muscleSoreness ?? 2, key: 'muscleSoreness' as const },
            { label: 'Настроение', val: todayRecovery.mood ?? 4, key: 'mood' as const },
          ].map((s) => (
            <div key={s.key} className="py-2 border-b border-[var(--border)] flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{s.label}</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => saveTodayRecovery({ [s.key]: n })}
                    className={cn(
                      'h-9 w-9 rounded-[2px] border font-mono-tech text-xs cursor-pointer',
                      s.val === n ? 'bg-[var(--foreground)] text-[var(--background)]' : 'border-[var(--border)]'
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="py-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">Пальцы</span>
            <div className="flex gap-1.5">
              {([
                { id: 'normal', label: 'Норма' },
                { id: 'fatigued', label: 'Усталость' },
                { id: 'pain', label: 'Боль' },
              ] as { id: FingerCondition; label: string }[]).map((f) => (
                <button
                  key={f.id}
                  onClick={() => saveTodayRecovery({ fingerCondition: f.id })}
                  className={cn(
                    'h-9 px-3 rounded-[2px] border text-xs cursor-pointer',
                    todayRecovery.fingerCondition === f.id
                      ? 'bg-[#647D6D] text-white border-[#647D6D]'
                      : 'border-[var(--border)]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <Textarea
            value={todayRecovery.notes ?? ''}
            onChange={(e) => saveTodayRecovery({ notes: e.target.value })}
            placeholder="Заметка..."
            className="rounded-[2px]"
          />

          <Button
            variant="forest"
            className="w-full h-11 rounded-[2px]"
            onClick={() => {
              saveTodayRecovery({});
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            }}
          >
            <Check className="h-4 w-4" />
            <span>{saved ? 'Чек-ин записан' : 'Сохранить чек-ин'}</span>
          </Button>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider">Антропометрия</h2>
          <div className="flex gap-2">
            <Input
              inputMode="decimal"
              value={wInput}
              onChange={(e) => setWInput(e.target.value)}
              className="rounded-[2px] font-mono-tech"
            />
            <Button
              variant="outline"
              className="rounded-[2px]"
              onClick={() => {
                const n = parseFloat(wInput);
                if (!isNaN(n)) addBodyMetric(n);
              }}
            >
              Добавить
            </Button>
          </div>
          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] font-mono-tech text-xs">
            {bodyMetrics
              .slice()
              .reverse()
              .map((m) => (
                <div key={m.id} className="py-2 flex justify-between">
                  <span className="text-[var(--muted-foreground)]">{formatShortDateRu(m.measuredAt)}</span>
                  <span className="font-bold">{m.weightKg} кг</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
