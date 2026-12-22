// Home, the level map, and the garage (scoreboard) - from the approved design.
import { BUILD_CARS, LEVELS } from '../data/levels';
import { ACCENT, CARS, CAR_ORDER, INK, INK_SOFT, LOOKS, SHADOW, STAR, TEN, type Look } from '../data/theme';
import type { Game } from '../logic/stats';
import { app, type Screen } from '../shared/app';
import { sfx, soundOn, setSound } from '../shared/audio';
import { box, carSvg, el, gemSvg, holdToOpen, ICON, roundButton, starSvg } from '../shared/dom';
import { replay } from '../shared/effects';
import { openUpTo, save, state, totalStars, type BoardGame } from '../shared/save';
import { Scenery, metrics } from '../shared/scene';
import { say, setVoice } from '../shared/speech';

const NAMES: Record<Game, string> = { line: 'Line Up', drop: 'Drop and Pop', swap: 'Swap It', car: 'Build a Car' };
const MODES: Game[] = ['line', 'drop', 'swap', 'car'];

/** The look on the menus moves on each time he comes back from a game. */
function menuLook(): Look { return LOOKS[state().lookTick % LOOKS.length]; }

const white = `background:#fff;box-shadow:${SHADOW};color:${INK};`;

// ---------------- Home

export class HomeScreen implements Screen {
  el: HTMLElement;
  private sc: Scenery;
  private boxEl: HTMLElement;
  private pill: HTMLButtonElement;
  private h1: HTMLElement;
  private gridEl: HTMLElement;
  private buttons: HTMLButtonElement[];
  private sound: HTMLButtonElement;
  private grown: HTMLButtonElement;

  constructor() {
    const root = el('div', { class: 'ng' });
    this.el = root;
    const sv = state();
    this.sc = new Scenery(root, menuLook(), sv.pick);
    root.append(this.sc.el);
    this.pill = el('button', { type: 'button', 'aria-label': 'My scoreboard and cars', style: `border:0;border-radius:99px;display:flex;align-items:center;line-height:1;${white}` });
    this.pill.addEventListener('click', () => { sfx.go(); app().go({ name: 'garage' }); });
    this.h1 = el('h1', { style: `margin:0;line-height:1.1;font-weight:700;color:${INK}` }, 'Number Garage');
    this.buttons = MODES.map((m) => {
      const b = el('button', { type: 'button', 'aria-label': 'Play ' + NAMES[m], style: '' });
      b.innerHTML = `<svg aria-hidden="true" viewBox="0 0 160 120" class="hpic" style="width:82%;font-family:inherit;font-weight:700"><use href="#pic_${m}" width="160" height="120"/></svg>`;
      b.append(el('span', { class: 'hname', style: 'line-height:1.2' }, NAMES[m]));
      b.addEventListener('click', () => { sfx.go(); app().go({ name: 'levels', game: m as BoardGame | 'car' }); });
      return b;
    });
    this.gridEl = el('div', { style: 'display:grid' }, ...this.buttons);
    this.boxEl = el('div', { style: 'position:absolute;left:0;right:0;top:0;z-index:3;display:flex;flex-direction:column;align-items:center' }, this.pill, this.h1, this.gridEl);
    this.sound = roundButton('Sound', soundOn() ? ICON.soundOn : ICON.soundOff, 44, () => {
      const on = !soundOn();
      setSound(on); setVoice(on);
      sv.settings.sound = on; save();
      this.sound.innerHTML = on ? ICON.soundOn : ICON.soundOff;
      if (on) sfx.tap();
    });
    // A small, quiet button for grown-ups: hold it for 3 seconds.
    this.grown = el('button', { type: 'button', 'aria-label': 'Grown-ups: hold for 3 seconds', style: 'position:absolute;z-index:4;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.55);display:grid;place-items:center' });
    this.grown.innerHTML = ICON.grownUps + `<svg aria-hidden="true" viewBox="0 0 48 48" style="position:absolute;inset:0;pointer-events:none"><circle cx="24" cy="24" r="21" fill="none" stroke="#8E7FE0" stroke-width="4" stroke-dasharray="132" stroke-dashoffset="132" class="press-ring" transform="rotate(-90 24 24)"/></svg>`;
    const ring = this.grown.querySelector<SVGCircleElement>('.press-ring')!;
    holdToOpen(this.grown, 3000, () => app().go({ name: 'grownups' }), (on) => {
      ring.style.transition = on ? 'stroke-dashoffset 3s linear' : 'none';
      ring.style.strokeDashoffset = on ? '0' : '132';
    });
    root.append(this.boxEl, this.sound, this.grown);
    this.fillPill();
  }

