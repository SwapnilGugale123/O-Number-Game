// Every response, burst and celebration lives here, so the games share them.
import { BOMB_TILE, INK, NEUTRAL_TILE, TEN, dark, tint } from '../data/theme';
import { reducedMotion } from './app';
import { el, gemSvg } from './dom';

/** The look of a number tile (from the design): a rounded block with a darker bottom edge. */
export function tileFace(v: number, z: number, opts: { neutral?: boolean; big?: boolean } = {}): string {
  const c = opts.neutral ? NEUTRAL_TILE : tint(v);
  const e = Math.max(3, Math.round(z * 0.06));
  // On big boards the digits get thicker so they stay clear.
  const weight = opts.big || z < 44 ? 700 : 600;
  return `background:${c};color:${INK};border-radius:${Math.round(z * 0.28)}px;width:${z}px;height:${z}px;padding-bottom:${e}px;font-size:${Math.round(z * (v > 99 ? 0.42 : 0.52))}px;font-weight:${weight};line-height:1;display:flex;align-items:center;justify-content:center;box-sizing:border-box;box-shadow:inset 0 -${e}px 0 ${dark(c, 0.13)}`;
}

export function bombFace(z: number): string {
  return `background:${BOMB_TILE.bg};border-radius:${Math.round(z * 0.28)}px;width:${z}px;height:${z}px;display:grid;place-items:center;box-sizing:border-box;box-shadow:inset 0 0 0 3px ${BOMB_TILE.ring}`;
}

/** Four kinds of burst, used in turn so they do not get stale: stars, smoke puffs, bolts, sparks. */
const SHAPES = [
  'clip-path:polygon(50% 0,63% 35%,100% 38%,71% 61%,81% 100%,50% 77%,19% 100%,29% 61%,0 38%,37% 35%);',
  'border-radius:50%;',
  'border-radius:4px;',
  'clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);',
];
let kind = 0;

/** Bursts tiles into particles of their own colour. points: [x, y, value] in the container. */
export function spray(box: HTMLElement, points: Array<[number, number, number]>, cs: number, big: boolean): void {
  if (reducedMotion()) return;
  const shape = SHAPES[kind++ % 4];
  const frag = document.createDocumentFragment();
  points.forEach(([x, y, v], k) => {
    const col = v < 0 ? BOMB_TILE.spark : tint(v);
    const m = big ? 12 : 8;
    for (let j = 0; j < m; j++) {
      const a = (Math.PI * 2 * j) / m + k * 0.4, D = cs * (0.8 + Math.random() * (big ? 1.5 : 0.9)), z = cs * (0.14 + Math.random() * 0.14);
      frag.append(el('div', { class: 'bit', style: `position:absolute;z-index:6;pointer-events:none;left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px;background:${j % 2 ? dark(col, 0.08) : TEN[(j + k * 3) % 11]};${shape}--dx:${Math.cos(a) * D}px;--dy:${Math.sin(a) * D}px;--r:${Math.round(Math.random() * 400)}deg` }));
    }
  });
  const holder = el('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:6' });
  holder.append(frag);
  box.append(holder);
  setTimeout(() => holder.remove(), 900);
}

/** Sparks along the whole line, for a run of 5 or more. */
export function sparkLine(box: HTMLElement, pts: Array<[number, number]>, cs: number): void {
  if (reducedMotion()) return;
  const holder = el('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:7' });
  for (let k = 0; k < pts.length - 1; k++) {
    for (let s = 0; s < 4; s++) {
      const t = s / 4, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t, z = cs * 0.16;
      const a = Math.random() * Math.PI * 2, D = cs * (0.4 + Math.random() * 0.6);
      holder.append(el('div', { class: 'bit', style: `position:absolute;left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px;background:#FFD36B;${SHAPES[0]}--dx:${Math.cos(a) * D}px;--dy:${Math.sin(a) * D}px;--r:200deg;animation-delay:${k * 40}ms` }));
    }
  }
  box.append(holder);
  setTimeout(() => holder.remove(), 1200);
}

/** "+50" flying up from the run. */
export function flyText(box: HTMLElement, x: number, y: number, text: string, size: number, color = '#5B4FA3'): void {
  const f = el('div', { class: 'fly', style: `position:absolute;z-index:7;pointer-events:none;left:${x}px;top:${y}px;font-size:${size}px;font-weight:700;color:${color};-webkit-text-stroke:7px #fff;paint-order:stroke fill;white-space:nowrap` }, text);
  box.append(f);
  setTimeout(() => f.remove(), 1050);
}

/** A gold flash at a point. */
export function goldFlash(box: HTMLElement, x: number, y: number, size: number): void {
  const f = el('div', { class: 'flash', style: `position:absolute;z-index:6;pointer-events:none;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(#FFE58F,rgba(255,211,107,0) 70%)` });
  box.append(f);
  setTimeout(() => f.remove(), 650);
}

/** A gem flies from a point to the gem counter. */
export function gemFly(box: HTMLElement, from: [number, number], to: [number, number], done: () => void): void {
  const g = el('div', { class: 'gemfly', style: `position:absolute;z-index:9;pointer-events:none;width:34px;height:34px;left:${from[0] - 17}px;top:${from[1] - 17}px;--dx:${to[0] - from[0] + 12}px;--dy:${to[1] - from[1]}px` });
  g.innerHTML = gemSvg('width:100%;height:100%');
  box.append(g);
  setTimeout(() => { g.remove(); done(); }, 960);
}

/** Confetti falling over the whole screen. Gold confetti for 3 stars. */
export function confetti(box: HTMLElement, H: number, gold = false, count = 26): HTMLElement {
  const holder = el('div', { style: 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1' });
  for (let i = 0; i < count; i++) {
    const col = gold ? ['#FFD36B', '#FFE58F', '#F2B53C', '#fff'][i % 4] : TEN[i % 11];
    holder.append(el('div', { class: 'conf', style: `position:absolute;top:0;left:${(i * 37) % 100}%;width:13px;height:13px;border-radius:${i % 2 ? '50%' : '4px'};background:${col};animation-delay:${((i * 13) % 20) / 10}s;--h:${H + 60}px` }));
  }
  box.append(holder);
  return holder;
}

/** Balloons rising, for a goal reached half-way. */
export function balloons(box: HTMLElement, H: number, u: number): void {
  if (reducedMotion()) return;
  const holder = el('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:1' });
  for (let i = 0; i < 5; i++) {
    const c = TEN[(i * 2 + 1) % 11];
    const b = document.createElement('div');
    b.innerHTML = `<svg class="rise" aria-hidden="true" viewBox="0 0 40 70" style="position:absolute;z-index:1;bottom:0;left:${[4, 84, 14, 92, 72][i]}%;width:${Math.round(38 * u)}px;height:${Math.round(66 * u)}px;margin-left:-14px;animation-delay:${i * 0.22}s;--h:${H + 80}px"><path d="M20 46q-4 8 0 14t-2 9" fill="none" stroke="#8C86AE" stroke-width="1.500"/><ellipse cx="20" cy="23" rx="17" ry="21" fill="${c}"/><path d="M16 48l4-5 4 5z" fill="${c}"/><ellipse cx="14" cy="15" rx="4" ry="6" fill="#fff" opacity=".6"/></svg>`;
    holder.append(b.firstElementChild!);
  }
  box.append(holder);
  setTimeout(() => holder.remove(), 4400);
}

/** Restarts a CSS animation class on an element. */
export function replay(e: Element, cls: string): void {
  e.classList.remove(cls);
  void (e as HTMLElement).offsetWidth;
  e.classList.add(cls);
}
