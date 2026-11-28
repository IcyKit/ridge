import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { MeasurementMetric } from '../../shared/types';

const METRIC_SHORT: Record<MeasurementMetric, string> = {
  repetitions: 'Повт.',
  weight_kg: '+Вес',
  duration_seconds: 'Время',
  platform_height_cm: 'Тумба',
  distance_meters: 'Дист.',
  side: 'Л/П',
};

export const CruxExerciseSelect: React.FC = () => {
  const { exercises, addExerciseToActive, createCustomExercise, setScreen } = usePrototypeStore();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('Все');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [equip, setEquip] = useState('Собственный вес');
  const [metrics, setMetrics] = useState<MeasurementMetric[]>(['repetitions']);

  const groups = ['Все', 'Спина', 'Кор', 'Ноги', 'Хват', 'Пальцы'];

  const filtered = useMemo(
    () =>
      exercises.filter((e) => {
        const q = !query.trim() || e.name.toLowerCase().includes(query.toLowerCase());
        const g = group === 'Все' || e.muscleGroups.includes(group);
        return q && g;
      }),
    [exercises, query, group]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || metrics.length === 0) return;
    const created = createCustomExercise({
      name: name.trim(),
      muscleGroups: ['Пользовательское'],
      equipment: equip,
      description: 'Создано в каталоге CRUX.',
      metrics,
      unilateralMode: metrics.includes('side') ? 'grouped' : 'none',
    });
    addExerciseToActive(created);
  };

  return (
    <div className="space-y-4">
      <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => setScreen('active-workout')} className="rounded-[2px]">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-crux-display text-xl uppercase font-bold">ВЫБОР УПРАЖНЕНИЯ</h1>
            <div className="text-xs font-mono-tech text-[var(--muted-foreground)]">
              {filtered.length} позиций в базе
            </div>
          </div>
        </div>
        <Button
          variant={showCreate ? 'secondary' : 'forest'}
          onClick={() => setShowCreate((v) => !v)}
          className="rounded-[2px] font-mono-tech text-xs uppercase"
        >
          <Plus className="h-4 w-4" />
          <span>{showCreate ? 'Скрыть форму' : 'Создать своё'}</span>
        </Button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="border-2 border-[#647D6D] bg-[var(--card)] p-4 rounded-[2px] space-y-3">
          <div className="text-xs font-mono-tech uppercase font-bold text-[#647D6D]">
            КОНСТРУКТОР УПРАЖНЕНИЯ
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Название (напр., Подтягивания на щипке)"
              className="rounded-[2px]"
            />
            <Input
              value={equip}
              onChange={(e) => setEquip(e.target.value)}
              placeholder="Инвентарь"
              className="rounded-[2px]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(METRIC_SHORT) as MeasurementMetric[]).map((m) => {
              const active = metrics.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    setMetrics((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]))
                  }
                  className={cn(
                    'h-9 px-3 rounded-[2px] border font-mono-tech text-xs cursor-pointer',
                    active ? 'bg-[#F2643B] text-white border-[#F2643B]' : 'border-[var(--border)]'
                  )}
                >
                  {METRIC_SHORT[m]}
                </button>
              );
            })}
          </div>
          <Button type="submit" className="rounded-[2px] font-mono-tech text-xs uppercase">
            Сохранить и добавить в сессию
          </Button>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Фильтр по названию..."
            className="pl-9 rounded-[2px]"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setGroup(g)}
              className={cn(
                'h-11 px-3 rounded-[2px] border font-mono-tech text-xs uppercase whitespace-nowrap cursor-pointer',
                group === g
                  ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-[var(--border)] bg-[var(--card)] rounded-[2px] divide-y divide-[var(--border)]">
        {filtered.map((ex) => (
          <div key={ex.id} className="p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{ex.name}</span>
                {ex.isCustom && <Badge variant="orange" className="rounded-[2px]">Своё</Badge>}
              </div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {ex.equipment} · {ex.metrics.map((m) => METRIC_SHORT[m]).join(' + ')}
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => addExerciseToActive(ex)}
              className="rounded-[2px] font-mono-tech text-xs uppercase shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#F2643B]" />
              <span>Добавить</span>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
