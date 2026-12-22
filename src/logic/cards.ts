// Build a Car: the three number cards to put in order.
import { crossesTen, tenOf } from './numbers';
import type { Rng } from './rng';
import { pick, randInt, shuffle } from './rng';
import type { Skill } from './stats';
import { BUILD_CARS } from '../data/levels';

export interface Question {
  /** The cards, jumbled. Four on decoy questions; one of them stays unused. */
  cards: number[];
  /** The order he must make, slot by slot. */
  want: number[];
  dir: 'up' | 'down';
  decoy: number | null;
  skills: Skill[];
}

type Kind = 'inside' | 'cross' | 'crossDecoy' | 'down' | 'apartUp' | 'apartDown';

function neighbours(s: number, dir: 'up' | 'down'): number[] {
  const v = [s, s + 1, s + 2];
  return dir === 'up' ? v : v.reverse();
}

/** A start whose three numbers stay inside one ten. */
function insideStart(rng: Rng, max: number): number {
  for (;;) {
    const s = randInt(rng, 11, max - 2);
    if (tenOf(s) === tenOf(s + 2)) return s;
  }
}

/** A start whose three numbers cross a ten (58 59 60, or 98 99 100). */
function crossStart(rng: Rng, max: number): number {
  const ten = randInt(rng, 2, Math.floor(max / 10)) * 10;
  // When the ten is the largest number allowed (30 on car 1, or 100), the three must end on it: 28 29 30.
  return ten >= max ? ten - 2 : ten - randInt(rng, 1, 2);
}

/** Three numbers that are not neighbours, such as 47, 62, 58. */
function apart(rng: Rng, flipped: boolean, max: number): number[] {
  for (;;) {
    let v: number[];
    if (flipped) {
      // A pair with the digits swapped, such as 36 and 63, and one more number.
      const a = randInt(rng, 1, 8), b = randInt(rng, a + 1, 9);
      const x = a * 10 + b, y = b * 10 + a;
      const z = randInt(rng, Math.max(11, Math.min(x, y) - 8), Math.min(99, Math.max(x, y) + 8));
      v = [x, y, z];
    } else {
      const base = randInt(rng, 11, Math.max(11, Math.min(75, max - 24)));
      v = [0, 0, 0].map(() => randInt(rng, base, base + 24));
    }
    const s = v.slice().sort((p, q) => p - q);
    if (s[0] >= 11 && s[2] <= max && s[1] - s[0] >= 2 && s[2] - s[1] >= 2) return v;
  }
}

function kindFor(car: number, index: number, rng: Rng): Kind {
  switch (car) {
    case 0: return index < 5 ? 'inside' : 'cross';
    case 1: return index % 2 ? 'crossDecoy' : 'cross';
    case 2: return 'down';
    case 3: return 'apartUp';
    case 4: return 'apartDown';
    default: return pick(rng, ['inside', 'cross', 'crossDecoy', 'down', 'apartUp', 'apartDown'] as Kind[]);
  }
}

/** The question for piece number `index` of car number `car` (0 to 5). */
export function makeQuestion(car: number, index: number, rng: Rng): Question {
  const kind = kindFor(car, index, rng);
  const max = BUILD_CARS[Math.min(car, BUILD_CARS.length - 1)].max;
  let want: number[], dir: 'up' | 'down' = 'up', decoy: number | null = null, skills: Skill[];
  switch (kind) {
    case 'inside':
      want = neighbours(insideStart(rng, max), 'up'); skills = ['inside']; break;
    case 'cross':
      want = neighbours(crossStart(rng, max), 'up'); skills = ['cross']; break;
    case 'crossDecoy': {
      // 58 59 60, plus 50: the x0 of the same ten, to catch the 59-to-50 mistake.
      const s = crossStart(rng, max);
      want = neighbours(s, 'up');
      const nine = want.find((v) => v % 10 === 9)!;
      decoy = nine - 9;
      skills = ['cross']; break;
    }
    case 'down': {
      const s = index % 2 === 0 ? crossStart(rng, max) : insideStart(rng, max);
      dir = 'down'; want = neighbours(s, 'down');
      skills = crossesTen(want) ? ['down', 'cross'] : ['down']; break;
    }
    case 'apartUp':
      want = apart(rng, false, max).sort((a, b) => a - b); skills = ['compare']; break;
    case 'apartDown':
      dir = 'down'; want = apart(rng, index % 2 === 0, max).sort((a, b) => b - a); skills = ['compare']; break;
  }
  const pool = decoy === null ? want.slice() : want.concat(decoy);
  let cards = shuffle(rng, pool);
  for (let t = 0; t < 10 && cards.slice(0, want.length).join() === want.join(); t++) cards = shuffle(rng, pool);
  return { cards, want, dir, decoy, skills };
}

/** Slots holding the wrong card. `placed` is the card value in each slot. */
export function wrongSlots(placed: readonly number[], want: readonly number[]): number[] {
  return want.map((v, i) => (placed[i] === v ? -1 : i)).filter((i) => i >= 0);
}
