// Line Up, Drop and Pop, Swap It, and the giant board.
import { DEMO_LEVEL, GEMS, GIANT, LEVELS, MIN_TILE, SINGLE_COLOUR_FROM_LEVEL, type LevelDef } from '../data/levels';
import { ACCENT, BOARD_BG, LINE_SOFT, SHADOW, TEN, lookFor, type Look } from '../data/theme';
import { BOMB, EMPTY, checkLineBoard, findRun, isNumber, judgeTrace, lineFrom, makeLineBoard, minRunsFor, snapDir, windows } from '../logic/board';
import { blastArea, collapse, refillLine } from '../logic/drop';
import { aroundTen, crossesTen, isTenSlip, numbersFor, tenOf, type NumberSet } from '../logic/numbers';
import { pick, randomRng } from '../logic/rng';
import { runPoints, starsFor } from '../logic/score';
import { chooseBoard } from '../logic/sizing';
import type { Skill } from '../logic/stats';
import { findLines, goodSwaps, linesAfterSwap, makeSwapBoard, refillSwap, type SwapSpec } from '../logic/swap';
import { SCORE } from '../data/levels';
import { Timers, app, reducedMotion, type Screen } from '../shared/app';
import { buzz, sfx } from '../shared/audio';
import { box, el, handSvg, ICON, svg } from '../shared/dom';
import { balloons, bombFace, flyText, gemFly, goldFlash, replay, sparkLine, spray, tileFace } from '../shared/effects';
import { Hud } from '../shared/hud';
import { addRecord, save, state, type BoardGame, type GiantState } from '../shared/save';
import { Scenery, metrics, type Metrics } from '../shared/scene';
import { say, sayNumbers } from '../shared/speech';
import { playTenCrossing } from '../shared/tenCross';
import { showWin } from '../shared/win';

interface Cell { st: string; fx: number; fy: number }

const GIANT_LEVEL: LevelDef = {
  range: { kind: 'around', tens: GIANT.tens }, dir: GIANT.dir, decoy: true, hintAfter: GIANT.hintAfter,
  phone: { size: 8, runs: GIANT.runsPerPart }, big: { size: 10, runs: GIANT.runsPerPart }, mostlyCrossing: true,
};

export class BoardScreen implements Screen {
  el: HTMLElement;
  private T = new Timers();
  private sc: Scenery;
  private hud: Hud;
  private level: LevelDef;
  private look: Look;
  private nums: NumberSet;
  private n = 6;
  private target = 3;
  private b: number[] = [];
  private cells: Cell[] = [];
  private tiles: HTMLElement[] = [];
  private boardBox: HTMLElement;
  private grid: HTMLElement;
  private road: SVGSVGElement;
  private stepsBox: HTMLElement;
  private comboEl: HTMLElement | null = null;
  private flag: HTMLButtonElement | null = null;
  private hand: SVGSVGElement | null = null;
  private turnEl: HTMLElement | null = null;
  private miniMap: HTMLElement | null = null;
  private m!: Metrics;
  private cs = 40;
  private gap = 2;
  private pad = 12;
  private bx = 0;
  private by = 0;
  private S = 300;

  // Play state.
  private path: number[] = [];
  private start: [number, number] | null = null;
  private lean: { i: number; j: number; x: number; y: number } | null = null;
  private last: number[] = [];
  private crossJump = false;
  private done = 0;
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private miss = false;
  private busy = false;
  private won = false;
  private demo = false;
  private hintShown = false;
  private firstTry = true;
  private itemT0 = Date.now();
  private crossedOnce = false;
  private hintT: number | undefined;
  private tapStart: { i: number; t: number } | null = null;
  private closeWin: (() => void) | null = null;
  private giant: GiantState | null = null;
  private part = 0;
  private origins: number[] = [];

  constructor(private game: BoardGame, private li: number, private isGiant = false) {
    const root = el('div', { class: 'ng', style: 'touch-action:none' });
    this.el = root;
    this.level = isGiant ? GIANT_LEVEL : LEVELS[li];
    this.look = isGiant ? lookFor(game, state().lookTick + 2) : lookFor(game, li);
    this.nums = numbersFor(this.level, randomRng);
    this.sc = new Scenery(root, this.look, state().pick);
    root.append(this.sc.el);

    this.hud = new Hud(game, 3, () => this.back(), () => this.speaker());
    this.boardBox = el('div', { style: 'z-index:4' });
    this.grid = el('div', { style: 'position:absolute;touch-action:none;cursor:pointer' });
    this.road = svg('<svg aria-hidden="true" style="position:absolute;inset:0;z-index:2;overflow:visible;pointer-events:none"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline class="r1"/><polyline class="r2" stroke="#fff"/><polyline class="r3" stroke="' + LINE_SOFT + '" stroke-width="5" stroke-linecap="butt" stroke-dasharray="9 7"/></g></svg>');
    this.grid.append(this.road);
    this.boardBox.append(this.grid);
    this.stepsBox = el('div', { 'aria-hidden': 'true', style: 'z-index:3;display:flex;align-items:flex-end;justify-content:center;gap:8px' });
    root.append(this.stepsBox, this.boardBox, this.hud.bar, this.hud.gemChip, this.hud.gauge);

    this.grid.addEventListener('pointerdown', (e) => this.onDown(e));
    this.grid.addEventListener('pointermove', (e) => this.onMove(e));
    this.grid.addEventListener('pointerup', () => this.onUp());
    this.grid.addEventListener('pointercancel', () => this.cancel());
    this.firstLayout = true;
  }

  private firstLayout = true;

  // ---------- Layout

