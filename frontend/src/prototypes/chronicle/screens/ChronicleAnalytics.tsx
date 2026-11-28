import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { CLIMBING_GRADES_DEMO, STRENGTH_PROGRESS_DEMO } from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

export const ChronicleAnalytics: React.FC = () => {
  const { bodyMetrics, recoveryLogs } = usePrototypeStore();

  const bodyData = bodyMetrics.map((b) => ({
    date: b.measuredAt.slice(5).split('-').reverse().join('.'),
    weight: b.weightKg,
  }));

  const sleepData = recoveryLogs.map((r) => ({
    date: r.date.slice(5).split('-').reverse().join('.'),
    hours: r.sleepDurationMinutes ? Number((r.sleepDurationMinutes / 60).toFixed(1)) : null,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b border-[var(--foreground)]/18">
        <div>
          <h1 className="text-2xl font-bold">Аналитика прогресса</h1>
          <p className="text-xs text-[var(--muted-foreground)]">Сравнительные таблицы и графики по видам нагрузки</p>
        </div>
        <Badge variant="demo" className="rounded-[2px]">Синтетические демо-данные</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider">Подтягивания (+кг)</h2>
          <div className="h-56 border-y border-[var(--border)] py-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={STRENGTH_PROGRESS_DEMO}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Line type="monotone" dataKey="pullUpsAddedKg" name="+кг" stroke="#F2643B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider">Пирамида категорий (Font)</h2>
          <div className="h-56 border-y border-[var(--border)] py-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CLIMBING_GRADES_DEMO}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="grade" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Bar dataKey="attempts" name="Попыток" fill="var(--secondary)" />
                <Bar dataKey="completed" name="Пройдено" fill="#F2643B" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider">Масса тела (кг)</h2>
          <div className="h-52 border-y border-[var(--border)] py-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bodyData}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Line type="monotone" dataKey="weight" name="Вес" stroke="#647D6D" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider">Длительность сна (ч)</h2>
          <div className="h-52 border-y border-[var(--border)] py-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepData}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Bar dataKey="hours" name="Часы" fill="#647D6D" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
