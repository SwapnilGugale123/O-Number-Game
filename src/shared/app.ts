// Moving between screens.
import type { BoardGame } from './save';

export type Route =
  | { name: 'home' }
  | { name: 'levels'; game: BoardGame | 'car' }
  | { name: 'garage' }
  | { name: 'play'; game: BoardGame; level: number }
  | { name: 'giant'; game: 'line' | 'drop' }
  | { name: 'car'; level: number }
  | { name: 'grownups' };

export interface Screen {
  el: HTMLElement;
  /** Places everything for the current size. Called on start and whenever the window changes. */
  layout(W: number, H: number): void;
  destroy(): void;
}

export interface App {
  root: HTMLElement;
  W: number;
  H: number;
  /** A finger (true) or a mouse (false): decides the smallest tile. */
  touch: boolean;
  go(r: Route): void;
}

let current: App | null = null;
export function setApp(a: App): void { current = a; }
export function app(): App { return current!; }

/** Timers that stop when the screen closes. */
export class Timers {
  private list: number[] = [];
  after(ms: number, fn: () => void): number {
    const t = window.setTimeout(() => { this.list = this.list.filter((x) => x !== t); fn(); }, ms);
    this.list.push(t);
    return t;
  }
  cancel(t: number | undefined): void {
    if (t === undefined) return;
    clearTimeout(t);
    this.list = this.list.filter((x) => x !== t);
  }
  clear(): void { this.list.forEach(clearTimeout); this.list = []; }
}

export const reducedMotion = (): boolean => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};
