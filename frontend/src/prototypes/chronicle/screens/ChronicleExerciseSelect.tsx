import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { MeasurementMetric } from '../../shared/types';

export const ChronicleExerciseSelect: React.FC = () => {
  const { exercises, addExerciseToActive, createCustomExercise, setScreen } = usePrototypeStore();
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const [metrics, setMetrics] = useState<MeasurementMetric[]>(['repetitions', 'weight_kg']);

  const filtered = useMemo(
    () =>
      exercises.filter(
        (e) =>
          !query.trim() ||
          e.name.toLowerCase().includes(query.toLowerCase()) ||
          e.muscleGroups.some((m) => m.toLowerCase().includes(query.toLowerCase()))
      ),
    [exercises, query]
  );

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created = createCustomExercise({
      name: customName.trim(),
      muscleGroups: ['Своё'],
      equipment: 'Без привязки',
      description: 'Пользовательская запись.',
      metrics,
      unilateralMode: metrics.includes('side') ? 'grouped' : 'none',
    });
    addExerciseToActive(created);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-[var(--foreground)]/18">
        <Button variant="outline" size="icon" onClick={() => setScreen('active-workout')} className="rounded-[3px]">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Индекс упражнений</h1>
          <p className="text-xs text-[var(--muted-foreground)]">Быстрый поиск и создание строки таблицы</p>
        </div>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Название или группа мышц..."
          className="pl-9 rounded-[3px]"
        />
      </div>

      <form onSubmit={handleAddCustom} className="py-3 border-y border-[var(--border)] flex flex-wrap items-center gap-2">
        <Input
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="+ Новое упражнение..."
          className="flex-1 min-w-[200px] rounded-[3px]"
        />
        {(['repetitions', 'weight_kg', 'duration_seconds', 'side'] as MeasurementMetric[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMetrics((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))}
            className={cn(
              'h-10 px-2.5 rounded-[2px] border font-mono-tech text-xs cursor-pointer',
              metrics.includes(m) ? 'bg-[#F2643B] text-white border-[#F2643B]' : 'border-[var(--border)]'
            )}
          >
            {m === 'repetitions' ? 'Повт' : m === 'weight_kg' ? '+Вес' : m === 'duration_seconds' ? 'Сек' : 'Л/П'}
          </button>
        ))}
        <Button type="submit" className="rounded-[3px]">Создать</Button>
      </form>

      <div className="divide-y divide-[var(--border)]">
        {filtered.map((ex) => (
          <div key={ex.id} className="py-3 flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm">{ex.name}</div>
              <div className="text-xs text-[var(--muted-foreground)]">
                {ex.muscleGroups.join(', ')} · {ex.equipment}
              </div>
            </div>
            <button
              onClick={() => addExerciseToActive(ex)}
              className="h-9 px-3 rounded-[2px] border border-[var(--border)] text-xs font-mono-tech hover:border-[#F2643B] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#F2643B]" />
              <span>В таблицу</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
