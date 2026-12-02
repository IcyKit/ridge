import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { Schema } from '@/shared/api/client';
import { addDays, durationLabel } from '@/shared/lib/dates';

const dayLabels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const chartConfig = { duration: { label: 'Длительность', color: 'var(--chart-1)' } };

function exactDuration(seconds: number) {
  const remainder = seconds % 60;
  return seconds >= 60 && remainder > 0
    ? `${durationLabel(seconds)} ${remainder} с`
    : durationLabel(seconds);
}

export function WeeklyActivityChart({ weekStart, workouts }: {
  weekStart: string;
  workouts: Schema['Workout'][];
}) {
  const days = dayLabels.map((day, index) => {
    const date = addDays(weekStart, index);
    const sessions = workouts.flatMap(w => w.workoutDate === date && w.durationSeconds != null
      ? [{ title: w.title, durationSeconds: w.durationSeconds }]
      : []);
    return { day, sessions };
  });
  const seriesCount = Math.max(...days.map(day => day.sessions.length));
  if (seriesCount === 0) {
    return <p className="text-sm text-muted-foreground">
      {workouts.length ? 'Длительность тренировок за эту неделю не указана.' : 'За эту неделю тренировок пока нет.'}
    </p>;
  }

  const longest = days.reduce((max, day) =>
    day.sessions.reduce((value, w) => Math.max(value, w.durationSeconds), max), 0);
  const missing = workouts.filter(w => w.durationSeconds == null).length;
  const ticks = [...new Set([0, Math.floor(longest / 2), longest])];

  return (
    <div className="space-y-2">
      <p className="text-sm">Самая долгая тренировка — {exactDuration(longest)}</p>
      {longest > 0 && (
        <ChartContainer config={chartConfig} className="h-[160px] w-full">
          <BarChart data={days} barGap={1} barCategoryGap="12%" title="Длительность тренировок по дням недели">
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" interval={0} tickLine={false} axisLine={false} />
            <YAxis domain={[0, longest]} ticks={ticks} tickFormatter={exactDuration}
              width="auto" tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent formatter={(seconds, name, item) => (
              <>
                <span>{item.payload.sessions[Number(name)].title}</span>
                <span className="ml-auto font-medium tabular-nums">{exactDuration(Number(seconds))}</span>
              </>
            )} />} />
            {Array.from({ length: seriesCount }, (_, index) => (
              <Bar key={index} dataKey={`sessions[${index}].durationSeconds`} name={String(index)}
                fill="var(--color-duration)" radius={4} maxBarSize={32} isAnimationActive={false} />
            ))}
          </BarChart>
        </ChartContainer>
      )}
      {missing > 0 && <p className="text-xs text-muted-foreground">Без указанной длительности: {missing}</p>}
    </div>
  );
}
