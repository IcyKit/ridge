import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { MeasurementMetric } from '../../shared/types';

export const GraniteExerciseSelect: React.FC = () => {
  const { exercises, addExerciseToActive, createCustomExercise, setScreen } = usePrototypeStore();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('Все');
  const [customName, setCustomName] = useState('');
  const [metrics, setMetrics] = useState<MeasurementMetric[]>(['repetitions', 'weight_kg']);

  const filtered = useMemo(
    () =>
      exercises.filter((e) => {
        const matchQ = !q.trim() || e.name.toLowerCase().includes(q.toLowerCase());
        const matchG = group === 'Все' || e.muscleGroups.includes(group);
        return matchQ && matchG;
      }),
    [exercises, q, group]
  );

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created = createCustomExercise({
      name: customName.trim(),
      muscleGroups: ['Своё'],
      equipment: 'Зал / дом',
      description: 'Добавлено в фокусе GRANITE.',
      metrics: metrics.length ? metrics : ['repetitions'],
      unilateralMode: metrics.includes('side') ? 'grouped' : 'none',
    });
    setCustomName('');
    addExerciseToActive(created);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => setScreen('active-workout')} className="rounded-full">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-topo-display text-2xl font-extrabold">Выбор упражнения</h1>
          <p className="text-xs text-[var(--muted-foreground)]">Добавьте в текущую сцену или создайте своё</p>
        </div>
      </div>

      <form onSubmit={handleQuickCreate} className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 flex flex-col sm:flex-row gap-2.5">
        <Input
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="Быстро создать своё упражнение..."
          className="rounded-full flex-1"
        />
        <div className="flex gap-1.5 flex-wrap">
          {([
            ['repetitions', 'Повт.'],
            ['weight_kg', '+Вес'],
            ['duration_seconds', 'Время'],
            ['side', 'Л/П'],
          ] as [MeasurementMetric, string][]).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetrics((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))}
              className={cn(
                'h-11 px-3 rounded-full border text-xs font-medium cursor-pointer',
                metrics.includes(m) ? 'bg-[#647D6D] text-white border-[#647D6D]' : 'border-[var(--border)]'
              )}
            >
              {label}
            </button>
          ))}
          <Button type="submit" className="rounded-full">
            Создать
          </Button>
        </div>
      </form>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Поиск..."
            className="pl-10 rounded-full"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Все', 'Кор', 'Спина', 'Ноги', 'Хват', 'Пальцы'].map((g) => (
            <button
              key={g}
              onClick={() => setGroup(g)}
              className={cn(
                'h-10 px-3.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer',
                group === g ? 'bg-[var(--foreground)] text-[var(--background)]' : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((ex) => (
          <div key={ex.id} className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{ex.name}</span>
                {ex.isCustom && <Badge variant="forest" className="rounded-full">Своё</Badge>}
              </div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{ex.equipment}</div>
            </div>
            <Button onClick={() => addExerciseToActive(ex)} size="icon" className="rounded-full shrink-0">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
