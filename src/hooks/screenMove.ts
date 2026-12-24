import { useEffect, useLayoutEffect } from 'react';

/**
 * Where a new screen starts and how it arrives, the same in Kanjiba, JLPT and the guitar app (this file is copied).
 *
 * A screen opened from somewhere starts at its top. Going back to one returns to where it was left. A screen inside another
 * slides in a little; sections beside each other, a computer's wide layout and reduced motion get no movement. The slide
 * runs on the new screen only: the browser's own view transitions hold a new screen back while they picture both.
 */
export interface Step {
  stack: string[];
  back: boolean;
}

/** The screens on the way here after going to `to`. Going to the one just before is going back. */
export function step(stack: readonly string[], to: string): Step {
  const back = stack.length > 1 && stack[stack.length - 2] === to;
  return { stack: back ? stack.slice(0, -1) : [...stack, to].slice(-30), back };
}

/** Which way the new screen comes from: 1 when it is inside the old one (`tools.about` in `tools`), -1 the reverse, else 0. */
export function direction(from: string, to: string): 1 | 0 | -1 {
  return to.startsWith(`${from}.`) ? 1 : from.startsWith(`${to}.`) ? -1 : 0;
}

const WIDE = '(min-width: 62.5em)';
let stack: string[] = [];
const kept = new Map<string, number>();

/** Goes to `y`, and keeps trying for a moment while a list is still filling in. A touch ends it. */
function place(y: number): () => void {
  window.scrollTo(0, y);
  if (y === 0 || Math.abs(window.scrollY - y) < 2) return () => {};
  let left = 40;
  let id = 0;
  const stop = () => {
    cancelAnimationFrame(id);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('wheel', stop);
  };
  const again = () => {
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) >= 2 && left-- > 0) id = requestAnimationFrame(again);
    else stop();
  };
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('wheel', stop, { passive: true });
  id = requestAnimationFrame(again);
  return stop;
}

function slide(dir: 1 | -1): void {
  if (document.visibilityState !== 'visible' || window.matchMedia(`${WIDE}, (prefers-reduced-motion: reduce)`).matches) return;
  const main = document.querySelector<HTMLElement>('main');
  if (!main || typeof main.animate !== 'function') return;
  main.style.overflowX = 'clip';
  const runs = [...main.children].map(
    (child) =>
      child.animate([{ opacity: 0.3, transform: `translateX(${24 * dir}px)` }, { opacity: 1, transform: 'none' }], {
        duration: 180,
        easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      }).finished,
  );
  void Promise.allSettled(runs).then(() => {
    main.style.overflowX = '';
  });
}

/** Call once, where the screens are switched. `screen` names the one shown, with a dot for each level. */
export function useScreenMove(screen: string): void {
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const note = () => {
      const now = stack[stack.length - 1];
      if (now !== undefined) kept.set(now, window.scrollY);
    };
    window.addEventListener('scroll', note, { passive: true });
    return () => window.removeEventListener('scroll', note);
  }, []);

  useLayoutEffect(() => {
    const from = stack[stack.length - 1];
    if (from === screen) return;
    const next = step(stack, screen);
    stack = next.stack;
    if (from === undefined) return;
    const stop = place(next.back ? (kept.get(screen) ?? 0) : 0);
    const dir = direction(from, screen);
    if (dir !== 0) slide(dir);
    return stop;
  }, [screen]);
}
