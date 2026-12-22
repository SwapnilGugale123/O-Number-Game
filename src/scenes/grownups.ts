// The grown-ups page: is he getting better? Words are fine here.
import { ACCENT, INK, INK_SOFT, SHADOW, TEN } from '../data/theme';
import { dashboard, type Dashboard } from '../logic/stats';
import { app, type Screen } from '../shared/app';
import { sfx } from '../shared/audio';
import { el, ICON, roundButton } from '../shared/dom';
import { levelsFinished, resetAll, save, state } from '../shared/save';

const card = `background:#fff;border-radius:22px;box-shadow:${SHADOW};padding:16px 18px;`;

export class GrownUpsScreen implements Screen {
  el: HTMLElement;
  private body: HTMLElement;

  constructor() {
    this.el = el('div', { class: 'ng', style: 'background:#F4F2FC' });
    this.body = el('div', { style: 'position:absolute;inset:0;overflow-y:auto;touch-action:pan-y;-webkit-user-select:text;user-select:text' });
    this.el.append(this.body);
    this.render();
  }

  private render(): void {
    const sv = state(), d = dashboard(sv.records, sv.weeks, sv.play, levelsFinished(), Date.now());
    const wrap = el('div', { style: `max-width:880px;margin:0 auto;padding:18px 16px 40px;display:flex;flex-direction:column;gap:16px;color:${INK};font-size:16px` });
    wrap.append(el('div', { style: 'display:flex;align-items:center;gap:14px' },
      roundButton('Back', ICON.back, 50, () => { sfx.tap(); app().go({ name: 'home' }); }),
      el('h1', { style: 'margin:0;font-size:26px' }, 'Grown-ups')));

    if (!d.answersThisWeek && !sv.records.length) {
      wrap.append(el('div', { style: card + `color:${INK_SOFT}` }, 'No answers yet. The figures fill in as he plays. Everything stays on this device.'));
    }
    wrap.append(this.topLine(d));
    wrap.append(this.keyFigures(d));
    wrap.append(this.skills(d));
    wrap.append(this.chart(d));
    wrap.append(el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px' }, this.slips(d), this.tricky(d)));
    wrap.append(this.settings());
    wrap.append(el('p', { style: `margin:0;font-size:13px;color:${INK_SOFT}` }, 'Correct at first try: answers right the first time with no hint, out of all answers this week. Weeks start on Monday. Full records are kept for 12 weeks, then weekly totals. Nothing is sent anywhere.'));
    this.body.replaceChildren(wrap);
  }

  private topLine(d: Dashboard): HTMLElement {
    let text = 'Not enough answers yet to say which skill is strongest. Each skill needs 10 answers this week.';
    if (d.strongest && d.weakest && d.strongest.skill !== d.weakest.skill) text = `Strongest: ${d.strongest.name.toLowerCase()} (${d.strongest.now}%). Needs practice: ${d.weakest.name.toLowerCase()} (${d.weakest.now}%).`;
    else if (d.strongest) text = `Strongest so far: ${d.strongest.name.toLowerCase()} (${d.strongest.now}%).`;
    return el('div', { style: card + `font-size:19px;line-height:1.4;border-left:8px solid ${ACCENT.line[0]}` }, text);
  }

  private keyFigures(d: Dashboard): HTMLElement {
    const fig = (label: string, value: string, col: string) => el('div', { style: card + 'display:flex;flex-direction:column;gap:6px' },
      el('span', { style: `font-size:34px;font-weight:700;color:${col}` }, value), el('span', { style: `font-size:14px;color:${INK_SOFT}` }, label));
    return el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px' },
      fig('Correct at first try (this week)', d.firstTry === null ? '–' : d.firstTry + '%', ACCENT.line[0]),
      fig('Time played this week', d.minutesThisWeek + ' min', ACCENT.drop[0]),
      fig('Days played this week', String(d.daysThisWeek), ACCENT.swap[0]),
      fig('Levels finished', String(d.levelsDone), ACCENT.car[0]));
  }

  private skills(d: Dashboard): HTMLElement {
    const box = el('div', { style: card + 'display:flex;flex-direction:column;gap:12px' }, el('h2', { style: 'margin:0;font-size:18px' }, 'Four skills, this week'));
    d.skills.forEach((s, k) => {
      const col = [ACCENT.line[0], ACCENT.swap[0], ACCENT.drop[0], ACCENT.car[0]][k];
      let arrow = '', arrowCol = INK_SOFT;
      if (s.now !== null && s.before !== null) {
        const diff = s.now - s.before;
        arrow = diff > 0 ? `▲ ${diff}` : diff < 0 ? `▼ ${-diff}` : '= 0';
        arrowCol = diff > 0 ? '#2E9B6A' : diff < 0 ? '#C2475E' : INK_SOFT;
      }
      box.append(el('div', { style: 'display:grid;grid-template-columns:150px 1fr 120px;align-items:center;gap:12px' },
        el('span', {}, s.name),
        el('div', { style: 'height:14px;border-radius:99px;background:#ECE8F8;overflow:hidden' }, el('div', { style: `height:100%;width:${s.now ?? 0}%;background:${col};border-radius:99px` })),
        el('span', { style: 'text-align:right;white-space:nowrap' }, s.now === null ? el('span', { style: `color:${INK_SOFT};font-size:14px` }, `not enough yet (${s.answers})`) : `${s.now}%`, ' ', el('span', { style: `color:${arrowCol};font-size:13px`, title: 'Against last week' }, arrow))));
    });
    return box;
  }

