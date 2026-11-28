import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  CLIMBING_GRADES_DEMO,
  STRENGTH_PROGRESS_DEMO,
  WEEKLY_ACTIVITY_DEMO,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

export const TopoAnalytics: React.FC = () => {
  const { recoveryLogs, bodyMetrics } = usePrototypeStore();
  const [selectedMetric, setSelectedMetric] = useState<'pullups' | 'deadhang'>('pullups');

  const recoveryChartData = recoveryLogs.map((r) => ({
    date: r.date.slice(5).split('-').reverse().join('.'),
    sleepHours: r.sleepDurationMinutes ? Number((r.sleepDurationMinutes / 60).toFixed(1)) : null,
    fatigue: r.fatigueLevel,
  }));

  const bodyChartData = bodyMetrics.map((b) => ({
    date: b.measuredAt.slice(5).split('-').reverse().join('.'),
    weight: b.weightKg,
  }));

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-topo-display text-2xl font-bold">Прогресс и аналитика</h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Долгосрочная динамика без искусственных интегральных баллов
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[5px] border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>Синтетические демонстрационные данные</span>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-5">
        <TabsList className="w-full sm:w-auto grid grid-cols-4 sm:inline-flex">
          <TabsTrigger value="overview">Обзор</TabsTrigger>
          <TabsTrigger value="strength">Силовая</TabsTrigger>
          <TabsTrigger value="climbing">Скалолазание</TabsTrigger>
          <TabsTrigger value="body">Тело и сон</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Тренировок за 30 дн.', val: '14', note: 'Демо' },
              { label: 'Средн. длительность', val: '68 мин', note: 'Где указано' },
              { label: 'Логических подходов', val: '142', note: 'Демо' },
              { label: 'Текущая серия', val: '4 нед.', note: '≥3 трен./нед' },
            ].map((k) => (
              <Card key={k.label} className="rounded-[6px] p-3.5">
                <div className="text-[11px] text-[var(--muted-foreground)]">{k.label}</div>
                <div className="font-mono-tech text-xl font-bold mt-1">{k.val}</div>
                <div className="text-[10px] text-[var(--muted-foreground)] mt-0.5">{k.note}</div>
              </Card>
            ))}
          </div>

          <Card className="rounded-[6px]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Нагрузка по дням недели (мин)</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={WEEKLY_ACTIVITY_DEMO}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="minutes" name="Минуты" fill="#647D6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="strength" className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedMetric('pullups')}
              className={cn(
                'px-3.5 py-2 rounded-[5px] text-xs font-medium border cursor-pointer min-h-[40px]',
                selectedMetric === 'pullups'
                  ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              Подтягивания (доп. вес, кг)
            </button>
            <button
              onClick={() => setSelectedMetric('deadhang')}
              className={cn(
                'px-3.5 py-2 rounded-[5px] text-xs font-medium border cursor-pointer min-h-[40px]',
                selectedMetric === 'deadhang'
                  ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              Вис на турнике (длительность, с)
            </button>
          </div>

          <Card className="rounded-[6px]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {selectedMetric === 'pullups'
                  ? 'Подтягивания: максимальный доп. вес (кг)'
                  : 'Вис на турнике: время удержания (сек)'}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={STRENGTH_PROGRESS_DEMO}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={selectedMetric === 'pullups' ? 'pullUpsAddedKg' : 'deadHangSec'}
                    name={selectedMetric === 'pullups' ? 'Доп. вес (кг)' : 'Секунды'}
                    stroke="#F2643B"
                    fill="#F2643B"
                    fillOpacity={0.16}
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="rounded-[6px]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Award className="h-4 w-4 text-[#F2643B]" />
                <span>Личные ориентиры (Демо)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)] text-sm">
              <div className="py-2.5 flex justify-between">
                <span>Подтягивания с доп. весом</span>
                <span className="font-mono-tech font-semibold">+7.5 кг × 6</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>Вис на турнике (чистый хват)</span>
                <span className="font-mono-tech font-semibold">40 сек</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>Зашагивания на тумбу (реальный факт)</span>
                <span className="font-mono-tech font-semibold">75 см × 10 / нога</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="climbing" className="space-y-5">
          <Card className="rounded-[6px]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Распределение категорий (Fontainebleau)</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Сравнение попыток и успешных пролазов без смешения шкал
                </p>
              </div>
              <Badge variant="orange">Боулдеринг</Badge>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={CLIMBING_GRADES_DEMO}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="grade" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="attempts" name="Попыток" fill="var(--secondary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Пройдено" fill="#F2643B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="body" className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="rounded-[6px]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Динамика веса тела (кг)</CardTitle>
              </CardHeader>
              <CardContent className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bodyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        border: '1px solid var(--border)',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="weight" name="Вес (кг)" stroke="#647D6D" fill="#647D6D" fillOpacity={0.18} strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="rounded-[6px]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Сон (часы) за последние 7 дней</CardTitle>
              </CardHeader>
              <CardContent className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={recoveryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        border: '1px solid var(--border)',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="sleepHours" name="Сон (ч)" fill="#647D6D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
