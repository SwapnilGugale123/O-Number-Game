// The ten-crossing animation: why 59 becomes 60. Built once, used by all four games.
//
// 1. A large 59, the tens and ones digits on separate flip panels. Below: 5 bundles and 9 loose sticks.
// 2. One more stick flies in: ten loose sticks.
// 3. The ten sticks snap together with a flash...
// 4. ...into a sixth bundle. At the same moment the 5 flips to 6 and the 9 flips to 0.
// 5. A large 60, with 6 bundles and no loose sticks.
// Backwards (60 to 59): a bundle opens into ten sticks and one leaves. 99 to 100: the tenth bundle forms.
// About 3 seconds. A tap closes it.
import { INK, STICK, dark, tint } from '../data/theme';
import { numberWords } from '../logic/numbers';
import { Timers, reducedMotion } from './app';
import { sfx } from './audio';
import { el } from './dom';
import { goldFlash, replay } from './effects';
import { say } from './speech';

export interface Sizes { W: number; H: number }

export function playTenCrossing(host: HTMLElement, from: number, to: number, size: Sizes, onDone: () => void): void {
  const T = new Timers();
  const calm = reducedMotion();
  const forward = to > from;
  const W = Math.min(size.W - 32, 520), digitH = Math.min(150, size.H * 0.2, W * 0.36);
  const veil = el('div', { role: 'dialog', 'aria-label': `${from} to ${to}`, class: 'fade', style: 'position:absolute;inset:0;z-index:40;background:rgba(59,53,97,.42);display:grid;place-items:center;touch-action:none' });
  const card = el('div', { class: 'appear', style: `position:relative;width:${W}px;padding:${Math.round(W * 0.06)}px ${Math.round(W * 0.05)}px;box-sizing:border-box;border-radius:32px;background:#fff;box-shadow:0 0 0 10px rgba(255,255,255,.55),0 18px 50px rgba(40,30,90,.3);display:flex;flex-direction:column;align-items:center;gap:${Math.round(W * 0.06)}px` });

  // The number on flip panels.
  const digits = el('div', { style: 'display:flex;gap:10px;justify-content:center;perspective:600px' });
  const panel = (txt: string, v: number, hidden = false) => {
    const p = el('div', { class: 'tc-panel', style: panelStyle(v, digitH) + (hidden ? ';display:none' : '') }, txt);
    digits.append(p);
    return p;
  };
  const hundreds = to === 100 || from === 100 ? panel(from === 100 ? '1' : '', from, from !== 100) : null;
  const fs = String(from).padStart(2, '0');
  const tens = panel(from === 100 ? '0' : fs[0], from);
  const ones = panel(from === 100 ? '0' : fs[1], from);

  // Bundles of ten and loose sticks.
  const bw = Math.max(12, Math.min(22, (W * 0.5) / 10 - 4)), bh = Math.round(bw * 2.6), sw = Math.max(4, Math.round(bw * 0.3));
  const bundles = el('div', { style: `display:flex;gap:4px;align-items:flex-end;min-height:${bh}px` });
  const loose = el('div', { style: `position:relative;display:flex;gap:${Math.round(sw * 0.7)}px;align-items:flex-end;min-height:${bh}px;min-width:${(sw * 1.7) * 10}px` });
  const sticks = el('div', { style: 'display:flex;gap:18px;align-items:flex-end;justify-content:center;flex-wrap:wrap' }, bundles, loose);
  const bundle = () => el('div', { style: bundleStyle(bw, bh) });
  const stick = () => el('div', { class: 'tc-stick', style: `width:${sw}px;height:${bh}px;border-radius:3px;background:${STICK.loose};box-shadow:inset -1px 0 0 ${STICK.dark}` });
  for (let k = 0; k < Math.floor(from / 10); k++) bundles.append(bundle());
  for (let k = 0; k < from % 10; k++) loose.append(stick());

  card.append(digits, sticks);
  veil.append(card);
  host.append(veil);
  say(forward ? `${cap(numberWords(from))}, and one more. ${cap(numberWords(to))}!` : `${cap(numberWords(from))}, take away one. ${cap(numberWords(to))}!`);

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    T.clear();
    veil.remove();
    onDone();
  };
  veil.addEventListener('pointerdown', (e) => { e.stopPropagation(); close(); });

  const turnDigits = () => {
    const ts = String(to).padStart(2, '0');
    const newT = to === 100 ? '0' : ts[0], newO = to === 100 ? '0' : ts[1];
    const swap = () => {
      [tens, ones, hundreds].forEach((p) => p && (p.style.cssText = panelStyle(to, digitH) + (p === hundreds && to !== 100 ? ';display:none' : '')));
      tens.textContent = newT; ones.textContent = newO;
      if (hundreds) hundreds.textContent = to === 100 ? '1' : '';
    };
    if (calm) { swap(); return; }
    [tens, ones, hundreds].forEach((p) => p && p.textContent !== null && replay(p, 'turn'));
    T.after(250, swap);
    T.after(280, () => {
      const r = tens.getBoundingClientRect(), c = card.getBoundingClientRect();
      goldFlash(card, r.left - c.left + r.width / 2, r.top - c.top + r.height / 2, r.width * 2.2);
      replay(tens, 'jump');
    });
  };

  if (forward) {
    // One more stick flies in.
    T.after(calm ? 300 : 700, () => {
      const s = stick();
      s.classList.add('tc-in');
      s.style.setProperty('--fx', '80px');
      loose.append(s);
      sfx.tick(2, false);
    });
    // The ten sticks pull together with a flash...
    T.after(calm ? 900 : 1400, () => {
      const kids = Array.from(loose.children) as HTMLElement[];
      const mid = loose.clientWidth / 2;
      if (!calm) kids.forEach((k) => { k.style.transform = `translateX(${mid - (k.offsetLeft + sw / 2)}px)`; });
      T.after(calm ? 0 : 450, () => {
        sfx.snap();
        if (!calm) goldFlash(loose, mid, bh / 2, bh * 2);
        loose.replaceChildren();
        // ...and become a new bundle, at the same moment the digits flip.
        const b = bundle();
        b.classList.add('tc-new');
        bundles.append(b);
        turnDigits();
      });
    });
  } else {
    // A bundle opens into ten loose sticks...
    T.after(calm ? 300 : 700, () => {
      bundles.lastElementChild?.remove();
      sfx.snap();
      for (let k = 0; k < 10; k++) { const s = stick(); s.classList.add('tc-new'); s.style.animationDelay = k * 30 + 'ms'; loose.append(s); }
    });
    // ...and one leaves.
    T.after(calm ? 900 : 1500, () => {
      const last = loose.lastElementChild as HTMLElement | null;
      if (last) { last.classList.remove('tc-new'); last.classList.add('tc-out'); T.after(600, () => last.remove()); }
      sfx.whoosh();
      turnDigits();
    });
  }
  T.after(3400, close);
}

function cap(s: string): string { return s[0].toUpperCase() + s.slice(1); }

function panelStyle(v: number, h: number): string {
  const c = tint(v), e = Math.round(h * 0.06);
  return `min-width:${Math.round(h * 0.62)}px;height:${h}px;padding:0 ${Math.round(h * 0.06)}px ${e}px;box-sizing:border-box;border-radius:${Math.round(h * 0.2)}px;background:${c};color:${INK};display:grid;place-items:center;font-size:${Math.round(h * 0.74)}px;font-weight:700;line-height:1;box-shadow:inset 0 -${e}px 0 ${dark(c, 0.13)}`;
}

function bundleStyle(bw: number, bh: number): string {
  return `width:${bw}px;height:${bh}px;border-radius:${bw * 0.2}px;background:linear-gradient(${STICK.band},${STICK.band}) 0 50%/100% 22% no-repeat,repeating-linear-gradient(90deg,${STICK.light} 0 ${bw / 4}px,${STICK.dark} ${bw / 4}px ${bw / 3}px)`;
}
