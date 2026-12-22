// The grown-ups dashboard: one small record per answer, kept on the device.
export type Skill = 'inside' | 'cross' | 'down' | 'compare';
export const SKILLS: Skill[] = ['inside', 'cross', 'down', 'compare'];
export const SKILL_NAMES: Record<Skill, string> = {
  inside: 'Inside a ten',
  cross: 'Crossing a ten',
  down: 'Counting down',
  compare: 'Bigger and smaller',
};

export type Game = 'line' | 'drop' | 'swap' | 'car';

export interface AnswerRecord {
  /** Date and time, ms since 1970. */
  t: number;
  game: Game;
  level: number;
  skills: Skill[];
  /** Numbers involved. */
  nums: number[];
  ok: boolean;
  /** No earlier wrong try on this item. */
  first: boolean;
  hint: boolean;
  /** Seconds taken. */
  secs: number;
  /** The 59-to-50 mistake. */
  slip?: boolean;
  /** The number where it went wrong. */
  bad?: number;
}

/** Totals for one week, kept after the full records are dropped (12 weeks). */
export interface WeekTotal {
  /** Monday 00:00 local, ms. */
  week: number;
  total: number;
  okFirst: number;
  correct: number;
  slips: number;
  skills: Partial<Record<Skill, { ok: number; total: number }>>;
}

const DAY = 86400000;
export const KEEP_WEEKS = 12;
/** Fewer answers than this for a skill: show "not enough yet". */
export const ENOUGH = 10;

/** Monday 00:00 of the week holding t, in the device's local time. */
export function weekStart(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  const back = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - back);
  return d.getTime();
}

export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function previousWeek(week: number): number {
  // Step back 7 days via the calendar, so clock changes do not shift the week.
  const d = new Date(week);
  d.setDate(d.getDate() - 7);
  return d.getTime();
}

/** Moves records older than 12 weeks into weekly totals. */
export function compact(records: AnswerRecord[], weeks: WeekTotal[], now: number): { records: AnswerRecord[]; weeks: WeekTotal[] } {
  let cutoff = weekStart(now);
  for (let k = 0; k < KEEP_WEEKS - 1; k++) cutoff = previousWeek(cutoff);
  const keep: AnswerRecord[] = [];
  const byWeek = new Map<number, WeekTotal>(weeks.map((w) => [w.week, { ...w, skills: { ...w.skills } }]));
  for (const r of records) {
    if (r.t >= cutoff) { keep.push(r); continue; }
    const wk = weekStart(r.t);
    const w = byWeek.get(wk) ?? { week: wk, total: 0, okFirst: 0, correct: 0, slips: 0, skills: {} };
    addTo(w, r);
    byWeek.set(wk, w);
  }
  return { records: keep, weeks: [...byWeek.values()].sort((a, b) => a.week - b.week) };
}

function addTo(w: WeekTotal, r: AnswerRecord): void {
  w.total++;
  if (r.ok) w.correct++;
  if (r.ok && r.first && !r.hint) w.okFirst++;
  if (r.slip) w.slips++;
  for (const s of r.skills) {
    const x = w.skills[s] ?? { ok: 0, total: 0 };
    x.total++;
    if (r.ok) x.ok++;
    w.skills[s] = x;
  }
}

function totalsFor(week: number, records: AnswerRecord[], weeks: WeekTotal[]): WeekTotal {
  const w: WeekTotal = { week, total: 0, okFirst: 0, correct: 0, slips: 0, skills: {} };
  const old = weeks.find((x) => x.week === week);
  if (old) {
    w.total = old.total; w.okFirst = old.okFirst; w.correct = old.correct; w.slips = old.slips;
    for (const s of SKILLS) if (old.skills[s]) w.skills[s] = { ...old.skills[s]! };
  }
  for (const r of records) if (weekStart(r.t) === week) addTo(w, r);
  return w;
}

export const pct = (a: number, b: number): number | null => (b ? Math.round((a / b) * 100) : null);

export interface SkillLine {
  skill: Skill;
  name: string;
  /** % correct this week, or null for "not enough yet". */
  now: number | null;
  /** % correct last week, or null. */
  before: number | null;
  answers: number;
}

export interface Dashboard {
  firstTry: number | null;
  answersThisWeek: number;
  minutesThisWeek: number;
  daysThisWeek: number;
  levelsDone: number;
  skills: SkillLine[];
  strongest: SkillLine | null;
  weakest: SkillLine | null;
  /** % correct by week, oldest first, up to 8 weeks. */
  chart: Array<{ week: number; all: number | null; cross: number | null }>;
  slips: { now: number; before: number };
  trickiest: Array<{ n: number; wrong: number }>;
}

/**
 * Everything the dashboard shows.
 * `play` holds seconds played by day key. `levelsDone` is counted by the caller.
 */
export function dashboard(records: AnswerRecord[], weeks: WeekTotal[], play: Record<string, number>, levelsDone: number, now: number): Dashboard {
  const thisWeek = weekStart(now), lastWeek = previousWeek(thisWeek);
  const cur = totalsFor(thisWeek, records, weeks), prev = totalsFor(lastWeek, records, weeks);

  const skills: SkillLine[] = SKILLS.map((s) => {
    const a = cur.skills[s], b = prev.skills[s];
    return {
      skill: s, name: SKILL_NAMES[s],
      now: a && a.total >= ENOUGH ? pct(a.ok, a.total) : null,
      before: b && b.total >= ENOUGH ? pct(b.ok, b.total) : null,
      answers: a?.total ?? 0,
    };
  });
  const rated = skills.filter((s) => s.now !== null);
  const strongest = rated.length ? rated.reduce((x, y) => (y.now! > x.now! ? y : x)) : null;
  const weakest = rated.length > 1 ? rated.reduce((x, y) => (y.now! < x.now! ? y : x)) : null;

  let secs = 0, days = 0;
  for (let k = 0; k < 7; k++) {
    const d = new Date(thisWeek); d.setDate(d.getDate() + k);
    const v = play[dayKey(d.getTime())] ?? 0;
    secs += v;
    if (v > 0) days++;
  }

  const chart: Dashboard['chart'] = [];
  let wk = thisWeek;
  for (let k = 0; k < 8; k++) {
    const w = totalsFor(wk, records, weeks);
    const c = w.skills.cross;
    chart.unshift({ week: wk, all: pct(w.correct, w.total), cross: c ? pct(c.ok, c.total) : null });
    wk = previousWeek(wk);
  }
  while (chart.length > 1 && chart[0].all === null) chart.shift();

  const wrongBy = new Map<number, number>();
  for (const r of records) {
    if (r.ok || r.t < thisWeek) continue;
    const list = r.bad !== undefined ? [r.bad] : r.nums;
    for (const n of list) wrongBy.set(n, (wrongBy.get(n) ?? 0) + 1);
  }
  const trickiest = [...wrongBy.entries()].map(([n, wrong]) => ({ n, wrong })).sort((a, b) => b.wrong - a.wrong || a.n - b.n).slice(0, 5);

  return {
    firstTry: pct(cur.okFirst, cur.total),
    answersThisWeek: cur.total,
    minutesThisWeek: Math.round(secs / 60),
    daysThisWeek: days,
    levelsDone,
    skills, strongest, weakest, chart,
    slips: { now: cur.slips, before: prev.slips },
    trickiest,
  };
}

export { DAY };