  private fillPill(): void {
    const sv = state();
    this.pill.innerHTML = '';
    const ic = 'width:24px;height:24px';
    this.pill.insertAdjacentHTML('beforeend', gemSvg(ic));
    this.pill.append(el('span', {}, String(sv.gems)));
    this.pill.insertAdjacentHTML('beforeend', starSvg(true, ic, 2.5));
    this.pill.append(el('span', {}, String(totalStars())));
    this.pill.append(carSvg(sv.pick, 'width:46px;height:24px;margin-left:4px'));
    this.pill.append(el('span', {}, `${sv.cars.length}/${CAR_ORDER.length}`));
  }

  layout(W: number, H: number): void {
    const m = metrics(W, H), { u, land, roadH } = m;
    const hcols = land ? 4 : 2, hg = Math.round(16 * u);
    const hw = Math.min(land ? 250 : 270, (W - 40 - hg * (hcols - 1)) / hcols);
    const hh = Math.min(hw * 1.22, (H - roadH - (land ? 230 : 250) * u) / (land ? 1 : 2));
    const hc = Math.min(230 * u, W * 0.5, Math.max(0, H - 40 - 200 * u - hh * (land ? 1 : 2) - hg) / 0.47);
    this.sc.layout(m, [W / 2 - hc / 2, H - 22 - hc * 0.47, hc]);
    this.boxEl.style.gap = Math.round((land ? 24 : 16) * u) + 'px';
    this.boxEl.style.paddingTop = Math.round(land ? H * 0.045 : 18 * u) + 'px';
    this.pill.style.cssText += `;height:${Math.round(50 * u)}px;padding:0 ${Math.round(20 * u)}px;gap:${Math.round(8 * u)}px;font-size:${Math.round(20 * u)}px`;
    this.h1.style.fontSize = Math.round(42 * u) + 'px';
    this.gridEl.style.cssText = `display:grid;grid-template-columns:repeat(${hcols},${hw}px);gap:${hg}px`;
    this.buttons.forEach((b, i) => {
      b.style.cssText = `width:${hw}px;height:${hh}px;padding:0;border:0;border-radius:${Math.round(26 * u)}px;background:#fff;box-shadow:inset 0 -6px 0 ${ACCENT[MODES[i]][1]},0 10px 28px rgba(70,60,120,.12);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:${INK}`;
      (b.querySelector('.hpic') as SVGElement).style.height = Math.round(hh * 0.68) + 'px';
      (b.querySelector('.hname') as HTMLElement).style.fontSize = Math.round(Math.min(18 * u, hw * 0.115)) + 'px';
    });
    this.sound.style.cssText += `;position:absolute;z-index:4;right:14px;bottom:${roadH + 14}px`;
    this.grown.style.left = '10px';
    this.grown.style.bottom = Math.round(roadH / 2 - 24) + 'px';
  }

  destroy(): void { /* nothing running */ }
}

// ---------------- Level map

export class LevelsScreen implements Screen {
  el: HTMLElement;
  private sc: Scenery;
  private sel: BoardGame | 'car';

