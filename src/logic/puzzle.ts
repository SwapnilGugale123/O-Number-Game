// Jigsaw pieces for Build a Car (from the approved design, made to work for any grid).
import { makeRng } from './rng';

export interface Grid {
  cols: number;
  rows: number;
  /** Tab direction (+1 or -1) of each inside horizontal edge, [row][col]. */
  h: number[][];
  /** Tab direction of each inside vertical edge, [row][col]. */
  v: number[][];
}

export function makeGrid(cols: number, rows: number, seed: number): Grid {
  const rng = makeRng(seed);
  const s = () => (rng() < 0.5 ? 1 : -1);
  return {
    cols, rows,
    h: Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, s)),
    v: Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, s)),
  };
}

/** One edge: a straight side with a round tab pushed out by (nx, ny). */
function edge(x0: number, y0: number, x1: number, y1: number, nx: number, ny: number): string {
  const p = (t: number, k: number) => `${(x0 + (x1 - x0) * t + nx * k).toFixed(1)} ${(y0 + (y1 - y0) * t + ny * k).toFixed(1)}`;
  if (!nx && !ny) return 'L' + p(1, 0);
  return 'L' + p(0.38, 0) + 'C' + p(0.47, 0.05) + ' ' + p(0.27, 1) + ' ' + p(0.5, 1) + 'C' + p(0.73, 1) + ' ' + p(0.53, 0.05) + ' ' + p(0.62, 0) + 'L' + p(1, 0);
}

/** The outline of piece i in a w by h picture. */
export function piecePath(g: Grid, i: number, w: number, h: number): string {
  const c = i % g.cols, r = Math.floor(i / g.cols), a = w / g.cols, b = h / g.rows, m = Math.min(a, b) * 0.24, x = c * a, y = r * b;
  const t = r ? g.h[r - 1][c] * m : 0;
  const bt = r < g.rows - 1 ? g.h[r][c] * m : 0;
  const l = c ? g.v[r][c - 1] * m : 0;
  const rt = c < g.cols - 1 ? g.v[r][c] * m : 0;
  return 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + edge(x, y, x + a, y, 0, t) + edge(x + a, y, x + a, y + b, rt, 0) + edge(x + a, y + b, x, y + b, 0, bt) + edge(x, y + b, x, y, l, 0) + 'Z';
}
