import React from 'react';
import { Footprints, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CARDIO_TYPE_LABELS } from '@/entities/labels';
import type { Schema } from '@/shared/api/client';

interface CardioSegmentListProps {
  segments: Schema['CardioSegment'][];
  onChange: (segments: Schema['CardioSegment'][]) => void;
  defaultActivity?: Schema['CardioSegment']['activityType'];
}

type Segment = Schema['CardioSegment'];

// Preview the same rounded measurements that the server stores on save.
function segmentMeasurements(segment: Segment) {
  let distance = segment.distanceMeters ?? null;
  if (segment.autoDistance) {
    const { averageSpeedKmh, durationSeconds } = segment;
    const meters = averageSpeedKmh != null && durationSeconds != null && durationSeconds > 0
      ? Math.round(averageSpeedKmh * durationSeconds / 3.6 * 100) / 100 : null;
    distance = meters != null && meters <= 9_999_999_999.99 ? meters : null;
  }

  let elevation = segment.elevationGainMeters ?? null;
  if (segment.autoElevation) {
    elevation = null;
    const { inclineValue, inclineUnit } = segment;
    if (segment.activityType === 'treadmill_walk' && inclineValue != null && distance != null) {
      let angle: number | undefined;
      if (inclineUnit === 'percent') angle = Math.atan(inclineValue / 100);
      if (inclineUnit === 'degrees' && Math.abs(inclineValue) < 90) angle = inclineValue * Math.PI / 180;
      if (angle != null) {
        const gain = Math.round(distance * Math.max(0, Math.sin(angle)) * 100) / 100;
        if (gain <= 9_999_999.99) elevation = gain;
      }
    }
  }
  return { distance, elevation };
}

function MeasurementField({ id, label, value, onChange, placeholder, signed, integer, readOnly, children }: {
  id: string;
  label: string;
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  placeholder?: string;
  signed?: boolean;
  integer?: boolean;
  readOnly?: boolean;
  children?: React.ReactNode;
}) {
  const [text, setText] = React.useState<string | null>(null);
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <div className="flex gap-1.5">
        <Input
          id={id}
          inputMode={integer ? 'numeric' : 'decimal'}
          readOnly={readOnly}
          value={(!readOnly ? text : null) ?? value ?? ''}
          onChange={(event) => {
            const raw = event.target.value;
            const pattern = integer ? /^\d*$/ : signed ? /^-?\d*(?:[.,]\d*)?$/ : /^\d*(?:[.,]\d*)?$/;
            if (!pattern.test(raw)) return;
            setText(raw);
            const parsed = Number(raw.replace(',', '.'));
            const next = raw && Number.isFinite(parsed) ? parsed : null;
            if (next !== (value ?? null)) onChange(next);
          }}
          onBlur={() => setText(null)}
          placeholder={readOnly ? '—' : placeholder}
          className="h-10 min-w-0 tabular-nums"
        />
        {children}
      </div>
    </div>
  );
}

