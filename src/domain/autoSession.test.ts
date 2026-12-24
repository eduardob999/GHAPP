import { describe, expect, it } from 'vitest';
import { aboutMinutes, buildAutoSession, planNote, progressAt, scoreSession, tempoScaleFor, unlockedLevel, type ActivityOutcome } from './autoSession';
import type { StreakSummary } from './streaks';

const NOON = new Date(2026, 10, 2, 12);
const LATE = new Date(2026, 10, 2, 23);
const none: StreakSummary = { current: 0, longest: 0, practisedToday: false, daysSinceLast: null, totalDays: 0 };
const fresh = { states: [], streak: none, now: NOON };

describe('the auto session', () => {
  it('starts with the tuning and has something to play through, on a first day too', () => {
    const { activities } = buildAutoSession(fresh);
    expect(activities[0]?.kind).toBe('tune');
    expect(activities.length).toBeGreaterThan(3);
    expect(new Set(activities.map((a) => a.id)).size).toBe(activities.length);
  });

  it('is the same list each time it is worked out from the same facts', () => {
    expect(buildAutoSession(fresh)).toEqual(buildAutoSession(fresh));
  });

  it('is shorter late at night', () => {
    expect(buildAutoSession({ ...fresh, now: LATE }).totalSeconds).toBeLessThan(buildAutoSession(fresh).totalSeconds);
  });

  it('keeps to what needs no microphone when there is none', () => {
    const { activities } = buildAutoSession({ ...fresh, canListen: false });
    expect(activities.length).toBeGreaterThan(0);
    expect(activities.every((a) => a.kind === 'shape')).toBe(true);
  });

  it('adds up to its total, counted down as it goes', () => {
    const script = buildAutoSession(fresh);
    expect(progressAt(script, 0).secondsRemaining).toBe(script.totalSeconds);
    expect(progressAt(script, script.activities.length).activity).toBeNull();
  });

  it('says how long it is and what each part is', () => {
    expect(aboutMinutes({ activities: [], totalSeconds: 430, rationale: '' })).toBe('about 7 min');
    expect(aboutMinutes({ activities: [], totalSeconds: 10, rationale: '' })).toBe('about 1 min');
    const song = { id: 'a', kind: 'progression' as const, title: 'x', coaching: '', seconds: 60, tempoBpm: 72 };
    expect(planNote(song, [])).toBe('Chord changes · 72 bpm');
    expect(planNote({ ...song, skillId: 's' }, [])).toBe('New · Chord changes · 72 bpm');
  });
});

describe('tempo and level follow how it has gone', () => {
  it('takes the tempo from the last three runs', () => {
    expect([[], [0.95, 0.95, 0.95, 0], [0.8], [0.6], [0.2]].map((a) => tempoScaleFor(a))).toEqual([0.8, 1.1, 1, 0.85, 0.7]);
  });
  it('opens harder material only on evidence', () => {
    expect(unlockedLevel(none, [])).toBe('beginner');
    expect(unlockedLevel(none, [0.9, 0.9, 0.9])).toBe('intermediate');
    expect(unlockedLevel({ ...none, longest: 3 }, [0.9, 0.9, 0.9])).toBe('advanced');
  });
  it('scores only what was heard', () => {
    const of = (grade: ActivityOutcome['grade']): ActivityOutcome => ({ activityId: 'a', grade, detail: '' });
    expect(scoreSession([of(null), of('good'), of('fail')])).toEqual({ scored: 2, clean: 1, accuracy: 0.5, points: 80 });
  });
});
