import { describe, expect, it } from 'vitest';
import { compact, dashboard, weekStart, type AnswerRecord, type Skill } from '../src/logic/stats';

// A hand-checked sample of 50 answers.
// "Now" is Wednesday 16 December 2026, noon. This week starts Monday 14 December, last week on 7 December.
const NOW = new Date(2026, 11, 16, 12, 0, 0).getTime();
const THIS = new Date(2026, 11, 14, 10, 0, 0).getTime();
const LAST = new Date(2026, 11, 8, 10, 0, 0).getTime();

function rec(t: number, skill: Skill, ok: boolean, first: boolean, extra: Partial<AnswerRecord> = {}): AnswerRecord {
  return { t, game: 'line', level: 2, skills: [skill], nums: [58, 59, 60], ok, first, hint: false, secs: 4, ...extra };
}

function sample(): AnswerRecord[] {
  const r: AnswerRecord[] = [];
  // This week, inside a ten: 12 answers, 9 right, 7 of them first try with no hint.
  for (let k = 0; k < 7; k++) r.push(rec(THIS, 'inside', true, true));
  r.push(rec(THIS, 'inside', true, false));
  r.push(rec(THIS, 'inside', true, true, { hint: true }));
  r.push(rec(THIS, 'inside', false, true, { bad: 53 }), rec(THIS, 'inside', false, true, { bad: 53 }), rec(THIS, 'inside', false, true, { bad: 54 }));
  // This week, crossing a ten: 10 answers, 4 right (3 first try), 3 of the wrong ones are the 59-to-50 mistake.
  for (let k = 0; k < 3; k++) r.push(rec(THIS, 'cross', true, true));
  r.push(rec(THIS, 'cross', true, false));
  for (let k = 0; k < 3; k++) r.push(rec(THIS, 'cross', false, true, { slip: true, bad: 50 }));
  r.push(rec(THIS, 'cross', false, true, { bad: 60 }), rec(THIS, 'cross', false, true, { bad: 60 }), rec(THIS, 'cross', false, true, { bad: 70 }));
  // This week, bigger and smaller: 8 answers (not enough yet), 6 right, 5 first try.
  for (let k = 0; k < 5; k++) r.push(rec(THIS, 'compare', true, true));
  r.push(rec(THIS, 'compare', true, false));
  r.push(rec(THIS, 'compare', false, true, { bad: 36 }), rec(THIS, 'compare', false, true, { bad: 36 }));
  // Last week, inside a ten: 10 answers, 6 right.
  for (let k = 0; k < 6; k++) r.push(rec(LAST, 'inside', true, true));
  for (let k = 0; k < 4; k++) r.push(rec(LAST, 'inside', false, true, { bad: 44 }));
  // Last week, crossing a ten: 10 answers, 3 right, 5 slips.
  for (let k = 0; k < 3; k++) r.push(rec(LAST, 'cross', true, true));
  for (let k = 0; k < 5; k++) r.push(rec(LAST, 'cross', false, true, { slip: true, bad: 30 }));
  for (let k = 0; k < 2; k++) r.push(rec(LAST, 'cross', false, true, { bad: 40 }));
  return r;
}

describe('grown-ups dashboard', () => {
  it('uses exactly 50 answers', () => {
    expect(sample().length).toBe(50);
  });

  it('matches the hand-checked figures', () => {
    const play = { '2026-12-14': 600, '2026-12-15': 300, '2026-12-08': 900 };
    const d = dashboard(sample(), [], play, 7, NOW);
    expect(d.answersThisWeek).toBe(30);
    expect(d.firstTry).toBe(50); // (7 + 3 + 5) / 30
    expect(d.minutesThisWeek).toBe(15);
    expect(d.daysThisWeek).toBe(2);
    expect(d.levelsDone).toBe(7);

    const by = Object.fromEntries(d.skills.map((s) => [s.skill, s]));
    expect(by.inside.now).toBe(75);
    expect(by.inside.before).toBe(60);
    expect(by.cross.now).toBe(40);
    expect(by.cross.before).toBe(30);
    expect(by.compare.now).toBeNull(); // 8 answers: not enough yet
    expect(by.down.now).toBeNull();

    expect(d.strongest?.skill).toBe('inside');
    expect(d.weakest?.skill).toBe('cross');
    expect(d.slips).toEqual({ now: 3, before: 5 });
    expect(d.trickiest).toEqual([
      { n: 50, wrong: 3 }, { n: 36, wrong: 2 }, { n: 53, wrong: 2 }, { n: 60, wrong: 2 }, { n: 54, wrong: 1 },
    ]);
    expect(d.chart.length).toBe(2);
    expect(d.chart[0]).toMatchObject({ all: 45, cross: 30 });
    expect(d.chart[1]).toMatchObject({ all: 63, cross: 40 });
  });

  it('weeks start on Monday', () => {
    expect(new Date(weekStart(NOW)).getDay()).toBe(1);
    expect(weekStart(NOW)).toBe(new Date(2026, 11, 14).getTime());
    expect(weekStart(new Date(2026, 11, 20, 23).getTime())).toBe(new Date(2026, 11, 14).getTime());
  });

  it('keeps 12 weeks of full records, then only weekly totals, with the same figures', () => {
    const old = new Date(2026, 6, 1, 10).getTime(); // July: older than 12 weeks
    const recs = [...sample(), rec(old, 'down', true, true), rec(old, 'down', false, true)];
    const c = compact(recs, [], NOW);
    expect(c.records.length).toBe(50);
    expect(c.weeks.length).toBe(1);
    expect(c.weeks[0]).toMatchObject({ total: 2, correct: 1, okFirst: 1 });
    const d = dashboard(c.records, c.weeks, {}, 0, NOW);
    expect(d.firstTry).toBe(50);
  });
});