export const CardioSegmentList: React.FC<CardioSegmentListProps> = ({
  segments,
  onChange,
  defaultActivity = 'treadmill_walk',
}) => {
  const addSegment = () => {
    onChange([
      ...segments,
      {
        id: crypto.randomUUID(),
        position: segments.length + 1,
        activityType: defaultActivity,
        durationSeconds: null,
        distanceMeters: null,
        averageSpeedKmh: null,
        inclineValue: null,
        inclineUnit: null,
        elevationGainMeters: null,
        averageHeartRate: null,
        maxHeartRate: null,
        calories: null,
        backpackWeightKg: null,
        notes: null,
        autoDistance: false,
        autoElevation: false,
        autoCalories: false,
      },
    ]);
  };

  const updateSegment = (id: string, patch: Partial<Schema['CardioSegment']>) => {
    onChange(segments.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeSegment = (id: string) => {
    onChange(
      segments.filter((s) => s.id !== id).map((s, idx) => ({ ...s, position: idx + 1 }))
    );
  };

  return (
    <Card>
      <CardHeader className="max-sm:px-[16px] pb-3 flex flex-row items-center justify-between gap-2 max-md:flex-col max-md:items-stretch">
        <div className="flex items-center gap-2">
          <Footprints className="size-4 text-muted-foreground" />
          <div>
            <CardTitle className="text-base">Кардио и активности на улице</CardTitle>
            <CardDescription>
              Опционально для разминки на дорожке, бега, велосипеда или треккинга
            </CardDescription>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addSegment}
          className="min-h-[44px] whitespace-normal"
        >
          <Plus className="size-4 mr-1.5" />
          Добавить сегмент
        </Button>
      </CardHeader>

      <CardContent className="max-sm:px-[16px] space-y-3">
        {segments.length === 0 ? (
          <div className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            Кардио-сегменты не добавлены.
          </div>
        ) : (
          segments.map((seg, idx) => {
            const { distance, elevation } = segmentMeasurements(seg);

            return (
              <div key={seg.id} className="rounded-lg border p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Badge variant="outline" className="tabular-nums">
                      #{idx + 1}
                    </Badge>
                    <Select
                      value={seg.activityType}
                      onValueChange={(v) =>
                        updateSegment(seg.id, {
                          activityType: v as Segment['activityType'],
                          ...(v !== 'treadmill_walk' && { autoElevation: false, autoCalories: false }),
                        })
                      }
                    >
                      <SelectTrigger
                        className="h-10 max-w-xs max-md:min-w-0 max-md:flex-1 max-md:data-[size=default]:h-11 max-md:*:data-[slot=select-value]:truncate"
                        aria-label="Тип кардио-активности"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          Object.keys(CARDIO_TYPE_LABELS) as Schema['CardioSegment']['activityType'][]
                        ).map((k) => (
                          <SelectItem key={k} value={k}>
                            {CARDIO_TYPE_LABELS[k]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeSegment(seg.id)}
                    aria-label="Удалить кардио-сегмент"
                    className="h-10 w-10 text-destructive max-md:size-11"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <MeasurementField id={`${seg.id}-duration`} label="Длительность (мин)" placeholder="Напр. 8"
                    value={seg.durationSeconds == null ? null : Number((seg.durationSeconds / 60).toFixed(4))}
                    onChange={mins => updateSegment(seg.id, { durationSeconds: mins == null ? null : Math.round(mins * 60) })} />
                  <MeasurementField id={`${seg.id}-distance`} label="Дистанция (км)" placeholder="Напр. 5,2"
                    value={distance == null ? null : Number((distance / 1000).toFixed(5))} readOnly={seg.autoDistance}
                    onChange={km => updateSegment(seg.id, { distanceMeters: km == null ? null : Math.round(km * 100000) / 100 })} />
                  <MeasurementField id={`${seg.id}-speed`} label="Скорость (км/ч)" placeholder="Напр. 5,5"
                    value={seg.averageSpeedKmh} onChange={v => updateSegment(seg.id, { averageSpeedKmh: v })} />
                  <MeasurementField id={`${seg.id}-incline`} label="Наклон" placeholder="5" signed
                    value={seg.inclineValue} onChange={v => updateSegment(seg.id, { inclineValue: v, inclineUnit: seg.inclineUnit ?? 'percent' })}>
                    <Select
                      value={seg.inclineUnit ?? 'percent'}
                      onValueChange={(v) =>
                        updateSegment(seg.id, {
                          inclineUnit: v as Schema['CardioSegment']['inclineUnit'],
                        })
                      }
                    >
                      <SelectTrigger className="h-10 w-20" aria-label="Единица наклона">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">%</SelectItem>
                        <SelectItem value="degrees">°</SelectItem>
                        <SelectItem value="unknown">?</SelectItem>
                      </SelectContent>
                    </Select>
                  </MeasurementField>
                  <MeasurementField id={`${seg.id}-elevation`} label="Набор высоты (м)" placeholder="Напр. 640"
                    value={elevation} readOnly={seg.autoElevation}
                    onChange={v => updateSegment(seg.id, { elevationGainMeters: v })} />
                  {seg.activityType === 'hiking' ? (
                    <MeasurementField key="backpack" id={`${seg.id}-backpack`} label="Вес рюкзака (кг)" placeholder="Напр. 6,5"
                      value={seg.backpackWeightKg} onChange={v => updateSegment(seg.id, { backpackWeightKg: v })} />
                  ) : (
                    <MeasurementField key="heart-rate" id={`${seg.id}-heart-rate`} label="Средний пульс (уд/м)" placeholder="Опционально" integer
                      value={seg.averageHeartRate} onChange={v => updateSegment(seg.id, { averageHeartRate: v })} />
                  )}
                </div>

                <div className="flex flex-wrap gap-4 text-xs pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={Boolean(seg.autoDistance)}
                      onCheckedChange={(checked) =>
                        updateSegment(seg.id, { autoDistance: Boolean(checked) })
                      }
                    />
                    <span>Оценить дистанцию по скорости</span>
                  </label>
                  {seg.activityType === 'treadmill_walk' && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={Boolean(seg.autoElevation)}
                        onCheckedChange={(checked) =>
                          updateSegment(seg.id, { autoElevation: Boolean(checked) })
                        }
                      />
                      <span>Оценить подъём по наклону</span>
                    </label>
                  )}
                </div>
                {(seg.autoDistance || seg.autoElevation) && (
                  <div role="status" className="space-y-1 text-xs text-muted-foreground">
                    {seg.autoDistance && <p>{distance == null
                      ? 'Для оценки дистанции укажите длительность и скорость.'
                      : `Расчётная дистанция — ${distance.toLocaleString('ru-RU')} м`}</p>}
                    {seg.autoElevation && <p>{elevation == null
                      ? seg.inclineUnit === 'degrees' && seg.inclineValue != null && Math.abs(seg.inclineValue) >= 90
                        ? 'Угол наклона должен быть между −90° и 90°.'
                        : 'Укажите дистанцию и наклон в процентах или градусах.'
                      : `Расчётный подъём — ${elevation.toLocaleString('ru-RU')} м`}</p>}
                  </div>
                )}

                <Textarea
                  value={seg.notes ?? ''}
                  onChange={(e) => updateSegment(seg.id, { notes: e.target.value || null })}
                  placeholder="Заметка по сегменту (опционально)..."
                  rows={1}
                  className="min-h-10 resize-none text-xs"
                />
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};