  private place(W: number, H: number): { S: number; st: [number, number, number, number]; car: [number, number, number]; tileS: number } {
    const m = this.m = metrics(W, H), { u, y0, roadH, land } = m;
    let S: number, st: [number, number, number, number], car: [number, number, number], tileS: number;
    if (land) {
      S = Math.min(H - y0 - 18 - 28, W - 2 * 204);
      this.bx = (W - S) / 2; this.by = y0 + (H - y0 - S) / 2 - 2;
      const side = this.bx, sw = Math.min(side - 28, 280);
      tileS = Math.min(76, sw / 3 - 8);
      st = [W - side + (side - sw) / 2, this.by + S * 0.3, sw, S * 0.4];
      const cw = Math.min(side - 28, 250);
      car = [(side - cw) / 2, H - 26 - cw * 0.47, cw];
    } else {
      const stepH = Math.round(98 * u);
      tileS = Math.round(50 * u);
      S = Math.min(W - 28, H - y0 - 14 - stepH - 16 - roadH - 44, 680 * u);
      const free = H - roadH - 30 - y0 - stepH - S, gp = Math.max(8, Math.min(44, free / 3));
      st = [W / 2 - 150 * u, y0 + gp, 300 * u, stepH];
      this.bx = (W - S) / 2; this.by = y0 + gp + stepH + Math.max(12, Math.min(26, gp));
      const room2 = H - this.by - S - 26, cw2 = Math.min(190 * u, Math.max(0, room2) / 0.47, W * 0.5);
      car = [W / 2 - cw2 / 2, H - 22 - cw2 * 0.47, cw2];
    }
    return { S, st, car, tileS };
  }

  layout(W: number, H: number): void {
    const p = this.place(W, H), m = this.m;
    this.pad = m.pad;
    if (this.firstLayout) {
      this.firstLayout = false;
      this.begin(p.S - 2 * this.pad);
    }
    this.hud.layout(m);
    const cs = Math.floor((p.S - 2 * this.pad) / this.n), S2 = cs * this.n + 2 * this.pad;
    this.bx += (p.S - S2) / 2; this.S = S2; this.cs = cs;
    this.gap = Math.max(2.5, cs * 0.055);
    const acc = ACCENT[this.game];
    this.boardBox.style.cssText = box(this.bx, this.by, this.S, this.S) + `z-index:4;border-radius:${Math.round(cs * 0.28 + this.pad)}px;background:${BOARD_BG[this.game]};box-shadow:0 0 0 ${Math.round(6 * m.u)}px ${acc[1]},0 14px 40px rgba(70,60,120,.13)`;
    this.grid.style.cssText = `position:absolute;left:${this.pad}px;top:${this.pad}px;width:${cs * this.n}px;height:${cs * this.n}px;touch-action:none;cursor:pointer`;
    this.road.setAttribute('width', String(cs * this.n)); this.road.setAttribute('height', String(cs * this.n));
    this.stepsBox.style.cssText = box(...p.st) + 'z-index:3;display:flex;align-items:flex-end;justify-content:center;gap:8px';
    this.stepGeom = { w: p.st[2], h: p.st[3], tileS: p.tileS };
    this.sc.layout(m, p.car);
    this.tiles.forEach((_, i) => this.paint(i));
    this.paintPath();
    this.paintSteps();
    this.placeFlag();
    this.placeMiniMap();
    if (this.hand) this.placeHand();
    // Tiles too small for a finger: ask him to turn the screen back.
    const tooSmall = cs < (app().touch ? MIN_TILE.touch : MIN_TILE.mouse) - 6 || (m.land && H < 480);
    if (tooSmall && !this.turnEl) {
      this.turnEl = el('div', { style: 'position:absolute;inset:0;z-index:50;background:#DDF0FC;display:grid;place-items:center' });
      this.turnEl.innerHTML = '<svg role="img" aria-label="Turn the screen back" viewBox="0 0 200 160" width="260" height="208"><rect x="20" y="86" width="104" height="58" rx="12" fill="none" stroke="#A9A2CE" stroke-width="6" stroke-dasharray="12 9"/><rect x="118" y="24" width="62" height="112" rx="13" fill="#fff" stroke="#3B3561" stroke-width="6"/><path d="M44 70q4-42 52-42M82 14l16 14-16 14" fill="none" stroke="#8E7FE0" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      this.el.append(this.turnEl);
    } else if (!tooSmall && this.turnEl) { this.turnEl.remove(); this.turnEl = null; }
  }

  private stepGeom = { w: 300, h: 98, tileS: 50 };

  // ---------- Starting

  private begin(space: number): void {
    const sv = state();
    if (this.isGiant) {
      this.startGiant(space);
    } else {
      const c = chooseBoard(this.level, space, app().touch, sv.settings.size);
      this.n = c.n; this.target = c.runs;
      this.b = this.newBoard();
    }
    this.hud = this.rebuildHud();
    this.cells = this.b.map(() => ({ st: 'fresh', fx: 0, fy: 0 }));
    this.buildTiles();
    this.hud.update(this.done, this.score, this.streak);
    this.demo = !this.isGiant && this.li + 1 === DEMO_LEVEL;
    if (this.demo) this.showDemo();
    this.T.after(500, () => { this.cells.forEach((c) => { if (c.st === 'fresh') c.st = ''; }); this.tiles.forEach((_, i) => this.paint(i)); });
    this.T.after(250, () => this.instruct());
    this.idle();
  }

  private rebuildHud(): Hud {
    const old = this.hud;
    const h = new Hud(this.game, this.target, () => this.back(), () => this.speaker());
    old.bar.replaceWith(h.bar); old.gemChip.replaceWith(h.gemChip); old.gauge.replaceWith(h.gauge);
    old.destroy();
    return h;
  }

  private spec(n = this.n, nums = this.nums) {
    const target = this.target;
    return { n, lo: nums.lo, hi: nums.hi, decoy: nums.decoy, mostlyCrossing: this.level.mostlyCrossing, minRuns: Math.max(minRunsFor(n), target + 2), minDisjoint: target + 2 };
  }

  private swapSpec(): SwapSpec {
    return { n: this.n, lo: this.nums.lo, hi: this.nums.hi, dir: this.level.dir, decoy: this.nums.decoy, mostlyCrossing: this.level.mostlyCrossing };
  }

