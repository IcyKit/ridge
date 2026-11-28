import React from 'react';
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
import { Badge } from '@/components/ui/badge';
import {
  CLIMBING_GRADES_DEMO,
  STRENGTH_PROGRESS_DEMO,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

export const GraniteAnalytics: React.FC = () => {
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-topo-display text-2xl font-extrabold">Тренды и прогресс</h1>
          <p className="text-xs text-[var(--muted-foreground)]">Раздельный анализ по направлениям</p>
        </div>
        <Badge variant="demo" className="rounded-full">Демонстрационные данные</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5">
          <div className="font-bold text-sm mb-3">Вис на турнике (сек)</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={STRENGTH_PROGRESS_DEMO}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="deadHangSec" name="Секунды" stroke="#647D6D" fill="#647D6D" fillOpacity={0.22} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5">
          <div className="font-bold text-sm mb-3">Боулдеринг (Fontainebleau)</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CLIMBING_GRADES_DEMO}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="grade" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="attempts" name="Попыток" fill="var(--secondary)" radius={[8, 8, 8, 8]} />
                <Bar dataKey="completed" name="Пройдено" fill="#F2643B" radius={[8, 8, 8, 8]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5">
          <div className="font-bold text-sm mb-3">Вес тела (кг)</div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bodyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="weight" name="Вес (кг)" stroke="#F2643B" fill="#F2643B" fillOpacity={0.14} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-5">
          <div className="font-bold text-sm mb-3">Длительность сна (часы)</div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="hours" name="Сон (ч)" fill="#647D6D" radius={[8, 8, 8, 8]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
