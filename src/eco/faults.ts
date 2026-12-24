/**
 * What went wrong, kept in his own account (CONTRACT 15). The same file in every app.
 *
 * An app that fails on a phone used to leave a line in a console nobody reads. Each distinct failure is now one small
 * document a day under `users/{uid}/faults`, with a count; `PM/nexo/usage.py` lists them. It holds the message with
 * anything personal taken out, the place in the code and the screen: no texts, no names, no addresses. Being offline is
 * not a failure and is left out.
 */
import { doc, increment, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

/** Different failures one visit may report, and how often each is counted. */
const KINDS = 8;
const TIMES = 10;

const OFFLINE = /failed to fetch|networkerror|network-request-failed|client is offline|load failed|unavailable|timeout exceeded|could not reach cloud firestore/i;
const NOISE = /resizeobserver loop|aborterror|operation was aborted|user aborted|the play\(\) request|^script error\.?$|-extension:\/\/|popup-closed|cancelled-popup/i;
const STALE = /dynamically imported module|importing a module script/i;

/** Takes out what could be his: addresses, ids, long numbers, quoted text, and anything not in Latin letters. */
export function scrub(s: string): string {
  return s.slice(0, 1500)
    .replace(/https?:\/\/[^\s)"']+/g, (u) => { try { const x = new URL(u); return `${x.host}${x.pathname.replace(/[A-Za-z0-9_-]{16,}/g, '*')}`; } catch { return 'url'; } })
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(mail)')
    .replace(/\b(users|households)\/[\w-]+/g, '$1/*')
    .replace(/(["'`“])(?:(?!\1)[^”]){25,}(["'`”])/g, '"…"')
    .replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+/g, '…')
    .replace(/\b[A-Za-z0-9_-]{20,}\b/g, '*')
    .replace(/\d{5,}/g, '#')
    .replace(/\s+/g, ' ').trim().slice(0, 240);
}

/** The first place in the code a stack names, without the site's address. */
export function placeOf(stack: string | undefined): string {
  const line = (stack ?? '').split('\n').find((l) => /:\d+:\d+/.test(l)) ?? '';
  const m = /([^/\s(]+?)(?:\?[^:]*)?:(\d+):(\d+)/.exec(line);
  return m ? `${m[1]}:${m[2]}:${m[3]}` : '';
}

/** Whether a failure is worth keeping. A file missing after an update counts only with a connection. */
export function worth(message: string, online: boolean): boolean {
  if (!message || NOISE.test(message)) return false;
  if (STALE.test(message)) return online;
  return !OFFLINE.test(message);
}

/** The screen from the address, without what was open in it. */
export const screenOf = (hash: string): string => hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'home';

export function idOf(app: string, day: string, message: string, place: string): string {
  let h = 5381;
  for (const c of `${message}|${place}`) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return `${day}-${app}-${h.toString(36)}`;
}

const text = (x: unknown): string => (x instanceof Error ? `${x.name === 'Error' ? '' : `${x.name}: `}${x.message}` : typeof x === 'string' ? x : '');

let app = '';
const seen = new Map<string, number>();
const early: (() => void)[] = [];

/** Notes one failure. Never throws, and never waits. */
export function noteFault(error: unknown, kind: 'crash' | 'error' | 'promise' | 'logged', lead = ''): void {
  try {
    const raw = `${lead}${text(error)}`.trim();
    if (!app || !worth(raw, navigator.onLine)) return;
    const message = scrub(raw), place = placeOf(error instanceof Error ? error.stack : undefined), now = new Date();
    const day = new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
    const id = idOf(app, day, message, place), n = seen.get(id) ?? 0;
    if (n >= TIMES || (n === 0 && seen.size >= KINDS)) return;
    seen.set(id, n + 1);
    const screen = screenOf(window.location.hash);
    const save = () => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      setDoc(doc(db, 'users', uid, 'faults', id), { app, day, kind, message, place, screen, last: now.getTime(), phone: /Mobi/.test(navigator.userAgent), n: increment(1) }, { merge: true }).catch(() => undefined);
    };
    if (auth.currentUser) save();
    else if (early.push(save) === 1) { const off = auth.onAuthStateChanged((u) => { if (u) { off(); early.splice(0).forEach((f) => f()); } }); }
  } catch { /* the reporter must never be the failure */ }
}

/** Once, at the start of an app. What the app itself logs as an error counts too: a save that did not work is one. */
export function watchFaults(name: string): void {
  if (app) return;
  app = name;
  window.addEventListener('error', (e) => { if (e.error) noteFault(e.error, 'error'); });
  window.addEventListener('unhandledrejection', (e) => noteFault(e.reason, 'promise'));
  const log = console.error.bind(console);
  console.error = (...a: unknown[]) => {
    log(...a);
    const err = a.find((x) => x instanceof Error);
    if (typeof a[0] === 'string' && a[0].startsWith('[')) noteFault(err ?? '', 'logged', `${a[0]} `);
  };
}
