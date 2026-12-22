// Swap It: lines along rows and columns.
// Rows are read left to right (up on "Up" levels, down on "Down" levels).
// In columns the bigger number is always on top.
import type { Dir } from '../data/levels';
import { BOMB, EMPTY, isNumber } from './board';
import { collapse } from './drop';
import { tenOf } from './numbers';
import type { Rng } from './rng';
import { randInt, shuffle } from './rng';

export interface Line {
  /** Cells, ordered so the numbers go the level's way (smallest first on "Up"). */
  cells: number[];
  values: number[];
}

/** Steps allowed along a row, left to right. */
function rowSteps(dir: Dir): number[] {
  return dir === 'up' ? [1] : dir === 'down' ? [-1] : [1, -1];
}

/** All lines of 3 or more on the board. */
export function findLines(b: readonly number[], n: number, dir: Dir): Line[] {
  const out: Line[] = [];
  // Rows.
  for (const step of rowSteps(dir)) {
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        let e = c;
        while (e + 1 < n && isNumber(b[r * n + e]) && isNumber(b[r * n + e + 1]) && b[r * n + e + 1] - b[r * n + e] === step) e++;
        if (e - c >= 2) {
          const cells = []; for (let k = c; k <= e; k++) cells.push(r * n + k);
          out.push(order(cells, b, dir));
        }
        c = e + 1;
      }
    }
  }
  // Columns: reading top to bottom the numbers go down by one.
  for (let c = 0; c < n; c++) {
    let r = 0;
    while (r < n) {
      let e = r;
      while (e + 1 < n && isNumber(b[e * n + c]) && isNumber(b[(e + 1) * n + c]) && b[e * n + c] - b[(e + 1) * n + c] === 1) e++;
      if (e - r >= 2) {
        const cells = []; for (let k = r; k <= e; k++) cells.push(k * n + c);
        out.push(order(cells, b, dir));
      }
      r = e + 1;
    }
  }
  return out;
}

function order(cells: number[], b: readonly number[], dir: Dir): Line {
  const sorted = cells.slice().sort((x, y) => (dir === 'down' ? b[y] - b[x] : b[x] - b[y]));
  return { cells: sorted, values: sorted.map((i) => b[i]) };
}

function swapped(b: readonly number[], i: number, j: number): number[] {
  const c = b.slice();
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}

/** Lines that a swap makes, through either of the two cells. */
export function linesAfterSwap(b: readonly number[], n: number, dir: Dir, i: number, j: number): Line[] {
  const c = swapped(b, i, j);
  return findLines(c, n, dir).filter((l) => l.cells.includes(i) || l.cells.includes(j));
}

/** Every swap of two neighbours (right or below) that makes a line. */
export function goodSwaps(b: readonly number[], n: number, dir: Dir): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n * n; i++) {
    if (!isNumber(b[i])) continue;
    const nb = [];
    if (i % n < n - 1) nb.push(i + 1);
    if (i + n < n * n) nb.push(i + n);
    for (const j of nb) {
      if (!isNumber(b[j]) || b[i] === b[j]) continue;
      if (linesAfterSwap(b, n, dir, i, j).length) out.push([i, j]);
    }
  }
  return out;
}

export interface SwapSpec {
  n: number;
  lo: number;
  hi: number;
  dir: Dir;
  decoy: number | null;
  mostlyCrossing: boolean;
}

/** Would v at cell i make a line? */
function makesLine(b: number[], n: number, dir: Dir, i: number, v: number): boolean {
  const old = b[i];
  b[i] = v;
  const r = Math.floor(i / n), c = i % n;
  let hit = false;
  // Only the row and column through i can change.
  const row = []; for (let k = 0; k < n; k++) row.push(b[r * n + k]);
  const col = []; for (let k = 0; k < n; k++) col.push(b[k * n + c]);
  for (const step of rowSteps(dir)) if (hasStreak(row, step)) hit = true;
  if (hasStreak(col, -1)) hit = true;
  b[i] = old;
  return hit;
}

function hasStreak(a: number[], step: number): boolean {
  let run = 1;
  for (let k = 1; k < a.length; k++) {
    if (isNumber(a[k]) && isNumber(a[k - 1]) && a[k] - a[k - 1] === step) { if (++run >= 3) return true; } else run = 1;
  }
  return false;
}

/** Fills the EMPTY cells without making any line. */
export function fillNoLines(b: number[], n: number, spec: SwapSpec, rng: Rng, cells?: number[]): number[] {
  const todo = cells ?? b.map((_, i) => i).filter((i) => b[i] === EMPTY);
  for (const i of shuffle(rng, todo)) {
    let v = randInt(rng, spec.lo, spec.hi);
    for (let t = 0; t < 40 && makesLine(b, n, spec.dir, i, v); t++) v = randInt(rng, spec.lo, spec.hi);
    if (spec.decoy !== null && rng() < 0.05 && !makesLine(b, n, spec.dir, i, spec.decoy)) v = spec.decoy;
    b[i] = v;
  }
  return b;
}