  private newBoard(): number[] {
    if (this.game === 'swap') return makeSwapBoard(this.swapSpec(), randomRng);
    const b = makeLineBoard(this.spec(), randomRng);
    // Drop and Pop starts with one bomb, in a tile no planted run needs.
    if (this.game === 'drop') {
      const used = new Set(windows(b, this.n).flatMap((w) => w.cells));
      const free = b.map((_, i) => i).filter((i) => !used.has(i));
      if (free.length) b[pick(randomRng, free)] = BOMB;
    }
    return b;
  }

  // ---------- The giant board

  private startGiant(space: number): void {
    const sv = state(), min = app().touch ? MIN_TILE.touch : MIN_TILE.mouse;
    const p = Math.max(5, Math.min(GIANT.maxPart, Math.floor(space / min)));
    let g = sv.giant[this.game as 'line' | 'drop'];
    if (!g || g.part !== p) {
      g = { board: new Array(GIANT.size * GIANT.size).fill(EMPTY), done: [], tens: [], part: p };
      sv.giant[this.game as 'line' | 'drop'] = g;
    }
    this.giant = g;
    const o: number[] = [];
    for (let k = 0; k * p < GIANT.size; k++) o.push(Math.min(k * p, GIANT.size - p));
    this.origins = Array.from(new Set(o));
    const parts = this.origins.length ** 2;
    while (g.done.length < parts) g.done.push(false);
    this.n = p; this.target = GIANT.runsPerPart;
    this.part = Math.max(0, g.done.findIndex((d) => !d));
    this.loadPart();
  }

  private partRect(k: number): [number, number] {
    const q = this.origins.length;
    return [this.origins[Math.floor(k / q)], this.origins[k % q]];
  }

  /** Takes the visible part out of the giant board; makes it new if it has too few runs. */
  private loadPart(): void {
    const g = this.giant!, p = this.n, [r0, c0] = this.partRect(this.part), N = GIANT.size;
    let ten = g.tens[this.part];
    if (!ten) { ten = pick(randomRng, GIANT.tens); g.tens[this.part] = ten; }
    const { lo, hi } = aroundTen(ten);
    this.nums = { lo, hi, ten, decoy: ten - 10 };
    const sub: number[] = [];
    for (let r = 0; r < p; r++) for (let c = 0; c < p; c++) sub.push(g.board[(r0 + r) * N + c0 + c]);
    const inRange = sub.every((v) => v === EMPTY || v === BOMB || v === this.nums.decoy || (v >= lo && v <= hi));
    const ok = inRange && sub.every((v) => v !== EMPTY) && checkLineBoard(sub, this.spec()).ok;
    this.b = ok ? sub : makeLineBoard(this.spec(), randomRng);
    this.writePart();
  }

  private writePart(): void {
    const g = this.giant!, p = this.n, [r0, c0] = this.partRect(this.part), N = GIANT.size;
    for (let r = 0; r < p; r++) for (let c = 0; c < p; c++) g.board[(r0 + r) * N + c0 + c] = this.b[r * p + c];
    save();
  }

  /** He found the runs in this part: save, then glide to the next part. */
  private nextPart(): void {
    const g = this.giant!;
    g.done[this.part] = true;
    this.writePart();
    const next = g.done.findIndex((d) => !d);
    if (next < 0) { this.win(); return; }
    this.busy = true;
    const [r0, c0] = this.partRect(this.part), [r1, c1] = this.partRect(next);
    const dx = Math.sign(c1 - c0), dy = Math.sign(r1 - r0), calm = reducedMotion();
    this.grid.classList.add('glide');
    this.grid.style.transform = `translate(${-dx * 110}%,${-dy * 110}%)`;
    sfx.whoosh(); sfx.engine();
    this.T.after(calm ? 50 : 900, () => {
      this.grid.classList.remove('glide');
      this.part = next;
      this.loadPart();
      this.done = 0; this.streak = Math.min(this.streak, 6);
      this.cells = this.b.map(() => ({ st: '', fx: 0, fy: 0 }));
      this.buildTiles();
      this.grid.style.transform = `translate(${dx * 110}%,${dy * 110}%)`;
      void this.grid.offsetWidth;
      this.grid.classList.add('glide');
      this.grid.style.transform = '';
      this.flag?.remove(); this.flag = null;
      this.hud.update(this.done, this.score, this.streak);
      this.placeMiniMap();
      this.T.after(calm ? 50 : 900, () => { this.grid.classList.remove('glide'); this.busy = false; this.idle(); });
    });
  }

  private placeMiniMap(): void {
    if (!this.giant || !this.m) return;
    const q = this.origins.length, s = Math.round(9 * this.m.u), acc = ACCENT[this.game][0];
    this.miniMap?.remove();
    const mm = el('div', { 'aria-hidden': 'true', style: `position:absolute;z-index:5;padding:6px;border-radius:12px;background:#fff;box-shadow:${SHADOW};display:grid;grid-template-columns:repeat(${q},${s}px);gap:3px` });
    this.giant.done.forEach((d, k) => mm.append(el('div', { style: `width:${s}px;height:${s}px;border-radius:3px;background:${d ? acc : k === this.part ? '#fff' : '#ECE8F8'};${k === this.part ? `box-shadow:0 0 0 2px ${acc}` : ''}` })));
    const top = this.m.land ? this.m.y0 + 70 : this.m.y0 + 12 + Math.round(38 * this.m.u) + 10;
    mm.style.right = '14px'; mm.style.top = top + 'px';
    this.miniMap = mm;
    this.el.append(mm);
  }

  // ---------- Drawing

  private buildTiles(): void {
    this.tiles.forEach((t) => t.remove());
    this.tiles = this.b.map(() => {
      const t = el('div', { class: 'tile' });
      this.grid.insertBefore(t, this.road);
      return t;
    });
    this.tiles.forEach((_, i) => this.paint(i));
  }

  private neutral(): boolean {
    return !this.isGiant && this.li + 1 >= SINGLE_COLOUR_FROM_LEVEL;
  }

