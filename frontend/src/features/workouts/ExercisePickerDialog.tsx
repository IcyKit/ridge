import React, { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { METRIC_LABELS } from '@/entities/labels';
import { cn } from '@/lib/utils';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';

type MetricKey = Schema['MeasurementConfig']['allowed'][number];

const SELECTABLE_METRICS: MetricKey[] = [
  'repetitions',
  'weightKg',
  'durationSeconds',
  'platformHeightCm',
  'distanceMeters',
  'side',
];

interface ExercisePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercises: Schema['Exercise'][];
  onSelect: (exercise: Schema['Exercise']) => void;
}

export const ExercisePickerDialog: React.FC<ExercisePickerDialogProps> = ({
  open,
  onOpenChange,
  exercises,
  onSelect,
}) => {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('Все');
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('');
  const [description, setDescription] = useState('');
  const [metrics, setMetrics] = useState<MetricKey[]>(['repetitions', 'weightKg']);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const set = new Set<string>(['Все']);
    exercises.forEach((e) => e.muscleGroups?.forEach((m) => set.add(m)));
    return Array.from(set).slice(0, 10);
  }, [exercises]);

  const filtered = useMemo(
    () =>
      exercises.filter((e) => {
        if (e.isArchived) return false;
        const q = query.trim().toLowerCase();
        const matchQ =
          !q ||
          e.name.toLowerCase().includes(q) ||
          (e.equipment ?? []).some((eq) => eq.toLowerCase().includes(q)) ||
          (e.muscleGroups ?? []).some((m) => m.toLowerCase().includes(q));
        const matchG = group === 'Все' || (e.muscleGroups ?? []).includes(group);
        return matchQ && matchG;
      }),
    [exercises, query, group]
  );

  const toggleMetric = (m: MetricKey) => {
    setMetrics((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || metrics.length === 0) {
      setFormError('Укажите название и выберите хотя бы один параметр.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const slugBase = name
        .trim()
        .toLowerCase()
        .replace(/[^a-zа-яё0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '');
      const slug = `${slugBase || 'exercise'}-${Date.now().toString(36)}`;
      const created = result(
        await api.POST('/api/v1/exercises', {
          body: {
            name: name.trim(),
            slug,
            description: description.trim() || null,
            muscleGroups: group !== 'Все' ? [group] : [],
            equipment: equipment.trim() ? [equipment.trim()] : [],
            measurementConfig: {
              allowed: metrics,
              required: metrics.filter((m) => m !== 'side').slice(0, 1),
              sideMode: metrics.includes('side') ? 'unilateral' : 'none',
              externalLoadVolume: metrics.includes('weightKg') && metrics.includes('repetitions'),
            },
          },
        })
      );
      await queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onSelect(created);
      setCreating(false);
      setName('');
      setEquipment('');
      setDescription('');
      onOpenChange(false);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-[22px] max-h-[88vh] flex flex-col p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-topo-display text-xl font-extrabold">
            {creating ? 'Новое упражнение' : 'Выбор упражнения'}
          </DialogTitle>
        </DialogHeader>

        {creating ? (
          <form onSubmit={handleCreateCustom} className="space-y-4 mt-3 overflow-y-auto pr-1">
            {formError && (
              <div className="rounded-xl border border-[#F2643B]/40 bg-[#F2643B]/10 p-3 text-xs text-[#C8441F] dark:text-[#FF8561]">
                {formError}
              </div>
            )}
            <div>
              <label htmlFor="custom-ex-name" className="text-xs font-semibold block mb-1">
                Название упражнения
              </label>
              <Input
                id="custom-ex-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Вис на полусферах"
                className="rounded-full"
              />
            </div>
            <div>
              <label htmlFor="custom-ex-equip" className="text-xs font-semibold block mb-1">
                Инвентарь (опционально)
              </label>
              <Input
                id="custom-ex-equip"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="Фингерборд / гиря / коврик"
                className="rounded-full"
              />
            </div>
            <div>
              <span className="text-xs font-semibold block mb-2">Параметры измерения</span>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_METRICS.map((m) => {
                  const active = metrics.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMetric(m)}
                      className={cn(
                        'h-10 px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer',
                        active
                          ? 'bg-[#647D6D] text-white border-[#647D6D]'
                          : 'border-[var(--border)] bg-[var(--background)]'
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      <span>{METRIC_LABELS[m]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label htmlFor="custom-ex-desc" className="text-xs font-semibold block mb-1">
                Описание (опционально)
              </label>
              <Textarea
                id="custom-ex-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ключевые технические акценты..."
                className="rounded-2xl"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreating(false)}
                className="rounded-full flex-1"
              >
                Назад к каталогу
              </Button>
              <Button type="submit" disabled={saving} className="rounded-full flex-1">
                {saving ? 'Сохранение...' : 'Создать и добавить'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 mt-2 flex-1 flex flex-col min-h-0">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по названию или инвентарю..."
                  className="pl-11 rounded-full"
                />
              </div>
              <Button
                type="button"
                variant="forest"
                onClick={() => setCreating(true)}
                className="rounded-full shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Своё упражнение</span>
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroup(g)}
                  className={cn(
                    'h-9 px-3 rounded-full text-xs font-medium border cursor-pointer',
                    group === g
                      ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                      : 'border-[var(--border)] bg-[var(--background)]'
                  )}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[240px]">
              {filtered.length === 0 ? (
                <div className="text-center py-8 text-xs text-[var(--muted-foreground)]">
                  Ничего не найдено. Попробуйте другой запрос или создайте своё упражнение.
                </div>
              ) : (
                filtered.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      onSelect(ex);
                      onOpenChange(false);
                    }}
                    className="w-full p-3.5 rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 hover:border-[#647D6D] text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs">{ex.name}</span>
                        {ex.ownerUserId && (
                          <Badge variant="forest" className="rounded-full text-[10px]">
                            Своё
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                        {(ex.muscleGroups ?? []).slice(0, 3).join(' · ')}
                        {ex.equipment?.length ? ` · ${ex.equipment.join(', ')}` : ''}
                      </div>
                    </div>
                    <span className="h-9 w-9 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center shrink-0">
                      <Plus className="h-4 w-4 text-[#F2643B]" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
