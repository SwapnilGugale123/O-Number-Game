// Which board size to use, from the space the board has, not from the device name.
import type { LevelDef } from '../data/levels';
import { MIN_TILE } from '../data/levels';

/** Smallest board of the iPad and laptop column. */
const BIG_COLUMN_FROM = 10;

export type SizeSetting = 'auto' | 'smaller' | 'larger';

export interface Choice {
  n: number;
  runs: number;
}

/**
 * Picks the board for a level.
 * `space` is the width (and height) in pixels the tiles can fill.
 */
export function chooseBoard(level: LevelDef, space: number, touch: boolean, setting: SizeSetting = 'auto'): Choice {
  const c = pickSize(level, space, touch, setting);
  return { n: c.n, runs: Math.min(c.runs, maxRunsFor(c.n)) };
}

/** Small boards cannot hold many runs that do not share tiles (target + 2 of them must fit). */
export function maxRunsFor(n: number): number {
  if (n >= 7) return 99;
  if (n === 6) return 6;
  if (n === 5) return 4;
  return 2;
}

function pickSize(level: LevelDef, space: number, touch: boolean, setting: SizeSetting): Choice {
  const min = touch ? MIN_TILE.touch : MIN_TILE.mouse;
  const fits = (n: number) => space / n >= min;
  const { phone, big } = level;
  // The column is chosen by space: room for a 10 by 10 board means the iPad and laptop column.
  const bigColumn = setting !== 'smaller' && fits(BIG_COLUMN_FROM);
  if (bigColumn) {
    if (setting === 'larger') for (let n = Math.min(16, big.size + 2); n > big.size; n--) if (fits(n)) return { n, runs: big.runs };
    // Too big for this screen: the largest size that fits.
    for (let n = big.size; n > phone.size; n--) if (fits(n)) return { n, runs: n <= 8 ? phone.runs : big.runs };
  }
  if (setting === 'larger') for (let n = Math.min(8, phone.size + 2); n > phone.size; n--) if (fits(n)) return { n, runs: phone.runs };
  for (let n = phone.size; n >= 4; n--) if (fits(n)) return { n, runs: phone.runs };
  return { n: 4, runs: phone.runs };
}
