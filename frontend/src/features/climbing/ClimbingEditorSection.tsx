import React, { useState } from 'react';
import { Check, Mountain, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { ASCENT_STYLE_LABELS, CLIMBING_TYPE_LABELS } from '@/entities/labels';
import { cn } from '@/lib/utils';
import type { Schema } from '@/shared/api/client';

type ClimbingType = Schema['ClimbingAttempt']['climbingType'];
type AscentStyle = NonNullable<Schema['ClimbingAttempt']['style']>;

const GRADE_NUMBERS = ['5', '6', '7', '8', '9'] as const;
const GRADE_LETTERS = ['a', 'a+', 'b', 'b+', 'c', 'c+'] as const;

interface ClimbingEditorSectionProps {
  attempts: Schema['ClimbingAttempt'][];
  details: Schema['ClimbingDetails'] | null | undefined;
  onChangeAttempts: (attempts: Schema['ClimbingAttempt'][]) => void;
  onChangeDetails: (details: Schema['ClimbingDetails']) => void;
}

export const ClimbingEditorSection: React.FC<ClimbingEditorSectionProps> = ({
  attempts,
  details,
  onChangeAttempts,
  onChangeDetails,
}) => {
  const [climbingType, setClimbingType] = useState<ClimbingType>('bouldering');
  const [gradeNum, setGradeNum] = useState<(typeof GRADE_NUMBERS)[number]>('6');
  const [gradeLetter, setGradeLetter] = useState<(typeof GRADE_LETTERS)[number]>('b');
  const [routeName, setRouteName] = useState('');
  const [routeColor, setRouteColor] = useState('');
  const [style, setStyle] = useState<AscentStyle>('redpoint');
  const [attemptNote, setAttemptNote] = useState('');

  const grade = `${gradeNum}${gradeLetter}`;

  const addAttempt = (attemptResult: 'completed' | 'incomplete') => {
    const cleanRoute = routeName.trim() || null;
    const newAttempt: Schema['ClimbingAttempt'] = {
      id: crypto.randomUUID(),
      routeName: cleanRoute,
      routeColor: routeColor.trim() || null,
      gradingSystem: 'french',
      grade,
      climbingType,
      attemptNumber: attempts.length + 1,
      result: attemptResult,
      style: attemptResult === 'completed' ? style : null,
      durationSeconds: null,
      notes: attemptNote.trim() || null,
    };
    onChangeAttempts([...attempts, newAttempt]);
    setAttemptNote('');
  };

  const toggleResult = (id: string) => {
    onChangeAttempts(
      attempts.map((a) =>
        a.id === id
          ? {
              ...a,
              result: a.result === 'completed' ? 'incomplete' : 'completed',
              style: a.result === 'incomplete' ? a.style ?? 'redpoint' : null,
            }
          : a
      )
    );
  };

  const removeAttempt = (id: string) => {
    onChangeAttempts(
      attempts
        .filter((a) => a.id !== id)
        .map((a, idx) => ({ ...a, attemptNumber: idx + 1 }))
    );
  };

  const completedCount = attempts.filter((a) => a.result === 'completed').length;

  return (
    <div className="space-y-4">
      {/* Quick Attempt Logger */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-topo-display text-base font-bold flex items-center gap-2">
            <Mountain className="h-4 w-4 text-[#F2643B]" />
            <span>Добавить попытку</span>
          </h2>
          <span className="font-mono-tech text-xs text-[var(--muted-foreground)]">
            Пройдено {completedCount} / {attempts.length}
          </span>
        </div>

        {/* Discipline */}
        <div>
          <span className="text-[11px] text-[var(--muted-foreground)] block mb-1.5">Тип лазания</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(['bouldering', 'auto_belay', 'top_rope', 'lead'] as ClimbingType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setClimbingType(t)}
                className={cn(
                  'h-10 px-3 rounded-full border text-xs font-medium cursor-pointer',
                  climbingType === t
                    ? 'bg-[#647D6D] text-white border-[#647D6D]'
                    : 'border-[var(--border)] bg-[var(--background)]'
                )}
              >
                {CLIMBING_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        {/* Unified Single Scale: 5a to 9c+ */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[var(--muted-foreground)]">Категория (5a — 9c+)</span>
            <span className="font-mono-tech text-xs font-bold text-[#F2643B]">{grade}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {GRADE_NUMBERS.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setGradeNum(num)}
                className={cn(
                  'h-10 rounded-full border font-mono-tech text-xs font-bold cursor-pointer',
                  gradeNum === num
                    ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                    : 'border-[var(--border)] bg-[var(--background)]'
                )}
              >
                {num}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {GRADE_LETTERS.map((letVal) => (
              <button
                key={letVal}
                type="button"
                onClick={() => setGradeLetter(letVal)}
                className={cn(
                  'h-10 rounded-full border font-mono-tech text-xs font-bold cursor-pointer',
                  gradeLetter === letVal
                    ? 'bg-[#F2643B] text-white border-[#F2643B]'
                    : 'border-[var(--border)] bg-[var(--background)]'
                )}
              >
                {letVal}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Input
            value={routeName}
            onChange={(e) => setRouteName(e.target.value)}
            placeholder="Название или номер трассы"
            className="rounded-full sm:col-span-2"
          />
          <Input
            value={routeColor}
            onChange={(e) => setRouteColor(e.target.value)}
            placeholder="Цвет зацепов"
            className="rounded-full"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Input
            value={attemptNote}
            onChange={(e) => setAttemptNote(e.target.value)}
            placeholder="Техническая заметка по попытке..."
            className="rounded-full sm:col-span-2"
          />
          <Select
            aria-label="Стиль прохождения"
            value={style}
            onChange={(e) => setStyle(e.target.value as AscentStyle)}
            className="text-xs"
          >
            {(['flash', 'onsight', 'redpoint', 'other'] as AscentStyle[]).map((st) => (
              <option key={st} value={st}>
                {ASCENT_STYLE_LABELS[st]}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => addAttempt('incomplete')}
            className="rounded-full h-12"
          >
            <X className="h-4 w-4 text-[#F2643B]" />
            <span>Срыв / попытка</span>
          </Button>
          <Button
            type="button"
            variant="forest"
            onClick={() => addAttempt('completed')}
            className="rounded-full h-12"
          >
            <Check className="h-4 w-4" />
            <span>Трасса пройдена</span>
          </Button>
        </div>
      </div>

      {/* Attempts List */}
      {attempts.length > 0 && (
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
          <h3 className="font-bold text-xs">Попытки в сессии ({attempts.length})</h3>
          <div className="space-y-2">
            {attempts.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.grade && (
                      <Badge variant="outline" className="rounded-full font-mono-tech">
                        {a.grade}
                      </Badge>
                    )}
                    <span className="font-semibold text-xs truncate">
                      {a.routeName || 'Маршрут без названия'}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      #{a.attemptNumber} · {CLIMBING_TYPE_LABELS[a.climbingType]}
                    </span>
                  </div>
                  {(a.routeColor || a.notes) && (
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">
                      {[a.routeColor, a.notes].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleResult(a.id)}
                    className={cn(
                      'h-9 px-3 rounded-full border text-xs font-semibold cursor-pointer',
                      a.result === 'completed'
                        ? 'bg-[#647D6D] text-white border-[#647D6D]'
                        : 'border-[var(--border)] text-[var(--muted-foreground)]'
                    )}
                  >
                    {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAttempt(a.id)}
                    aria-label="Удалить попытку"
                    className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--destructive)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Session Climbing Context */}
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <h3 className="font-bold text-xs">Контекст сессии (опционально)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
              Усталость пальцев (1–5)
            </label>
            <Input
              type="number"
              min={1}
              max={5}
              value={details?.fingerFatigue ?? ''}
              onChange={(e) =>
                onChangeDetails({
                  ...details,
                  fingerFatigue: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="rounded-full font-mono-tech"
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
              Усталость предплечий (1–5)
            </label>
            <Input
              type="number"
              min={1}
              max={5}
              value={details?.forearmFatigue ?? ''}
              onChange={(e) =>
                onChangeDetails({
                  ...details,
                  forearmFatigue: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="rounded-full font-mono-tech"
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--muted-foreground)] block mb-1">
              Страх высоты (1–5)
            </label>
            <Input
              type="number"
              min={1}
              max={5}
              value={details?.fearOfHeight ?? ''}
              onChange={(e) =>
                onChangeDetails({
                  ...details,
                  fearOfHeight: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="rounded-full font-mono-tech"
            />
          </div>
        </div>
        <Textarea
          value={details?.coachFeedback ?? ''}
          onChange={(e) =>
            onChangeDetails({ ...details, coachFeedback: e.target.value || null })
          }
          placeholder="Обратная связь тренера или ключевые наблюдения..."
          className="rounded-2xl min-h-[60px]"
        />
      </div>
    </div>
  );
};
