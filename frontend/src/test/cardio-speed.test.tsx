import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import { CardioSegmentList } from '@/features/workouts/CardioSegmentList';
import type { Schema } from '@/shared/api/client';

afterEach(cleanup);

function CardioEditor() {
  const [segments, setSegments] = useState<Schema['CardioSegment'][]>([]);
  return <CardioSegmentList segments={segments} onChange={setSegments} />;
}

it('keeps the decimal separator while typing a speed and commits the numeric value', async () => {
  const user = userEvent.setup();
  render(<CardioEditor />);
  await user.click(screen.getByRole('button', { name: 'Добавить сегмент' }));
  const speed = screen.getByLabelText('Скорость (км/ч)');

  for (const separator of [',', '.']) {
    await user.clear(speed);
    await user.type(speed, `5${separator}`);
    expect(speed).toHaveValue(`5${separator}`);
    await user.keyboard('5');
    expect(speed).toHaveValue(`5${separator}5`);
    await user.tab();
    expect(speed).toHaveValue('5.5');
  }

  await user.clear(speed);
  await user.tab();
  expect(speed).toHaveValue('');
});

it('previews both estimates while typing and restores manual measurements when switched off', async () => {
  const user = userEvent.setup();
  render(<CardioEditor />);
  await user.click(screen.getByRole('button', { name: 'Добавить сегмент' }));
  const distance = screen.getByLabelText('Дистанция (км)');
  const elevation = screen.getByLabelText('Набор высоты (м)');
  const duration = screen.getByLabelText('Длительность (мин)');
  const speed = screen.getByLabelText('Скорость (км/ч)');
  const incline = screen.getByLabelText('Наклон');
  const autoDistance = screen.getByRole('checkbox', { name: 'Оценить дистанцию по скорости' });
  const autoElevation = screen.getByRole('checkbox', { name: 'Оценить подъём по наклону' });

  await user.type(distance, '1,25');
  await user.type(elevation, '12.5');
  await user.click(autoElevation);
  expect(screen.getByText('Укажите дистанцию и наклон в процентах или градусах.')).toBeVisible();
  expect(elevation).toHaveValue('');
  await user.click(autoDistance);
  expect(screen.getByText('Для оценки дистанции укажите длительность и скорость.')).toBeVisible();
  await user.type(duration, '8,');
  expect(duration).toHaveValue('8,');
  await user.type(speed, '5,5');
  await user.type(incline, '5,0');
  expect(incline).toHaveValue('5,0');
  expect(distance).toHaveValue('0.73333');
  expect(elevation).toHaveValue('36.62');
  await user.type(duration, ',5');
  expect(distance).toHaveValue('0.77917');
  await user.clear(speed);
  expect(distance).toHaveValue('');
  expect(elevation).toHaveValue('');
  await user.click(autoDistance);
  expect(distance).toHaveValue('1.25');
  expect(elevation).toHaveValue('62.42');
  await user.click(autoElevation);
  expect(elevation).toHaveValue('12.5');
});
