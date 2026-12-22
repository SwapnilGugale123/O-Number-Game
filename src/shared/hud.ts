// The bar at the top of every game: back, the score display, and the speaker.
// Score display: runs left (a number and a row of lights), three stars, the score, and a
// small speedometer for the streak. It changes only after his move, then goes still.
import { ACCENT, DOT_EMPTY, INK, SHADOW, STAR } from '../data/theme';
import type { Game } from '../logic/stats';
import { box, el, gemSvg, ICON, roundButton, STAR_PATH } from './dom';
import { replay } from './effects';
import type { Metrics } from './scene';
import { state } from './save';

export class Hud {
  readonly bar: HTMLElement;
  readonly gemChip: HTMLElement;
  readonly gauge: HTMLElement;
  private pill: HTMLElement;
  private left: HTMLElement;
  private dots: HTMLElement;
  private stars: SVGPathElement[] = [];
  private score: HTMLElement;
  private gemNum: HTMLElement;
  private needle: SVGElement;
  private streakNum: SVGTextElement;
  private shown = { score: -1, done: -1 };
  private rolling = 0;
  private m: Metrics | null = null;

  constructor(private game: Game, private target: number, onBack: () => void, onSpeaker: () => void, private progressBar = false) {
    const acc = ACCENT[game][0];
    this.left = el('span', { style: `color:${acc};font-weight:700;line-height:1` });
    this.dots = el('div', { style: 'display:flex;align-items:center;gap:4px' });
    this.score = el('span', { style: 'text-align:right;line-height:1;font-variant-numeric:tabular-nums' }, '0');
    const starBox = el('div', { style: 'display:flex;align-items:center;gap:1px' });
    for (let k = 0; k < 3; k++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 40 40');
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('class', 'star-s');
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', STAR_PATH); p.setAttribute('stroke-width', '3'); p.setAttribute('stroke-linejoin', 'round');
      s.append(p); starBox.append(s); this.stars.push(p);
    }
    this.pill = el('div', { role: 'status', 'aria-label': 'Score', style: `flex:0 1 auto;box-sizing:border-box;border-radius:99px;background:#fff;display:flex;align-items:center;box-shadow:${SHADOW}` },
      progressBar ? null : this.left, this.dots, starBox, this.score);
    this.bar = el('div', { style: 'z-index:5;display:flex;align-items:center;justify-content:space-between;gap:10px' });
    this.bar.append(roundButton('Back', ICON.back, 50, onBack), this.pill, roundButton('Say it again', ICON.speaker, 50, onSpeaker));

    this.gemNum = el('span', {}, String(state().gems));
    this.gemChip = el('div', { style: `position:absolute;z-index:5;right:14px;border-radius:99px;display:flex;align-items:center;gap:6px;line-height:1;background:#fff;box-shadow:${SHADOW};color:${INK}` });
    this.gemChip.innerHTML = gemSvg('flex:none;width:22px;height:22px');
    this.gemChip.append(this.gemNum);

    // The streak speedometer.
    this.gauge = el('div', { 'aria-hidden': 'true', style: `position:absolute;z-index:5;left:14px;border-radius:18px;background:#fff;box-shadow:${SHADOW};display:grid;place-items:center` });
    this.gauge.innerHTML = `<svg viewBox="0 0 60 40" width="84%" height="84%"><path d="M8 34a22 22 0 0 1 44 0" fill="none" stroke="${DOT_EMPTY}" stroke-width="7" stroke-linecap="round"/><path d="M8 34a22 22 0 0 1 44 0" fill="none" stroke="${acc}" stroke-width="7" stroke-linecap="round" stroke-dasharray="69.1" stroke-dashoffset="69.1" class="arc" style="transition:stroke-dashoffset .6s cubic-bezier(.3,1.4,.5,1)"/><g class="needle" style="transform-origin:30px 34px;transform:rotate(-90deg);transition:transform .6s cubic-bezier(.3,1.4,.5,1)"><path d="M30 34V14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g><circle cx="30" cy="34" r="4.500" fill="${INK}"/><text x="30" y="29" text-anchor="middle" font-size="0" fill="${INK}"></text></svg>`;
    this.needle = this.gauge.querySelector('.needle')!;
    this.streakNum = this.gauge.querySelector('text')!;
  }

