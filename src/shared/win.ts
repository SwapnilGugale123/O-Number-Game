// The win screen: his car crosses a finish line, stars slam down one by one, the score counts up,
// then a scratch card (from the approved design) holds a prize: gems, or now and then a new car.
import { BUILD_CARS, GEMS } from '../data/levels';
import { CARS, GO_GREEN, INK, INK_SOFT, LOOK, SHADOW, STAR, type Look } from '../data/theme';
import { Timers, reducedMotion } from './app';
import { buzz, sfx } from './audio';
import { carSvg, el, gemSvg, ICON, roundButton, STAR_PATH } from './dom';
import { confetti } from './effects';
import { save, state } from './save';
import { say } from './speech';

export interface WinInfo {
  score: number;
  stars: number;
  bestStreak: number;
  newBest: boolean;
  gemsWon: number;
  look: Look;
  /** Build a Car does not hand out cars on the scratch card: it builds them. */
  fromCar: boolean;
}

interface Gift { car?: string; gems?: number }

/** Deals the next scratch card and adds the prize. */
function dealGift(fromCar: boolean): Gift {
  const sv = state();
  sv.cards++;
  const left = BUILD_CARS.map((c) => c.art).filter((k) => !sv.cars.includes(k));
  let gift: Gift;
  if (sv.cards % GEMS.carEveryNthCard === 1 && left.length && !fromCar) {
    gift = { car: left[Math.floor(Math.random() * left.length)] };
    sv.cars.push(gift.car!);
  } else {
    gift = { gems: GEMS.scratch[Math.floor(Math.random() * GEMS.scratch.length)] };
    sv.gems += gift.gems!;
  }
  save();
  return gift;
}

export function showWin(host: HTMLElement, W: number, H: number, info: WinInfo, onAgain: () => void, onNext: () => void): () => void {
  const T = new Timers();
  const calm = reducedMotion();
  const sv = state();
  const veil = el('div', { style: `position:absolute;inset:0;z-index:30;background:${LOOK[info.look].win};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;overflow:hidden` });
  const conf = confetti(veil, H, info.stars === 3);

  // Stars.
  const top = el('div', { style: 'position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:18px' });
  const starRow = el('div', { style: 'display:flex;gap:12px;align-items:flex-end' });
  for (let k = 0; k < 3; k++) {
    const on = k < info.stars, s = k === 1 ? 112 : 86;
    const st = document.createElement('div');
    st.innerHTML = `<svg class="${on ? 'slam' : ''}" aria-hidden="true" viewBox="0 0 40 40" style="width:${s}px;height:${s}px;animation-delay:${0.4 + k * 0.45}s"><path d="${STAR_PATH}" fill="${on ? STAR.fill : STAR.empty}" stroke="${on ? STAR.line : STAR.emptyLine}" stroke-width="1.500" stroke-linejoin="round"/></svg>`;
    starRow.append(st.firstElementChild!);
    if (on) T.after(400 + k * 450 + 300, () => { sfx.star(k); buzz(12); });
  }
  const scoreEl = el('div', { style: 'font-size:76px;line-height:1;font-variant-numeric:tabular-nums' }, '0');
  const row = el('div', { style: 'display:flex;align-items:center;gap:18px;font-size:30px;line-height:1' });
  const streak = el('div', { style: 'display:flex;align-items:center;gap:6px;color:' + INK_SOFT });
  streak.innerHTML = `<svg aria-hidden="true" viewBox="0 0 60 40" width="46" height="31"><path d="M8 34a22 22 0 0 1 44 0" fill="none" stroke="#8E7FE0" stroke-width="7" stroke-linecap="round"/><path d="M30 34L44 18" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="34" r="4.500" fill="${INK}"/></svg>`;
  streak.append(el('span', {}, String(info.bestStreak)));
  const gems = el('div', { class: 'gift', style: 'display:flex;align-items:center;gap:8px;animation-delay:1.7s' });
  gems.innerHTML = gemSvg('width:40px;height:40px');
  gems.append(el('span', {}, '+' + info.gemsWon));
  row.append(streak, gems);
  top.append(starRow, scoreEl, row);
  if (info.newBest) {
    top.append(el('div', { class: 'gift', 'aria-label': 'New best', style: `animation-delay:2.1s;display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:99px;background:${STAR.fill};box-shadow:0 0 0 4px #fff,${SHADOW};font-size:22px;font-weight:700` },
      el('span', { style: 'display:inline-block;width:26px;height:26px' }, ''), 'NEW'));
    (top.lastElementChild!.firstElementChild as HTMLElement).innerHTML = ICON.trophy;
  }

  // His car crosses the finish line.
  const road = el('div', { style: `position:relative;z-index:2;width:100%;height:124px;border-bottom:10px solid ${LOOK[info.look].road};box-sizing:border-box;flex:none` });
  const finish = el('div', { style: `position:absolute;right:16%;bottom:-10px;width:16px;height:60px;background:repeating-conic-gradient(${INK} 0 25%,#fff 0 50%) 0 0/16px 16px` });
  const carBox = el('div', { class: calm ? '' : 'cross', style: `position:absolute;left:0;bottom:-6px;--w:${W + 300}px` });
  const car = carSvg(sv.pick, 'width:240px', { spin: true });
  if (info.stars === 3 && !calm) car.classList.add('wheelie');
  carBox.append(car);
  road.append(finish, carBox);
  veil.append(conf, top, road);

  // Buttons: again and next.
  const btns = el('div', { style: 'position:relative;z-index:2;display:flex;gap:22px;transition:opacity .3s;opacity:.35' });
  const again = roundButton('Play again', ICON.again, 80, () => press(onAgain));
  const next = roundButton('Next', ICON.next, 80, () => press(onNext), GO_GREEN);
  btns.append(again, next);
  veil.append(btns);
  host.append(veil);

  sfx.engine();
  T.after(400, () => sfx.winTune());
  // The score counts up.
  const t0 = performance.now();
  let raf = 0;
  const count = (t: number) => {
    const k = Math.min(1, (t - t0 - 500) / 1200);
    scoreEl.textContent = String(Math.max(0, Math.round(info.score * k)));
    if (k < 1) raf = requestAnimationFrame(count);
  };
  raf = requestAnimationFrame(count);

  let scr: { el: HTMLElement; open: boolean; reveal: () => void } | null = null;
  const toCard = () => {
    if (scr) return;
    T.clear();
    cancelAnimationFrame(raf);
    scoreEl.textContent = String(info.score);
    scr = scratchCard(W, H, dealGift(info.fromCar), () => { btns.style.opacity = '1'; });
    top.replaceWith(scr.el);
    conf.remove();
  };
  T.after(3300, toCard);
  // Any celebration longer than a second can be skipped with a tap.
  veil.addEventListener('pointerdown', (e) => { if (!scr && !(e.target as HTMLElement).closest('button')) toCard(); });

  function press(fn: () => void): void {
    if (!scr) { toCard(); return; }
    if (!scr.open) { scr.reveal(); return; }
    sfx.tap();
    fn();
  }

  return () => { T.clear(); cancelAnimationFrame(raf); veil.remove(); };
}

