// Points and stars.
import { SCORE } from '../data/levels';
import { crossesTen } from './numbers';

/** 10 per tile, plus 10 for each tile beyond three, plus 20 for crossing a ten. */
export function runPoints(values: readonly number[]): number {
  return values.length * SCORE.perTile + Math.max(0, values.length - 3) * SCORE.perExtraTile + (crossesTen(values as number[]) ? SCORE.crossTen : 0);
}

/** 1 for reaching the target, 2 for one extra run, 3 for two extra runs. */
export function starsFor(runs: number, target: number): number {
  if (runs >= target + 2) return 3;
  if (runs >= target + 1) return 2;
  if (runs >= target) return 1;
  return 0;
}
