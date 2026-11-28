import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { usePrototypeStore } from '../../shared/PrototypeStore';
import { MeasurementMetric } from '../../shared/types';

const METRIC_LABELS: Record<MeasurementMetric, string> = {
  repetitions: 'Повторения',
  weight_kg: 'Доп. вес (кг)',
  duration_seconds: 'Длительность (с)',
  platform_height_cm: 'Высота тумбы (см)',
  distance_meters: 'Дистанция (м)',
  side: 'Лево / Право',
};

export const TopoExerciseSelect: React.FC = () => {
  const { exercises, addExerciseToActive, createCustomExercise, setScreen } = usePrototypeStore();
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<string>('Все');
  const [dialogOpen, setDialogOpen] = useState(false);

  // Custom exercise form state
  const [customName, setCustomName] = useState('');
  const [customEquipment, setCustomEquipment] = useState('Собственный вес');
  const [customDesc, setCustomDesc] = useState('');
  const [customMetrics, setCustomMetrics] = useState<MeasurementMetric[]>(['repetitions', 'weight_kg']);

  const muscleOptions = useMemo(() => {
    const set = new Set<string>(['Все']);
    exercises.forEach((e) => e.muscleGroups.forEach((m) => set.add(m)));
    return Array.from(set).slice(0, 8);
  }, [exercises]);

  const filtered = useMemo(() => {
    return exercises.filter((e) => {
      const matchesQuery =
        !query.trim() ||
        e.name.toLowerCase().includes(query.toLowerCase()) ||
        e.equipment.toLowerCase().includes(query.toLowerCase());
      const matchesMuscle = muscleFilter === 'Все' || e.muscleGroups.includes(muscleFilter);
      return matchesQuery && matchesMuscle;
    });
  }, [exercises, query, muscleFilter]);

  const toggleMetric = (m: MeasurementMetric) => {
    setCustomMetrics((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || customMetrics.length === 0) return;
    const created = createCustomExercise({
      name: customName.trim(),
      muscleGroups: ['Пользовательское'],
      equipment: customEquipment.trim() || 'Без инвентаря',
      description: customDesc.trim() || 'Упражнение добавлено вручную.',
      metrics: customMetrics,
      unilateralMode: customMetrics.includes('side') ? 'grouped' : 'none',
    });
    setDialogOpen(false);
    setCustomName('');
    setCustomDesc('');
    addExerciseToActive(created);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => setScreen('active-workout')} className="rounded-[5px]">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-topo-display text-2xl font-bold">Каталог упражнений</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Набор полей ввода подстраивается под выбранное упражнение
            </p>
          </div>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="forest" className="rounded-[5px]">
              <Plus className="h-4 w-4" />
              <span>Своё упражнение</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новое упражнение</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateCustom} className="space-y-4 mt-3">
              <div>
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Название</label>
                <Input
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Например: Вис на полусферах"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Оборудование</label>
                <Input
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value)}
                  placeholder="Фингерборд / гиря / коврик"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--muted-foreground)] block mb-2">
                  Измеряемые параметры
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(METRIC_LABELS) as MeasurementMetric[]).map((m) => {
                    const active = customMetrics.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleMetric(m)}
                        className={cn(
                          'px-3 py-1.5 rounded-[5px] border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer min-h-[36px]',
                          active
                            ? 'bg-[#F2643B] text-white border-[#F2643B]'
                            : 'border-[var(--border)] bg-[var(--secondary)]/50'
                        )}
                      >
                        {active && <Check className="h-3 w-3" />}
                        <span>{METRIC_LABELS[m]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Краткое описание</label>
                <Textarea
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Ключевые технические акценты..."
                  className="mt-1"
                />
              </div>
              <Button type="submit" className="w-full rounded-[5px]">
                Создать и добавить в тренировку
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по названию или инвентарю..."
            className="pl-10 rounded-[5px]"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {muscleOptions.map((m) => (
            <button
              key={m}
              onClick={() => setMuscleFilter(m)}
              className={cn(
                'px-3 py-2 rounded-[5px] text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer min-h-[38px]',
                muscleFilter === m
                  ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Exercise Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((ex) => (
          <Card key={ex.id} className="rounded-[6px] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm">{ex.name}</h3>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{ex.equipment}</div>
                </div>
                {ex.isCustom && <Badge variant="orange">Своё</Badge>}
              </div>
              <p className="text-xs text-[var(--muted-foreground)] mt-2 leading-relaxed">{ex.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {ex.metrics.map((m) => (
                  <Badge key={m} variant="outline" className="rounded-[3px] text-[10px]">
                    {METRIC_LABELS[m]}
                  </Badge>
                ))}
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={() => addExerciseToActive(ex)}
              className="w-full rounded-[5px] justify-between"
            >
              <span>Добавить в тренировку</span>
              <Plus className="h-4 w-4 text-[#F2643B]" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
};
