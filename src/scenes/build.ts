// Build a Car: put three number cards in order and win a jigsaw piece.
import { BUILD_CARS, CAR_HINT_AFTER, DEMO_LEVEL, GEMS, SCORE } from '../data/levels';
import { PANEL, STICK, dark, lookFor, tint, type Look } from '../data/theme';
import { makeQuestion, wrongSlots, type Question } from '../logic/cards';
import { crossesTen, isTenSlip, tenOf } from '../logic/numbers';
import { randomRng } from '../logic/rng';
import { makeGrid, piecePath, type Grid } from '../logic/puzzle';
import { Timers, app, type Screen } from '../shared/app';
import { buzz, sfx } from '../shared/audio';
import { box, carSvg, el, handSvg } from '../shared/dom';
import { balloons, confetti, gemFly, replay } from '../shared/effects';
import { Hud } from '../shared/hud';
import { addRecord, save, state } from '../shared/save';
import { Scenery, metrics, type Metrics } from '../shared/scene';
import { say, sayNumbers } from '../shared/speech';
import { playTenCrossing } from '../shared/tenCross';
import { showWin } from '../shared/win';

interface Card { v: number; home: number; slot: number; st: string; el: HTMLElement; inner: HTMLElement }

export class BuildScreen implements Screen {
  el: HTMLElement;
  private T = new Timers();
  private sc: Scenery;
  private hud: Hud;
  private look: Look;
  private grid: Grid;
  private total: number;
  private art: string;
  private got: number[];
  private q!: Question;
  private cards: Card[] = [];
  private piece = 0;
  private area: HTMLElement;
  private pz: HTMLElement;
  private slotsEl: HTMLElement[] = [];
  private layer: HTMLElement;
  private m!: Metrics;
  private Y = { cw: 80, ch: 100, slots: [] as Array<[number, number]>, tray: [] as Array<[number, number]>, pw: 300, ph: 225, px: 0, py: 0, rise: 12 };
  private drag: { i: number; ox: number; oy: number; x: number; y: number; x0: number; y0: number; far: number; near: number } | null = null;
  private busy = false;
  private won = false;
  private tries = 0;
  private streak = 0;
  private bestStreak = 0;
  private score = 0;
  private miss = false;
  private hintShown = false;
  private itemT0 = Date.now();
  private crossedOnce = false;
  private hintT: number | undefined;
  private hand: SVGSVGElement | null = null;
  private closeWin: (() => void) | null = null;

  constructor(private li: number) {
    const def = BUILD_CARS[li];
    this.art = def.art;
    this.total = def.cols * def.rows;
    this.grid = makeGrid(def.cols, def.rows, li * 97 + 13);
    this.look = lookFor('car', li);
    const sv = state();
    const saved = sv.build.pieces[li] ?? [];
    this.got = saved.length < this.total ? saved.slice() : [];
    this.score = this.got.length * SCORE.carLater;
    const root = el('div', { class: 'ng', style: 'touch-action:none' });
    this.el = root;
    this.sc = new Scenery(root, this.look, null);
    root.append(this.sc.el);
    this.hud = new Hud('car', this.total, () => { sfx.tap(); app().go({ name: 'levels', game: 'car' }); }, () => this.speaker(), true);
    this.area = el('div', { style: 'position:absolute;inset:0;z-index:4;touch-action:none' });
    this.pz = el('div', {});
    this.layer = el('div', { style: 'position:absolute;inset:0;pointer-events:none' });
    this.area.append(this.pz, this.layer);
    root.append(this.area, this.hud.bar, this.hud.gemChip);
    this.area.addEventListener('pointerdown', (e) => this.down(e));
    this.area.addEventListener('pointermove', (e) => this.move(e));
    this.area.addEventListener('pointerup', () => this.up());
    this.area.addEventListener('pointercancel', () => this.up());
    this.deal();
    this.T.after(300, () => this.instruct());
  }

  // ---------- Questions

