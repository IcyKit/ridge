import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { CardioSegmentList } from '@/features/workouts/CardioSegmentList';
import type { Schema } from '@/shared/api/client';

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