  constructor(game: BoardGame | 'car') {
    this.sel = game;
    const root = el('div', { class: 'ng' });
    this.el = root;
    this.sc = new Scenery(root, menuLook(), null);
    root.append(this.sc.el);
  }

  layout(W: number, H: number): void {
    const m = metrics(W, H), { u, land, roadH, y0, bs, barY } = m, sv = state(), sel = this.sel;
    this.el.querySelectorAll('.lv').forEach((e) => e.remove());
    const add = (e: Element) => { e.classList.add('lv'); this.el.append(e); return e; };
    this.sc.layout(m, null);
    const tw = Math.min(W - 28, 1100);
    const back = roundButton('Home', ICON.back, bs, () => { sfx.tap(); app().go({ name: 'home' }); });
    const chip = el('button', { type: 'button', 'aria-label': 'My scoreboard and cars', style: `height:${Math.round(38 * u)}px;padding:0 12px;border:0;border-radius:99px;display:flex;align-items:center;gap:6px;font-size:${Math.round(18 * u)}px;line-height:1;${white}` });
    chip.innerHTML = gemSvg(`flex:none;width:${Math.round(22 * u)}px;height:${Math.round(22 * u)}px`);
    chip.append(el('span', {}, String(sv.gems)));
    chip.addEventListener('click', () => { sfx.go(); app().go({ name: 'garage' }); });
    add(el('div', { style: box((W - tw) / 2, barY, tw, bs) + 'z-index:5;display:flex;align-items:center;justify-content:space-between;gap:10px' },
      back, el('h1', { style: `margin:0;font-size:${Math.round(27 * u)}px;line-height:1.1;font-weight:700;text-align:center` }, NAMES[sel]), chip));

    // A tab for each game.
    const tb = Math.min(92 * u, (W - 28 - 30) / 4);
    const tabs = el('div', { style: box((W - tb * 4 - 30) / 2, y0 + 16, tb * 4 + 30, tb * 0.8) + 'z-index:4;display:flex;gap:10px' });
    MODES.forEach((g) => {
      const on = g === sel;
      const t = el('button', { type: 'button', 'aria-label': NAMES[g], 'aria-pressed': String(on), style: `width:${tb}px;height:${tb * 0.8}px;padding:0;border:0;border-radius:${Math.round(18 * u)}px;display:grid;place-items:center;background:#fff;opacity:${on ? 1 : 0.62};box-shadow:${on ? `0 0 0 4px ${ACCENT[g][0]},` : ''}${SHADOW}` });
      t.innerHTML = `<svg aria-hidden="true" viewBox="0 0 160 120" style="width:88%;height:88%;font-weight:700"><use href="#pic_${g}" width="160" height="120"/></svg>`;
      t.addEventListener('click', () => { this.sel = g as BoardGame | 'car'; sfx.tap(); this.layout(W, H); });
      tabs.append(t);
    });
    add(tabs);

    // The road with its stops. Levels 1 to 10 (cars 1 to 6), plus the giant board once level 10 is done.
    const isCar = sel === 'car';
    const results = isCar ? sv.build.done : sv.levels[sel];
    const giantOpen = !isCar && sel !== 'swap' && (!!results[LEVELS.length - 1] || sv.settings.allOpen);
    const cnt = (isCar ? BUILD_CARS.length : LEVELS.length) + (giantOpen ? 1 : 0);
    const cur = Math.min(openUpTo(sel), cnt - 1);
    const cols = land ? (cnt <= 6 ? 3 : cnt > 10 ? 6 : 5) : 3, rows = Math.ceil(cnt / cols);
    const top = y0 + 16 + tb * 0.8 + 14, mw = Math.min(W - 40, land ? 980 : 560), mh = H - roadH - top - 16;
    const dy = mh / rows, ns = Math.round(Math.min(76 * u, (mw / cols) * 0.6, dy * 0.5));
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < cnt; i++) {
      const r = Math.floor(i / cols); let c = i % cols;
      if (r % 2) c = cols - 1 - c;
      pts.push([(W - mw) / 2 + ((c + 0.5) * mw) / cols, top + mh - (r + 0.46) * dy]);
    }
    const acc = ACCENT[sel];
    const roadSvg = document.createElement('div');
    const pl = pts.map((q) => q.join(',')).join(' ');
    roadSvg.innerHTML = `<svg aria-hidden="true" width="100%" height="100%" style="position:absolute;inset:0;z-index:2;pointer-events:none"><polyline points="${pl}" fill="none" stroke="#fff" stroke-width="${ns * 0.62}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pl}" fill="none" stroke="${acc[1]}" stroke-width="${ns * 0.48}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pl}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="14 12"/></svg>`;
    add(roadSvg.firstElementChild!);

