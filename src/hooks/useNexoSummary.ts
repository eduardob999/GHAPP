import { useEffect } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { buildNexoSummary, worthWriting, type NexoSummary } from '../domain/nexoSummary';
import { usePracticeStreak } from './usePracticeStreak';
import { useRecentSessions } from './useRecentSessions';
import { useSkillStates } from './useSkillStates';

const KEY = 'ghapp:nexo-summary';

function last(uid: string): NexoSummary | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { uid: string; doc: NexoSummary } | null;
    return saved?.uid === uid ? saved.doc : null;
  } catch {
    return null;
  }
}

/**
 * Tells Nexo what is due and what was played. The three subscriptions are the ones the first screen makes, with the same
 * queries, so Firestore serves both from one listener. Never before there is something to tell, and never an error on
 * screen: the next run writes it again.
 */
export function useNexoSummary(uid: string): void {
  const { states, loading: a } = useSkillStates(uid);
  const { streak, loading: b } = usePracticeStreak(uid);
  const { sessions, loading: c } = useRecentSessions(uid, 400);
  const ready = !a && !b && !c && (states.length > 0 || sessions.length > 0);

  useEffect(() => {
    if (!ready) return;
    // A moment later, so a cache that is still filling in is not what gets told.
    const timer = window.setTimeout(() => {
      const summary = buildNexoSummary({
        due: states.flatMap((s) => (s.dueAt ? [s.dueAt.toMillis()] : [])),
        runs: sessions.flatMap((s) => {
          const at = s.at ?? s.recordedAt;
          return at ? [at.toMillis()] : [];
        }),
        streak,
        now: Date.now(),
        version: '0.1.0',
      });
      if (!worthWriting(last(uid), summary)) return;
      try {
        localStorage.setItem(KEY, JSON.stringify({ uid, doc: summary }));
      } catch {
        // Storage blocked: written once per change instead.
      }
      setDoc(doc(db, 'users', uid, 'eco', 'guitar'), summary).catch((error: unknown) => {
        console.warn('[nexo] Summary not written.', error);
      });
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [ready, states, sessions, streak, uid]);
}
