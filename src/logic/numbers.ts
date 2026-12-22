// Small number helpers shared by all games.
import type { LevelDef } from '../data/levels';
import type { Rng } from './rng';
import { pick } from './rng';

export const tenOf = (v: number): number => Math.floor(v / 10);

/** True when the numbers do not all sit in the same ten (58, 59, 60). */
export function crossesTen(values: number[]): boolean {
  return values.some((v) => tenOf(v) !== tenOf(values[0]));
}

/** The mistake the game watches for: an x9 followed by the x0 of the same ten (59 then 50). */
export function isTenSlip(a: number, b: number): boolean {
  return a % 10 === 9 && b === a - 9;
}

export function hasTenSlip(values: number[]): boolean {
  for (let i = 1; i < values.length; i++) if (isTenSlip(values[i - 1], values[i])) return true;
  return false;
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** 58 -> "fifty-eight", for the voice. */
export function numberWords(v: number): string {
  if (v === 100) return 'one hundred';
  if (v < 20) return ONES[v];
  const t = TENS[tenOf(v)];
  return v % 10 ? `${t}-${ONES[v % 10]}` : t;
}

export interface NumberSet {
  lo: number;
  hi: number;
  /** The ten the board is about, or null when it stays inside one ten. */
  ten: number | null;
  /** The x0 of the same ten, put on the board to catch the 59-to-50 mistake. */
  decoy: number | null;
}

/** "Around a ten" means 4 numbers below it to 2 above. Around 30 is 26 to 32. Nothing goes past 100. */
export function aroundTen(ten: number): { lo: number; hi: number } {
  if (ten >= 100) return { lo: 94, hi: 100 };
  return { lo: ten - 4, hi: ten + 2 };
}

/** Picks the numbers for one board. The ten is picked at random, so a replay is a new board. */
export function numbersFor(level: LevelDef, rng: Rng): NumberSet {
  const r = level.range;
  if (r.kind === 'fixed') {
    return { lo: r.lo, hi: r.hi, ten: r.ten, decoy: level.decoy && r.ten ? r.ten - 10 : null };
  }
  const ten = pick(rng, r.tens);
  const { lo, hi } = aroundTen(ten);
  return { lo, hi, ten, decoy: level.decoy ? ten - 10 : null };
}