    const seenKey = sel;
    const lastSeen = sv.seen[seenKey] ?? 0;
    pts.forEach((q, k) => {
      const giant = giantOpen && k === cnt - 1;
      const d = giant ? (sel === 'line' ? sv.giant.lineDone : sv.giant.dropDone) : results[k];
      const open = giant || k <= cur;
      const here = k === cur;
      const b = el('button', { type: 'button', 'aria-label': giant ? 'Giant board' : `Level ${k + 1}${d ? ', done' : open ? '' : ', locked'}`,
        style: `position:absolute;z-index:3;padding:0;left:${q[0] - ns / 2}px;top:${q[1] - ns / 2}px;width:${ns}px;height:${ns}px;border:0;border-radius:50%;font-size:${Math.round(ns * (giant ? 0.3 : 0.44))}px;line-height:1;color:${INK};background:${d ? TEN[(k + 1) % 10] : '#fff'};opacity:${open ? 1 : 0.8};box-shadow:${here ? `0 0 0 5px ${acc[0]},` : '0 0 0 4px #fff,'}${SHADOW};display:grid;place-items:center` });
      if (open) b.textContent = giant ? '25×25' : String(k + 1);
      else b.innerHTML = `<span style="width:52%;height:52%;display:block">${ICON.lock}</span>`;
      // A new level opens: the lock breaks off.
      if (open && !giant && k === cur && k > lastSeen) {
        const lock = el('span', { class: 'lockoff', style: `position:absolute;left:24%;top:24%;width:52%;height:52%;pointer-events:none` });
        lock.innerHTML = ICON.lock;
        b.append(lock);
        setTimeout(() => sfx.lockBreak(), 300);
      }
      b.addEventListener('click', () => {
        if (!open) { sfx.nope(); replay(b, 'wob'); return; }
        sfx.go();
        if (giant) app().go({ name: 'giant', game: sel as 'line' | 'drop' });
        else if (isCar) app().go({ name: 'car', level: k });
        else app().go({ name: 'play', game: sel as BoardGame, level: k });
      });
      add(b);
      if (d && !giant) {
        const st = el('div', { style: `position:absolute;z-index:4;pointer-events:none;display:flex;left:${q[0] - ns * 0.42}px;top:${q[1] + ns * 0.36}px;width:${ns * 0.84}px;height:${ns * 0.3}px` });
        for (let s = 0; s < 3; s++) st.insertAdjacentHTML('beforeend', starSvg(s < (d as { stars: number }).stars, 'width:33%;height:100%', 2.5));
        add(st);
      }
    });

