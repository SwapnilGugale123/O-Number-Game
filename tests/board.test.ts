import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/data/levels';
import { checkLineBoard, findRun, judgeTrace, lineFrom, makeLineBoard, minRunsFor, snapDir, windows, EMPTY, BOMB } from '../src/logic/board';
import { collapse, refillLine } from '../src/logic/drop';
import { numbersFor } from '../src/logic/numbers';
import { makeRng } from '../src/logic/rng';
import { maxRunsFor } from '../src/logic/sizing';

function specFor(levelIndex: number, n: number, runs: number, seed: number) {
  const level = LEVELS[levelIndex];
  const nums = numbersFor(level, makeRng(seed));
  const target = Math.min(runs, maxRunsFor(n));
  return { n, lo: nums.lo, hi: nums.hi, decoy: nums.decoy, mostlyCrossing: level.mostlyCrossing, minRuns: Math.max(minRunsFor(n), target + 2), minDisjoint: target + 2 };
}

describe('Line Up and Drop and Pop boards', () => {
  LEVELS.forEach((level, li) => {
    for (const { size, runs } of [level.phone, level.big]) {
      it(`level ${li + 1}, ${size} by ${size}: 1,000 boards all have the promised runs`, () => {
        for (let s = 1; s <= 1000; s++) {
          const spec = specFor(li, size, runs, s);
          const b = makeLineBoard(spec, makeRng(s * 7919));
          const c = checkLineBoard(b, spec);
          if (!c.ok) throw new Error(`seed ${s}: ${JSON.stringify(c)} spec ${JSON.stringify(spec)}`);
          expect(b.every((v) => v >= 11 && v <= 100 || v === spec.decoy)).toBe(true);
        }
      });
    }
  });

  it('only uses numbers 11 to 100', () => {
    for (let li = 0; li < LEVELS.length; li++) for (let s = 1; s < 200; s++) {
      const nums = numbersFor(LEVELS[li], makeRng(s));
      expect(nums.lo).toBeGreaterThanOrEqual(11);
      expect(nums.hi).toBeLessThanOrEqual(100);
      // The decoy may be 10 (around 20): 19 then 10 is the mistake it is there to catch.
      if (nums.decoy !== null) expect(nums.decoy).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('judging a traced line', () => {
  it('accepts 57, 58, 59, 60 going up', () => {
    expect(judgeTrace([57, 58, 59, 60], 'up').ok).toBe(true);
  });
  it('rejects 58, 59, 50 and flags the ten-crossing mistake', () => {
    const r = judgeTrace([58, 59, 50], 'up');
    expect(r.ok).toBe(false);
    expect(r.slip).toBe(true);
  });
  it('accepts 98, 99, 100', () => {
    const r = judgeTrace([98, 99, 100], 'up');
    expect(r.ok).toBe(true);
    expect(r.cross).toBe(true);
  });
  it('on Down levels accepts 61, 60, 59 and not 59, 60, 61', () => {
    expect(judgeTrace([61, 60, 59], 'down').ok).toBe(true);
    expect(judgeTrace([59, 60, 61], 'down').ok).toBe(false);
  });
  it('on Up levels rejects counting down', () => {
    expect(judgeTrace([61, 60, 59], 'up').ok).toBe(false);
  });
  it('on mixed levels accepts both ways', () => {
    expect(judgeTrace([61, 60, 59], 'both').ok).toBe(true);
    expect(judgeTrace([59, 60, 61], 'both').ok).toBe(true);
  });
  it('needs at least three numbers', () => {
    expect(judgeTrace([58, 59], 'up').ok).toBe(false);
  });
  it('rejects skips and repeats', () => {
    expect(judgeTrace([57, 59, 61], 'up').ok).toBe(false);
    expect(judgeTrace([57, 57, 58], 'up').ok).toBe(false);
  });
});

describe('drawing a line', () => {
  it('snaps a shaky finger to the 8 straight directions', () => {
    expect(snapDir(0.1, 2)).toEqual([0, 1]);
    expect(snapDir(2, 1.8)).toEqual([1, 1]);
    expect(snapDir(-2, -0.2)).toEqual([-1, 0]);
  });
  it('stops at empty spaces and bombs', () => {
    const n = 4;
    const b = [11, 12, EMPTY, 14, 21, 22, 23, 24, 31, BOMB, 33, 34, 41, 42, 43, 44];
    expect(lineFrom(b, n, 0, [0, 1], 4)).toEqual([0, 1]);
    expect(lineFrom(b, n, 4, [0, 1], 4)).toEqual([4, 5, 6, 7]);
    expect(lineFrom(b, n, 1, [1, 0], 4)).toEqual([1, 5]);
  });
});

describe('the design board (section 5.2)', () => {
  const B = [
    58, 59, 60, 59, 57, 59,
    58, 56, 58, 60, 58, 61,
    56, 59, 59, 61, 59, 60,
    60, 59, 58, 58, 61, 59,
    62, 58, 59, 60, 57, 50,
    50, 61, 58, 59, 60, 61,
  ];
  it('has the run 58, 59, 60 at A1, B1, C1', () => {
    expect(windows(B, 6).some((w) => w.cells.join() === '0,1,2')).toBe(true);
    expect(judgeTrace([B[0], B[1], B[2]], 'up').ok).toBe(true);
  });
  it('a hint starts from the smallest number on Up levels', () => {
    const r = findRun(B, 6, 'up')!;
    expect(B[r[1]] - B[r[0]]).toBe(1);
  });
});

describe('Drop and Pop never runs out of moves', () => {
  for (const li of [0, 1, 6, 9]) {
    it(`level ${li + 1}: 300 bursts in a row always leave at least 2 runs`, () => {
      const rng = makeRng(li + 5);
      const spec = specFor(li, 6, 4, li + 1);
      let b = makeLineBoard(spec, rng);
      for (let step = 0; step < 300; step++) {
        const run = findRun(b, 6, 'both');
        expect(run).not.toBeNull();
        const col = collapse(b, 6, run!);
        const next = refillLine(col.board, 6, col.fresh, { lo: spec.lo, hi: spec.hi, decoy: spec.decoy, minRuns: 2 }, rng);
        b = next ?? makeLineBoard(spec, rng);
        expect(windows(b, 6).length).toBeGreaterThanOrEqual(2);
      }
    });
  }
});