  layout(m: Metrics): void {
    this.m = m;
    const barW = Math.min(m.W - 28, 560 * m.u);
    this.bar.style.cssText += ';' + box((m.W - barW) / 2, m.barY, barW, m.bs);
    this.bar.querySelectorAll('button').forEach((b) => { b.style.width = b.style.height = m.bs + 'px'; });
    const pk = m.W < 430 ? 0.84 : m.u;
    this.pill.style.height = Math.round(m.bs * 0.88) + 'px';
    this.pill.style.padding = `0 ${Math.round(14 * pk)}px`;
    this.pill.style.gap = Math.round(6 * pk) + 'px';
    this.left.style.fontSize = Math.round(26 * m.u) + 'px';
    this.left.style.minWidth = Math.round(18 * m.u) + 'px';
    this.score.style.fontSize = Math.round(21 * m.u) + 'px';
    this.score.style.minWidth = Math.round(40 * pk) + 'px';
    this.pill.querySelectorAll<SVGElement>('.star-s').forEach((s) => { s.style.width = s.style.height = Math.round(22 * pk) + 'px'; });
    const chipH = Math.round(38 * m.u);
    this.gemChip.style.cssText += `;height:${chipH}px;padding:0 ${Math.round(12 * m.u)}px;font-size:${Math.round(18 * m.u)}px;top:${m.land ? m.barY + (m.bs - chipH) / 2 : m.y0 + 12}px`;
    const g = Math.round(46 * m.u);
    this.gauge.style.cssText += `;width:${Math.round(g * 1.25)}px;height:${g}px;top:${m.land ? m.barY + (m.bs - g) / 2 : m.y0 + 12}px`;
    this.shown.done = -1;
  }

  /** Where gems fly to. */
  gemTarget(): [number, number] {
    const r = this.gemChip.getBoundingClientRect(), p = this.gemChip.offsetParent?.getBoundingClientRect();
    return [r.left - (p?.left ?? 0) + 16, r.top - (p?.top ?? 0) + 6];
  }

  setGems(n: number, bump = true): void {
    this.gemNum.textContent = String(n);
    if (bump) replay(this.gemChip, 'pulse');
  }

  /** Runs found, score, streak. For Build a Car, done/target is the share of pieces. */
  update(done: number, score: number, streak: number): void {
    const acc = ACCENT[this.game][0], pk = this.m && this.m.W < 430 ? 0.84 : this.m?.u ?? 1;
    if (done !== this.shown.done) {
      const ds = Math.round(11 * pk);
      if (this.progressBar) {
        const pc = Math.min(100, (done / this.target) * 100);
        this.dots.replaceChildren(el('div', { class: 'dot', style: `flex:none;width:${Math.round(76 * pk)}px;height:${Math.round(13 * pk)}px;border-radius:99px;background:linear-gradient(90deg,${acc} ${pc}%,${DOT_EMPTY} ${pc}%)` }));
      } else {
        const lights = [];
        for (let i = 0; i < this.target; i++) {
          const on = i < done;
          lights.push(el('div', { class: 'dot', style: `flex:none;width:${ds}px;height:${ds}px;border-radius:50%;background:${on ? acc : DOT_EMPTY};${on ? 'transform:scale(1.15)' : ''}` }));
        }
        this.dots.replaceChildren(...lights);
        this.left.textContent = String(Math.max(0, this.target - done));
        if (this.shown.done >= 0 && done > this.shown.done) replay(this.left, 'pulse');
      }
      const earned = this.progressBar ? (done >= this.target ? 3 : 0) : done >= this.target + 2 ? 3 : done >= this.target + 1 ? 2 : done >= this.target ? 1 : 0;
      this.stars.forEach((p, k) => {
        const on = k < earned;
        p.setAttribute('fill', on ? STAR.fill : STAR.empty);
        p.setAttribute('stroke', on ? STAR.line : STAR.emptyLine);
        if (on && this.shown.done >= 0 && p.dataset.on !== '1') replay(p.parentElement!, 'pulse');
        p.dataset.on = on ? '1' : '';
      });
      this.shown.done = done;
    }
    if (score !== this.shown.score) this.roll(score);
    // The needle climbs with each correct answer in a row and drops back gently after a mistake.
    const s = Math.min(streak, 6);
    this.needle.style.transform = `rotate(${-90 + (s / 6) * 180}deg)`;
    (this.gauge.querySelector('.arc') as SVGPathElement).style.strokeDashoffset = String(69.1 * (1 - s / 6));
    this.streakNum.textContent = '';
  }

  /** Rolling digits, like a car's distance meter. */
  private roll(to: number): void {
    const from = Math.max(0, this.shown.score);
    this.shown.score = to;
    cancelAnimationFrame(this.rolling);
    if (from === to || from > to) { this.score.textContent = String(to); return; }
    const t0 = performance.now(), d = 500;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / d);
      this.score.textContent = String(Math.round(from + (to - from) * k));
      if (k < 1) this.rolling = requestAnimationFrame(step);
    };
    this.rolling = requestAnimationFrame(step);
    replay(this.score, 'pulse');
  }

  destroy(): void { cancelAnimationFrame(this.rolling); }
}
