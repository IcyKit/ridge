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
import {
  CLIMBING_GRADES_DEMO,
  STRENGTH_PROGRESS_DEMO,
} from '../../shared/mockData';
import { usePrototypeStore } from '../../shared/PrototypeStore';

export const CruxAnalytics: React.FC = () => {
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
    <div className="space-y-4">
      <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-crux-display text-2xl font-bold uppercase">ТЕЛЕМЕТРИЯ И ПРОГРЕСС</h1>
          <div className="text-xs font-mono-tech text-[var(--muted-foreground)]">
            Изолированные метрики по видам активности
          </div>
        </div>
        <Badge variant="demo" className="rounded-[2px]">Синтетические демо-данные</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px]">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono-tech text-xs uppercase font-bold">ПОДТЯГИВАНИЯ · ДОП. ВЕС (КГ)</span>
            <span className="font-mono-tech text-xs text-[#F2643B]">PR: +7.5 кг</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={STRENGTH_PROGRESS_DEMO}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 2" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Line type="stepAfter" dataKey="pullUpsAddedKg" name="Доп. вес (кг)" stroke="#F2643B" strokeWidth={2.5} dot={{ r: 4, fill: '#F2643B' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px]">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono-tech text-xs uppercase font-bold">БОУЛДЕРИНГ · ШКАЛА FONT</span>
            <span className="font-mono-tech text-xs text-[#647D6D]">МАКС: 6B+</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CLIMBING_GRADES_DEMO}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 2" />
                <XAxis dataKey="grade" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Bar dataKey="attempts" name="Попыток" fill="var(--secondary)" />
                <Bar dataKey="completed" name="Пройдено" fill="#F2643B" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px]">
          <div className="font-mono-tech text-xs uppercase font-bold mb-3">ВЕС ТЕЛА (КГ)</div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bodyData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 2" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Line type="monotone" dataKey="weight" name="Вес (кг)" stroke="#647D6D" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-4 rounded-[2px]">
          <div className="font-mono-tech text-xs uppercase font-bold mb-3">СОН (ЧАСЫ)</div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 2" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', fontSize: '12px' }} />
                <Bar dataKey="hours" name="Сон (ч)" fill="#647D6D" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
