import { describe, expect, it } from 'vitest';
import { buildNexoSummary, EVERY, worthWriting } from './nexoSummary';

const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-02T20:30:00+09:00');
const streak = { current: 3, longest: 5, practisedToday: true, daysSinceLast: 0, totalDays: 9 };
const of = (over: Partial<Parameters<typeof buildNexoSummary>[0]> = {}) =>
  buildNexoSummary({ due: [], runs: [], streak, now: NOW, version: '1', ...over });

describe('what Nexo is told', () => {
  it('counts what is due now, and by the hour for two days', () => {
    const s = of({ due: [NOW - 1, NOW, NOW + 0.2 * HOUR, NOW + 0.4 * HOUR, NOW + 30 * HOUR, NOW + 60 * HOUR] });
    expect(s.dueNow).toBe(2);
    expect(s.dueSchedule.map((b) => b.n)).toEqual([2, 1]);
    expect(s.dueSchedule.every((b) => b.at > NOW)).toBe(true);
  });

  it('counts the runs of the Tokyo day', () => {
    const s = of({ runs: [NOW - HOUR, Date.parse('2026-12-02T00:10:00+09:00'), Date.parse('2026-12-01T23:50:00+09:00')] });
    expect([s.doneToday, s.lastAnswerAt]).toEqual([2, NOW - HOUR]);
    expect(s.headline).toBe('Nothing due, 2 runs today');
  });

  it('says one skill in the singular, and leads back into the app', () => {
    const s = of({ due: [NOW - 1] });
    expect(s.headline).toBe('1 skill due');
    expect(s.primary.href).toBe('https://eduardob999.github.io/GHAPP/#/practise.auto');
    expect(s.lastAnswerAt).toBeNull();
  });

  it('is written after a run, and otherwise every six hours', () => {
    const a = of({ runs: [NOW - HOUR] });
    const at = (now: number, runs = [NOW - HOUR]) => of({ now, runs });
    expect(worthWriting(null, a)).toBe(true);
    expect(worthWriting(a, at(NOW + 1000))).toBe(false);
    expect(worthWriting(a, at(NOW + 1000, [NOW - HOUR, NOW + 500]))).toBe(true);
    expect(worthWriting(a, at(NOW + EVERY))).toBe(true);
  });
});
