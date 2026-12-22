import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/data/levels';
import { chooseBoard } from '../src/logic/sizing';

describe('board size by space', () => {
  it('every screen starts on a 7 by 7 board', () => {
    expect(chooseBoard(LEVELS[0], 338, true)).toEqual({ n: 7, runs: 3 });
    expect(chooseBoard(LEVELS[0], 600, true)).toEqual({ n: 7, runs: 3 });
    expect(chooseBoard(LEVELS[0], 600, false)).toEqual({ n: 7, runs: 3 });
  });
  it('boards never shrink from one level to the next', () => {
    for (const [space, touch] of [[338, true], [600, true], [400, false], [700, false]] as const) {
      const sizes = LEVELS.map((l) => chooseBoard(l, space, touch).n);
      for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThanOrEqual(sizes[i - 1]);
    }
  });
  it('a phone (about 340 px of board) grows to 8 by 8', () => {
    expect(chooseBoard(LEVELS[9], 338, true)).toEqual({ n: 8, runs: 8 });
  });
  it('an iPad grows to 14 by 14 when tiles stay 40 px or more', () => {
    expect(chooseBoard(LEVELS[9], 600, true)).toEqual({ n: 14, runs: 10 });
    expect(chooseBoard(LEVELS[9], 400, true)).toEqual({ n: 10, runs: 10 });
  });
  it('a laptop mouse allows 32 px tiles', () => {
    expect(chooseBoard(LEVELS[9], 400, false)).toEqual({ n: 12, runs: 10 });
  });
  it('a very small screen uses the largest size that fits', () => {
    expect(chooseBoard(LEVELS[9], 290, true).n).toBe(7);
  });
  it('the smaller setting keeps the phone column', () => {
    expect(chooseBoard(LEVELS[7], 600, true, 'smaller')).toEqual({ n: 8, runs: 7 });
  });
});
