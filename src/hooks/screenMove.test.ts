import { describe, expect, it } from 'vitest';
import { direction, step } from './screenMove';

describe('the way between screens', () => {
  it('adds a new screen and takes one off when going back', () => {
    expect(step([], 'a')).toEqual({ stack: ['a'], back: false });
    expect(step(['a'], 'b')).toEqual({ stack: ['a', 'b'], back: false });
    expect(step(['a', 'b'], 'a')).toEqual({ stack: ['a'], back: true });
  });
  it('is forward again when a screen further back is opened anew', () => {
    expect(step(['a', 'b', 'c'], 'a')).toEqual({ stack: ['a', 'b', 'c', 'a'], back: false });
  });
  it('keeps the last thirty', () => {
    expect(step(Array.from({ length: 30 }, (_, i) => `${i}`), 'x').stack).toHaveLength(30);
  });
  it('moves only into a screen and out of it', () => {
    expect([direction('tools', 'tools.about'), direction('tools.about', 'tools'), direction('practise.auto', 'progress'), direction('a', 'ab.c')]).toEqual([1, -1, 0, 0]);
  });
});
