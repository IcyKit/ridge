import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Check, Edit3, Plus, Search } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { METRIC_LABELS } from '@/entities/labels';
import { useExerciseCatalog } from '@/features/workouts/useWorkouts';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';
import { displayDay } from '@/shared/lib/dates';

type MetricKey = Schema['MeasurementConfig']['allowed'][number];
const SELECTABLE_METRICS: MetricKey[] = [
  'repetitions',
  'weightKg',
  'durationSeconds',
  'platformHeightCm',
  'distanceMeters',
  'side',
];

export const ExerciseCatalogPage: React.FC = () => {
  const queryClient = useQueryClient();
  const catalogQuery = useExerciseCatalog();
  const exercises = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);

  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('Все');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<Schema['Exercise'] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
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
          (e.equipment ?? []).some((eq) => eq.toLowerCase().includes(q));
        const matchG = group === 'Все' || (e.muscleGroups ?? []).includes(group);
        return matchQ && matchG;
      }),
    [exercises, query, group]
  );

  const selectedExercise = exercises.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  const historyQuery = useQuery({
    queryKey: ['analytics', 'exercise-detail', selectedExercise?.id],
    enabled: Boolean(selectedExercise?.id),
    queryFn: async () =>
      result(
        await api.GET('/api/v1/analytics/exercises/{id}', {
          params: { path: { id: selectedExercise!.id }, query: { limit: 10 } },
        })
      ),
  });

  const openCreateModal = () => {
    setEditingExercise(null);
    setName('');
    setEquipment('');
    setDescription('');
    setInstructions('');
    setMetrics(['repetitions', 'weightKg']);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (ex: Schema['Exercise']) => {
    setEditingExercise(ex);
    setName(ex.name);
    setEquipment((ex.equipment ?? []).join(', '));
    setDescription(ex.description ?? '');
    setInstructions(ex.instructions ?? '');
    setMetrics(ex.measurementConfig.allowed);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || metrics.length === 0) {
      setFormError('Укажите название и выберите хотя бы одну метрику.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const equipList = equipment
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const config: Schema['MeasurementConfig'] = {
        allowed: metrics,
        required: metrics.filter((m) => m !== 'side').slice(0, 1),
        sideMode: metrics.includes('side') ? 'unilateral' : 'none',
        externalLoadVolume: metrics.includes('weightKg') && metrics.includes('repetitions'),
      };

      if (editingExercise) {
        await api.PATCH('/api/v1/exercises/{id}', {
          params: { path: { id: editingExercise.id } },
          body: {
            name: name.trim(),
            equipment: equipList,
            description: description.trim() || null,
            instructions: instructions.trim() || null,
            measurementConfig: config,
          },
        });
      } else {
        const slugBase = name
          .trim()
          .toLowerCase()
          .replace(/[^a-zа-яё0-9]+/gi, '-')
          .replace(/^-+|-+$/g, '');
        const created = result(
          await api.POST('/api/v1/exercises', {
            body: {
              name: name.trim(),
              slug: `${slugBase || 'custom'}-${Date.now().toString(36)}`,
              equipment: equipList,
              description: description.trim() || null,
              instructions: instructions.trim() || null,
              measurementConfig: config,
            },
          })
        );
        setSelectedId(created.id);
      }
      await queryClient.invalidateQueries({ queryKey: ['exercises'] });
      setModalOpen(false);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (ex: Schema['Exercise']) => {
    if (!window.confirm(`Архивировать упражнение «${ex.name}»? Исторические тренировки сохранятся.`)) {
      return;
    }
    await api.DELETE('/api/v1/exercises/{id}', { params: { path: { id: ex.id } } });
    await queryClient.invalidateQueries({ queryKey: ['exercises'] });
    setSelectedId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Каталог упражнений</h1>
          <p className="text-sm text-muted-foreground">
            {filtered.length} активных упражнений · настройка метрик и история результатов
          </p>
        </div>
        <Button onClick={openCreateModal} className="min-h-11">
          <Plus className="size-4 mr-1.5" />
          Своё упражнение
        </Button>
      </div>

      <div className="space-y-3">
        <div className="relative max-w-xl">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по названию или оборудованию..."
            className="pl-9 h-11"
          />
        </div>

        <div className="overflow-x-auto pb-1">
          <ToggleGroup
            type="single"
            value={group}
            onValueChange={(v) => v && setGroup(v)}
            variant="outline"
            size="sm"
            className="flex-nowrap justify-start"
          >
            {groups.map((g) => (
              <ToggleGroupItem key={g} value={g} className="whitespace-nowrap min-h-9 px-3">
                {g}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <ScrollArea className="lg:col-span-6 h-[560px] pr-2">
          <div className="space-y-2">
            {filtered.map((ex) => {
              const active = selectedExercise?.id === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedId(ex.id)}
                  className={`w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer space-y-1 ${
                    active ? 'bg-accent border-foreground/20' : 'bg-card hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm">{ex.name}</span>
                    {ex.ownerUserId && <Badge variant="secondary">Своё</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {(ex.muscleGroups ?? []).join(' · ')}
                    {ex.equipment?.length ? ` · ${ex.equipment.join(', ')}` : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>

        <div className="lg:col-span-6 lg:sticky lg:top-20">
          {selectedExercise && (
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{selectedExercise.name}</CardTitle>
                    <CardDescription>
                      {(selectedExercise.equipment ?? []).join(', ') || 'Без инвентаря'}
                    </CardDescription>
                  </div>
                  {selectedExercise.ownerUserId && (
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => openEditModal(selectedExercise)}
                        aria-label="Редактировать упражнение"
                      >
                        <Edit3 className="size-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleArchive(selectedExercise)}
                        aria-label="Архивировать упражнение"
                      >
                        <Archive className="size-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {selectedExercise.description && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {selectedExercise.description}
                  </p>
                )}

                {selectedExercise.instructions && (
                  <div className="rounded-md bg-muted/50 p-3 text-xs leading-relaxed">
                    {selectedExercise.instructions}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {selectedExercise.measurementConfig.allowed.map((m) => (
                    <Badge key={m} variant="outline">
                      {METRIC_LABELS[m]}
                    </Badge>
                  ))}
                </div>

                <Separator />

                <div className="space-y-2">
                  <h3 className="font-medium text-sm">История результатов</h3>
                  {historyQuery.isLoading ? (
                    <p className="text-xs text-muted-foreground">Загрузка...</p>
                  ) : !historyQuery.data?.items?.length ? (
                    <p className="text-xs text-muted-foreground">
                      По этому упражнению ещё нет сохранённых подходов.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {historyQuery.data.items.map((item) => (
                        <div
                          key={item.workoutId}
                          className="p-2.5 rounded-md border text-xs flex flex-wrap justify-between gap-2"
                        >
                          <span className="font-medium tabular-nums">
                            {displayDay(item.date, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {item.sets
                              .map((s) =>
                                [
                                  s.platformHeightCm != null ? `${s.platformHeightCm}см` : null,
                                  s.weightKg != null ? `+${s.weightKg}кг` : null,
                                  s.repetitions != null ? `${s.repetitions}` : null,
                                  s.durationSeconds != null ? `${s.durationSeconds}с` : null,
                                ]
                                  .filter(Boolean)
                                  .join('×')
                              )
                              .join(', ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingExercise ? 'Редактировать упражнение' : 'Новое упражнение'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveExercise} className="space-y-3.5 mt-2">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label>Название</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Инвентарь (через запятую)</Label>
              <Input
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>Метрики</Label>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_METRICS.map((m) => {
                  const active = metrics.includes(m);
                  return (
                    <Button
                      key={m}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      onClick={() =>
                        setMetrics((prev) =>
                          prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className="min-h-9"
                    >
                      {active && <Check className="size-3.5 mr-1" />}
                      {METRIC_LABELS[m]}
                    </Button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Описание</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>Техника выполнения</Label>
              <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={2} />
            </div>
            <Button type="submit" disabled={saving} className="w-full min-h-11">
              {saving ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