  private paint(i: number): void {
    const t = this.tiles[i], v = this.b[i], c = this.cells[i], n = this.n, cs = this.cs, gap = this.gap;
    if (!t || !c) return;
    const z = Math.round(cs - gap * 2);
    const on = this.path.includes(i), one = this.path.length === 1;
    const diag = this.path.length > 1 && this.path[0] % n !== this.path[1] % n && Math.floor(this.path[0] / n) !== Math.floor(this.path[1] / n);
    let s = `position:absolute;left:${(i % n) * cs + gap}px;top:${Math.floor(i / n) * cs + gap}px;z-index:${on ? 3 : 1};`;
    s += v === BOMB ? bombFace(z) : tileFace(v, z, { neutral: this.neutral(), big: n >= 10 });
    if (this.lean && (this.lean.i === i || this.lean.j === i)) {
      const sg = this.lean.i === i ? 1 : -0.5;
      s += `;transform:translate(${this.lean.x * cs * sg}px,${this.lean.y * cs * sg}px) scale(1.06)`;
    } else if (on) s += `;transform:scale(${one ? 1.12 : diag ? 0.74 : 0.84})`;
    if (c.st === 'gone' || v === EMPTY) s += ';visibility:hidden';
    if (c.st === 'fall' || c.st === 'drop') s += `;--fx:${c.fx * cs}px;--fy:${c.fy * cs}px`;
    if (c.st === 'fresh') s += `;animation-delay:${((i % n) + Math.floor(i / n)) * 28}ms`;
    t.style.cssText = s;
    const cls = 'tile ' + c.st;
    if (t.className !== cls) t.className = cls;
    if (v === BOMB) {
      if (!t.dataset.bomb) { t.innerHTML = `<svg aria-hidden="true" viewBox="0 0 60 60" width="84%" height="84%"><use href="#bomb" width="60" height="60"/></svg>`; t.dataset.bomb = '1'; t.setAttribute('aria-label', 'Bomb'); }
    } else {
      if (t.dataset.bomb) { delete t.dataset.bomb; t.removeAttribute('aria-label'); }
      const txt = isNumber(v) ? String(v) : '';
      if (t.textContent !== txt) t.textContent = txt;
    }
  }

  private setSt(i: number, st: string): void {
    this.cells[i].st = st;
    if (st && this.tiles[i]) { this.tiles[i].classList.remove('wob', 'lit', 'pop', 'hint', 'fresh', 'fall', 'drop', 'hop'); void this.tiles[i].offsetWidth; }
    this.paint(i);
  }

  private center(i: number): [number, number] {
    return [((i % this.n) + 0.5) * this.cs, (Math.floor(i / this.n) + 0.5) * this.cs];
  }

  private paintPath(): void {
    const p = this.path, cs = this.cs, n = this.n;
    const diag = p.length > 1 && p[0] % n !== p[1] % n && Math.floor(p[0] / n) !== Math.floor(p[1] / n) ? 0.74 : 1;
    const pts = p.map((q) => this.center(q).join(',')).join(' ');
    const [r1, r2, r3] = Array.from(this.road.querySelectorAll('polyline'));
    r1.setAttribute('points', pts); r2.setAttribute('points', pts); r3.setAttribute('points', pts);
    r1.setAttribute('stroke', ACCENT[this.game][0]);
    r1.setAttribute('stroke-width', String(cs * 0.98 * diag));
    r2.setAttribute('stroke-width', String(cs * 0.98 * diag - 7));
    this.road.style.opacity = p.length > 1 ? '1' : '0';
  }

  /** The numbers he has picked, as steps: the bigger one is higher. */
  private paintSteps(): void {
    const g = this.stepGeom, u = this.m.u, land = this.m.land;
    const sv = (this.path.length && this.game !== 'swap' ? this.path.map((q) => this.b[q]) : this.last).slice(0, 6);
    const room = Math.round(Math.min(g.tileS, g.w / Math.max(3, sv.length) - 8));
    const ord = sv.slice().sort((a, b) => a - b).filter((a, k, q) => !k || q[k - 1] !== a);
    const rise = Math.min(land ? 30 : 20 * u, (g.h - room - 10) / Math.max(2, ord.length - 1));
    const ped = (q: number) => `width:${room}px;height:${Math.max(0, q * rise)}px;margin-top:5px;background:rgba(255,255,255,.75);border-radius:9px`;
    let jumpAt = sv.findIndex((v, k) => k > 0 && tenOf(v) !== tenOf(sv[k - 1]));
    if (jumpAt > 0 && sv[jumpAt] < sv[0]) jumpAt--;
    const kids: HTMLElement[] = [];
    if (sv.length) {
      sv.forEach((v, k) => kids.push(el('div', { style: 'display:flex;flex-direction:column;align-items:center' },
        el('div', { class: this.crossJump && k === jumpAt ? 'jump' : '', style: tileFace(v, room, { neutral: this.neutral() }) }, String(v)), el('div', { style: ped(ord.indexOf(v)) }))));
    } else {
      const order = this.level.dir === 'down' ? [2, 1, 0] : [0, 1, 2];
      order.forEach((q) => kids.push(el('div', { style: 'display:flex;flex-direction:column;align-items:center' },
        el('div', { style: `width:${room}px;height:${room}px;box-sizing:border-box;border-radius:${room * 0.28}px;background:rgba(255,255,255,.75)` }), el('div', { style: ped(q) }))));
    }
    this.stepsBox.replaceChildren(...kids);
  }

  private placeFlag(): void {
    if (!this.flag || !this.m) return;
    const s = Math.round(72 * this.m.u);
    const x = this.m.land ? this.bx + this.S + 24 : this.bx + this.S - s + 8;
    const y = this.m.land ? this.by + this.S - s : this.by - s - 10;
    this.flag.style.cssText += `;left:${x}px;top:${y}px;width:${s}px;height:${s}px`;
  }

  // ---------- Talking

