// Small helpers for building the screens.
import { CARS, INK, SHADOW, STAR } from '../data/theme';

type Attrs = Record<string, string | number | boolean | undefined | null | EventListener>;

/** Makes an element: el('div', { class: 'x', style: '...' }, child, 'text'). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: Array<Node | string | null | undefined | false>): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style') e.style.cssText = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}

/** Makes SVG from markup. */
export function svg(markup: string, attrs: Record<string, string> = {}): SVGSVGElement {
  const wrap = document.createElement('div');
  wrap.innerHTML = markup;
  const s = wrap.firstElementChild as SVGSVGElement;
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  return s;
}

/** Absolute box: left, top, width, height in px. */
export function box(x: number, y: number, w: number, h: number): string {
  return `position:absolute;box-sizing:border-box;left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
}

export const STAR_PATH = 'M20 4l5 10.500 11.500 1.500-8.500 8 2.200 11.500L20 30l-10.200 5.500L12 24l-8.500-8L15 14.500z';
export const HAND_PATH = 'M22 41V11a7 7 0 0 1 14 0v20l14 4q7 2 6 10l-2 14q-2 13-16 13h-6q-9 0-14-8L6 46q-3-6 2-8 4-2 8 2z';

export function starSvg(on: boolean, style = 'width:100%;height:100%', stroke = 3): string {
  return `<svg aria-hidden="true" viewBox="0 0 40 40" style="${style}"><path d="${STAR_PATH}" fill="${on ? STAR.fill : STAR.empty}" stroke="${on ? STAR.line : STAR.emptyLine}" stroke-width="${stroke}" stroke-linejoin="round"/></svg>`;
}

export function gemSvg(style: string): string {
  return `<svg aria-hidden="true" viewBox="0 0 40 40" style="${style}"><use href="#gem" width="40" height="40"/></svg>`;
}

export function handSvg(style: string, cls = ''): SVGSVGElement {
  return svg(`<svg class="${cls}" aria-hidden="true" viewBox="0 0 60 76" style="${style}"><path d="${HAND_PATH}" fill="#fff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/></svg>`);
}

/** A car with its wheels. `spin` turns the wheels. `dark` draws the outline only. */
export function carSvg(key: string, style: string, opts: { spin?: boolean; dark?: boolean; flames?: boolean } = {}): SVGSVGElement {
  const w = CARS[key].wheels, d = w[3], o = -d / 2;
  const wheel = (x: number) => `<g transform="translate(${x} ${w[2]})"><g class="${opts.spin ? 'spin' : ''}"><use href="#wheel" x="${o}" y="${o}" width="${d}" height="${d}"/></g></g>`;
  const flames = opts.flames ? `<g class="flame"><path d="M8 70 L-46 60 Q-30 74 -54 80 Q-28 84 -44 98 L8 86z" fill="#FFB84D"/><path d="M8 74 L-24 70 Q-14 78 -30 82 Q-14 86 -22 94 L8 84z" fill="#FFE58F"/></g>` : '';
  return svg(`<svg aria-hidden="true" viewBox="0 0 260 122" style="display:block;overflow:visible;${opts.dark ? 'filter:brightness(0);opacity:.16;' : ''}${style}">${flames}<use href="#car${key}" width="260" height="122"/>${wheel(w[0])}${wheel(w[1])}</svg>`);
}

/** A round white button with an icon, from the design. */
export function roundButton(label: string, icon: string, size: number, onClick: () => void, bg = '#fff'): HTMLButtonElement {
  const b = el('button', { type: 'button', 'aria-label': label, style: `flex:none;width:${size}px;height:${size}px;padding:0;border:0;border-radius:50%;background:${bg};display:grid;place-items:center;box-shadow:${SHADOW}` });
  b.innerHTML = icon;
  b.addEventListener('click', onClick);
  return b;
}

export const ICON = {
  back: `<svg aria-hidden="true" viewBox="0 0 32 32" width="54%" height="54%" fill="none" stroke="${INK}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L10 16l10 10"/></svg>`,
  speaker: `<svg aria-hidden="true" viewBox="0 0 32 32" width="56%" height="56%"><path d="M4 12h5l7-6v20l-7-6H4z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M21 11q4 5 0 10M25.500 7.500q7 8.500 0 17" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
  soundOn: `<svg aria-hidden="true" viewBox="0 0 32 32" width="54%" height="54%"><path d="M4 12h5l7-6v20l-7-6H4z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M21 12q3 4 0 8M25 9q6 7 0 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
  soundOff: `<svg aria-hidden="true" viewBox="0 0 32 32" width="54%" height="54%"><path d="M4 12h5l7-6v20l-7-6H4z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M21 12l8 8M29 12l-8 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
  again: `<svg aria-hidden="true" viewBox="0 0 32 32" width="52%" height="52%" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M26 16a10 10 0 1 1-3-7M24 3v7h-7"/></svg>`,
  next: `<svg aria-hidden="true" viewBox="0 0 32 32" width="52%" height="52%"><path d="M11 7l14 9-14 9z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`,
  lock: `<svg aria-hidden="true" viewBox="0 0 32 32" width="100%" height="100%"><path d="M10 14v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#A9A2CE" stroke-width="3.500" stroke-linecap="round"/><rect x="7" y="14" width="18" height="14" rx="4" fill="#A9A2CE"/><circle cx="16" cy="21" r="2.500" fill="#fff"/></svg>`,
  flag: `<svg aria-hidden="true" viewBox="0 0 64 64" width="70%" height="70%"><path d="M14 6v54" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><g class="flagwave"><path d="M16 8h38v28H16z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M16 8h9.500v7H16zM35 8h9.500v7H35zM25.500 15H35v7h-9.500zM44.500 15H54v7h-9.500zM16 22h9.500v7H16zM35 22h9.500v7H35zM25.500 29H35v7h-9.500zM44.500 29H54v7h-9.500z" fill="${INK}"/></g></svg>`,
  grownUps: `<svg aria-hidden="true" viewBox="0 0 32 32" width="60%" height="60%"><circle cx="16" cy="16" r="4.500" fill="none" stroke="#A9A2CE" stroke-width="3"/><path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.500 7.500l3 3M21.500 21.500l3 3M7.500 24.500l3-3M21.500 10.500l3-3" stroke="#A9A2CE" stroke-width="3" stroke-linecap="round"/></svg>`,
  trophy: `<svg aria-hidden="true" viewBox="0 0 40 40" style="width:100%;height:100%"><path d="M11 6h18v10a9 9 0 0 1-18 0zM11 9H5q0 9 7 10M29 9h6q0 9-7 10" fill="#FFE58F" stroke="#E5B04A" stroke-width="2.500" stroke-linejoin="round"/><path d="M17 25h6v5h5v5H12v-5h5z" fill="#E5B04A"/></svg>`,
};

/** A press that must be held, for the grown-ups button. Calls back after `ms`. */
export function holdToOpen(target: HTMLElement, ms: number, onOpen: () => void, onProgress?: (on: boolean) => void): void {
  let t: number | undefined;
  const stop = () => { if (t !== undefined) { clearTimeout(t); t = undefined; onProgress?.(false); } };
  target.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stop();
    onProgress?.(true);
    t = window.setTimeout(() => { t = undefined; onProgress?.(false); onOpen(); }, ms);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => target.addEventListener(ev, stop));
}
