import { describe, expect, it, vi } from 'vitest';

vi.mock('../firebase', () => ({ auth: { currentUser: null }, db: {} }));
import { idOf, placeOf, screenOf, scrub, worth } from './faults';

describe('what is kept of a failure', () => {
  it('takes out anything personal', () => {
    const s = scrub('Could not save users/OdAbc123XYZ/cards/n4: mail ann@example.com, 08012345678, "a long sentence he wrote in a card yesterday", 山田さん at https://x.dev/a/b?key=secret');
    for (const gone of ['OdAbc123XYZ', 'ann@', '0801', 'sentence', '山田', 'secret']) expect(s).not.toContain(gone);
    expect(s).toContain('Could not save users/*');
    expect(s).toContain('x.dev/a/b');
    expect(scrub('x '.repeat(900)).length).toBeLessThanOrEqual(240);
  });
  it('keeps a short quoted name, which says what broke', () => {
    expect(scrub("Cannot read properties of undefined (reading 'items')")).toBe("Cannot read properties of undefined (reading 'items')");
  });
  it('names the place in the code', () => {
    expect(placeOf('TypeError: x\n    at Q (https://h.dev/nexo-app/assets/index-B1x.js:12:3456)\n    at b')).toBe('index-B1x.js:12:3456');
    expect(placeOf(undefined)).toBe('');
  });
  it('leaves out being offline and browser noise', () => {
    expect(worth('Failed to fetch', true)).toBe(false);
    expect(worth('Failed to get document because the client is offline.', true)).toBe(false);
    expect(worth('ResizeObserver loop completed with undelivered notifications.', true)).toBe(false);
    expect(worth('', true)).toBe(false);
    expect(worth('Failed to fetch dynamically imported module: x', true)).toBe(true);
    expect(worth('Failed to fetch dynamically imported module: x', false)).toBe(false);
    expect(worth('Missing or insufficient permissions.', true)).toBe(true);
  });
  it('knows the screen but not what was open in it', () => {
    expect(screenOf('#/card/n-secret?x=1')).toBe('card');
    expect(screenOf('')).toBe('home');
  });
  it('gives one failure one document a day', () => {
    expect(idOf('nexo', '2026-12-25', 'a', 'b')).toBe(idOf('nexo', '2026-12-25', 'a', 'b'));
    expect(idOf('nexo', '2026-12-25', 'a', 'b')).not.toBe(idOf('nexo', '2026-12-25', 'a', 'c'));
  });
});
