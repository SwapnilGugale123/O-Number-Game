import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/data/levels';
import { chooseBoard } from '../src/logic/sizing';

describe('board size by space', () => {
  it('a phone (about 340 px of board) gets the phone column', () => {
    expect(chooseBoard(LEVELS[0], 338, true)).toEqual({ n: 6, runs: 3 });
    expect(chooseBoard(LEVELS[9], 338, true)).toEqual({ n: 8, runs: 8 });
  });
  it('an iPad gets the iPad column, shrunk only when tiles would be under 40 px', () => {
    expect(chooseBoard(LEVELS[0], 600, true)).toEqual({ n: 10, runs: 4 });
    expect(chooseBoard(LEVELS[9], 600, true)).toEqual({ n: 15, runs: 10 });
  });
  it('a laptop mouse allows 32 px tiles', () => {
    expect(chooseBoard(LEVELS[9], 600, false)).toEqual({ n: 16, runs: 10 });
  });
  it('a very small screen uses the largest size that fits', () => {
    expect(chooseBoard(LEVELS[9], 290, true).n).toBe(7);
  });
  it('the smaller setting keeps the phone column', () => {
    expect(chooseBoard(LEVELS[0], 600, true, 'smaller')).toEqual({ n: 6, runs: 3 });
  });
});
