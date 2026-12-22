import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/data/levels';
import { EMPTY } from '../src/logic/board';
import { numbersFor } from '../src/logic/numbers';
import { makeRng } from '../src/logic/rng';
import { findLines, goodSwaps, linesAfterSwap, makeSwapBoard, settle } from '../src/logic/swap';

function specFor(li: number, n: number, seed: number) {
  const level = LEVELS[li];
  const nums = numbersFor(level, makeRng(seed));
  return { n, lo: nums.lo, hi: nums.hi, dir: level.dir, decoy: nums.decoy, mostlyCrossing: level.mostlyCrossing };
}

describe('Swap It boards', () => {
  LEVELS.forEach((level, li) => {
    for (const { size } of [level.phone, level.big]) {
      it(`level ${li + 1}, ${size} by ${size}: 1,000 boards start with no lines and at least 3 swaps`, () => {
        for (let s = 1; s <= 1000; s++) {
          const spec = specFor(li, size, s);
          const b = makeSwapBoard(spec, makeRng(s * 104729));
          if (findLines(b, size, spec.dir).length !== 0) throw new Error(`seed ${s}: ready-made line`);
          if (goodSwaps(b, size, spec.dir).length < 3) throw new Error(`seed ${s}: too few swaps`);
        }
      });
    }
  });

  it('the design swap (section 5.4) makes 58, 59, 60 in D2, E2, F2', () => {
    const B = [
      60, 61, 56, 56, 61, 60,
      58, 61, 58, 62, 59, 60,
      58, 61, 50, 59, 50, 60,
      57, 58, 57, 56, 58, 59,
      57, 62, 62, 58, 57, 60,
      60, 58, 61, 61, 58, 59,
    ];
    const lines = linesAfterSwap(B, 6, 'up', 8, 9);
    expect(lines.some((l) => l.values.join() === '58,59,60' && l.cells.join() === '9,10,11')).toBe(true);
  });

  it('rows read left to right; in columns the bigger number is on top', () => {
    // Column with 62 on top of 61 on top of 60.
    const col = [62, 11, 11, 61, 13, 15, 60, 17, 19];
    expect(findLines(col, 3, 'up').length).toBe(1);
    expect(findLines(col, 3, 'down').length).toBe(1);
    const upside = [60, 11, 11, 61, 13, 15, 62, 17, 19];
    expect(findLines(upside, 3, 'up').length).toBe(0);
    const row = [58, 59, 60, 11, 13, 15, 17, 19, 21];
    expect(findLines(row, 3, 'up').length).toBe(1);
    expect(findLines(row, 3, 'down').length).toBe(0);
    const rowDown = [60, 59, 58, 11, 13, 15, 17, 19, 21];
    expect(findLines(rowDown, 3, 'down').length).toBe(1);
    expect(findLines(rowDown, 3, 'both').length).toBe(1);
  });

  for (const li of [0, 1, 4, 9]) {
    it(`level ${li + 1}: 200 swaps in a row always leave at least 2 swaps`, () => {
      const rng = makeRng(31 + li);
      const n = LEVELS[li].phone.size;
      const spec = specFor(li, n, li);
      let b = makeSwapBoard(spec, rng);
      for (let step = 0; step < 200; step++) {
        const moves = goodSwaps(b, n, spec.dir);
        expect(moves.length).toBeGreaterThanOrEqual(2);
        const [i, j] = moves[Math.floor(rng() * moves.length)];
        const lines = linesAfterSwap(b, n, spec.dir, i, j);
        const c = b.slice(); [c[i], c[j]] = [c[j], c[i]];
        const gone = new Set(lines.flatMap((l) => l.cells));
        const cleared = c.map((v, k) => (gone.has(k) ? EMPTY : v));
        b = settle(cleared.some((v) => v === EMPTY) ? fillSettle(cleared, spec, rng) : cleared, spec, rng).board;
        expect(findLines(b, n, spec.dir).length).toBe(0);
      }
    });
  }
});

import { refillSwap } from '../src/logic/swap';
function fillSettle(b: number[], spec: ReturnType<typeof specFor>, rng: () => number): number[] {
  return refillSwap(b, spec, rng).board;
}