  private chart(d: Dashboard): HTMLElement {
    const w = 600, h = 200, pl = 36, pb = 26, pts = d.chart;
    const x = (i: number) => pl + (pts.length < 2 ? (w - pl) / 2 : (i * (w - pl - 16)) / (pts.length - 1));
    const y = (v: number) => 10 + (h - pb - 10) * (1 - v / 100);
    const line = (key: 'all' | 'cross', col: string, width: number) => {
      const p = pts.map((q, i) => (q[key] === null ? null : `${x(i)},${y(q[key]!)}`)).filter(Boolean).join(' ');
      const dots = pts.map((q, i) => (q[key] === null ? '' : `<circle cx="${x(i)}" cy="${y(q[key]!)}" r="5" fill="${col}"/>`)).join('');
      return `<polyline points="${p}" fill="none" stroke="${col}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
    };
    const grid = [0, 50, 100].map((v) => `<line x1="${pl}" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="#ECE8F8"/><text x="${pl - 6}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="${INK_SOFT}">${v}%</text>`).join('');
    const labels = pts.map((q, i) => { const dt = new Date(q.week); return `<text x="${x(i)}" y="${h - 6}" font-size="11" text-anchor="middle" fill="${INK_SOFT}">${dt.getDate()}/${dt.getMonth() + 1}</text>`; }).join('');
    const c = el('div', { style: card });
    c.innerHTML = `<h2 style="margin:0 0 6px;font-size:18px">% correct by week</h2><div style="display:flex;gap:16px;font-size:13px;color:${INK_SOFT};margin-bottom:6px"><span><b style="color:${ACCENT.line[0]}">●</b> All answers</span><span><b style="color:${TEN[6]}">●</b> Crossing a ten</span></div><svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto" role="img" aria-label="Percent correct by week">${grid}${line('all', ACCENT.line[0], 3)}${line('cross', '#F08497', 5)}${labels}</svg>`;
    return c;
  }

  private slips(d: Dashboard): HTMLElement {
    const better = d.slips.now < d.slips.before;
    return el('div', { style: card + 'display:flex;flex-direction:column;gap:8px' },
      el('h2', { style: 'margin:0;font-size:18px' }, 'Mistake to watch'),
      el('p', { style: `margin:0;color:${INK_SOFT};font-size:14px` }, 'Going from a 9 back to the same ten, like 59 to 50.'),
      el('div', { style: 'display:flex;gap:24px;align-items:baseline' },
        el('span', { style: 'font-size:30px;font-weight:700' }, String(d.slips.now), el('span', { style: `font-size:14px;color:${INK_SOFT};font-weight:600` }, ' this week')),
        el('span', { style: `font-size:20px;color:${INK_SOFT}` }, String(d.slips.before), el('span', { style: 'font-size:14px' }, ' last week')),
        d.slips.now || d.slips.before ? el('span', { style: `color:${better ? '#2E9B6A' : INK_SOFT}` }, better ? 'Fewer' : '') : null));
  }

  private tricky(d: Dashboard): HTMLElement {
    const c = el('div', { style: card + 'display:flex;flex-direction:column;gap:8px' }, el('h2', { style: 'margin:0;font-size:18px' }, 'Trickiest numbers this week'));
    if (!d.trickiest.length) c.append(el('span', { style: `color:${INK_SOFT}` }, 'None yet.'));
    else c.append(el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, ...d.trickiest.map((t) => el('div', { style: `padding:8px 12px;border-radius:14px;background:${TEN[Math.min(10, Math.floor(t.n / 10))]};font-size:22px;font-weight:700` }, String(t.n), el('span', { style: 'font-size:13px;font-weight:600' }, ` ×${t.wrong}`)))));
    return c;
  }

  private settings(): HTMLElement {
    const sv = state();
    const c = el('div', { style: card + 'display:flex;flex-direction:column;gap:14px' }, el('h2', { style: 'margin:0;font-size:18px' }, 'Settings'));
    const all = el('input', { type: 'checkbox', style: 'width:24px;height:24px' }) as HTMLInputElement;
    all.checked = sv.settings.allOpen;
    all.addEventListener('change', () => { sv.settings.allOpen = all.checked; save(); });
    c.append(el('label', { style: 'display:flex;align-items:center;gap:10px;min-height:48px' }, all, 'Open all levels'));
    const size = el('div', { role: 'radiogroup', 'aria-label': 'Board size', style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, el('span', { style: 'margin-right:6px' }, 'Board size'));
    (['auto', 'smaller', 'larger'] as const).forEach((s) => {
      const on = sv.settings.size === s;
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(on), style: `min-height:48px;padding:0 16px;border-radius:14px;border:2px solid ${on ? ACCENT.line[0] : '#E1DDF3'};background:${on ? '#E6E1FA' : '#fff'}` }, s === 'auto' ? 'Automatic' : s === 'smaller' ? 'Smaller' : 'Larger');
      b.addEventListener('click', () => { sv.settings.size = s; save(); this.render(); });
      size.append(b);
    });
    c.append(size);
    const reset = el('button', { type: 'button', style: 'align-self:flex-start;min-height:48px;padding:0 18px;border-radius:14px;border:2px solid #E7A1AE;background:#fff;color:#B23A50' }, 'Reset all progress…');
    reset.addEventListener('click', () => {
      if (window.confirm('Reset all progress? Levels, cars, gems and the figures on this page will be cleared on this device. This cannot be undone.')) { resetAll(); this.render(); }
    });
    c.append(reset);
    return c;
  }

  layout(): void { /* the page flows by itself */ }
  destroy(): void { /* nothing running */ }
}
