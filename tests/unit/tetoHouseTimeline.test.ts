import { describe, expect, it } from 'vitest';
import { BUILD_SECONDS, SEQUENCE, STEP_COUNT, progress, slot, stepAt, stepEnd, stepStart } from '../../src/scripts/tetoHouseTimeline';

const pieces = SEQUENCE.flatMap((g) => Array.from({ length: g.count }, (_, i) => ({ step: g.step, ...slot(g.id, i) })));

describe('TETO house timeline', () => {
  it('runs the eight steps back to back', () => {
    for (let s = 1; s < STEP_COUNT; s++) expect(stepEnd(s)).toBeCloseTo(stepStart(s + 1));
    expect(stepStart(1)).toBe(0);
    expect(stepEnd(STEP_COUNT)).toBeCloseTo(BUILD_SECONDS);
  });

  it('reports the step in progress, and the last one once built', () => {
    for (let s = 1; s <= STEP_COUNT; s++) expect(stepAt(stepStart(s) + 0.01)).toBe(s);
    expect(stepAt(BUILD_SECONDS + 3)).toBe(8);
  });

  it('adds one piece after the other, each within its own step', () => {
    pieces.forEach((p, i) => {
      if (i) expect(p.start).toBeGreaterThan(pieces[i - 1].start);
      expect(p.start).toBeGreaterThanOrEqual(stepStart(p.step));
      expect(p.end).toBeLessThanOrEqual(stepEnd(p.step));
    });
  });

  it('has a piece almost in place before the next one of the same kind appears', () => {
    for (const g of SEQUENCE.filter((x) => x.count > 1 && x.id !== 'opening')) {
      const { start, end } = slot(g.id, 0);
      expect(progress(slot(g.id, 1).start, start, end)).toBeGreaterThan(0.9);
    }
  });

  it('eases from 0 to 1 and stays there', () => {
    expect(progress(0, 1, 2)).toBe(0);
    expect(progress(1.5, 1, 2)).toBeGreaterThan(0.5);
    expect(progress(9, 1, 2)).toBe(1);
  });
});
