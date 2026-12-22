// Colours, typeface and sizes, from the approved design files. No colour codes go in game code.
import type { Game } from '../logic/stats';

/** Tile colour by ten: index 0 is 0 to 9, 1 is the 10s, ... 10 is 100. */
export const TEN = ['#BFE0FF', '#D6C6FF', '#FFE58F', '#A6D1FF', '#FFC79E', '#A5E6CC', '#FFB0BC', '#D2EE96', '#EBB9F2', '#A2E6EE', '#FFD36B'];

/** The single neutral colour used from level 8, so he has to read the digits. */
export const NEUTRAL_TILE = '#DCD6F5';

export const INK = '#3B3561';
export const INK_SOFT = '#6A6390';
export const LINE_SOFT = '#C9C1F0';
export const STAR = { fill: '#FFD36B', line: '#F2B53C', empty: '#F0EDFA', emptyLine: '#D8D2EF' };
export const DOT_EMPTY = '#E1DDF3';
export const SHADOW = '0 6px 20px rgba(70,60,120,.10)';
export const HINT_RING = '#8E7FE0';
export const GO_GREEN = '#A8E6CF';
export const STICK = { band: '#D9536B', light: '#D79A5B', dark: '#A86B32', loose: '#C07F40' };
export const BOMB_TILE = { bg: '#FFF3D9', ring: '#FFD9A0', spark: '#FFB84D' };
export const PANEL = '#F1EEFB';
export const FONT = "Fredoka, 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif";

/** Each game's main colour (button, frame, scenery accents), and its light partner. */
export const ACCENT: Record<Game, [string, string]> = {
  line: ['#8E7FE0', '#E6E1FA'],
  drop: ['#6BAEE8', '#D3E8FB'],
  swap: ['#F08497', '#FFDDE2'],
  car: ['#5FBF97', '#D2F0E2'],
};

/** Drop and Pop's board is blue-white, so it is easy to tell from Line Up at a glance. */
export const BOARD_BG: Record<Game, string> = { line: '#fff', drop: '#F2F9FF', swap: '#fff', car: '#fff' };

export type Look = 'A' | 'B' | 'C' | 'D';
export const LOOKS: Look[] = ['A', 'B', 'C', 'D'];

/** The four looks. They take turns between stages, so the game never looks the same for long. */
export const LOOK: Record<Look, { name: string; sky: string; road: string; win: string }> = {
  A: { name: 'Racing track', sky: '#E3F4FD', road: '#C5CCE0', win: '#E3F4FD' },
  B: { name: 'Toy cars', sky: '#FFF1EC', road: '#BBD6F2', win: '#FFF1EC' },
  C: { name: 'Evening drive', sky: '#E4DBFB', road: '#B3A5E3', win: '#EEE8FD' },
  D: { name: 'Desert rally', sky: '#FFF5E0', road: '#EDC19C', win: '#FFF5E0' },
};

/** The look for a level: each game starts on a different look, and each level moves to the next. */
export function lookFor(game: Game, level: number): Look {
  const start = { line: 0, drop: 1, swap: 2, car: 3 }[game];
  return LOOKS[(start + level) % LOOKS.length];
}

export function tint(v: number): string {
  return TEN[Math.max(0, Math.min(10, Math.floor(v / 10)))];
}

/** A darker shade of a colour, for the bottom edge of a tile. */
export function dark(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - k))).join(',') + ')';
}

/** Cars: art key, name, wheel positions [x1, x2, y, size] in the 260 by 122 car drawing. */
export const CARS: Record<string, { name: string; wheels: [number, number, number, number] }> = {
  B: { name: 'Little car', wheels: [71, 195, 94, 48] },
  A: { name: 'Sports car', wheels: [62, 204, 94, 50] },
  E: { name: 'Police car', wheels: [64, 198, 94, 48] },
  D: { name: 'Monster truck', wheels: [60, 200, 84, 72] },
  G: { name: 'Racing car', wheels: [56, 208, 92, 56] },
  F: { name: 'Fire engine', wheels: [58, 206, 94, 48] },
  C: { name: 'Supercar', wheels: [61, 207, 94, 48] },
};
/** Garage order: the starter, then the six cars to build. */
export const CAR_ORDER = ['B', 'A', 'E', 'D', 'G', 'F', 'C'];
