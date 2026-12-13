import { describe, expect, it } from 'vitest';
import { globePaths, SPIN_PERIOD } from '../../src/scripts/viewerGlobe';

const O = { r: 26, cx: 30, cy: 30, tilt: Math.PI / 4 };
const points = (d: string) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('viewer globe', () => {
  it('stays inside its outline circle at any spin', () => {
    for (const spin of [0, 1, 2.5, 4]) {
      const { front, back } = globePaths(spin, O);
      for (const [x, y] of points(front + back)) expect(Math.hypot(x - 30, y - 30)).toBeLessThanOrEqual(26.1);
    }
  });

  it('splits near and far sides, and the near side reaches the outline (round, not flattened)', () => {
    const { front, back } = globePaths(0.35, O);
    expect(front.length).toBeGreaterThan(0);
    expect(back.length).toBeGreaterThan(0);
    const pts = points(front);
    const ys = pts.map(([, y]) => y);
    const xs = pts.map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(50); // ~full 52 width
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(45); // tall too: not a squashed disc
  });

  it('tilting forward brings the north pole to the near side', () => {
    const { front } = globePaths(0, O);
    // North pole projects to (30, 30 - 26·cos45°) ≈ (30, 11.6).
    expect(points(front).some(([x, y]) => Math.abs(x - 30) < 0.1 && Math.abs(y - 11.62) < 0.1)).toBe(true);
  });

  it('repeats after one meridian step, so one short loop of frames covers the whole spin', () => {
    // Same drawing; meridian k+1 takes meridian k's place, so compare segments, not order.
    const segs = (d: string) => (d.match(/M[^M]+/g) ?? []).sort();
    const a = globePaths(0.2, O);
    const b = globePaths(0.2 + SPIN_PERIOD, O);
    expect(segs(b.front)).toEqual(segs(a.front));
    expect(segs(b.back)).toEqual(segs(a.back));
  });
});
