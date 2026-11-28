import React, { useState } from 'react';
import { CheckCircle2, HeartPulse, Minus, Plus, Scale } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TODAY_LABEL, formatShortDateRu } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { FingerCondition } from '../../shared/types';

export const TopoRecovery: React.FC = () => {
  const { todayRecovery, saveTodayRecovery, recoveryLogs, bodyMetrics, addBodyMetric } =
    usePrototypeStore();
  const [savedNotice, setSavedNotice] = useState(false);
  const [weightInput, setWeightInput] = useState('73.7');
  const [waistInput, setWaistInput] = useState('79.2');

  const sleepMins = todayRecovery.sleepDurationMinutes ?? 450;
  const sleepHours = Math.floor(sleepMins / 60);
  const sleepRem = sleepMins % 60;

  const handleSave = () => {
    saveTodayRecovery({});
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    const waist = parseFloat(waistInput);
    if (!isNaN(w) && w > 25 && w < 250) {
      addBodyMetric(w, !isNaN(waist) ? waist : null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--muted-foreground)]">
            {TODAY_LABEL}
          </div>
          <h1 className="font-topo-display text-2xl font-bold mt-1">Восстановление и замеры</h1>
        </div>
        <Badge variant="demo" className="self-start sm:self-auto">
          Демо-данные · Субъективный чек-ин
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Fast 20-second check-in */}
        <Card className="lg:col-span-7 rounded-[6px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-[#647D6D]" />
              <span>Быстрый чек-ин (15–30 секунд)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Sleep Duration */}
            <div className="flex items-center justify-between p-3 rounded-[5px] border border-[var(--border)] bg-[var(--background)]/60">
              <div>
                <div className="text-sm font-semibold">Длительность сна</div>
                <div className="text-xs text-[var(--muted-foreground)]">Шаг ±15 минут</div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.max(120, sleepMins - 15) })}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="font-mono-tech text-base font-bold min-w-[74px] text-center">
                  {sleepHours}ч {String(sleepRem).padStart(2, '0')}м
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => saveTodayRecovery({ sleepDurationMinutes: Math.min(720, sleepMins + 15) })}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* 1-5 Scales */}
            <RatingRow
              label="Качество сна"
              value={todayRecovery.sleepQuality ?? 4}
              lowLabel="Плохо"
              highLabel="Отлично"
              onChange={(v) => saveTodayRecovery({ sleepQuality: v })}
            />
            <RatingRow
              label="Общая усталость"
              value={todayRecovery.fatigueLevel ?? 2}
              lowLabel="Свежий"
              highLabel="Истощён"
              onChange={(v) => saveTodayRecovery({ fatigueLevel: v })}
            />
            <RatingRow
              label="Мышечная крепатура"
              value={todayRecovery.muscleSoreness ?? 2}
              lowLabel="Нет"
              highLabel="Сильная"
              onChange={(v) => saveTodayRecovery({ muscleSoreness: v })}
            />
            <RatingRow
              label="Настроение"
              value={todayRecovery.mood ?? 4}
              lowLabel="Низкое"
              highLabel="Бодрое"
              onChange={(v) => saveTodayRecovery({ mood: v })}
            />

            {/* Finger Condition */}
            <div>
              <div className="text-sm font-semibold mb-2">Состояние пальцев и связок</div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'normal', label: 'Норма' },
                  { id: 'fatigued', label: 'Усталость' },
                  { id: 'pain', label: 'Боль / дискомфорт' },
                ] as { id: FingerCondition; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => saveTodayRecovery({ fingerCondition: opt.id })}
                    className={cn(
                      'min-h-[44px] px-2.5 py-2 rounded-[5px] border text-xs font-medium cursor-pointer transition-colors',
                      todayRecovery.fingerCondition === opt.id
                        ? opt.id === 'pain'
                          ? 'bg-[#F2643B] text-white border-[#F2643B]'
                          : opt.id === 'normal'
                            ? 'bg-[#647D6D] text-white border-[#647D6D]'
                            : 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--background)]'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <div className="text-sm font-semibold mb-1.5">Заметка (опционально)</div>
              <Textarea
                value={todayRecovery.notes ?? ''}
                onChange={(e) => saveTodayRecovery({ notes: e.target.value })}
                placeholder="Самочувствие, пульс покоя, мелкие сигналы..."
                className="min-h-[68px]"
              />
            </div>

            <Button variant="forest" size="lg" className="w-full rounded-[5px]" onClick={handleSave}>
              <CheckCircle2 className="h-4 w-4" />
              <span>{savedNotice ? 'Чек-ин сохранён на 28 ноября' : 'Сохранить чек-ин'}</span>
            </Button>
          </CardContent>
        </Card>

        {/* Right Column: Body Metrics + History */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="rounded-[6px]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#F2643B]" />
                <span>Замеры тела</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddWeight} className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] text-[var(--muted-foreground)]">Вес (кг)</label>
                  <Input
                    inputMode="decimal"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="mt-1 font-mono-tech"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--muted-foreground)]">Талия (см)</label>
                  <Input
                    inputMode="decimal"
                    value={waistInput}
                    onChange={(e) => setWaistInput(e.target.value)}
                    className="mt-1 font-mono-tech"
                  />
                </div>
                <Button type="submit" variant="outline" className="col-span-2 rounded-[5px]">
                  Добавить замер
                </Button>
              </form>

              <div className="divide-y divide-[var(--border)] text-xs">
                {bodyMetrics
                  .slice()
                  .reverse()
                  .slice(0, 4)
                  .map((m) => (
                    <div key={m.id} className="py-2 flex items-center justify-between font-mono-tech">
                      <span className="text-[var(--muted-foreground)]">{formatShortDateRu(m.measuredAt)}</span>
                      <span>
                        {m.weightKg} кг {m.waistCm ? `· ${m.waistCm} см` : ''}
                      </span>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[6px]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Недавние чек-ины</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)] text-xs">
              {recoveryLogs
                .slice()
                .reverse()
                .slice(0, 5)
                .map((r) => (
                  <div key={r.date} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono-tech font-medium">{formatShortDateRu(r.date)}</div>
                      {r.notes && <div className="text-[var(--muted-foreground)] truncate max-w-[200px]">{r.notes}</div>}
                    </div>
                    <div className="flex items-center gap-2 font-mono-tech shrink-0">
                      <span>{r.sleepDurationMinutes ? `${(r.sleepDurationMinutes / 60).toFixed(1)}ч` : '—'}</span>
                      <Badge variant={r.fingerCondition === 'normal' ? 'forest' : 'orange'} className="text-[10px]">
                        {r.fingerCondition === 'normal' ? 'Ок' : 'Устал.'}
                      </Badge>
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

interface RatingRowProps {
  label: string;
  value: number;
  lowLabel: string;
  highLabel: string;
  onChange: (v: number) => void;
}

const RatingRow: React.FC<RatingRowProps> = ({ label, value, lowLabel, highLabel, onChange }) => (
  <div>
    <div className="flex items-center justify-between text-sm mb-1.5">
      <span className="font-semibold">{label}</span>
      <span className="text-[11px] text-[var(--muted-foreground)]">
        {lowLabel} — {highLabel}
      </span>
    </div>
    <div className="grid grid-cols-5 gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={cn(
            'h-11 rounded-[5px] border font-mono-tech text-sm font-semibold cursor-pointer transition-colors',
            value === n
              ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
              : 'border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)]'
          )}
        >
          {n}
        </button>
      ))}
    </div>
  </div>
);
