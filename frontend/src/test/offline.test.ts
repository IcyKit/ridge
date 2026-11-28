import { describe, expect, it } from 'vitest';
import { createBlankWorkout } from '@/features/workouts/useWorkouts';
import { clearLocalAccount, listDrafts, readDraft, writeDraft } from '@/shared/lib/offline';

describe('IndexedDB user-scoped offline drafts', () => {
  it('isolates drafts per user and clears only target user', async () => {
    const u1 = '00000000-0000-0000-0000-000000000001';
    const u2 = '00000000-0000-0000-0000-000000000002';

    const w1 = createBlankWorkout('strength', 'Europe/Moscow');
    const w2 = createBlankWorkout('climbing', 'Europe/Moscow');

    await writeDraft(u1, { input: w1, dirty: true, updated: 100 });
    await writeDraft(u2, { input: w2, dirty: true, updated: 200 });

    expect((await listDrafts(u1)).map((d) => d.input.id)).toEqual([w1.id]);
    expect((await listDrafts(u2)).map((d) => d.input.id)).toEqual([w2.id]);

    await clearLocalAccount(u1);
    expect(await readDraft(u1, w1.id)).toBeUndefined();
    expect((await readDraft(u2, w2.id))?.input.id).toBe(w2.id);
  });
});