  private deal(): void {
    this.q = makeQuestion(this.li, this.got.length, randomRng);
    this.tries = 0; this.hintShown = false; this.itemT0 = Date.now();
    const left = []; for (let i = 0; i < this.total; i++) if (!this.got.includes(i)) left.push(i);
    // Pieces arrive in mixed order, so the car stays a surprise.
    this.piece = left[Math.floor(randomRng() * left.length)];
    this.cards.forEach((c) => c.el.remove());
    this.cards = this.q.cards.map((v, home) => {
      const inner = el('div', { class: 'tile fresh' });
      const e = el('div', { class: 'card' }, inner);
      this.area.append(e);
      return { v, home, slot: -1, st: '', el: e, inner };
    });
    if (this.m) this.layout(this.m.W, this.m.H);
    this.T.after(500, () => this.cards.forEach((c) => c.inner.classList.remove('fresh')));
    if (this.li + 1 === DEMO_LEVEL && this.got.length === 0) this.T.after(400, () => this.showDemo());
    this.idle();
  }

  private instruct(): void {
    if (this.q.decoy !== null) say('Which three go one after another? Put them on the steps.');
    else if (this.q.dir === 'down') say('Put the numbers on the steps. Biggest first.');
    else say('Put the numbers in order, on the steps. Smallest first.');
  }

  private speaker(): void { if (this.busy) return; sfx.tap(); this.instruct(); this.glow(); }

  private idle(): void {
    this.T.cancel(this.hintT);
    this.hintT = this.T.after(CAR_HINT_AFTER * 1000, () => { if (!this.busy && !this.drag && !this.won) this.glow(); });
  }

  /** The next correct card glows. */
  private glow(): void {
    for (let s = 0; s < this.q.want.length; s++) {
      const c = this.cards.find((x) => x.v === this.q.want[s]);
      if (c && c.slot !== s) { this.hintShown = true; c.inner.classList.add('hint'); return; }
    }
  }

  private clearHint(): void { this.T.cancel(this.hintT); this.cards.forEach((c) => c.inner.classList.remove('hint')); }

  private showDemo(): void {
    if (this.busy || this.hand) return;
    const low = this.cards.find((c) => c.v === this.q.want[0]);
    if (!low) return;
    this.hand = handSvg('', 'nudge');
    this.area.append(this.hand);
    this.placeHand();
  }

  private placeHand(): void {
    if (!this.hand) return;
    const Y = this.Y, low = this.cards.find((c) => c.v === this.q.want[0])!, h0 = Y.tray[low.home], hs = Math.max(50, Y.cw * 0.6);
    this.hand.style.cssText = `position:absolute;z-index:9;pointer-events:none;width:${hs}px;height:${hs * 1.27}px;left:${h0[0] + Y.cw * 0.45}px;top:${h0[1] + Y.ch * 0.5}px;--fx:${Y.slots[0][0] - h0[0]}px;--fy:${Y.slots[0][1] - h0[1]}px;filter:drop-shadow(0 4px 6px rgba(70,60,120,.3))`;
  }

  // ---------- Layout (from the design)