  private instruction(): string {
    const d = this.level.dir;
    if (this.game === 'swap') return 'Swap two numbers to make three in a row. ' + (d === 'up' ? 'Small to big.' : d === 'down' ? 'Big to small.' : 'Up or down.');
    if (this.isGiant) return 'Find three lines, and the board moves on.';
    return d === 'up' ? 'Draw a line through numbers that go up. Start with the smallest.' : d === 'down' ? 'Draw a line through numbers that go down. Start with the biggest.' : 'Draw a line through numbers in order. Up or down.';
  }

  private instruct(): void { say(this.instruction()); }

  private speaker(): void {
    if (this.busy) return;
    sfx.tap();
    this.instruct();
    if (this.level.hintAfter !== null) this.glow();
  }

  // ---------- Hints and the demo

  private showDemo(): void {
    if (this.game === 'swap') {
      const s = goodSwaps(this.b, this.n, this.level.dir)[0];
      if (!s) return;
      this.demoSwap = s;
    } else {
      const r = findRun(this.b, this.n, this.level.dir);
      if (!r) return;
      this.path = r;
    }
    this.hand = handSvg('position:absolute;z-index:8;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(70,60,120,.3))', this.game === 'swap' ? 'nudge' : '');
    this.grid.append(this.hand);
    this.placeHand();
  }

  private demoSwap: [number, number] | null = null;

  private placeHand(): void {
    if (!this.hand) return;
    const cs = this.cs, n = this.n, hs = Math.max(46, Math.min(70, cs * 0.8));
    const last = this.demoSwap ? this.demoSwap[0] : this.path[this.path.length - 1] ?? 0;
    let s = `position:absolute;z-index:8;pointer-events:none;width:${hs}px;height:${hs * 1.27}px;left:${((last % n) + 0.5) * cs - hs * 0.1}px;top:${(Math.floor(last / n) + 0.5) * cs + cs * 0.2}px;filter:drop-shadow(0 4px 6px rgba(70,60,120,.3));`;
    if (this.demoSwap) { const [a, b] = this.demoSwap; s += `--fx:${((b % n) - (a % n)) * cs}px;--fy:${(Math.floor(b / n) - Math.floor(a / n)) * cs}px`; }
    this.hand.style.cssText = s;
  }

  private endDemo(): void {
    if (!this.demo) return;
    this.demo = false;
    this.hand?.remove(); this.hand = null; this.demoSwap = null;
    this.path = []; this.paintPath();
    this.tiles.forEach((_, i) => this.paint(i));
  }

  private clearHint(): void {
    this.T.cancel(this.hintT);
    this.cells.forEach((c, i) => { if (c.st === 'hint' || c.st === 'fresh') { c.st = ''; this.paint(i); } });
  }

  /** Waits for the level's hint time; then one valid move glows slowly. Nothing else moves. */
  private idle(): void {
    this.T.cancel(this.hintT);
    const after = this.level.hintAfter;
    if (after === null) return;
    this.hintT = this.T.after(after * 1000, () => { if (!this.busy && !this.won && !this.start) this.glow(); });
  }

  private glow(): void {
    const cells = this.game === 'swap' ? goodSwaps(this.b, this.n, this.level.dir)[0] : findRun(this.b, this.n, this.level.dir);
    if (!cells) return;
    this.hintShown = true;
    cells.forEach((i) => { this.cells[i].st = 'hint'; this.paint(i); });
  }

  // ---------- Touch

  private at(e: PointerEvent): [number, number] {
    const b = this.grid.getBoundingClientRect();
    return [((e.clientY - b.top) / b.height) * this.n, ((e.clientX - b.left) / b.width) * this.n];
  }

