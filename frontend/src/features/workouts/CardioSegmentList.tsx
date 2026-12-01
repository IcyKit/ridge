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

function numOrNull(raw: string): number | null {
  if (!raw.trim()) return null;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function SpeedField({ value, onChange }: {
  value: Schema['CardioSegment']['averageSpeedKmh'];
  onChange: (value: number | null) => void;
}) {
  const id = React.useId();
  const [text, setText] = React.useState<string | null>(null);

  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">Скорость (км/ч)</Label>
      <Input
        id={id}
        inputMode="decimal"
        value={text ?? value ?? ''}
        onChange={(event) => {
          const raw = event.target.value;
          const speed = numOrNull(raw);
          if (speed === null && !['', '.', ','].includes(raw)) return;
          setText(raw);
          if (speed !== (value ?? null)) onChange(speed);
        }}
        onBlur={() => setText(null)}
        placeholder="Напр. 5.5"
        className="h-10 tabular-nums"
      />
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
        inclineUnit: 'percent',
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
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2 max-md:flex-col max-md:items-stretch">
        <div className="flex items-center gap-2">
          <Footprints className="size-4 text-muted-foreground" />
          <div>
            <CardTitle className="text-base">Кардио и outdoor-сегменты</CardTitle>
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
          className="min-h-10 max-md:min-h-11 max-md:text-sm"
        >
          <Plus className="size-4 mr-1.5" />
          Добавить сегмент
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {segments.length === 0 ? (
          <div className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            Кардио-сегменты не добавлены.
          </div>
        ) : (
          segments.map((seg, idx) => {
            const durationMins =
              seg.durationSeconds != null ? Math.round((seg.durationSeconds / 60) * 10) / 10 : '';
            const distanceKm =
              seg.distanceMeters != null ? Math.round((seg.distanceMeters / 1000) * 100) / 100 : '';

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
                          activityType: v as Schema['CardioSegment']['activityType'],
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
                  <div className="space-y-1">
                    <Label className="text-xs">Длительность (мин)</Label>
                    <Input
                      inputMode="decimal"
                      value={durationMins}
                      onChange={(e) => {
                        const mins = numOrNull(e.target.value);
                        updateSegment(seg.id, {
                          durationSeconds: mins != null ? Math.round(mins * 60) : null,
                        });
                      }}
                      placeholder="Напр. 8"
                      className="h-10 tabular-nums"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Дистанция (км)</Label>
                    <Input
                      inputMode="decimal"
                      value={distanceKm}
                      onChange={(e) => {
                        const km = numOrNull(e.target.value);
                        updateSegment(seg.id, {
                          distanceMeters: km != null ? Math.round(km * 1000) : null,
                        });
                      }}
                      placeholder="Напр. 5.2"
                      className="h-10 tabular-nums"
                    />
                  </div>

                  <SpeedField
                    value={seg.averageSpeedKmh}
                    onChange={(speed) => updateSegment(seg.id, { averageSpeedKmh: speed })}
                  />

                  <div className="space-y-1">
                    <Label className="text-xs">Наклон</Label>
                    <div className="flex gap-1.5">
                      <Input
                        inputMode="decimal"
                        value={seg.inclineValue ?? ''}
                        onChange={(e) =>
                          updateSegment(seg.id, { inclineValue: numOrNull(e.target.value) })
                        }
                        placeholder="5"
                        className="h-10 tabular-nums"
                      />
                      <Select
                        value={seg.inclineUnit ?? 'unknown'}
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
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Набор высоты (м)</Label>
                    <Input
                      inputMode="numeric"
                      value={seg.elevationGainMeters ?? ''}
                      onChange={(e) =>
                        updateSegment(seg.id, { elevationGainMeters: numOrNull(e.target.value) })
                      }
                      placeholder="Напр. 640"
                      className="h-10 tabular-nums"
                    />
                  </div>

                  {seg.activityType === 'hiking' ? (
                    <div className="space-y-1">
                      <Label className="text-xs">Вес рюкзака (кг)</Label>
                      <Input
                        inputMode="decimal"
                        value={seg.backpackWeightKg ?? ''}
                        onChange={(e) =>
                          updateSegment(seg.id, { backpackWeightKg: numOrNull(e.target.value) })
                        }
                        placeholder="Напр. 6.5"
                        className="h-10 tabular-nums"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Label className="text-xs">Средний пульс (уд/м)</Label>
                      <Input
                        inputMode="numeric"
                        value={seg.averageHeartRate ?? ''}
                        onChange={(e) =>
                          updateSegment(seg.id, { averageHeartRate: numOrNull(e.target.value) })
                        }
                        placeholder="Опционально"
                        className="h-10 tabular-nums"
                      />
                    </div>
                  )}
                </div>

                {seg.activityType === 'treadmill_walk' && (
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
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={Boolean(seg.autoElevation)}
                        onCheckedChange={(checked) =>
                          updateSegment(seg.id, { autoElevation: Boolean(checked) })
                        }
                      />
                      <span>Оценить подъём по наклону</span>
                    </label>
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
