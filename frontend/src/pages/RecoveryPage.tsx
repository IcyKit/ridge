import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Minus, Plus, Scale, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FINGER_CONDITION_LABELS } from '@/entities/labels';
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
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Восстановление и замеры тела</h1>
          <p className="text-sm text-muted-foreground">
            Субъективный дневной чек-ин без медицинских оценок
          </p>
        </div>
        <Input
          aria-label="Дата чек-ина"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full sm:w-auto h-10 tabular-nums"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <RecoveryCheckInCard
          key={`${date}-${Boolean(dayRecoveryQuery.data)}`}
          date={date}
          initial={dayRecoveryQuery.data ?? null}
          recMessage={recMessage}
          onSaved={() => setRecMessage('Чек-ин сохранён.')}
        />

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Scale className="size-4" />
                Замеры тела
              </CardTitle>
              <CardDescription>Фиксация веса и окружности талии</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddBodyMetric} className="space-y-3">
                {metricError && (
                  <Alert variant="destructive">
                    <AlertDescription>{metricError}</AlertDescription>
                  </Alert>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="Вес (кг)"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="h-11 tabular-nums"
                  />
                  <Input
                    inputMode="decimal"
                    placeholder="Талия (см)"
                    value={waistInput}
                    onChange={(e) => setWaistInput(e.target.value)}
                    className="h-11 tabular-nums"
                  />
                </div>
                <Input
                  placeholder="Заметка (опционально)"
                  value={metricNotes}
                  onChange={(e) => setMetricNotes(e.target.value)}
                  className="h-10"
                />
                <Button type="submit" variant="outline" disabled={savingMetric} className="w-full min-h-11">
                  Добавить замер
                </Button>
              </form>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Дата</TableHead>
                    <TableHead>Вес / Талия</TableHead>
                    <TableHead className="text-right">Удалить</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(bodyMetricsQuery.data?.items ?? []).map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="text-xs tabular-nums">
                        {new Date(m.measuredAt).toLocaleDateString('ru-RU')}
                      </TableCell>
                      <TableCell className="font-medium text-xs tabular-nums">
                        {m.weightKg} кг {m.waistCm != null ? `· ${m.waistCm} см` : ''}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteMetric(m.id)}
                          aria-label="Удалить замер"
                          className="h-9 w-9 text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">История чек-инов</CardTitle>
            </CardHeader>
            <CardContent>
              {(recoveryListQuery.data?.items ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">Записей ещё нет.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Дата</TableHead>
                      <TableHead>Сон</TableHead>
                      <TableHead className="text-right">Пальцы</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(recoveryListQuery.data?.items ?? []).map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="tabular-nums text-xs">
                          {displayDay(r.date, { day: 'numeric', month: 'short' })}
                        </TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {r.sleepDurationMinutes != null
                            ? `${(r.sleepDurationMinutes / 60).toFixed(1)} ч`
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          {r.fingerCondition && (
                            <Badge variant="outline">
                              {FINGER_CONDITION_LABELS[r.fingerCondition]}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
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
    <Card className="lg:col-span-7">
      <CardHeader>
        <CardTitle className="text-base">Ежедневный чек-ин восстановления</CardTitle>
        <CardDescription>Все поля, кроме даты, необязательны</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <div className="font-medium text-sm">Длительность сна</div>
            <div className="text-xs text-muted-foreground">Шаг ±15 мин</div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10"
              onClick={() => setSleepMins((m) => Math.max(60, m - 15))}
              aria-label="Уменьшить сон"
            >
              <Minus className="size-4" />
            </Button>
            <span className="font-medium w-20 text-center tabular-nums">
              {Math.floor(sleepMins / 60)}ч {String(sleepMins % 60).padStart(2, '0')}м
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10"
              onClick={() => setSleepMins((m) => Math.min(840, m + 15))}
              aria-label="Увеличить сон"
            >
              <Plus className="size-4" />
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
            <div className="flex justify-between text-xs">
              <Label>{scale.label}</Label>
              <span className="text-muted-foreground">
                {scale.low} → {scale.high}
              </span>
            </div>
            <ToggleGroup
              type="single"
              value={scale.val != null ? String(scale.val) : ''}
              onValueChange={(v) => scale.set(v ? Number(v) : null)}
              variant="outline"
              className="grid grid-cols-5 gap-1.5 w-full"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <ToggleGroupItem key={n} value={String(n)} className="min-h-11 tabular-nums">
                  {n}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        ))}

        <div className="space-y-2">
          <Label>Состояние пальцев</Label>
          <RadioGroup
            value={fingerCondition}
            onValueChange={(v) => setFingerCondition(v as FingerCond)}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
          >
            {(['normal', 'fatigued', 'pain'] as FingerCond[]).map((fc) => (
              <label
                key={fc}
                className="flex items-center space-x-2 rounded-md border p-3 min-h-11 cursor-pointer"
              >
                <RadioGroupItem value={fc} id={`fc-${fc}`} />
                <span className="text-sm">{FINGER_CONDITION_LABELS[fc]}</span>
              </label>
            ))}
          </RadioGroup>
        </div>

        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Заметка о самочувствии..."
          rows={2}
        />

        {recMessage && (
          <Alert>
            <AlertDescription>{recMessage}</AlertDescription>
          </Alert>
        )}
        {recError && (
          <Alert variant="destructive">
            <AlertDescription>{recError}</AlertDescription>
          </Alert>
        )}

        <Button
          type="button"
          disabled={savingRec}
          onClick={saveCheckIn}
          className="w-full min-h-11"
        >
          <Check className="size-4 mr-1.5" />
          <span>{savingRec ? 'Сохранение...' : 'Сохранить чек-ин'}</span>
        </Button>
      </CardContent>
    </Card>
  );
};