  private onDown(e: PointerEvent): void {
    if (this.busy || this.won) return;
    const [y, x] = this.at(e), r = Math.floor(y), c = Math.floor(x), n = this.n;
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    this.endDemo();
    this.clearHint();
    this.path = [];
    const i = r * n + c;
    if (!isNumber(this.b[i]) && this.b[i] !== BOMB) return;
    try { this.grid.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    if (this.b[i] === BOMB) { this.boom(i); return; }
    this.start = [r, c];
    this.tapStart = { i, t: Date.now() };
    if (this.game === 'swap') { sfx.pickCard(); buzz(6); this.lean = null; this.paint(i); this.tiles[i].style.transform = 'scale(1.08)'; return; }
    this.path = [i];
    sfx.tick(1, false); buzz(8);
    this.paint(i); this.paintPath(); this.paintSteps();
  }

  private onMove(e: PointerEvent): void {
    if (!this.start) return;
    const [y, x] = this.at(e), n = this.n, dy = y - this.start[0] - 0.5, dx = x - this.start[1] - 0.5;
    if (this.game === 'swap') {
      const hz = Math.abs(dx) > Math.abs(dy), q = hz ? dx : dy;
      const R = this.start[0] + (hz ? 0 : Math.sign(q)), C = this.start[1] + (hz ? Math.sign(q) : 0), from = this.start[0] * n + this.start[1];
      const prev = this.lean;
      if (R < 0 || C < 0 || R >= n || C >= n || Math.abs(q) < 0.08 || !isNumber(this.b[R * n + C])) {
        this.lean = null;
      } else if (Math.abs(q) > 0.45) {
        this.lean = null;
        this.start = null;
        if (prev) { this.paint(prev.i); this.paint(prev.j); }
        this.trySwap(from, R * n + C);
        return;
      } else {
        // Both tiles lean towards each other before they change places.
        this.lean = { i: from, j: R * n + C, x: hz ? q : 0, y: hz ? 0 : q };
      }
      if (prev) { this.paint(prev.i); this.paint(prev.j); }
      if (this.lean) { this.paint(this.lean.i); this.paint(this.lean.j); }
      return;
    }
    const k = Math.round(Math.max(Math.abs(dx), Math.abs(dy)));
    let out = [this.start[0] * n + this.start[1]];
    if (k > 0) out = lineFrom(this.b, n, out[0], snapDir(dy, dx), k + 1);
    if (out.join() !== this.path.join()) {
      const old = this.path;
      this.path = out;
      const down = out.length > 1 && this.b[out[1]] < this.b[out[0]];
      sfx.tick(out.length, down); buzz(8);
      // Each tile hops as it joins.
      const added = out.filter((q) => !old.includes(q));
      new Set([...old, ...out]).forEach((q) => this.paint(q));
      added.forEach((q) => { if (out.length > 1) replay(this.tiles[q], 'hop'); });
      this.paintPath(); this.paintSteps();
    }
  }

  private cancel(): void {
    const old = this.path.concat(this.lean ? [this.lean.i, this.lean.j] : []);
    this.path = []; this.lean = null; this.start = null;
    old.forEach((q) => this.paint(q));
    this.paintPath(); this.paintSteps();
  }

  private onUp(): void {
    if (!this.start) return;
    if (this.game === 'swap') {
      const t = this.tapStart, prev = this.lean;
      this.start = null; this.lean = null;
      if (prev) { this.paint(prev.i); this.paint(prev.j); }
      if (t) this.paint(t.i);
      return;
    }
    this.start = null;
    const p = this.path, v = p.map((i) => this.b[i]);
    if (p.length < 2) { this.path = []; p.forEach((q) => this.paint(q)); this.paintPath(); this.paintSteps(); this.idle(); return; }
    const res = judgeTrace(v, this.level.dir);
    if (!res.ok) { this.wrong(p, v, res.slip); return; }
    this.right(p, v, true);
  }

  // ---------- Answers

  private skillsFor(v: number[], ok: boolean): Skill[] {
    const down = this.level.dir === 'down' || (v.length > 1 && v[1] < v[0] && ok);
    const cross = crossesTen(v.filter(isNumber)) || v.some((x, k) => k > 0 && isTenSlip(v[k - 1], x));
    const s: Skill[] = [];
    if (down) s.push('down');
    if (cross) s.push('cross');
    if (!s.length) s.push('inside');
    return s;
  }

  private record(v: number[], ok: boolean, slip = false): void {
    let bad: number | undefined;
    if (!ok) {
      const d = this.level.dir === 'down' ? -1 : 1;
      const k = v.findIndex((x, i) => i > 0 && x - v[i - 1] !== (this.level.dir === 'both' ? v[1] - v[0] : d));
      bad = k > 0 ? v[k] : v[0];
    }
    addRecord({ t: Date.now(), game: this.game, level: this.isGiant ? 11 : this.li + 1, skills: this.skillsFor(v, ok), nums: v, ok, first: this.firstTry, hint: this.hintShown, secs: Math.round((Date.now() - this.itemT0) / 100) / 10, slip: slip || undefined, bad });
  }

  /** A gentle mistake: tiles wobble like jelly and settle, with a soft honk. */
  private wrong(p: number[], v: number[], slip: boolean): void {
    this.busy = true;
    p.forEach((i) => this.setSt(i, 'wob'));
    this.path = []; this.paintPath(); this.paintSteps();
    sfx.honk(); buzz(20);
    if (p.length > 2) {
      this.streak = 0; this.miss = true;
      this.record(v, false, slip);
      this.firstTry = false;
      this.hud.update(this.done, this.score, this.streak);
    }
    this.T.after(520, () => {
      p.forEach((i) => { if (this.cells[i].st === 'wob') this.setSt(i, ''); });
      // The 59-to-50 mistake always gets the ten-crossing animation.
      const k = v.findIndex((x, i) => i > 0 && isTenSlip(v[i - 1], x));
      if (slip && k > 0) { this.showCrossing(v[k - 1], v[k - 1] + 1, () => { this.busy = false; this.idle(); }); return; }
      this.busy = false;
      this.idle();
    });
  }

  private showCrossing(from: number, to: number, then: () => void): void {
    playTenCrossing(this.el, from, to, { W: this.m.W, H: this.m.H }, then);
  }

  /** A correct run. counts: false for runs that formed by themselves (Swap It). */
  private right(p: number[], v: number[], counts: boolean, after?: () => void): void {
    this.busy = true;
    this.clearHint();
    const d = v[1] - v[0];
    sayNumbers(v);
    // The numbers light up one by one, in time with the voice.
    p.forEach((i, k) => this.T.after(60 + k * 240, () => { this.setSt(i, 'lit'); sfx.light(k, d < 0); }));
    this.T.after(160 + p.length * 240, () => this.burst(p, v, counts, after));
  }

  private burst(p: number[], v: number[], counts: boolean, after?: () => void): void {
    const cs = this.cs, n = this.n;
    const cross = crossesTen(v);
    const pts = counts ? runPoints(v) : v.length * SCORE.autoPerTile;
    spray(this.grid, p.map((i) => [...this.center(i), this.b[i]] as [number, number, number]), cs, p.length > 3);
    p.forEach((i, k) => { this.setSt(i, 'pop'); sfx.burst(k); });
    // Neighbours hop.
    p.forEach((i) => [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([a, b]) => {
      const y = Math.floor(i / n) + a, x = (i % n) + b;
      if (y >= 0 && x >= 0 && y < n && x < n && !p.includes(y * n + x) && !this.cells[y * n + x].st) replay(this.tiles[y * n + x], 'hop');
    }));
    const mid = p[Math.floor(p.length / 2)], [mx, my] = this.center(mid);
    flyText(this.grid, mx, my - cs * 0.4, '+' + pts, Math.max(32, cs * 0.55));
    if (p.length >= 5) { sparkLine(this.grid, p.map((i) => this.center(i)), cs); replay(this.boardBox, 'bounce'); }
    this.last = v; this.path = []; this.paintPath();
    this.crossJump = cross && counts;
    this.paintSteps();
    if (cross && counts) {
      sfx.crossTen();
      // The tens digit jumps up with a gold flash; a gem flies to the counter.
      goldFlash(this.grid, mx, my, cs * 2.4);
      this.gem(mid);
    }
    this.T.after(340, () => {
      p.forEach((i) => { this.b[i] = EMPTY; this.cells[i].st = 'gone'; this.paint(i); });
      this.score += pts;
      if (counts) {
        this.done++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.record(v, true);
        this.firstTry = true; this.hintShown = false; this.itemT0 = Date.now();
        sfx.point();
        this.celebrateStreak();
        if (this.done === Math.ceil(this.target / 2)) balloons(this.el, this.m.H, this.m.u);
      }
      this.hud.update(this.done, this.score, this.streak);
      const firstCross = counts && cross && !this.crossedOnce;
      if (firstCross) this.crossedOnce = true;
      const proceed = () => {
        this.crossJump = false;
        // Runs that formed by themselves: the caller carries on.
        if (!counts) { after?.(); return; }
        if (this.isGiant && this.done >= this.target) { this.afterRun(p, v.length >= 4, () => this.nextPart()); return; }
        if (this.done >= this.target + 2) { this.busy = true; this.T.after(500, () => this.win()); return; }
        if (this.done === this.target) this.showFlag();
        this.afterRun(p, v.length >= 4, () => { this.busy = false; after?.(); this.idle(); });
      };
      if (firstCross) {
        // The first crossing in each level gets the full animation; later ones only the jumping digit.
        const nine = v.find((x, k) => k < v.length - 1 && tenOf(v[k + 1]) !== tenOf(x))!;
        const nextV = v[v.indexOf(nine) + 1];
        this.T.after(500, () => this.showCrossing(nine, nextV, proceed));
      } else proceed();
    });
  }

  /** Streak celebrations: 3 in a row, his car zooms across; 5 in a row, with flames and a horn tune. */
  private celebrateStreak(): void {
    if (this.streak >= 2) {
      this.comboEl?.remove();
      const u = this.m.u, sz = Math.round(56 * u);
      const left = this.m.land ? this.bx - 74 * u : 14 + Math.round(60 * u);
      const top = this.m.land ? this.by + 8 : this.m.y0 + 12;
      this.comboEl = el('div', { class: 'combo', style: `position:absolute;z-index:6;left:${left}px;top:${top}px;min-width:${sz}px;height:${sz}px;padding:0 8px;box-sizing:border-box;border-radius:${Math.round(20 * u)}px;background:${TEN[(this.streak * 3) % 11]};display:flex;align-items:center;justify-content:center;font-size:${Math.round(27 * u)}px;font-weight:700;box-shadow:0 0 0 4px #fff,${SHADOW};pointer-events:none` }, '\u00d7' + this.streak);
      this.el.append(this.comboEl);
    }
    if (this.streak % 3 === 0 || this.streak === 5) {
      this.sc.dash(this.streak >= 5, this.m.W);
      sfx.engine();
      if (this.streak === 5) sfx.hornTune();
    }
  }

  private gem(from: number): void {
    const sv = state();
    sv.gems += GEMS.perCrossing; save();
    const [x, y] = this.center(from);
    const o: [number, number] = [this.bx + this.pad + x, this.by + this.pad + y];
    gemFly(this.el, o, this.hud.gemTarget(), () => { this.hud.setGems(sv.gems); sfx.gem(); });
  }

  /** What happens to the board after a run: nothing falls (Line Up), or tiles fall and new ones drop in. */
  private afterRun(p: number[], bomb: boolean, then: () => void): void {
    if (this.game === 'line') {
      if (!windows(this.b, this.n).length) this.T.after(300, () => { this.refresh(); then(); });
      else then();
      return;
    }
    if (this.game === 'drop') { this.dropIn(p, bomb ? 1 : 0); this.T.after(560, then); return; }
    this.swapRefill(bomb ? 1 : 0, then);
  }

  /** No move left: the board refreshes with a short animation. */
  private refresh(): void {
    this.b = this.isGiant ? makeLineBoard(this.spec(), randomRng) : this.newBoard();
    this.cells = this.b.map(() => ({ st: 'fresh', fx: 0, fy: 0 }));
    this.buildTiles();
    if (this.isGiant) this.writePart();
    this.T.after(600, () => this.cells.forEach((c, i) => { if (c.st === 'fresh') { c.st = ''; this.paint(i); } }));
  }

  private animateFall(fall: number[], fresh: number[]): void {
    const fr = new Set(fresh);
    this.cells = this.b.map((_, i) => fr.has(i) ? { st: 'drop', fx: 0, fy: -fall[i] } : fall[i] ? { st: 'fall', fx: 0, fy: -fall[i] } : { st: '', fx: 0, fy: 0 });
    this.tiles.forEach((t, i) => { t.classList.remove('fall', 'drop', 'pop', 'lit'); this.paint(i); });
    sfx.fall();
    this.T.after(560, () => this.cells.forEach((c, i) => { if (c.st === 'fall' || c.st === 'drop') { c.st = ''; this.paint(i); } }));
  }

  private dropIn(gone: number[], bombs: number): void {
    const col = collapse(this.b, this.n, gone);
    const next = refillLine(col.board, this.n, col.fresh, { lo: this.nums.lo, hi: this.nums.hi, decoy: this.nums.decoy, minRuns: 2 }, randomRng, bombs);
    if (!next) { this.refresh(); return; }
    this.b = next;
    this.animateFall(col.fall, col.fresh);
    if (this.isGiant) this.writePart();
  }

  private swapRefill(bombs: number, then: () => void, depth = 0): void {
    const r = refillSwap(this.b, this.swapSpec(), randomRng, bombs);
    this.b = r.board;
    this.animateFall(r.fall, r.fresh);
    this.T.after(600, () => {
      // Runs that form by themselves burst and give points, but do not count towards the target.
      const lines = findLines(this.b, this.n, this.level.dir);
      if (lines.length && depth < 6) {
        const all = Array.from(new Set(lines.flatMap((l) => l.cells)));
        const v = lines[0].values;
        this.right(all, v, false, () => this.swapRefill(0, then, depth + 1));
        return;
      }
      if (goodSwaps(this.b, this.n, this.level.dir).length < 2) { this.b = makeSwapBoard(this.swapSpec(), randomRng); this.refreshTiles(); }
      then();
    });
  }

  private refreshTiles(): void {
    this.cells = this.b.map(() => ({ st: 'fresh', fx: 0, fy: 0 }));
    this.buildTiles();
  }

  /** Bomb: fuse sparks, a quick flash, tiles tumble away, a small shake. Points, but not a run. */
  private boom(i: number): void {
    this.busy = true; this.start = null; this.path = [];
    const area = blastArea(this.n, i), cs = this.cs;
    sfx.fuse();
    this.T.after(180, () => {
      sfx.bomb(); buzz(40);
      const [x, y] = this.center(i);
      goldFlash(this.grid, x, y, cs * 3.4);
      replay(this.boardBox, 'thump');
      const hit = area.filter((q) => isNumber(this.b[q]) || q === i);
      spray(this.grid, hit.map((q) => [...this.center(q), this.b[q]] as [number, number, number]), cs, true);
      hit.forEach((q) => this.setSt(q, 'pop'));
      const pts = hit.filter((q) => isNumber(this.b[q])).length * SCORE.bombPerTile;
      flyText(this.grid, x, y - cs * 0.4, '+' + pts, Math.max(32, cs * 0.55));
      this.T.after(340, () => {
        this.score += pts;
        this.hud.update(this.done, this.score, this.streak);
        hit.forEach((q) => { this.b[q] = EMPTY; });
        if (this.game === 'drop') { this.dropIn(hit, 0); this.T.after(560, () => { this.busy = false; this.idle(); }); }
        else if (this.game === 'swap') this.swapRefill(0, () => { this.busy = false; this.idle(); });
        else { hit.forEach((q) => { this.cells[q].st = 'gone'; this.paint(q); }); this.busy = false; this.idle(); }
      });
    });
  }

  // ---------- Swap It

  private trySwap(i: number, j: number): void {
    if (!isNumber(this.b[i]) || !isNumber(this.b[j])) return;
    this.busy = true;
    const n = this.n, before = this.b.slice();
    const slide = () => {
      const dx = (j % n) - (i % n), dy = Math.floor(j / n) - Math.floor(i / n);
      [this.b[i], this.b[j]] = [this.b[j], this.b[i]];
      this.cells[i] = { st: 'fall', fx: dx, fy: dy }; this.cells[j] = { st: 'fall', fx: -dx, fy: -dy };
      this.tiles[i].classList.remove('fall'); this.tiles[j].classList.remove('fall');
      void this.tiles[i].offsetWidth;
      this.paint(i); this.paint(j);
    };
    slide(); sfx.slide();
    const lines = linesAfterSwap(before, n, this.level.dir, i, j);
    if (!lines.length) {
      // A swap that makes no run slides back with the soft honk.
      this.streak = 0; this.miss = true;
      this.record([before[i], before[j]], false);
      this.firstTry = false;
      this.hud.update(this.done, this.score, this.streak);
      this.T.after(430, () => { slide(); sfx.slideBack(); sfx.honk(); });
      this.T.after(880, () => { this.cells[i].st = this.cells[j].st = ''; this.paint(i); this.paint(j); this.busy = false; this.idle(); });
      return;
    }
    const main = lines.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
    const all = Array.from(new Set([...main.cells, ...lines.flatMap((l) => l.cells)]));
    this.T.after(430, () => {
      this.cells[i].st = this.cells[j].st = ''; this.paint(i); this.paint(j);
      this.right(all, main.values, true);
    });
  }

  // ---------- Finishing

  private showFlag(): void {
    if (this.flag || this.won) return;
    this.flag = el('button', { type: 'button', 'aria-label': 'Finish', class: 'appear', style: `position:absolute;z-index:6;padding:0;border:0;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 0 0 5px ${ACCENT[this.game][0]},${SHADOW}` });
    this.flag.innerHTML = ICON.flag;
    this.flag.addEventListener('click', () => { if (!this.won && !this.busy) this.win(); });
    this.el.append(this.flag);
    this.placeFlag();
    sfx.engine();
  }

  private win(): void {
    if (this.won) return;
    this.won = true; this.busy = true;
    this.T.cancel(this.hintT);
    const sv = state();
    let newBest = false, stars = 3;
    if (this.isGiant) {
      sv.giant[(this.game === 'drop' ? 'dropDone' : 'lineDone')] = true;
      sv.giant[this.game as 'line' | 'drop'] = null;
    } else {
      stars = starsFor(this.done, this.target);
      const old = sv.levels[this.game][this.li];
      newBest = !!old && this.score > old.best;
      sv.levels[this.game][this.li] = { stars: Math.max(stars, old?.stars ?? 0), best: Math.max(this.score, old?.best ?? 0), bestStreak: Math.max(this.bestStreak, old?.bestStreak ?? 0) };
    }
    const gemsWon = this.miss ? GEMS.winWithMistakes : GEMS.winClean;
    sv.gems += gemsWon;
    save();
    this.closeWin = showWin(this.el, this.m.W, this.m.H, { score: this.score, stars, bestStreak: this.bestStreak, newBest, gemsWon, look: this.look, fromCar: false },
      () => app().go(this.isGiant ? { name: 'giant', game: this.game as 'line' | 'drop' } : { name: 'play', game: this.game, level: this.li }),
      () => {
        if (this.isGiant || this.li + 1 >= LEVELS.length) app().go({ name: 'levels', game: this.game });
        else app().go({ name: 'play', game: this.game, level: this.li + 1 });
      });
  }

  private back(): void {
    sfx.tap();
    if (this.isGiant && this.giant) this.writePart();
    app().go({ name: 'levels', game: this.game });
  }

  destroy(): void {
    this.T.clear();
    this.hud.destroy();
    this.closeWin?.();
  }
}
