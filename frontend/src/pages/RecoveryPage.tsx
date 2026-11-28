import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Minus, Plus, Scale, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { FINGER_CONDITION_LABELS } from '@/entities/labels';
import { cn } from '@/lib/utils';
import { api, errorMessage, result, type Schema } from '@/shared/api/client';
import { displayDay, localDay } from '@/shared/lib/dates';

type FingerCond = NonNullable<Schema['Recovery']['fingerCondition']>;

export const RecoveryPage: React.FC = () => {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const timezone = session?.user.timezone ?? 'Europe/Moscow';
  const [date, setDate] = useState(() => localDay(timezone));

  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [metricNotes, setMetricNotes] = useState('');
  const [savingMetric, setSavingMetric] = useState(false);
  const [metricError, setMetricError] = useState<string | null>(null);
  const [recMessage, setRecMessage] = useState<string | null>(null);

  const dayRecoveryQuery = useQuery({
    queryKey: ['recovery', date],
    queryFn: async () => {
      const res = await api.GET('/api/v1/recovery/{date}', { params: { path: { date } } });
      if (res.response.status === 404) return null;
      return result(res);
    },
  });

  const recoveryListQuery = useQuery({
    queryKey: ['recovery', 'list'],
    queryFn: async () =>
      result(await api.GET('/api/v1/recovery', { params: { query: { limit: 14, sort: 'desc' } } })),
  });

  const bodyMetricsQuery = useQuery({
    queryKey: ['body-metrics'],
    queryFn: async () =>
      result(await api.GET('/api/v1/body-metrics', { params: { query: { limit: 30, sort: 'desc' } } })),
  });

  const handleAddBodyMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput.replace(',', '.'));
    const waist = waistInput.trim() ? parseFloat(waistInput.replace(',', '.')) : null;
    if (!Number.isFinite(w) || w <= 20 || w >= 300) {
      setMetricError('Укажите корректный вес в кг.');
      return;
    }
    setSavingMetric(true);
    setMetricError(null);
    try {
      result(
        await api.POST('/api/v1/body-metrics', {
          body: {
            measuredAt: new Date().toISOString(),
            weightKg: w,
            waistCm: waist != null && Number.isFinite(waist) ? waist : null,
            notes: metricNotes.trim() || null,
          },
        })
      );
      setWeightInput('');
      setWaistInput('');
      setMetricNotes('');
      await queryClient.invalidateQueries({ queryKey: ['body-metrics'] });
      await queryClient.invalidateQueries({ queryKey: ['analytics'] });
    } catch (err) {
      setMetricError(errorMessage(err));
    } finally {
      setSavingMetric(false);
    }
  };

  const handleDeleteMetric = async (id: string) => {
    if (!window.confirm('Удалить запись замера?')) return;
    await api.DELETE('/api/v1/body-metrics/{id}', { params: { path: { id } } });
    await queryClient.invalidateQueries({ queryKey: ['body-metrics'] });
    await queryClient.invalidateQueries({ queryKey: ['analytics'] });
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center justify-end sm:justify-between gap-3">
        <div className="hidden sm:block">
          <h1 className="font-topo-display text-2xl font-extrabold">Восстановление и замеры тела</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Субъективный дневной чек-ин без медицинских оценок
          </p>
        </div>
        <Input
          aria-label="Дата чек-ина"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full sm:w-auto rounded-full font-mono-tech text-xs h-10"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <RecoveryCheckInCard
          key={`${date}-${Boolean(dayRecoveryQuery.data)}`}
          date={date}
          initial={dayRecoveryQuery.data ?? null}
          recMessage={recMessage}
          onSaved={() => setRecMessage('Чек-ин сохранён.')}
        />

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#F2643B]" />
              <span>Замеры тела</span>
            </h2>
            <form onSubmit={handleAddBodyMetric} className="space-y-2.5">
              {metricError && <div className="text-xs text-[var(--destructive)]">{metricError}</div>}
              <div className="grid grid-cols-2 gap-2">
                <Input
                  inputMode="decimal"
                  placeholder="Вес (кг)"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="rounded-full font-mono-tech"
                />
                <Input
                  inputMode="decimal"
                  placeholder="Талия (см)"
                  value={waistInput}
                  onChange={(e) => setWaistInput(e.target.value)}
                  className="rounded-full font-mono-tech"
                />
              </div>
              <Input
                placeholder="Заметка (опционально)"
                value={metricNotes}
                onChange={(e) => setMetricNotes(e.target.value)}
                className="rounded-full text-xs"
              />
              <Button type="submit" variant="outline" disabled={savingMetric} className="w-full rounded-full">
                Добавить замер
              </Button>
            </form>

            <div className="divide-y divide-[var(--border)] text-xs">
              {(bodyMetricsQuery.data?.items ?? []).map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-tech font-bold">
                      {m.weightKg} кг {m.waistCm != null ? `· ${m.waistCm} см` : ''}
                    </div>
                    <div className="text-[var(--muted-foreground)]">
                      {new Date(m.measuredAt).toLocaleDateString('ru-RU')}
                      {m.notes ? ` · ${m.notes}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMetric(m.id)}
                    aria-label="Удалить замер"
                    className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-2.5">
            <h2 className="font-bold text-base">История чек-инов</h2>
            {(recoveryListQuery.data?.items ?? []).length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">Записей ещё нет.</p>
            ) : (
              <div className="divide-y divide-[var(--border)] text-xs">
                {(recoveryListQuery.data?.items ?? []).map((r) => (
                  <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-mono-tech">
                      {displayDay(r.date, { day: 'numeric', month: 'short' })}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech">
                        {r.sleepDurationMinutes != null
                          ? `${(r.sleepDurationMinutes / 60).toFixed(1)} ч`
                          : '—'}
                      </span>
                      {r.fingerCondition && (
                        <Badge
                          variant={r.fingerCondition === 'normal' ? 'forest' : 'orange'}
                          className="rounded-full text-[10px]"
                        >
                          {FINGER_CONDITION_LABELS[r.fingerCondition]}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const RecoveryCheckInCard: React.FC<{
  date: string;
  initial: Schema['Recovery'] | null;
  recMessage: string | null;
  onSaved: () => void;
}> = ({ date, initial, recMessage, onSaved }) => {
  const queryClient = useQueryClient();
  const [sleepMins, setSleepMins] = useState<number>(initial?.sleepDurationMinutes ?? 450);
  const [sleepQuality, setSleepQuality] = useState<number | null>(initial?.sleepQuality ?? null);
  const [fatigueLevel, setFatigueLevel] = useState<number | null>(initial?.fatigueLevel ?? null);
  const [muscleSoreness, setMuscleSoreness] = useState<number | null>(initial?.muscleSoreness ?? null);
  const [mood, setMood] = useState<number | null>(initial?.mood ?? null);
  const [fingerCondition, setFingerCondition] = useState<FingerCond>(
    initial?.fingerCondition ?? 'normal'
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [savingRec, setSavingRec] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  const saveCheckIn = async () => {
    setSavingRec(true);
    setRecError(null);
    try {
      await api.PUT('/api/v1/recovery/{date}', {
        params: { path: { date } },
        body: {
          sleepDurationMinutes: sleepMins,
          sleepQuality,
          fatigueLevel,
          muscleSoreness,
          fingerCondition,
          mood,
          notes: notes.trim() || null,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['recovery'] });
      await queryClient.invalidateQueries({ queryKey: ['analytics'] });
      onSaved();
    } catch (err) {
      setRecError(errorMessage(err));
    } finally {
      setSavingRec(false);
    }
  };

  return (
    <div className="lg:col-span-7 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--secondary)]/50">
        <div>
          <div className="font-bold text-xs">Длительность сна</div>
          <div className="text-xs text-[var(--muted-foreground)]">Шаг ±15 мин</div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => setSleepMins((m) => Math.max(60, m - 15))}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="font-mono-tech font-bold w-20 text-center">
            {Math.floor(sleepMins / 60)}ч {String(sleepMins % 60).padStart(2, '0')}м
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => setSleepMins((m) => Math.min(840, m + 15))}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {[
        { label: 'Качество сна', low: 'Плохо', high: 'Отлично', val: sleepQuality, set: setSleepQuality },
        { label: 'Общая усталость', low: 'Свежий', high: 'Истощён', val: fatigueLevel, set: setFatigueLevel },
        { label: 'Крепатура мышц', low: 'Нет', high: 'Сильная', val: muscleSoreness, set: setMuscleSoreness },
        { label: 'Настроение', low: 'Низкое', high: 'Бодрое', val: mood, set: setMood },
      ].map((scale) => (
        <div key={scale.label} className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span>{scale.label}</span>
            <span className="text-[var(--muted-foreground)] font-normal">
              {scale.low} — {scale.high}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => scale.set(scale.val === n ? null : n)}
                className={cn(
                  'h-11 rounded-full border font-mono-tech text-xs font-bold cursor-pointer',
                  scale.val === n ? 'bg-[#647D6D] text-white border-[#647D6D]' : 'border-[var(--border)]'
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div>
        <span className="text-xs font-semibold block mb-1.5">Состояние пальцев</span>
        <div className="grid grid-cols-3 gap-2">
          {(['normal', 'fatigued', 'pain'] as FingerCond[]).map((fc) => (
            <button
              key={fc}
              type="button"
              onClick={() => setFingerCondition(fc)}
              className={cn(
                'h-11 px-2 rounded-full border text-xs font-semibold cursor-pointer',
                fingerCondition === fc
                  ? fc === 'pain'
                    ? 'bg-[#F2643B] text-white border-[#F2643B]'
                    : 'bg-[#647D6D] text-white border-[#647D6D]'
                  : 'border-[var(--border)]'
              )}
            >
              {FINGER_CONDITION_LABELS[fc]}
            </button>
          ))}
        </div>
      </div>

      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Заметка о самочувствии..."
        className="rounded-2xl min-h-[60px]"
      />

      {recMessage && <div className="text-xs text-[#647D6D] font-semibold">{recMessage}</div>}
      {recError && <div className="text-xs text-[var(--destructive)]">{recError}</div>}

      <Button
        type="button"
        variant="forest"
        disabled={savingRec}
        onClick={saveCheckIn}
        className="w-full h-12 rounded-full"
      >
        <Check className="h-4 w-4" />
        <span>{savingRec ? 'Сохранение...' : 'Сохранить чек-ин'}</span>
      </Button>
    </div>
  );
};