  layout(W: number, H: number): void {
    const m = this.m = metrics(W, H), { u, y0, land } = m, Y = this.Y;
    const k = this.q.want.length, kk = Math.max(k, this.q.cards.length);
    let pw: number, ph: number, px: number, py: number, x0: number, wide: number, sy: number, ty: number;
    if (land) {
      pw = Math.min(W * 0.5 - 44, (H - y0 - 70) * 4 / 3); ph = pw * 0.75; px = W * 0.25 - pw / 2 + 12; py = y0 + (H - y0 - ph) / 2 - 4;
      x0 = W * 0.5 + 8; wide = W * 0.5 - 30; Y.cw = Math.min(118, wide / kk - 10); Y.ch = Y.cw * 1.28;
      Y.rise = Math.min(24, (H - y0 - Y.ch * 2 - 70) / (k - 1));
      const gp = (H - y0 - Y.ch * 2 - Y.rise * (k - 1)) / 3; sy = y0 + gp; ty = sy + Y.ch + Y.rise * (k - 1) + gp;
    } else {
      x0 = 10; wide = W - 20; Y.cw = Math.min(92 * u, wide / kk - 9); Y.ch = Y.cw * 1.28; Y.rise = Math.min(16 * u, (46 * u) / (k - 1));
      ph = Math.min((W - 32) * 0.75, H - y0 - Y.ch * 2 - Y.rise * (k - 1) - 74 - (u - 1) * 340); pw = ph * 4 / 3; px = (W - pw) / 2;
      const gp = Math.max(12, Math.min(40, (H - y0 - ph - Y.ch * 2 - Y.rise * (k - 1) - 24) / 3)); py = y0 + gp * 0.8; sy = py + ph + gp; ty = sy + Y.ch + Y.rise * (k - 1) + gp;
    }
    Y.pw = Math.round(pw); Y.ph = Math.round(ph); Y.px = px; Y.py = py;
    const st = Y.cw + 9, sx = x0 + (wide - st * k + 9) / 2, tx = x0 + (wide - st * kk + 9) / 2;
    Y.slots = []; Y.tray = [];
    // The slots are steps: going up on "Up" questions, down on "Down" questions.
    for (let i = 0; i < k; i++) Y.slots.push([sx + st * i, sy + Y.rise * (this.q.dir === 'down' ? i : k - 1 - i)]);
    for (let i = 0; i < kk; i++) Y.tray.push([tx + st * i, ty]);
    this.sc.layout(m, null);
    this.hud.layout(m);
    this.hud.update(this.got.length, this.score, this.streak);
    this.drawPuzzle();
    this.drawSlots();
    this.cards.forEach((c, i) => this.drawCard(c, i));
    this.placeHand();
  }

  private sticks(): boolean { return BUILD_CARS[this.li].sticks; }

  private drawSlots(hot = -1): void {
    const Y = this.Y, k = this.q.want.length, sy = Math.max(...Y.slots.map((s) => s[1]));
    this.slotsEl.forEach((s) => s.remove());
    this.slotsEl = Y.slots.map((s, q) => {
      const on = q === hot;
      const e = el('div', { style: box(s[0], s[1], Y.cw, Y.ch + (sy - s[1])) + `border-radius:${Y.cw * 0.2}px;background:${on ? '#D2F0E2' : 'rgba(255,255,255,.78)'};border:3px ${on ? 'solid #5FBF97' : 'dashed #CFC9E8'};z-index:2` });
      this.area.insertBefore(e, this.layer);
      return e;
    });
    void k;
  }

  private spot(c: Card): [number, number] { return c.slot >= 0 ? this.Y.slots[c.slot] : this.Y.tray[c.home]; }

  private drawCard(c: Card, i: number): void {
    const Y = this.Y, cw = Y.cw, ch = Y.ch, d = this.drag && this.drag.i === i ? this.drag : null;
    const p = d ? [d.x, d.y] : this.spot(c), col = tint(c.v), B = Math.max(3, Math.round(cw * 0.05));
    c.el.className = 'card' + (d ? ' held' : '');
    c.el.style.cssText = `position:absolute;left:0;top:0;width:${cw}px;height:${ch}px;cursor:grab;z-index:${d ? 6 : 3};transform:translate(${p[0]}px,${p[1]}px)` + (d ? ` rotate(${Math.max(-7, Math.min(7, (d.x - this.spot(c)[0]) * 0.05))}deg) scale(1.07)` : '');
    c.inner.style.cssText = `width:100%;height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:${B}px;border-radius:${cw * 0.2}px;background:${col};box-shadow:inset 0 -${B}px 0 ${dark(col, 0.13)}` + (d ? ',0 16px 26px rgba(70,60,120,.28)' : '');
    const num = el('span', { style: `font-size:${Math.round(cw * (c.v > 99 ? 0.4 : 0.47))}px;line-height:1` }, String(c.v));
    const kids: HTMLElement[] = [num];
    if (this.sticks()) {
      // Bundles of ten and loose sticks under the number.
      const nt = tenOf(c.v), bw = Math.max(4, Math.min(cw * 0.15, (cw - 20) / (nt * 1.22 || 1))), sw = Math.max(2.4, Math.min(cw * 0.05, (cw - 20) / 16)), rh = Math.round(ch * 0.19), rr = cw * 0.09;
      const row = `display:flex;justify-content:center;align-items:center;width:${cw - 10}px;height:${rh + 4}px;background:rgba(255,255,255,.72);gap:`;
      const tens = el('div', { style: row + bw * 0.2 + `px;border-radius:${rr}px ${rr}px 0 0;margin-top:${ch * 0.03}px` });
      for (let z = 0; z < nt; z++) tens.append(el('div', { style: `width:${bw}px;height:${rh}px;border-radius:${bw * 0.2}px;background:linear-gradient(${STICK.band},${STICK.band}) 0 50%/100% 30% no-repeat,repeating-linear-gradient(90deg,${STICK.light} 0 ${bw / 4}px,${STICK.dark} ${bw / 4}px ${bw / 3}px)` }));
      const ones = el('div', { style: row + sw * 0.75 + `px;border-radius:0 0 ${rr}px ${rr}px` });
      for (let z = 0; z < c.v % 10; z++) ones.append(el('div', { style: `width:${sw}px;height:${rh}px;border-radius:2px;background:${STICK.loose}` }));
      kids.push(tens, ones);
    }
    const hint = c.inner.classList.contains('hint');
    c.inner.replaceChildren(...kids);
    c.inner.className = 'tile ' + c.st + (hint ? ' hint' : '');
  }

