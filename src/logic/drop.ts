// Drop and Pop (and Swap It): tiles above a gap fall, new ones drop in.
import { BOMB, EMPTY, windows } from './board';
import type { Rng } from './rng';
import { randInt } from './rng';

export interface Collapse {
  board: number[];
  /** For each cell: how many rows its tile fell. For a new tile, how far above the board it starts (rows). */
  fall: number[];
  /** Cells that need a new tile. */
  fresh: number[];
}

/** Removes the gone cells and lets everything above fall. New cells are left EMPTY at the top. */
export function collapse(b: readonly number[], n: number, gone: readonly number[]): Collapse {
  const g = new Set(gone);
  const board = new Array<number>(n * n).fill(EMPTY);
  const fall = new Array<number>(n * n).fill(0);
  const fresh: number[] = [];
  for (let c = 0; c < n; c++) {
    const keep: number[] = [];
    for (let r = n - 1; r >= 0; r--) if (!g.has(r * n + c)) keep.push(r);
    const missing = n - keep.length;
    for (let k = 0; k < n; k++) {
      const y = n - 1 - k, i = y * n + c;
      if (k < keep.length) {
        board[i] = b[keep[k] * n + c];
        fall[i] = y - keep[k];
      } else {
        fresh.push(i);
        fall[i] = missing; // starts this many rows above
      }
    }
  }
  return { board, fall, fresh };
}

/** The 3 by 3 area around a bomb. */
export function blastArea(n: number, i: number): number[] {
  const r = Math.floor(i / n), c = i % n, out: number[] = [];
  for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (y >= 0 && x >= 0 && y < n && x < n) out.push(y * n + x);
  return out;
}

export interface RefillSpec {
  lo: number;
  hi: number;
  decoy: number | null;
  /** At least this many runs must exist afterwards. */
  minRuns: number;
}

/**
 * Puts new numbers into the fresh cells so at least minRuns runs exist.
 * Returns null when it cannot; the caller then refreshes the whole board.
 */
export function refillLine(board: readonly number[], n: number, fresh: readonly number[], spec: RefillSpec, rng: Rng, bombs = 0): number[] | null {
  for (let t = 0; t < 200; t++) {
    const b = board.slice();
    const spots = fresh.slice();
    for (let k = 0; k < bombs && spots.length; k++) b[spots.splice(Math.floor(rng() * spots.length), 1)[0]] = BOMB;
    for (const i of spots) b[i] = spec.decoy !== null && rng() < 0.06 ? spec.decoy : randInt(rng, spec.lo, spec.hi);
    if (windows(b, n).length >= spec.minRuns) return b;
  }
  return null;
}
