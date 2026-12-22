import { describe, expect, it } from 'vitest';
import { BUILD_CARS } from '../src/data/levels';
import { makeQuestion, wrongSlots } from '../src/logic/cards';
import { crossesTen, tenOf } from '../src/logic/numbers';
import { makeRng } from '../src/logic/rng';
import { runPoints, starsFor } from '../src/logic/score';

describe('Build a Car questions', () => {
  it('car 1: first 5 inside one ten, the rest crossing a ten, up', () => {
    const rng = makeRng(1);
    for (let i = 0; i < 16; i++) {
      const q = makeQuestion(0, i, rng);
      expect(q.dir).toBe('up');
      expect(q.want[1] - q.want[0]).toBe(1);
      expect(crossesTen(q.want)).toBe(i >= 5);
    }
  });
  it('car 2: crossing, a fourth decoy card on half of them', () => {
    const rng = makeRng(2);
    let decoys = 0;
    for (let i = 0; i < 16; i++) {
      const q = makeQuestion(1, i, rng);
      expect(crossesTen(q.want)).toBe(true);
      if (q.decoy !== null) {
        decoys++;
        expect(q.cards.length).toBe(4);
        const nine = q.want.find((v) => v % 10 === 9)!;
        expect(q.decoy).toBe(nine - 9);
      }
    }
    expect(decoys).toBe(8);
  });
  it('car 3: counting down, half crossing', () => {
    const rng = makeRng(3);
    let cross = 0;
    for (let i = 0; i < 20; i++) {
      const q = makeQuestion(2, i, rng);
      expect(q.dir).toBe('down');
      expect(q.want[0] - q.want[1]).toBe(1);
      if (crossesTen(q.want)) cross++;
    }
    expect(cross).toBe(10);
  });
  it('cars 4 and 5: not neighbours, in order', () => {
    const rng = makeRng(4);
    for (let i = 0; i < 30; i++) {
      const up = makeQuestion(3, i, rng).want;
      expect(up[1] - up[0]).toBeGreaterThanOrEqual(2);
      expect(up[2] - up[1]).toBeGreaterThanOrEqual(2);
      const down = makeQuestion(4, i, rng).want;
      expect(down[0] - down[1]).toBeGreaterThanOrEqual(2);
      expect(down[1] - down[2]).toBeGreaterThanOrEqual(2);
    }
  });
  it('car 5 includes flipped pairs such as 36 and 63', () => {
    const rng = makeRng(5);
    let flipped = 0;
    for (let i = 0; i < 30; i++) {
      const w = makeQuestion(4, i, rng).want;
      const has = w.some((a) => w.some((b) => a !== b && a % 10 === tenOf(b) && tenOf(a) === b % 10));
      if (has) flipped++;
    }
    expect(flipped).toBeGreaterThanOrEqual(15);
  });
  it('every number is between 11 and 100, and the cards start jumbled', () => {
    const rng = makeRng(6);
    BUILD_CARS.forEach((_, car) => {
      for (let i = 0; i < 40; i++) {
        const q = makeQuestion(car, i, rng);
        q.cards.concat(q.want).forEach((v) => { expect(v).toBeGreaterThanOrEqual(10); expect(v).toBeLessThanOrEqual(100); });
        expect(q.cards.slice(0, 3).join()).not.toBe(q.want.join());
      }
    });
  });
  it('numbers grow from car to car: car 1 stays at 30 or under, car 2 at 40', () => {
    const rng = makeRng(7);
    BUILD_CARS.forEach((def, car) => {
      for (let i = 0; i < 40; i++) makeQuestion(car, i, rng).want.forEach((v) => expect(v).toBeLessThanOrEqual(def.max));
    });
    expect(BUILD_CARS[0].max).toBe(30);
  });
  it('only misplaced cards are wrong', () => {
    expect(wrongSlots([58, 60, 59], [58, 59, 60])).toEqual([1, 2]);
    expect(wrongSlots([58, 59, 60], [58, 59, 60])).toEqual([]);
  });
});

describe('score and stars', () => {
  it('10 per tile, 10 per tile beyond three, 20 for crossing a ten', () => {
    expect(runPoints([51, 52, 53])).toBe(30);
    expect(runPoints([58, 59, 60])).toBe(50);
    expect(runPoints([57, 58, 59, 60])).toBe(40 + 10 + 20);
  });
  it('stars: 1 at the target, 2 for one extra, 3 for two extra', () => {
    expect(starsFor(4, 5)).toBe(0);
    expect(starsFor(5, 5)).toBe(1);
    expect(starsFor(6, 5)).toBe(2);
    expect(starsFor(7, 5)).toBe(3);
  });
});
