import React, { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TODAY_LABEL, formatShortDateRu } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { FingerCondition } from '../../shared/types';

export const GraniteRecovery: React.FC = () => {
  const { todayRecovery, saveTodayRecovery, bodyMetrics, addBodyMetric } = usePrototypeStore();
  const [saved, setSaved] = useState(false);
  const [wInput, setWInput] = useState('73.7');
  const sleepMins = todayRecovery.sleepDurationMinutes ?? 450;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-mono-tech text-[var(--muted-foreground)]">{TODAY_LABEL}</div>
          <h1 className="font-topo-display text-2xl font-extrabold">Ресурс и восстановление</h1>
        </div>
        <Badge variant="demo" className="rounded-full">Демо-данные</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--secondary)]/50">
            <span className="font-bold text-sm">Сон</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="rounded-full"
                onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.max(120, sleepMins - 15) })}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="font-mono-tech font-bold w-20 text-center">
                {Math.floor(sleepMins / 60)}ч {String(sleepMins % 60).padStart(2, '0')}м
              </span>
              <Button
                variant="outline"
                size="icon"
                className="rounded-full"
                onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.min(720, sleepMins + 15) })}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {[
            { label: 'Качество сна', val: todayRecovery.sleepQuality ?? 4, key: 'sleepQuality' as const },
            { label: 'Усталость', val: todayRecovery.fatigueLevel ?? 2, key: 'fatigueLevel' as const },
            { label: 'Крепатура', val: todayRecovery.muscleSoreness ?? 2, key: 'muscleSoreness' as const },
            { label: 'Настроение', val: todayRecovery.mood ?? 4, key: 'mood' as const },
          ].map((s) => (
            <div key={s.key} className="space-y-1.5">
              <div className="text-xs font-semibold flex justify-between">
                <span>{s.label}</span>
                <span className="font-mono-tech">{s.val}/5</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => saveTodayRecovery({ [s.key]: n })}
                    className={cn(
                      'h-11 rounded-full border font-mono-tech text-sm font-bold cursor-pointer',
                      s.val === n ? 'bg-[#647D6D] text-white border-[#647D6D]' : 'border-[var(--border)]'
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'normal', label: 'Пальцы: норма' },
              { id: 'fatigued', label: 'Усталость' },
              { id: 'pain', label: 'Дискомфорт' },
            ] as { id: FingerCondition; label: string }[]).map((f) => (
              <button
                key={f.id}
                onClick={() => saveTodayRecovery({ fingerCondition: f.id })}
                className={cn(
                  'h-11 rounded-full border text-xs font-semibold cursor-pointer',
                  todayRecovery.fingerCondition === f.id
                    ? 'bg-[#F2643B] text-white border-[#F2643B]'
                    : 'border-[var(--border)]'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Textarea
            value={todayRecovery.notes ?? ''}
            onChange={(e) => saveTodayRecovery({ notes: e.target.value })}
            placeholder="Комментарий к самочувствию..."
            className="rounded-2xl min-h-[64px]"
          />

          <Button
            variant="forest"
            className="w-full h-12 rounded-full"
            onClick={() => {
              saveTodayRecovery({});
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            }}
          >
            <Check className="h-4 w-4" />
            <span>{saved ? 'Чек-ин сохранён' : 'Сохранить состояние'}</span>
          </Button>
        </div>

        <div className="lg:col-span-5 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          <div className="font-bold text-sm">Вес тела</div>
          <div className="flex gap-2">
            <Input
              inputMode="decimal"
              value={wInput}
              onChange={(e) => setWInput(e.target.value)}
              className="rounded-full font-mono-tech"
            />
            <Button
              variant="outline"
              className="rounded-full shrink-0"
              onClick={() => {
                const n = parseFloat(wInput);
                if (!isNaN(n)) addBodyMetric(n);
              }}
            >
              Записать
            </Button>
          </div>
          <div className="divide-y divide-[var(--border)] text-xs font-mono-tech">
            {bodyMetrics
              .slice()
              .reverse()
              .map((m) => (
                <div key={m.id} className="py-2.5 flex justify-between">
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
