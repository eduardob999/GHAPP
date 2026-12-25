import { beforeEach, describe, expect, it, vi } from 'vitest';

const fire = vi.hoisted(() => ({ live: (_: unknown) => {}, got: null as unknown, saved: [] as Record<string, unknown>[] }));
vi.mock('../firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  Timestamp: { fromDate: (d: Date) => ({ toDate: () => d }) },
  collection: () => ({}), doc: () => ({}), orderBy: () => ({}), query: () => ({}),
  increment: (n: number) => ({ plus: n }), serverTimestamp: () => 'server',
  getDocsFromCache: () => Promise.resolve({ empty: true, docs: [] }),
  onSnapshot: (_q: unknown, _o: unknown, on: (s: unknown) => void) => { fire.live = on; return () => {}; },
  getDoc: () => (fire.got ? Promise.resolve(fire.got) : Promise.reject(new Error('offline'))),
  setDoc: (_d: unknown, data: Record<string, unknown>) => { fire.saved.push(data); return Promise.resolve(); },
}));

const list = (fromCache: boolean) => ({ empty: true, docs: [], metadata: { fromCache } });
const stored = (data: object, fromCache: boolean) => ({ id: 's', data: () => data, metadata: { fromCache } });

describe('a grade given before the progress has arrived', () => {
  let m: typeof import('./skillsState');
  beforeEach(async () => { vi.resetModules(); m = await import('./skillsState'); fire.saved = []; fire.got = null; m.subscribeUserSkillStates('u', () => {}); });
  const grade = () => m.upsertSkillPracticeState('u', { skillId: 's', result: 'good', current: null });

  it('leaves the schedule alone when nothing can be read, and counts the rep', async () => {
    fire.live(list(true));
    await grade();
    expect(fire.saved).toEqual([{ skillId: 's', totalReps: { plus: 1 }, updatedAt: 'server' }]);
    fire.got = stored({ totalReps: 1 }, true);
    await grade();
    expect(fire.saved[1]).not.toHaveProperty('dueAt');
  });
  it('builds on the schedule the server has', async () => {
    const at = { toDate: () => new Date(Date.now() - 30 * 86_400_000) };
    fire.got = stored({ stability: 40, difficulty: 5, totalReps: 12, lapses: 0, intervalDays: 30, dueAt: at, lastPracticedAt: at }, false);
    await grade();
    expect(fire.saved[0]?.['stability']).toBeGreaterThan(40);
    expect(fire.saved[0]).not.toHaveProperty('createdAt');
  });
  it('starts a first schedule once the server has said there is none', async () => {
    fire.live(list(false));
    await grade();
    expect(fire.saved[0]).toHaveProperty('dueAt');
    expect(fire.saved[0]).toHaveProperty('createdAt');
  });
});
