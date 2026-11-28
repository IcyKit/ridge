import React, { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TODAY_LABEL, formatShortDateRu } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { FingerCondition } from '../../shared/types';

export const CruxRecovery: React.FC = () => {
  const { todayRecovery, saveTodayRecovery, bodyMetrics, addBodyMetric } = usePrototypeStore();
  const [saved, setSaved] = useState(false);
  const [wInput, setWInput] = useState('73.7');

  const sleepMins = todayRecovery.sleepDurationMinutes ?? 450;

  return (
    <div className="space-y-4">
      <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-tech text-[10px] uppercase tracking-widest text-[var(--muted-foreground)]">
            {TODAY_LABEL}
          </div>
          <h1 className="font-crux-display text-2xl font-bold uppercase mt-0.5">РЕСУРС И АНТРОПОМЕТРИЯ</h1>
        </div>
        <Badge variant="demo" className="rounded-[2px]">Демо-данные</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] space-y-4">
          <div className="flex items-center justify-between p-3 bg-[var(--secondary)]/60 rounded-[2px]">
            <span className="font-mono-tech text-xs uppercase font-bold">СОН</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="rounded-[2px]"
                onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.max(120, sleepMins - 15) })}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="font-mono-tech text-lg font-bold w-20 text-center">
                {Math.floor(sleepMins / 60)}ч {String(sleepMins % 60).padStart(2, '0')}м
              </span>
              <Button
                variant="outline"
                size="icon"
                className="rounded-[2px]"
                onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.min(720, sleepMins + 15) })}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {[
            { label: 'КАЧЕСТВО СНА', val: todayRecovery.sleepQuality ?? 4, key: 'sleepQuality' as const },
            { label: 'ОБЩАЯ УСТАЛОСТЬ', val: todayRecovery.fatigueLevel ?? 2, key: 'fatigueLevel' as const },
            { label: 'КРЕПАТУРА МЫШЦ', val: todayRecovery.muscleSoreness ?? 2, key: 'muscleSoreness' as const },
            { label: 'НАСТРОЕНИЕ', val: todayRecovery.mood ?? 4, key: 'mood' as const },
          ].map((item) => (
            <div key={item.key} className="space-y-1.5">
              <div className="flex justify-between font-mono-tech text-xs">
                <span>{item.label}</span>
                <span>{item.val}/5</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => saveTodayRecovery({ [item.key]: n })}
                    className={cn(
                      'h-11 rounded-[2px] border font-mono-tech text-xs font-bold cursor-pointer',
                      item.val === n
                        ? 'bg-[#F2643B] text-white border-[#F2643B]'
                        : 'border-[var(--border)] bg-[var(--background)]'
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div>
            <div className="font-mono-tech text-xs mb-1.5">ПАЛЬЦЫ И СВЯЗКИ</div>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: 'normal', label: 'Норма' },
                { id: 'fatigued', label: 'Усталость' },
                { id: 'pain', label: 'Боль' },
              ] as { id: FingerCondition; label: string }[]).map((f) => (
                <button
                  key={f.id}
                  onClick={() => saveTodayRecovery({ fingerCondition: f.id })}
                  className={cn(
                    'h-11 rounded-[2px] border font-mono-tech text-xs uppercase cursor-pointer',
                    todayRecovery.fingerCondition === f.id
                      ? 'bg-[#647D6D] text-white border-[#647D6D]'
                      : 'border-[var(--border)] bg-[var(--background)]'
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
            placeholder="Краткие наблюдения..."
            className="rounded-[2px] min-h-[60px]"
          />

          <Button
            variant="forest"
            className="w-full h-12 rounded-[2px] font-mono-tech text-xs uppercase"
            onClick={() => {
              saveTodayRecovery({});
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            }}
          >
            <Check className="h-4 w-4" />
            <span>{saved ? 'СОХРАНЕНО НА 28.11' : 'ЗАФИКСИРОВАТЬ ЧЕК-ИН'}</span>
          </Button>
        </div>

        <div className="lg:col-span-5 border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] space-y-4">
          <div className="font-mono-tech text-xs uppercase font-bold">МАССА ТЕЛА</div>
          <div className="flex gap-2">
            <Input
              inputMode="decimal"
              value={wInput}
              onChange={(e) => setWInput(e.target.value)}
              className="rounded-[2px] font-mono-tech"
            />
            <Button
              variant="outline"
              className="rounded-[2px] font-mono-tech text-xs uppercase shrink-0"
              onClick={() => {
                const n = parseFloat(wInput);
                if (!isNaN(n)) addBodyMetric(n);
              }}
            >
              Записать
            </Button>
          </div>
          <div className="divide-y divide-[var(--border)] font-mono-tech text-xs">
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
