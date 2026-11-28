import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Check, Edit3, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { METRIC_LABELS } from '@/entities/labels';
import { useExerciseCatalog } from '@/features/workouts/useWorkouts';
import { cn } from '@/lib/utils';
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-topo-display text-2xl font-extrabold">Каталог упражнений</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            {filtered.length} активных упражнений · настройка метрик и история результатов
          </p>
        </div>
        <Button onClick={openCreateModal} className="rounded-full">
          <Plus className="h-4 w-4" />
          <span>Своё упражнение</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по названию или оборудованию..."
            className="pl-11 rounded-full"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={cn(
                'h-10 px-3.5 rounded-full text-xs font-semibold border cursor-pointer',
                group === g
                  ? 'bg-[#647D6D] text-white border-[#647D6D]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-2.5">
          {filtered.map((ex) => {
            const active = selectedExercise?.id === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedId(ex.id)}
                className={cn(
                  'w-full text-left rounded-[18px] border p-4 transition-all cursor-pointer',
                  active
                    ? 'border-[#647D6D] bg-[var(--card)] shadow-xs'
                    : 'border-[var(--border)] bg-[var(--card)]/80 hover:border-[#647D6D]/50'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs">{ex.name}</span>
                  {ex.ownerUserId && (
                    <Badge variant="forest" className="rounded-full text-[10px]">
                      Своё
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-[var(--muted-foreground)] mt-1">
                  {(ex.muscleGroups ?? []).join(' · ')}
                  {ex.equipment?.length ? ` · ${ex.equipment.join(', ')}` : ''}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-6 lg:sticky lg:top-20">
          {selectedExercise && (
            <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-topo-display text-xl font-extrabold">{selectedExercise.name}</h2>
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {(selectedExercise.equipment ?? []).join(', ') || 'Без инвентаря'}
                  </p>
                </div>
                {selectedExercise.ownerUserId && (
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => openEditModal(selectedExercise)}
                      aria-label="Редактировать упражнение"
                      className="rounded-full"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleArchive(selectedExercise)}
                      aria-label="Архивировать упражнение"
                      className="rounded-full"
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              {selectedExercise.description && (
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  {selectedExercise.description}
                </p>
              )}

              {selectedExercise.instructions && (
                <div className="rounded-2xl bg-[var(--secondary)]/50 p-3.5 text-xs leading-relaxed">
                  {selectedExercise.instructions}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {selectedExercise.measurementConfig.allowed.map((m) => (
                  <Badge key={m} variant="outline" className="rounded-full text-[11px]">
                    {METRIC_LABELS[m]}
                  </Badge>
                ))}
              </div>

              <div className="pt-2 border-t border-[var(--border)] space-y-2">
                <h3 className="font-bold text-xs">История результатов</h3>
                {historyQuery.isLoading ? (
                  <p className="text-xs text-[var(--muted-foreground)]">Загрузка...</p>
                ) : !historyQuery.data?.items?.length ? (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    По этому упражнению ещё нет сохранённых подходов.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {historyQuery.data.items.map((item) => (
                      <div
                        key={item.workoutId}
                        className="p-3 rounded-2xl bg-[var(--secondary)]/45 text-xs flex flex-wrap justify-between gap-2"
                      >
                        <span className="font-mono-tech font-semibold">
                          {displayDay(item.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="font-mono-tech text-[var(--muted-foreground)]">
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
            </div>
          )}
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="rounded-[22px] max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-topo-display text-xl font-extrabold">
              {editingExercise ? 'Редактировать упражнение' : 'Новое упражнение'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveExercise} className="space-y-3.5 mt-3">
            {formError && (
              <div className="rounded-xl border border-[#F2643B]/40 bg-[#F2643B]/10 p-3 text-xs text-[#C8441F] dark:text-[#FF8561]">
                {formError}
              </div>
            )}
            <div>
              <label className="text-xs font-semibold block mb-1">Название</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required className="rounded-full" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Инвентарь (через запятую)</label>
              <Input value={equipment} onChange={(e) => setEquipment(e.target.value)} className="rounded-full" />
            </div>
            <div>
              <span className="text-xs font-semibold block mb-1.5">Метрики</span>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_METRICS.map((m) => {
                  const active = metrics.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setMetrics((prev) =>
                          prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className={cn(
                        'h-9 px-3 rounded-full border text-xs cursor-pointer inline-flex items-center gap-1',
                        active
                          ? 'bg-[#647D6D] text-white border-[#647D6D]'
                          : 'border-[var(--border)]'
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
              <label className="text-xs font-semibold block mb-1">Описание</label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-2xl" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Техника выполнения</label>
              <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} className="rounded-2xl" />
            </div>
            <Button type="submit" disabled={saving} className="w-full rounded-full">
              {saving ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