    // His car is parked at the open stop. When a new level opens it drives there along the map.
    const cw = ns * 1.25, from = pts[Math.min(lastSeen, cnt - 1)], to = pts[cur];
    const car = el('div', { style: `position:absolute;z-index:4;pointer-events:none;width:${cw}px;height:${cw * 0.47}px;left:${from[0] - cw / 2}px;top:${from[1] - ns * 0.5 - cw * 0.47}px;transition:left 1.2s cubic-bezier(.5,0,.3,1),top 1.2s cubic-bezier(.5,0,.3,1)` }, carSvg(sv.pick, 'width:100%', { spin: cur !== lastSeen }));
    add(car);
    if (cur !== lastSeen) {
      requestAnimationFrame(() => requestAnimationFrame(() => { car.style.left = to[0] - cw / 2 + 'px'; car.style.top = to[1] - ns * 0.5 - cw * 0.47 + 'px'; }));
      setTimeout(() => sfx.engine(), 500);
      sv.seen[seenKey] = cur; save();
    }
    void STAR;
  }

  destroy(): void { /* nothing running */ }
}

// ---------------- Garage and scoreboard

export class GarageScreen implements Screen {
  el: HTMLElement;
  private sc: Scenery;

  constructor() {
    const root = el('div', { class: 'ng' });
    this.el = root;
    this.sc = new Scenery(root, menuLook(), null);
    root.append(this.sc.el);
  }

  layout(W: number, H: number): void {
    const m = metrics(W, H), { u, land, y0, bs, barY } = m, sv = state();
    this.el.querySelectorAll('.gx').forEach((e) => e.remove());
    const add = (e: Element) => { e.classList.add('gx'); this.el.append(e); };
    this.sc.layout(m, null);
    const tw = Math.min(W - 28, 1100);
    add(el('div', { style: box((W - tw) / 2, barY, tw, bs) + 'z-index:5;display:flex;align-items:center;justify-content:space-between;gap:10px' },
      roundButton('Home', ICON.back, bs, () => { sfx.tap(); app().go({ name: 'home' }); }),
      el('h1', { style: `margin:0;font-size:${Math.round(27 * u)}px;line-height:1.1;font-weight:700;text-align:center` }, 'My Garage'),
      el('div', { style: `width:${bs}px` })));

    const bw2 = Math.min(W - 28, land ? 1100 : 640), rowH = Math.round(62 * u);
    const wrap = el('div', { style: box((W - bw2) / 2, y0 + 14, bw2, H - y0 - 14) + `z-index:4;padding:4px 4px 20px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;touch-action:pan-y;display:grid;align-content:${land ? 'center' : 'start'};gap:${Math.round(16 * u)}px;grid-template-columns:${land ? 'minmax(0,1fr) minmax(0,1.15fr)' : 'minmax(0,1fr)'}` });

    // Scores.
    let total = 0;
    (['line', 'drop', 'swap'] as BoardGame[]).forEach((g) => sv.levels[g].forEach((r) => { total += r?.best ?? 0; }));
    sv.build.done.forEach((r) => { total += r?.best ?? 0; });
    const stat = (icon: string, n: number) => {
      const d = el('div', { style: `border-radius:${Math.round(22 * u)}px;padding:${Math.round(12 * u)}px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:${Math.round(27 * u)}px;line-height:1;${white}` });
      d.innerHTML = `<span style="width:${Math.round(34 * u)}px;height:${Math.round(34 * u)}px;display:block">${icon}</span>`;
      d.append(el('span', {}, String(n)));
      return d;
    };
    const stats = el('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px' },
      stat(gemSvg('width:100%;height:100%'), sv.gems), stat(starSvg(true, 'width:100%;height:100%', 2.5), totalStars()), stat(ICON.trophy, total));
    const bests = el('div', { style: `border-radius:${Math.round(24 * u)}px;padding:${Math.round(6 * u)}px ${Math.round(14 * u)}px;${white}` });
    MODES.forEach((g, k) => {
      const list = g === 'car' ? sv.build.done : sv.levels[g as BoardGame];
      const c2 = list.filter(Boolean).length, t = list.length;
      const best = list.reduce((a, r) => Math.max(a, r?.best ?? 0), 0);
      const row = el('div', { style: `display:flex;align-items:center;gap:${Math.round(12 * u)}px;height:${rowH}px;${k ? 'border-top:2px solid #F1EEFB' : ''}` });
      row.innerHTML = `<svg aria-hidden="true" viewBox="0 0 160 120" style="flex:none;width:${Math.round(68 * u)}px;height:${Math.round(52 * u)}px;font-weight:700"><use href="#pic_${g}" width="160" height="120"/></svg>`;
      row.append(el('div', { style: 'flex:1;min-width:0' },
        el('div', { style: `height:${Math.round(11 * u)}px;border-radius:99px;background:#ECE8F8;overflow:hidden` }, el('div', { style: `height:100%;border-radius:99px;width:${(c2 / t) * 100}%;background:${ACCENT[g][0]}` })),
        el('div', { style: `margin-top:5px;font-size:${Math.round(14 * u)}px;line-height:1;color:${INK_SOFT}` }, `${c2} / ${t}`)),
        el('span', { style: `min-width:${Math.round(46 * u)}px;text-align:right;font-size:${Math.round(22 * u)}px;line-height:1` }, String(best)));
      bests.append(row);
    });
    wrap.append(el('div', { style: 'display:flex;flex-direction:column;gap:14px;min-width:0' }, stats, bests));

