import React from 'react';
import { Plus, Timer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { CARDIO_TYPE_LABELS } from '@/entities/labels';
import type { Schema } from '@/shared/api/client';

interface CardioSegmentListProps {
  segments: Schema['CardioSegment'][];
  onChange: (segments: Schema['CardioSegment'][]) => void;
  defaultActivity?: Schema['CardioSegment']['activityType'];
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

  const numOrNull = (raw: string): number | null => {
    if (!raw.trim()) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-topo-display text-base font-bold flex items-center gap-2">
          <Timer className="h-4 w-4 text-[#647D6D]" />
          <span>Кардио и outdoor-сегменты</span>
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={addSegment} className="rounded-full">
          <Plus className="h-3.5 w-3.5 text-[#F2643B]" />
          <span>Добавить сегмент</span>
        </Button>
      </div>

      {segments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)]/70 p-4 text-xs text-[var(--muted-foreground)]">
          Кардио-сегменты не добавлены (опционально для разминки, бега, велосипеда или треккинга).
        </div>
      )}

      {segments.map((seg, idx) => {
        const durationMins = seg.durationSeconds != null ? Math.round((seg.durationSeconds / 60) * 10) / 10 : '';
        const distanceKm = seg.distanceMeters != null ? Math.round((seg.distanceMeters / 1000) * 100) / 100 : '';

        return (
          <div
            key={seg.id}
            className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1">
                <span className="h-8 w-8 rounded-full bg-[var(--secondary)] font-mono-tech text-xs font-bold flex items-center justify-center">
                  {idx + 1}
                </span>
                <Select
                  aria-label="Тип кардио-активности"
                  value={seg.activityType}
                  onChange={(e) =>
                    updateSegment(seg.id, {
                      activityType: e.target.value as Schema['CardioSegment']['activityType'],
                    })
                  }
                  wrapperClassName="flex-1 max-w-xs"
                  className="h-10 text-xs font-semibold"
                >
                  {(Object.keys(CARDIO_TYPE_LABELS) as Schema['CardioSegment']['activityType'][]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {CARDIO_TYPE_LABELS[k]}
                      </option>
                    )
                  )}
                </Select>
              </div>
              <button
                type="button"
                onClick={() => removeSegment(seg.id)}
                aria-label="Удалить кардио-сегмент"
                className="h-10 w-10 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--secondary)] cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                  Длительность (мин)
                </label>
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
                  className="rounded-full font-mono-tech"
                />
              </div>

              <div>
                <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                  Дистанция (км)
                </label>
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
                  className="rounded-full font-mono-tech"
                />
              </div>

              <div>
                <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                  Скорость (км/ч)
                </label>
                <Input
                  inputMode="decimal"
                  value={seg.averageSpeedKmh ?? ''}
                  onChange={(e) =>
                    updateSegment(seg.id, { averageSpeedKmh: numOrNull(e.target.value) })
                  }
                  placeholder="Напр. 5.5"
                  className="rounded-full font-mono-tech"
                />
              </div>

              <div>
                <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                  Наклон
                </label>
                <div className="flex gap-1">
                  <Input
                    inputMode="decimal"
                    value={seg.inclineValue ?? ''}
                    onChange={(e) =>
                      updateSegment(seg.id, { inclineValue: numOrNull(e.target.value) })
                    }
                    placeholder="5"
                    className="rounded-full font-mono-tech"
                  />
                  <Select
                    aria-label="Единица наклона"
                    value={seg.inclineUnit ?? 'unknown'}
                    onChange={(e) =>
                      updateSegment(seg.id, {
                        inclineUnit: e.target.value as Schema['CardioSegment']['inclineUnit'],
                      })
                    }
                    className="pl-3 pr-8 text-xs w-20"
                  >
                    <option value="percent">%</option>
                    <option value="degrees">°</option>
                    <option value="unknown">?</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                  Набор высоты (м)
                </label>
                <Input
                  inputMode="numeric"
                  value={seg.elevationGainMeters ?? ''}
                  onChange={(e) =>
                    updateSegment(seg.id, { elevationGainMeters: numOrNull(e.target.value) })
                  }
                  placeholder="Напр. 640"
                  className="rounded-full font-mono-tech"
                />
              </div>

              {seg.activityType === 'hiking' ? (
                <div>
                  <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                    Вес рюкзака (кг)
                  </label>
                  <Input
                    inputMode="decimal"
                    value={seg.backpackWeightKg ?? ''}
                    onChange={(e) =>
                      updateSegment(seg.id, { backpackWeightKg: numOrNull(e.target.value) })
                    }
                    placeholder="Напр. 6.5"
                    className="rounded-full font-mono-tech"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
                    Средний пульс (уд/м)
                  </label>
                  <Input
                    inputMode="numeric"
                    value={seg.averageHeartRate ?? ''}
                    onChange={(e) =>
                      updateSegment(seg.id, { averageHeartRate: numOrNull(e.target.value) })
                    }
                    placeholder="Опционально"
                    className="rounded-full font-mono-tech"
                  />
                </div>
              )}
            </div>

            {seg.activityType === 'treadmill_walk' && (
              <div className="flex flex-wrap gap-3 text-xs pt-1">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(seg.autoDistance)}
                    onChange={(e) => updateSegment(seg.id, { autoDistance: e.target.checked })}
                  />
                  <span>Оценить дистанцию по скорости</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(seg.autoElevation)}
                    onChange={(e) => updateSegment(seg.id, { autoElevation: e.target.checked })}
                  />
                  <span>Оценить подъём по наклону</span>
                </label>
              </div>
            )}

            <Textarea
              value={seg.notes ?? ''}
              onChange={(e) => updateSegment(seg.id, { notes: e.target.value || null })}
              placeholder="Заметка по сегменту (опционально)..."
              className="rounded-2xl min-h-[48px] text-xs"
            />
          </div>
        );
      })}
    </div>
  );
};
