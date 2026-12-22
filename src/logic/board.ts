// Boards for Line Up and Drop and Pop: making them, finding runs, judging a traced line.
import type { Dir } from '../data/levels';
import { crossesTen, hasTenSlip, tenOf } from './numbers';
import type { Rng } from './rng';
import { pick, randInt, shuffle } from './rng';

/** A burst tile leaves an empty space. */
export const EMPTY = 0;
/** A bomb tile. */
export const BOMB = -1;

/** The 8 straight directions, as [row step, column step]. */
export const DIRS8: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1],
];
/** Half of them: every straight line is found once. */
const DIRS4: ReadonlyArray<readonly [number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

export const isNumber = (v: number): boolean => v > 0;

/** Three tiles in a straight line whose numbers go up or down by one. */
export interface Window {
  cells: [number, number, number];
  cross: boolean;
}

/** Every run of three on the board (a run of four holds two of them). */
export function windows(b: readonly number[], n: number): Window[] {
  const out: Window[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const a = b[r * n + c];
      if (!isNumber(a)) continue;
      for (const [dr, dc] of DIRS4) {
        const r2 = r + dr * 2, c2 = c + dc * 2;
        if (r2 < 0 || r2 >= n || c2 < 0 || c2 >= n) continue;
        const i1 = (r + dr) * n + c + dc, i2 = r2 * n + c2;
        const v1 = b[i1], v2 = b[i2];
        const d = v1 - a;
        if ((d === 1 || d === -1) && v2 - v1 === d) {
          out.push({ cells: [r * n + c, i1, i2], cross: tenOf(a) !== tenOf(v2) });
        }
      }
    }
  }
  return out;
}

/** How many runs can be found without sharing a tile (a safe lower count). */
export function disjointCount(ws: readonly Window[]): number {
  const used = new Set<number>();
  let k = 0;
  for (const w of ws) {
    if (w.cells.some((i) => used.has(i))) continue;
    w.cells.forEach((i) => used.add(i));
    k++;
  }
  return k;
}

/** Does putting v at cell i make a run of three, and does that run cross a ten? */
function runsThrough(b: readonly number[], n: number, i: number, v: number): { any: boolean; plain: boolean } {
  const r = Math.floor(i / n), c = i % n;
  let any = false, plain = false;
  for (const [dr, dc] of DIRS4) {
    for (let k = -2; k <= 0; k++) {
      const vals: number[] = [];
      let ok = true;
      for (let s = 0; s < 3; s++) {
        const rr = r + dr * (k + s), cc = c + dc * (k + s);
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) { ok = false; break; }
        const x = rr === r && cc === c ? v : b[rr * n + cc];
        if (!isNumber(x)) { ok = false; break; }
        vals.push(x);
      }
      if (!ok) continue;
      const d = vals[1] - vals[0];
      if ((d === 1 || d === -1) && vals[2] - vals[1] === d) {
        any = true;
        if (!crossesTen(vals)) plain = true;
      }
    }
  }
  return { any, plain };
}

export interface LineBoardSpec {
  n: number;
  lo: number;
  hi: number;
  decoy: number | null;
  /** At least half of the runs must cross the ten. */
  mostlyCrossing: boolean;
  /** Runs that must exist. */
  minRuns: number;
  /** Runs that must exist without sharing tiles. */
  minDisjoint: number;
}

/** "About 10 on 6 by 6, and at least 20 on 10 by 10 and larger." */
export function minRunsFor(n: number): number {
  if (n <= 6) return 10;
  if (n === 7) return 12;
  if (n === 8) return 14;
  if (n < 10) return 16;
  return 20;
}

export interface BoardCheck {
  total: number;
  crossing: number;
  disjoint: number;
  ok: boolean;
}

export function checkLineBoard(b: readonly number[], spec: LineBoardSpec): BoardCheck {
  const ws = windows(b, spec.n);
  const crossing = ws.filter((w) => w.cross).length;
  const disjoint = disjointCount(ws);
  const hasDecoy = spec.decoy === null || b.includes(spec.decoy);
  const ok = ws.length >= spec.minRuns && disjoint >= spec.minDisjoint && (!spec.mostlyCrossing || crossing * 2 >= ws.length) && hasDecoy;
  return { total: ws.length, crossing, disjoint, ok };
}

/** Starts of runs of three that fit the numbers. */
function runStarts(lo: number, hi: number): { cross: number[]; plain: number[] } {
  const cross: number[] = [], plain: number[] = [];
  for (let s = lo; s + 2 <= hi; s++) (tenOf(s) !== tenOf(s + 2) ? cross : plain).push(s);
  return { cross, plain };
}

/** Writes a run into empty cells along a random straight line. Returns its cells, or null. */
function plant(b: number[], n: number, values: number[], rng: Rng, canUse: (i: number) => boolean): number[] | null {
  for (let t = 0; t < 60; t++) {
    const [dr, dc] = pick(rng, DIRS8);
    const r = randInt(rng, 0, n - 1), c = randInt(rng, 0, n - 1);
    const L = values.length;
    const r2 = r + dr * (L - 1), c2 = c + dc * (L - 1);
    if (r2 < 0 || r2 >= n || c2 < 0 || c2 >= n) continue;
    const cells: number[] = [];
    for (let k = 0; k < L; k++) cells.push((r + dr * k) * n + c + dc * k);
    if (!cells.every(canUse)) continue;
    cells.forEach((i, k) => { b[i] = values[k]; });
    return cells;
  }
  return null;
}