  private drawPuzzle(extra?: HTMLElement): void {
    const Y = this.Y, u = this.m.u;
    this.pz.style.cssText = box(Y.px, Y.py, Y.pw, Y.ph) + `border-radius:14px;background:${PANEL};box-shadow:0 0 0 ${Math.round(8 * u)}px #fff,0 14px 40px rgba(70,60,120,.16);z-index:2`;
    let all = '', got = '';
    for (let i = 0; i < this.total; i++) all += piecePath(this.grid, i, Y.pw, Y.ph);
    this.got.forEach((q) => { got += piecePath(this.grid, q, Y.pw, Y.ph); });
    const kids: Element[] = [];
    const lines = document.createElement('div');
    lines.innerHTML = `<svg aria-hidden="true" width="${Y.pw}" height="${Y.ph}" class="pzlines" style="position:absolute;inset:0;transition:opacity .5s"><path d="${all}" fill="none" stroke="#CFC8EA" stroke-width="2.500" stroke-dasharray="7 6"/></svg>`;
    kids.push(lines.firstElementChild!);
    this.got.forEach((q) => kids.push(this.pieceEl(q)));
    const got2 = document.createElement('div');
    got2.innerHTML = `<svg aria-hidden="true" width="${Y.pw}" height="${Y.ph}" class="pzlines" style="position:absolute;inset:0;transition:opacity .5s;pointer-events:none"><path d="${got}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`;
    kids.push(got2.firstElementChild!);
    if (extra) kids.push(extra);
    this.pz.replaceChildren(...kids);
  }

  private pieceEl(i: number, extra = ''): HTMLElement {
    const Y = this.Y;
    const d = el('div', { style: `position:absolute;left:0;top:0;width:${Y.pw}px;height:${Y.ph}px;clip-path:path("${piecePath(this.grid, i, Y.pw, Y.ph)}");${extra}` });
    d.innerHTML = `<svg aria-hidden="true" viewBox="0 0 400 300" style="display:block;width:100%;height:100%"><use href="#sc${this.art}" width="400" height="300"/></svg>`;
    return d;
  }

  // ---------- Touch

