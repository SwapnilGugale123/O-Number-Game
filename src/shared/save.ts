// Progress, kept on this device in localStorage. If storage is blocked the game still runs,
// it just forgets when closed. The version number lets updates add fields without wiping progress.
import { BUILD_CARS, LEVELS, STARTER_CAR } from '../data/levels';
import type { SizeSetting } from '../logic/sizing';
import { compact, type AnswerRecord, type WeekTotal } from '../logic/stats';

const KEY = 'number-garage';
export const SAVE_VERSION = 1;

export type BoardGame = 'line' | 'drop' | 'swap';

export interface LevelResult {
  stars: number;
  best: number;
  bestStreak: number;
}

export interface GiantState {
  board: number[];
  /** Parts finished, by part index. */
  done: boolean[];
  /** The ten each part is about. */
  tens: number[];
  /** Part size the board was cut into. */
  part: number;
}

export interface SaveData {
  v: number;
  gems: number;
  /** Scratch cards he has had. */
  cards: number;
  /** Cars he owns (art keys). */
  cars: string[];
  /** The car he chose in the garage. */
  pick: string;
  levels: Record<BoardGame, Array<LevelResult | null>>;
  build: {
    /** Pieces won so far, by car number. */
    pieces: Record<number, number[]>;
    done: Array<LevelResult | null>;
  };
  giant: { line: GiantState | null; drop: GiantState | null; lineDone: boolean; dropDone: boolean };
  settings: { sound: boolean; allOpen: boolean; size: SizeSetting };
  records: AnswerRecord[];
  weeks: WeekTotal[];
  /** Seconds played, by day. */
  play: Record<string, number>;
  /** Moves the look on the menus each time he comes back from a game. */
  lookTick: number;
  /** The last stop opened on each map, so the car can drive to a new one. */
  seen: Record<string, number>;
}

function fresh(): SaveData {
  return {
    v: SAVE_VERSION,
    gems: 0,
    cards: 0,
    cars: [STARTER_CAR],
    pick: STARTER_CAR,
    levels: { line: LEVELS.map(() => null), drop: LEVELS.map(() => null), swap: LEVELS.map(() => null) },
    build: { pieces: {}, done: BUILD_CARS.map(() => null) },
    giant: { line: null, drop: null, lineDone: false, dropDone: false },
    settings: { sound: true, allOpen: false, size: 'auto' },
    records: [],
    weeks: [],
    play: {},
    lookTick: 0,
    seen: {},
  };
}

/** Fills in anything an older save is missing. Never drops what is there. */
export function migrate(raw: unknown): SaveData {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Partial<SaveData>;
  const out: SaveData = { ...base, ...o, v: SAVE_VERSION } as SaveData;
  out.levels = { ...base.levels, ...(o.levels ?? {}) };
  for (const g of ['line', 'drop', 'swap'] as BoardGame[]) {
    const arr = Array.isArray(out.levels[g]) ? out.levels[g].slice() : [];
    while (arr.length < LEVELS.length) arr.push(null);
    out.levels[g] = arr;
  }
  out.build = { ...base.build, ...(o.build ?? {}) };
  out.build.pieces = { ...(o.build?.pieces ?? {}) };
  const done = Array.isArray(out.build.done) ? out.build.done.slice() : [];
  while (done.length < BUILD_CARS.length) done.push(null);
  out.build.done = done;
  out.giant = { ...base.giant, ...(o.giant ?? {}) };
  out.settings = { ...base.settings, ...(o.settings ?? {}) };
  out.cars = Array.isArray(o.cars) && o.cars.length ? o.cars : base.cars;
  if (!out.cars.includes(STARTER_CAR)) out.cars.unshift(STARTER_CAR);
  if (!out.cars.includes(out.pick)) out.pick = out.cars[0];
  out.records = Array.isArray(o.records) ? o.records : [];
  out.weeks = Array.isArray(o.weeks) ? o.weeks : [];
  out.play = { ...(o.play ?? {}) };
  out.seen = { ...(o.seen ?? {}) };
  return out;
}

let data: SaveData = fresh();

export function loadSave(now = Date.now()): SaveData {
  try {
    const s = localStorage.getItem(KEY);
    data = migrate(s ? JSON.parse(s) : null);
  } catch {
    data = fresh();
  }
  const c = compact(data.records, data.weeks, now);
  data.records = c.records;
  data.weeks = c.weeks;
  return data;
}

export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage blocked or full: keep playing */ }
}

export function state(): SaveData { return data; }

export function resetAll(): void {
  const keepSettings = { ...data.settings, allOpen: false };
  data = fresh();
  data.settings = keepSettings;
  save();
}

/** The first level not yet finished (0-based); all levels when the grown-ups opened them. */
export function openUpTo(game: BoardGame | 'car'): number {
  if (data.settings.allOpen) return game === 'car' ? BUILD_CARS.length - 1 : LEVELS.length - 1;
  const list = game === 'car' ? data.build.done : data.levels[game];
  const i = list.findIndex((x) => !x);
  return i < 0 ? list.length - 1 : i;
}

export function levelsFinished(): number {
  let k = 0;
  for (const g of ['line', 'drop', 'swap'] as BoardGame[]) k += data.levels[g].filter(Boolean).length;
  return k + data.build.done.filter(Boolean).length;
}

export function totalStars(): number {
  let k = 0;
  for (const g of ['line', 'drop', 'swap'] as BoardGame[]) for (const r of data.levels[g]) k += r?.stars ?? 0;
  for (const r of data.build.done) k += r?.stars ?? 0;
  return k;
}

export function addRecord(r: AnswerRecord): void {
  data.records.push(r);
  save();
}