    // The garage: his chosen car large, then a bay for every car.
    const garage = el('div', { style: `display:grid;gap:${Math.round(10 * u)}px;align-content:start;grid-template-columns:repeat(4,minmax(0,1fr))` });
    const heroH = Math.round(land ? Math.min(230, H * 0.3) : Math.max(84, Math.min(230, H - y0 - 14 - 34 - 26 * u - 92 * u - rowH * 4 - 12 * u - 132 * u - 40 * u)));
    const hero = el('div', { style: `position:relative;grid-column:1/-1;height:${heroH}px;border-radius:${Math.round(24 * u)}px;overflow:hidden;box-shadow:0 0 0 6px #fff,${SHADOW}` });
    hero.innerHTML = `<svg aria-hidden="true" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" style="display:block;width:100%;height:100%"><use href="#bg${sv.pick}" width="400" height="300"/></svg>`;
    const heroCar = carSvg(sv.pick, 'position:absolute;left:0;bottom:9%;width:100%;height:72%');
    hero.append(heroCar);
    garage.append(hero);
    CAR_ORDER.forEach((k) => {
      const own = sv.cars.includes(k);
      const bi = BUILD_CARS.findIndex((c) => c.art === k);
      const part = bi >= 0 ? (sv.build.pieces[bi]?.length ?? 0) / (BUILD_CARS[bi].cols * BUILD_CARS[bi].rows) : 0;
      const b = el('button', { type: 'button', 'aria-label': CARS[k].name + (own ? '' : part ? ', being built' : ', not won yet') + (k === sv.pick ? ', chosen' : ''),
        style: `position:relative;height:${Math.round((land ? 84 : 66) * u)}px;padding:0;border:0;border-radius:${Math.round(18 * u)}px;display:grid;place-items:center;background:${own ? '#fff' : 'rgba(255,255,255,.55)'};box-shadow:${k === sv.pick ? '0 0 0 4px #5FBF97,' : ''}${SHADOW}` });
      b.append(carSvg(k, 'width:88%', { dark: !own }));
      // A part-built car shows how far along it is.
      if (!own && part > 0) b.append(el('div', { style: `position:absolute;left:12%;right:12%;bottom:8px;height:6px;border-radius:99px;background:#ECE8F8;overflow:hidden` }, el('div', { style: `height:100%;width:${part * 100}%;background:${ACCENT.car[0]}` })));
      b.addEventListener('click', () => {
        if (!own) { sfx.nope(); replay(b, 'wob'); return; }
        sv.pick = k; save();
        sfx.horn();
        say(CARS[k].name);
        this.layout(W, H);
      });
      garage.append(b);
    });
    wrap.append(garage);
    add(wrap);
  }

  destroy(): void { /* nothing running */ }
}