function runValues(s: number, len: number): number[] {
  return Array.from({ length: len }, (_, k) => s + k);
}

/**
 * A new board for Line Up or Drop and Pop. Runs are planted first, without sharing tiles,
 * then the rest is filled. On levels about crossing a ten, the fill avoids making runs that
 * stay inside one ten, so at least half of all runs cross it.
 */
export function makeLineBoard(spec: LineBoardSpec, rng: Rng): number[] {
  const { n, lo, hi, decoy } = spec;
  const starts = runStarts(lo, hi);
  const all = starts.cross.concat(starts.plain);
  let best: number[] | null = null, bestScore = -1;

  for (let attempt = 0; attempt < 60; attempt++) {
    const b = new Array<number>(n * n).fill(EMPTY);
    const planted = new Set<number>();
    const want = spec.minDisjoint + 1;
    let crossPlanted = 0;
    for (let a = 0; a < 400 && planted.size / 3 < want; a++) {
      const useCross = starts.cross.length > 0 && (spec.mostlyCrossing ? crossPlanted * 3 < (planted.size / 3 + 1) * 2 : rng() < 0.3);
      const s = useCross ? pick(rng, starts.cross) : pick(rng, starts.plain.length ? starts.plain : all);
      const len = s + 3 <= hi && rng() < 0.2 ? 4 : 3;
      const cells = plant(b, n, runValues(s, len), rng, (i) => b[i] === EMPTY);
      if (!cells) continue;
      cells.forEach((i) => planted.add(i));
      if (useCross) crossPlanted++;
    }

    // Fill the rest. Decoys are sprinkled in; they can never make a run.
    const free = shuffle(rng, b.map((_, i) => i).filter((i) => b[i] === EMPTY));
    let decoys = 0;
    const decoyTarget = decoy === null ? 0 : Math.max(1, Math.round((n * n) / 14));
    for (const i of free) {
      if (decoy !== null && decoys < decoyTarget && rng() < 0.22) { b[i] = decoy; decoys++; continue; }
      let v = randInt(rng, lo, hi);
      for (let t = 0; t < 8; t++) {
        const r = runsThrough(b, n, i, v);
        if (!(spec.mostlyCrossing && r.plain)) break;
        v = randInt(rng, lo, hi);
      }
      b[i] = v;
    }
    if (decoy !== null && !b.includes(decoy)) {
      const spare = b.map((_, i) => i).filter((i) => !planted.has(i));
      if (spare.length) b[pick(rng, spare)] = decoy;
    }

    // Too few runs in all: plant more over the filled cells.
    for (let k = 0; k < 30; k++) {
      const check = checkLineBoard(b, spec);
      if (check.total >= spec.minRuns) break;
      const s = spec.mostlyCrossing && starts.cross.length ? pick(rng, starts.cross) : pick(rng, all);
      const cells = plant(b, n, runValues(s, 3), rng, (i) => !planted.has(i) && b[i] !== decoy);
      cells?.forEach((i) => planted.add(i));
    }

    const check = checkLineBoard(b, spec);
    if (check.ok) return b;
    const score = Math.min(check.disjoint, spec.minDisjoint) * 100 + Math.min(check.total, spec.minRuns);
    if (score > bestScore) { best = b; bestScore = score; }
  }
  return best!;
}

/** Snaps a finger's offset to one of the 8 straight directions. */
export function snapDir(dy: number, dx: number): readonly [number, number] {
  const k = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  return [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]][k] as [number, number];
}

/** The straight line of cells from a start, stopping at the edge, an empty space or a bomb. */
export function lineFrom(b: readonly number[], n: number, start: number, dir: readonly [number, number], len: number): number[] {
  const out = [start];
  const r0 = Math.floor(start / n), c0 = start % n;
  for (let k = 1; k < len; k++) {
    const r = r0 + dir[0] * k, c = c0 + dir[1] * k;
    if (r < 0 || c < 0 || r >= n || c >= n) break;
    const i = r * n + c;
    if (!isNumber(b[i])) break;
    out.push(i);
  }
  return out;
}

export interface TraceResult {
  ok: boolean;
  /** He went from an x9 to the x0 of the same ten: play the ten-crossing animation. */
  slip: boolean;
  /** The numbers went down. */
  down: boolean;
  /** The run crosses a ten. */
  cross: boolean;
}

/** Judges the numbers he traced, in the order he traced them. */
export function judgeTrace(values: readonly number[], dir: Dir): TraceResult {
  const d = values.length > 1 ? values[1] - values[0] : 0;
  const steady = (d === 1 || d === -1) && values.every((v, i) => i === 0 || v - values[i - 1] === d);
  const rightWay = dir === 'both' || (dir === 'up' ? d === 1 : d === -1);
  const ok = values.length >= 3 && steady && rightWay;
  return { ok, slip: hasTenSlip(values as number[]), down: d === -1, cross: ok && crossesTen(values as number[]) };
}

/** One run he could trace, ordered from where he should start. Used for hints and the demo. */
export function findRun(b: readonly number[], n: number, dir: Dir): number[] | null {
  const ws = windows(b, n);
  if (!ws.length) return null;
  const w = ws.find((x) => x.cross) ?? ws[0];
  const cells = w.cells.slice();
  const up = b[cells[1]] > b[cells[0]];
  if ((dir === 'up' && !up) || (dir === 'down' && up)) cells.reverse();
  return cells;
}
