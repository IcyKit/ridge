import React, { useState } from 'react';
import { Check, Mountain, Trash2, X } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ASCENT_STYLE_LABELS, CLIMBING_TYPE_LABELS } from '@/entities/labels';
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
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Всего попыток</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{attempts.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Пройдено</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{completedCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Реализация</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {attempts.length > 0 ? `${Math.round((completedCount / attempts.length) * 100)}%` : '—'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mountain className="size-4" />
            Добавить попытку
          </CardTitle>
          <CardDescription>Быстрая фиксация трассы, категории и результата</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Тип лазания</Label>
            <ToggleGroup
              type="single"
              value={climbingType}
              onValueChange={(v) => v && setClimbingType(v as ClimbingType)}
              variant="outline"
              className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-md:w-full max-md:grid-cols-2"
            >
              {(['bouldering', 'auto_belay', 'top_rope', 'lead'] as ClimbingType[]).map((t) => (
                <ToggleGroupItem
                  key={t}
                  value={t}
                  className="min-h-10 text-xs max-md:min-h-11 max-md:min-w-0 max-md:whitespace-normal"
                >
                  {CLIMBING_TYPE_LABELS[t]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>Категория (5a — 9c+)</Label>
              <Badge variant="secondary" className="tabular-nums">
                {grade}
              </Badge>
            </div>
            <ToggleGroup
              type="single"
              value={gradeNum}
              onValueChange={(v) => v && setGradeNum(v as (typeof GRADE_NUMBERS)[number])}
              variant="outline"
              className="grid grid-cols-5 gap-1.5 max-md:w-full"
            >
              {GRADE_NUMBERS.map((num) => (
                <ToggleGroupItem
                  key={num}
                  value={num}
                  className="min-h-10 max-md:min-h-11 max-md:min-w-0 max-md:px-0"
                >
                  {num}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ToggleGroup
              type="single"
              value={gradeLetter}
              onValueChange={(v) => v && setGradeLetter(v as (typeof GRADE_LETTERS)[number])}
              variant="outline"
              className="grid grid-cols-6 gap-1.5 max-md:w-full"
            >
              {GRADE_LETTERS.map((letVal) => (
                <ToggleGroupItem
                  key={letVal}
                  value={letVal}
                  className="min-h-10 max-md:min-h-11 max-md:min-w-0 max-md:px-0"
                >
                  {letVal}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="Название или номер трассы"
              className="sm:col-span-2 h-11"
            />
            <Input
              value={routeColor}
              onChange={(e) => setRouteColor(e.target.value)}
              placeholder="Цвет зацепок"
              className="h-11"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              value={attemptNote}
              onChange={(e) => setAttemptNote(e.target.value)}
              placeholder="Техническая заметка по попытке..."
              className="sm:col-span-2 h-11"
            />
            <Select value={style} onValueChange={(v) => setStyle(v as AscentStyle)}>
              <SelectTrigger
                className="h-11 max-md:w-full max-md:data-[size=default]:h-11"
                aria-label="Стиль прохождения"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['flash', 'onsight', 'redpoint', 'other'] as AscentStyle[]).map((st) => (
                  <SelectItem key={st} value={st}>
                    {ASCENT_STYLE_LABELS[st]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => addAttempt('incomplete')}
              className="min-h-11 max-md:px-2 max-md:whitespace-normal"
            >
              <X className="size-4 mr-1.5 max-md:mr-0" />
              <span>Срыв / попытка</span>
            </Button>
            <Button
              type="button"
              onClick={() => addAttempt('completed')}
              className="min-h-11 max-md:px-2 max-md:whitespace-normal"
            >
              <Check className="size-4 mr-1.5 max-md:mr-0" />
              <span>Трасса пройдена</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {attempts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Попытки в сессии ({attempts.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {attempts.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-lg border flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.grade && <Badge variant="outline">{a.grade}</Badge>}
                    <span className="font-medium text-sm truncate">
                      {a.routeName || 'Маршрут без названия'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      #{a.attemptNumber} · {CLIMBING_TYPE_LABELS[a.climbingType]}
                    </span>
                  </div>
                  {(a.routeColor || a.notes) && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {[a.routeColor, a.notes].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant={a.result === 'completed' ? 'default' : 'outline'}
                    onClick={() => toggleResult(a.id)}
                    className="min-h-9 max-md:min-h-11"
                  >
                    {a.result === 'completed' ? 'Пройдено' : 'Срыв'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeAttempt(a.id)}
                    aria-label="Удалить попытку"
                    className="h-9 w-9 text-destructive max-md:size-11"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="py-2">
        <CardContent>
          <Accordion type="single" collapsible>
            <AccordionItem value="ctx" className="border-none">
              <AccordionTrigger className="py-3 text-sm">
                Контекст сессии (усталость пальцев, страх высоты, тренер)
              </AccordionTrigger>
              <AccordionContent className="space-y-3 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Усталость пальцев (1–5)</Label>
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
                      className="h-10 tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Усталость предплечий (1–5)</Label>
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
                      className="h-10 tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Страх высоты (1–5)</Label>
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
                      className="h-10 tabular-nums"
                    />
                  </div>
                </div>
                <Textarea
                  value={details?.coachFeedback ?? ''}
                  onChange={(e) =>
                    onChangeDetails({ ...details, coachFeedback: e.target.value || null })
                  }
                  placeholder="Обратная связь тренера или ключевые наблюдения..."
                  rows={2}
                />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
};
