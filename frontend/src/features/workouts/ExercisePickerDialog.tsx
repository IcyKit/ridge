import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { METRIC_LABELS } from '@/entities/labels';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';
import { useOnline } from '@/shared/lib/offline';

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
  onCloseAutoFocus: (event: Event) => void;
  exercises: Schema['Exercise'][];
  catalogPending: boolean;
  catalogError: boolean;
  catalogFetching: boolean;
  onRetryCatalog: () => void;
  onSelect: (exercise: Schema['Exercise']) => void;
}

export const ExercisePickerDialog: React.FC<ExercisePickerDialogProps> = ({
  open,
  onOpenChange,
  onCloseAutoFocus,
  exercises,
  catalogPending,
  catalogError,
  catalogFetching,
  onRetryCatalog,
  onSelect,
}) => {
  const queryClient = useQueryClient();
  const online = useOnline();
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
    for (const exercise of exercises) {
      if (!exercise.isArchived) exercise.muscleGroups?.forEach((group) => set.add(group));
    }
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
      <DialogContent onCloseAutoFocus={onCloseAutoFocus} showCloseButton={false} className="max-w-2xl max-h-[88dvh] flex flex-col">
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="icon" aria-label="Закрыть" className="absolute right-3 top-3">
            <X className="size-4" />
          </Button>
        </DialogClose>
        <DialogHeader className="pr-10">
          <DialogTitle>
            {creating ? 'Новое упражнение' : 'Выбор упражнения'}
          </DialogTitle>
        </DialogHeader>

        {creating ? (
          <form onSubmit={handleCreateCustom} className="space-y-4 mt-2 overflow-y-auto pr-1">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="custom-ex-name">Название упражнения</Label>
              <Input
                id="custom-ex-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Вис на полусферах"
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="custom-ex-equip">Инвентарь (опционально)</Label>
              <Input
                id="custom-ex-equip"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="Фингерборд / гиря / коврик"
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>Параметры измерения</Label>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_METRICS.map((m) => {
                  const active = metrics.includes(m);
                  return (
                    <Button
                      key={m}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      aria-pressed={active}
                      onClick={() => toggleMetric(m)}
                      className="min-h-10"
                    >
                      {active && <Check className="size-3.5 mr-1" />}
                      {METRIC_LABELS[m]}
                    </Button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="custom-ex-desc">Описание (опционально)</Label>
              <Textarea
                id="custom-ex-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ключевые технические акценты..."
                rows={2}
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreating(false)}
                className="flex-1 min-h-11"
              >
                Назад к каталогу
              </Button>
              <Button type="submit" disabled={saving || !online} className="flex-1 min-h-11">
                {saving ? 'Сохранение...' : 'Создать и добавить'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 mt-2 flex-1 flex flex-col min-h-0">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Поиск упражнений"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по названию или инвентарю..."
                  className="pl-9 h-11"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreating(true)}
                className="min-h-11 shrink-0"
                disabled={!online}
              >
                <Plus className="size-4 mr-1.5" />
                Своё упражнение
              </Button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <ToggleGroup
                type="single"
                value={group}
                onValueChange={(v) => v && setGroup(v)}
                variant="outline"
                size="sm"
                className="flex-nowrap"
              >
                {groups.map((g) => (
                  <ToggleGroupItem key={g} value={g} className="whitespace-nowrap min-h-9 px-3">
                    {g}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {catalogError && (
              <Alert role="status">
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  {online ? 'Не удалось загрузить каталог упражнений.' : 'Каталог недоступен без подключения к сети.'}
                  <Button type="button" variant="outline" size="sm" disabled={!online || catalogFetching} onClick={onRetryCatalog}>
                    Повторить загрузку
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {catalogPending && <p role="status" className="text-sm text-muted-foreground">Загрузка каталога…</p>}
            {(!catalogPending && (!catalogError || filtered.length > 0)) && (
              <ScrollArea className="min-h-0 flex-1 pr-2 [&_[data-slot=scroll-area-viewport]]:max-h-[min(340px,45dvh)]">
                <div className="space-y-2">
                  {filtered.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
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
                        className="w-full p-3 rounded-lg border bg-card hover:bg-accent text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm">{ex.name}</span>
                            {ex.ownerUserId && <Badge variant="secondary">Своё</Badge>}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5 truncate">
                            {(ex.muscleGroups ?? []).slice(0, 3).join(' · ')}
                            {ex.equipment?.length ? ` · ${ex.equipment.join(', ')}` : ''}
                          </div>
                        </div>
                        <Plus className="size-4 text-muted-foreground shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              </ScrollArea>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