/**
 * A starting board: no ready-made lines and at least 3 swaps that work.
 * A few lines are planted with one number moved next door, so one swap fixes each.
 */
export function makeSwapBoard(spec: SwapSpec, rng: Rng): number[] {
  const { n, lo, hi, dir } = spec;
  let last: number[] = [];
  for (let attempt = 0; attempt < 300; attempt++) {
    const b = new Array<number>(n * n).fill(EMPTY);
    for (let put = 0, a = 0; a < 200 && put < Math.max(4, Math.round(n * n / 8)); a++) {
      const vertical = rng() < 0.5;
      const r = randInt(rng, 0, n - 1), c = randInt(rng, 0, n - 1);
      // Three cells: a row left to right, or a column top to bottom.
      const cells = [0, 1, 2].map((k) => (vertical ? (r + k) * n + c : r * n + c + k));
      if (vertical ? r + 2 >= n : c + 2 >= n) continue;
      const crossStarts: number[] = [], all: number[] = [];
      for (let s = lo; s + 2 <= hi; s++) { all.push(s); if (tenOf(s) !== tenOf(s + 2)) crossStarts.push(s); }
      const s = spec.mostlyCrossing && crossStarts.length && rng() < 0.6 ? crossStarts[randInt(rng, 0, crossStarts.length - 1)] : all[randInt(rng, 0, all.length - 1)];
      const down = vertical ? true : dir === 'down' || (dir === 'both' && rng() < 0.5);
      const vals = down ? [s + 2, s + 1, s] : [s, s + 1, s + 2];
      // Move one number out to the side.
      const q = randInt(rng, 0, 2);
      const qr = Math.floor(cells[q] / n), qc = cells[q] % n;
      const side = rng() < 0.5 ? 1 : -1;
      const sr = vertical ? qr : qr + side, sc = vertical ? qc + side : qc;
      if (sr < 0 || sc < 0 || sr >= n || sc >= n) continue;
      const out = sr * n + sc;
      if (cells.some((k) => b[k] !== EMPTY) || b[out] !== EMPTY) continue;
      cells.forEach((k, z) => { if (z !== q) b[k] = vals[z]; });
      b[out] = vals[q];
      put++;
    }
    fillNoLines(b, n, spec, rng);
    last = b;
    if (findLines(b, n, dir).length === 0 && goodSwaps(b, n, dir).length >= 3) return b;
  }
  return last;
}

export interface Settle {
  /** Each step: the lines that formed by themselves, and the board after they burst and refilled. */
  cascades: Array<{ lines: Line[]; board: number[]; fall: number[]; fresh: number[] }>;
  board: number[];
  /** True when the board had to be made fresh, because no swap was left. */
  remade: boolean;
}

/**
 * After a burst: tiles fall, new ones drop in without making lines, then any lines that
 * formed by themselves burst too (they give points but do not count). At least 2 swaps must remain.
 */
export function refillSwap(b: readonly number[], spec: SwapSpec, rng: Rng, bombs = 0): { board: number[]; fall: number[]; fresh: number[] } {
  const { n } = spec;
  const gone = b.map((v, i) => (v === EMPTY ? i : -1)).filter((i) => i >= 0);
  const col = collapse(b, n, gone);
  for (let t = 0; t < 120; t++) {
    const nb = col.board.slice();
    const spots = col.fresh.slice();
    for (let k = 0; k < bombs && spots.length; k++) nb[spots.splice(Math.floor(rng() * spots.length), 1)[0]] = BOMB;
    fillNoLines(nb, n, spec, rng, spots);
    if (goodSwaps(nb, n, spec.dir).length >= 2 || findLines(nb, n, spec.dir).length) return { board: nb, fall: col.fall, fresh: col.fresh };
  }
  const nb = col.board.slice();
  fillNoLines(nb, n, spec, rng, col.fresh);
  return { board: nb, fall: col.fall, fresh: col.fresh };
}

/** Runs lines that formed by themselves until the board is still, then checks that a swap is left. */
export function settle(b: readonly number[], spec: SwapSpec, rng: Rng): Settle {
  let board = b.slice();
  const cascades: Settle['cascades'] = [];
  for (let k = 0; k < 6; k++) {
    const lines = findLines(board, spec.n, spec.dir);
    if (!lines.length) break;
    const gone = new Set(lines.flatMap((l) => l.cells));
    const cleared = board.map((v, i) => (gone.has(i) ? EMPTY : v));
    const next = refillSwap(cleared, spec, rng);
    cascades.push({ lines, ...next });
    board = next.board;
  }
  if (findLines(board, spec.n, spec.dir).length === 0 && goodSwaps(board, spec.n, spec.dir).length >= 2) return { cascades, board, remade: false };
  return { cascades, board: makeSwapBoard(spec, rng), remade: true };
}