/** A card he rubs with a finger to see the prize. */
function scratchCard(W: number, H: number, gift: Gift, onOpen: () => void): { el: HTMLElement; open: boolean; reveal: () => void } {
  const scW = Math.round(Math.min(W - 48, 440, (H - 220) * 1.35)), scH = Math.round(scW * 0.68);
  const wrap = el('div', { style: `position:relative;z-index:2;width:${scW}px;height:${scH}px;border-radius:28px;background:#EEF6FF;box-shadow:0 0 0 10px #fff,0 18px 50px rgba(70,60,120,.2);overflow:hidden` });
  const prize = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px' });
  if (gift.car) prize.append(carSvg(gift.car, 'width:74%'));
  else {
    prize.innerHTML = gemSvg('width:44%;height:52%');
    prize.append(el('span', { style: `font-size:${Math.round(scW * 0.16)}px;line-height:1` }, String(gift.gems)));
  }
  const cv = el('canvas', { width: 440, height: 300, 'aria-label': 'Scratch card', style: 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;transition:opacity .45s' });
  const hand = document.createElement('div');
  hand.innerHTML = `<svg class="rub" aria-hidden="true" viewBox="0 0 60 76" style="position:absolute;left:calc(50% - 20px);top:42%;width:58px;height:74px;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(70,60,120,.3))"><path d="M22 41V11a7 7 0 0 1 14 0v20l14 4q7 2 6 10l-2 14q-2 13-16 13h-6q-9 0-14-8L6 46q-3-6 2-8 4-2 8 2z" fill="#fff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/></svg>`;
  const handEl = hand.firstElementChild!;
  wrap.append(prize, cv, handEl);

  const c = cv.getContext('2d');
  const w = cv.width, h = cv.height, R = w * 0.1;
  if (c) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#C9BEF5'); g.addColorStop(0.5, '#E4DDFC'); g.addColorStop(1, '#BFD9F8');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.6)';
    for (let i = 0; i < 28; i++) {
      const x = (((i * 83) % 100) / 100) * w, y = (((i * 47) % 100) / 100) * h, q = 5 + (i % 4) * 3;
      c.beginPath(); c.moveTo(x, y - q); c.quadraticCurveTo(x, y, x + q, y); c.quadraticCurveTo(x, y, x, y + q); c.quadraticCurveTo(x, y, x - q, y); c.quadraticCurveTo(x, y, x, y - q); c.fill();
    }
  }
  const seen = new Set<number>();
  let last: [number, number] | null = null, rubbing = false, tk = 0;
  const api = { el: wrap, open: false, reveal: () => {} };
  const reveal = () => {
    if (api.open) return;
    api.open = true;
    cv.style.opacity = '0'; cv.style.pointerEvents = 'none';
    handEl.remove();
    prize.classList.add('gift');
    sfx.reveal();
    if (gift.car) say(`You won a ${CARS[gift.car].name}!`); else say(`${gift.gems} gems!`);
    onOpen();
  };
  api.reveal = reveal;
  const wipe = (x: number, y: number) => {
    if (!c) return;
    const a = last ?? [x, y];
    c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = R * 2;
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(x + 0.1, y); c.stroke();
    const n = Math.ceil(Math.hypot(x - a[0], y - a[1]) / (R * 0.5)) || 1;
    for (let k = 0; k <= n; k++) {
      const X = a[0] + ((x - a[0]) * k) / n, Y = a[1] + ((y - a[1]) * k) / n;
      for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if (Math.hypot(((i + 0.5) / 12) * w - X, ((j + 0.5) / 8) * h - Y) < R) seen.add(i * 8 + j);
    }
    last = [x, y];
  };
  const at = (e: PointerEvent) => {
    const b = cv.getBoundingClientRect();
    wipe(((e.clientX - b.left) / b.width) * w, ((e.clientY - b.top) / b.height) * h);
    const t = Date.now();
    if (t - tk > 70) { tk = t; sfx.scratch(); buzz(4); }
    handEl.remove();
    if (seen.size > 50) reveal();
  };
  cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ } last = null; rubbing = true; at(e); });
  cv.addEventListener('pointermove', (e) => { if (rubbing) at(e); });
  const up = () => { rubbing = false; last = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return api;
}