  private pt(e: PointerEvent): [number, number] {
    const b = this.area.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * this.m.W, ((e.clientY - b.top) / b.height) * this.m.H];
  }

  private down(e: PointerEvent): void {
    if (this.won) return;
    if (this.busy) { if (this.phase === 'flip' || this.phase === 'fly') this.placed(); return; }
    const p = this.pt(e), Y = this.Y;
    this.hand?.remove(); this.hand = null;
    this.clearHint();
    for (let i = this.cards.length - 1; i >= 0; i--) {
      const s = this.spot(this.cards[i]);
      if (p[0] >= s[0] - 4 && p[0] <= s[0] + Y.cw + 4 && p[1] >= s[1] - 4 && p[1] <= s[1] + Y.ch + 4) {
        try { this.area.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        this.drag = { i, ox: p[0] - s[0], oy: p[1] - s[1], x: s[0], y: s[1], x0: p[0], y0: p[1], far: 0, near: -1 };
        sfx.pickCard(); buzz(8);
        this.drawCard(this.cards[i], i);
        return;
      }
    }
  }

  private nearSlot(x: number, y: number): number {
    let best = -1, bd = this.Y.cw * 1.05;
    this.Y.slots.forEach((s, i) => { const q = Math.hypot(s[0] - x, (s[1] - y) * 0.8); if (q < bd) { bd = q; best = i; } });
    return best;
  }

  private move(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    const p = this.pt(e);
    d.x = p[0] - d.ox; d.y = p[1] - d.oy;
    d.far = Math.max(d.far, Math.abs(p[0] - d.x0) + Math.abs(p[1] - d.y0));
    const near = this.nearSlot(d.x, d.y);
    // The slot under the card glows.
    if (near !== d.near) { d.near = near; this.drawSlots(d.far > 10 ? near : -1); }
    this.drawCard(this.cards[d.i], d.i);
  }

  private up(): void {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    const c = this.cards[d.i];
    // A tap sends the card to the next free slot; tapping a placed card sends it back.
    const to = d.far < 10 ? (c.slot >= 0 ? -1 : this.q.want.findIndex((_, k) => !this.cards.some((q) => q.slot === k))) : this.nearSlot(d.x, d.y);
    const other = to >= 0 ? this.cards.find((q) => q.slot === to && q !== c) : undefined;
    if (other) other.slot = c.slot >= 0 ? c.slot : -1;
    c.slot = to;
    if (to >= 0) { sfx.dropCard(); buzz(6); }
    this.drawSlots();
    this.cards.forEach((q, i) => this.drawCard(q, i));
    if (to >= 0) replay(c.inner, 'pulse');
    const full = this.q.want.every((_, k) => this.cards.some((q) => q.slot === k));
    if (full) { this.busy = true; this.T.after(300, () => this.check()); } else this.idle();
  }

  // ---------- Checking

  private phase = '';

  private check(): void {
    const placed = this.q.want.map((_, k) => this.cards.find((c) => c.slot === k)!.v);
    const bad = wrongSlots(placed, this.q.want);
    const skills = this.q.skills;
    if (bad.length) {
      const slip = placed.some((v, k) => k > 0 && isTenSlip(placed[k - 1], v));
      addRecord({ t: Date.now(), game: 'car', level: this.li + 1, skills, nums: placed, ok: false, first: this.tries === 0, hint: this.hintShown, secs: Math.round((Date.now() - this.itemT0) / 100) / 10, slip: slip || undefined, bad: placed[bad[0]] });
      this.tries++; this.streak = 0; this.miss = true;
      this.hud.update(this.got.length, this.score, this.streak);
      const wrong = this.cards.filter((c) => c.slot >= 0 && bad.includes(c.slot));
      wrong.forEach((c) => replay(c.inner, 'wob'));
      sfx.honk(); buzz(20);
      this.T.after(540, () => {
        // Only the misplaced cards return.
        wrong.forEach((c) => { c.slot = -1; });
        this.cards.forEach((q, i) => this.drawCard(q, i));
        const k = placed.findIndex((v, i) => i > 0 && isTenSlip(placed[i - 1], v));
        const go = () => { this.busy = false; if (this.tries >= 2) this.glow(); this.idle(); };
        if (k > 0) playTenCrossing(this.el, placed[k - 1], placed[k - 1] + 1, { W: this.m.W, H: this.m.H }, go); else go();
      });
      return;
    }
    addRecord({ t: Date.now(), game: 'car', level: this.li + 1, skills, nums: placed, ok: true, first: this.tries === 0, hint: this.hintShown, secs: Math.round((Date.now() - this.itemT0) / 100) / 10 });
    this.score += this.tries === 0 ? SCORE.carFirstTry : SCORE.carLater;
    this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak);
    sayNumbers(this.q.want);
    const k = this.q.want.length, up = this.q.dir === 'down';
    this.q.want.forEach((_, i) => this.T.after(i * 230, () => { const c = this.cards.find((q) => q.slot === i)!; replay(c.inner, 'lit'); sfx.light(i, up); }));
    const t = k * 230 + 200;
    const cross = crossesTen(this.q.want) && this.q.want.every((v, i) => i === 0 || Math.abs(v - this.q.want[i - 1]) === 1);
    const go = () => this.joinAndFlip();
    if (cross && !this.crossedOnce) {
      this.crossedOnce = true;
      const w = this.q.want, j = w.findIndex((v, i) => i > 0 && tenOf(v) !== tenOf(w[i - 1]));
      this.T.after(t, () => playTenCrossing(this.el, w[j - 1], w[j], { W: this.m.W, H: this.m.H }, go));
    } else this.T.after(t, go);
  }

  /** The cards slide together, flip with a shine, and the piece flies into the picture. */
  private joinAndFlip(): void {
    const Y = this.Y, k = this.q.want.length, cw = Y.cw, ch = Y.ch, st = cw + 9;
    const sx = Y.slots[0][0], jx = sx + (st * k - 9 - cw * k) / 2, jy = Math.min(...Y.slots.map((s) => s[1])) + (Y.rise * (k - 1)) / 2;
    this.phase = 'join'; sfx.join();
    this.slotsEl.forEach((s) => s.remove()); this.slotsEl = [];
    this.cards.forEach((c) => {
      if (c.slot < 0) { c.el.style.opacity = '0'; return; }
      c.el.style.transform = `translate(${jx + cw * c.slot}px,${jy}px)`;
    });
    const a = Y.pw / this.grid.cols, b = Y.ph / this.grid.rows, pc = this.piece;
    const cx = ((pc % this.grid.cols) + 0.5) * a, cy = (Math.floor(pc / this.grid.cols) + 0.5) * b;
    const sc = Math.min(1.1, (ch * 0.86) / (b * 1.5));
    this.T.after(380, () => {
      this.phase = 'flip'; sfx.flip();
      this.cards.forEach((c) => { c.el.style.visibility = 'hidden'; });
      const face = `position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:${cw * 0.2}px;box-shadow:0 10px 28px rgba(70,60,120,.2);`;
      const flipBox = el('div', { style: `position:absolute;z-index:7;perspective:900px;left:${jx}px;top:${jy}px;width:${cw * k}px;height:${ch}px` });
      const inner = el('div', { class: 'flip', style: 'position:absolute;inset:0' });
      const front = el('div', { style: face + `background:linear-gradient(90deg,${this.q.want.map((v, q) => tint(v) + ' ' + (q * 100) / k + '% ' + ((q + 1) * 100) / k + '%').join(',')});display:flex;justify-content:space-around;align-items:center;font-size:${cw * 0.5}px` }, ...this.q.want.map((v) => el('span', {}, String(v))));
      const back = el('div', { style: face + 'background:#fff;transform:rotateY(180deg);overflow:hidden' });
      back.append(this.pieceEl(pc, `left:${(cw * k) / 2 - cx * sc}px;top:${ch / 2 - cy * sc}px;transform-origin:0 0;transform:scale(${sc})`));
      inner.append(front, back); flipBox.append(inner);
      this.area.append(flipBox);
      this.flipBox = flipBox;
      this.T.after(1270, () => {
        this.phase = 'fly'; sfx.flyPiece();
        flipBox.remove(); this.flipBox = null;
        const fx = jx + (cw * k) / 2, fy = jy + ch / 2;
        const fly = this.pieceEl(pc, `z-index:5;transform-origin:${cx}px ${cy}px;--dx:${fx - Y.px - cx}px;--dy:${fy - Y.py - cy}px;--s:${sc}`);
        fly.className = 'flyin';
        this.drawPuzzle(fly);
        this.pz.style.zIndex = '8';
        this.T.after(770, () => this.placed());
      });
    });
  }

  private flipBox: HTMLElement | null = null;

  private placed(): void {
    this.T.clear();
    this.flipBox?.remove(); this.flipBox = null;
    this.phase = '';
    this.got.push(this.piece);
    const sv = state();
    sv.build.pieces[this.li] = this.got.slice();
    save();
    sfx.place(); buzz(10);
    this.drawPuzzle();
    replay(this.pz, 'thump');
    this.hud.update(this.got.length, this.score, this.streak);
    if (this.got.length < this.total) {
      // Every 4th piece: a gem, balloons, and the car's wheel spins for a moment.
      if (this.got.length % 4 === 0) {
        sv.gems += GEMS.everyFourthPiece; save();
        const r = this.pz.getBoundingClientRect(), o = this.el.getBoundingClientRect();
        gemFly(this.el, [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2], this.hud.gemTarget(), () => { this.hud.setGems(sv.gems); sfx.gem(); });
        balloons(this.el, this.m.H, this.m.u);
        this.alive();
      }
      this.busy = false;
      this.deal();
      return;
    }
    this.complete();
  }

  /** A part of the car comes alive for a second. */
  private alive(): void {
    const Y = this.Y;
    const c = carSvg(this.art, `position:absolute;left:13%;top:40.7%;width:75%;opacity:0;transition:opacity .3s`, { spin: true });
    const holder = el('div', { style: `position:absolute;inset:0;overflow:hidden;border-radius:12px;pointer-events:none;clip-path:path("${this.got.map((q) => piecePath(this.grid, q, Y.pw, Y.ph)).join('')}")` }, c);
    this.pz.append(holder);
    sfx.engine();
    requestAnimationFrame(() => { c.style.opacity = '1'; });
    this.T.after(1100, () => holder.remove());
  }

  /** Puzzle lines melt away, the engine revs, and the car drives out of the picture. */
  private complete(): void {
    this.busy = true;
    this.cards.forEach((c) => c.el.remove()); this.cards = [];
    this.slotsEl.forEach((s) => s.remove());
    this.pz.querySelectorAll<SVGElement>('.pzlines').forEach((l) => { l.style.opacity = '0'; });
    sfx.engine();
    this.T.after(700, () => {
      const scene = el('div', { style: 'position:absolute;inset:0;overflow:hidden;border-radius:12px' });
      scene.innerHTML = `<svg aria-hidden="true" viewBox="0 0 400 300" style="display:block;width:100%;height:100%"><use href="#bg${this.art}" width="400" height="300"/></svg>`;
      const away = el('div', { class: 'away', style: 'position:absolute;left:13%;top:40.7%;width:75%' }, carSvg(this.art, 'width:100%', { spin: true }));
      scene.append(away);
      this.pz.append(scene);
      sfx.engine(); sfx.horn();
      confetti(this.el, this.m.H);
    });
    this.T.after(3100, () => this.win());
  }

  private win(): void {
    this.won = true;
    const sv = state();
    if (!sv.cars.includes(this.art)) sv.cars.push(this.art);
    const old = sv.build.done[this.li];
    const newBest = !!old && this.score > old.best;
    sv.build.done[this.li] = { stars: 3, best: Math.max(this.score, old?.best ?? 0), bestStreak: Math.max(this.bestStreak, old?.bestStreak ?? 0) };
    delete sv.build.pieces[this.li];
    const gemsWon = this.miss ? GEMS.winWithMistakes : GEMS.winClean;
    sv.gems += gemsWon;
    save();
    this.closeWin = showWin(this.el, this.m.W, this.m.H, { score: this.score, stars: 3, bestStreak: this.bestStreak, newBest, gemsWon, look: this.look, fromCar: true },
      () => app().go({ name: 'car', level: this.li }),
      () => app().go(this.li + 1 < BUILD_CARS.length ? { name: 'car', level: this.li + 1 } : { name: 'garage' }));
  }

  destroy(): void { this.T.clear(); this.hud.destroy(); this.closeWin?.(); }
}

