// Every level value lives here, so levels can be changed without touching game code.
// See README.md, "Changing levels".

export type Dir = 'up' | 'down' | 'both';

/** Where the numbers on a board come from. */
export type Range =
  | { kind: 'fixed'; lo: number; hi: number; ten: number | null }
  /** "Around a ten": 4 numbers below it to 2 above, the ten picked at random from the list. */
  | { kind: 'around'; tens: number[] };

export interface BoardSize {
  /** Tiles across and down. */
  size: number;
  /** Runs needed to finish the level. */
  runs: number;
}

export interface LevelDef {
  range: Range;
  dir: Dir;
  /** Put the x0 of the same ten on the board (50 on a board about 57 to 62). */
  decoy: boolean;
  /** Seconds before a hint glows. null: no hints. */
  hintAfter: number | null;
  phone: BoardSize;
  big: BoardSize;
  /** At least half of the runs on the board must cross the ten. */
  mostlyCrossing: boolean;
}

const ANY_TEN = [20, 30, 40, 50, 60, 70, 80, 90];
const ANY_TEN_TO_100 = [20, 30, 40, 50, 60, 70, 80, 90, 100];

/** Levels 1 to 10, shared by Line Up, Drop and Pop and Swap It. */
export const LEVELS: LevelDef[] = [
  { range: { kind: 'fixed', lo: 51, hi: 57, ten: null }, dir: 'up', decoy: false, hintAfter: 5, phone: { size: 6, runs: 3 }, big: { size: 10, runs: 4 }, mostlyCrossing: false },
  { range: { kind: 'fixed', lo: 56, hi: 62, ten: 60 }, dir: 'up', decoy: true, hintAfter: 5, phone: { size: 6, runs: 4 }, big: { size: 10, runs: 5 }, mostlyCrossing: true },
  { range: { kind: 'around', tens: [30, 40] }, dir: 'up', decoy: true, hintAfter: 7, phone: { size: 6, runs: 5 }, big: { size: 10, runs: 6 }, mostlyCrossing: true },
  { range: { kind: 'around', tens: ANY_TEN }, dir: 'up', decoy: true, hintAfter: 10, phone: { size: 6, runs: 5 }, big: { size: 12, runs: 7 }, mostlyCrossing: true },
  { range: { kind: 'fixed', lo: 51, hi: 57, ten: null }, dir: 'down', decoy: false, hintAfter: 7, phone: { size: 7, runs: 5 }, big: { size: 12, runs: 7 }, mostlyCrossing: false },
  { range: { kind: 'around', tens: ANY_TEN }, dir: 'down', decoy: true, hintAfter: 10, phone: { size: 7, runs: 6 }, big: { size: 12, runs: 8 }, mostlyCrossing: true },
  { range: { kind: 'fixed', lo: 94, hi: 100, ten: 100 }, dir: 'up', decoy: true, hintAfter: 15, phone: { size: 7, runs: 6 }, big: { size: 14, runs: 8 }, mostlyCrossing: true },
  { range: { kind: 'around', tens: ANY_TEN_TO_100 }, dir: 'up', decoy: true, hintAfter: null, phone: { size: 8, runs: 7 }, big: { size: 14, runs: 9 }, mostlyCrossing: true },
  { range: { kind: 'around', tens: ANY_TEN_TO_100 }, dir: 'down', decoy: true, hintAfter: null, phone: { size: 8, runs: 7 }, big: { size: 16, runs: 10 }, mostlyCrossing: true },
  { range: { kind: 'around', tens: ANY_TEN_TO_100 }, dir: 'both', decoy: true, hintAfter: null, phone: { size: 8, runs: 8 }, big: { size: 16, runs: 10 }, mostlyCrossing: true },
];

/** From this level on, all tiles share one colour so he has to read the digits. */
export const SINGLE_COLOUR_FROM_LEVEL = 8;

/** Only the first level of each game shows the demo hand. */
export const DEMO_LEVEL = 1;

/** Smallest tile, in CSS pixels. */
export const MIN_TILE = { touch: 40, mouse: 32 };

/** Giant board: opens after level 10 in Line Up and Drop and Pop. */
export const GIANT: { size: number; runsPerPart: number; dir: Dir; hintAfter: number; tens: number[]; maxPart: number } = {
  size: 25,
  runsPerPart: 3,
  dir: 'both',
  hintAfter: 12,
  tens: [20, 30, 40, 50, 60, 70, 80, 90, 100],
  /** Largest part shown at once, in tiles. */
  maxPart: 10,
};

/** Build a Car: six cars to win. Pieces are cols x rows. */
export interface CarDef {
  /** Key of the car art (see src/shared/art.ts). */
  art: string;
  cols: number;
  rows: number;
  /** Bundles and loose sticks under the number on the cards. */
  sticks: boolean;
}

export const BUILD_CARS: CarDef[] = [
  { art: 'A', cols: 4, rows: 4, sticks: true }, // 1 Sports car
  { art: 'E', cols: 4, rows: 4, sticks: true }, // 2 Police car
  { art: 'D', cols: 5, rows: 4, sticks: true }, // 3 Monster truck
  { art: 'G', cols: 5, rows: 4, sticks: false }, // 4 Racing car
  { art: 'F', cols: 6, rows: 5, sticks: false }, // 5 Fire engine
  { art: 'C', cols: 6, rows: 5, sticks: false }, // 6 Supercar
];

/** Seconds before the next correct card glows in Build a Car (after two wrong tries it glows at once). */
export const CAR_HINT_AFTER = 10;

/** The car he starts with, so the garage is never empty. */
export const STARTER_CAR = 'B';

/** Points. */
export const SCORE = {
  perTile: 10,
  perExtraTile: 10,
  crossTen: 20,
  bombPerTile: 5,
  autoPerTile: 5,
  carFirstTry: 50,
  carLater: 30,
};

/** Gems (from the approved designs). */
export const GEMS = {
  perCrossing: 1,
  winClean: 5,
  winWithMistakes: 3,
  everyFourthPiece: 1,
  scratch: [5, 10, 15],
  /** Every third scratch card holds a car he does not have yet (outside Build a Car). */
  carEveryNthCard: 3,
};
