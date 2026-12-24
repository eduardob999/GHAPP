import type { StreakSummary } from './streaks';

/**
 * What Nexo is told about the practice: one small document, `users/{uid}/eco/guitar`, written here and read there.
 * The shape is the ecosystem's (PM/projects/ecosystem/CONTRACT.md, 3.2 and 12). Pure: practice state and a clock in,
 * the document out.
 */
export interface NexoSummary {
  v: 1;
  app: 'guitar';
  updatedAt: number;
  appVersion: string;
  /** Skills to play again now. */
  dueNow: number;
  /** Those that fall due over the next 48 hours, by the hour. */
  dueSchedule: { at: number; n: number }[];
  newToday: number;
  /** Runs finished today, in Tokyo. */
  doneToday: number;
  streakDays: number;
  lastAnswerAt: number | null;
  headline: string;
  primary: { label: string; href: string };
  links: { label: string; href: string }[];
}

export const APP_URL = 'https://eduardob999.github.io/GHAPP/';
const HOUR = 3_600_000;
export const EVERY = 6 * HOUR;

const dayOf = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' });
const some = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function buildNexoSummary(input: {
  /** When each skill he has met is due, epoch ms. */
  due: readonly number[];
  /** When each run was, epoch ms, in any order. */
  runs: readonly number[];
  streak: StreakSummary;
  now: number;
  version: string;
}): NexoSummary {
  const { due, runs, streak, now, version } = input;
  const dueNow = due.filter((at) => at <= now).length;
  const later = new Map<number, number>();
  for (const at of due) {
    if (at <= now || at > now + 48 * HOUR) continue;
    const hour = Math.ceil(at / HOUR) * HOUR;
    later.set(hour, (later.get(hour) ?? 0) + 1);
  }
  const done = runs.filter((at) => dayOf(at) === dayOf(now)).length;
  return {
    v: 1,
    app: 'guitar',
    updatedAt: now,
    appVersion: version,
    dueNow,
    dueSchedule: [...later].sort((a, b) => a[0] - b[0]).slice(0, 48).map(([at, n]) => ({ at, n })),
    newToday: 0,
    doneToday: done,
    streakDays: streak.current,
    lastAnswerAt: runs.length ? Math.max(...runs) : null,
    headline: [dueNow ? `${some(dueNow, 'skill')} due` : 'Nothing due', done ? `${some(done, 'run')} today` : ''].filter(Boolean).join(', '),
    primary: { label: 'Practise', href: `${APP_URL}#/practise.auto` },
    links: [{ label: 'Progress', href: `${APP_URL}#/progress` }],
  };
}

/** Written after every run, and otherwise at most every six hours, and only when Nexo would show something else. */
export function worthWriting(last: NexoSummary | null, next: NexoSummary): boolean {
  if (!last) return true;
  if (last.lastAnswerAt !== next.lastAnswerAt || last.doneToday < next.doneToday) return true;
  return next.updatedAt - last.updatedAt >= EVERY;
}
