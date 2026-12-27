// Timing of the TETO house assembly, kept free of three.js so it can be tested.

/** Playback speed of the whole build: 1 runs the times below as written, 3 runs them three times as fast. */
const SPEED = 3;

/**
 * The build sequence. Groups run one after the other, and so do the pieces inside a group:
 * `every` is the time in seconds from one piece to the next, `move` how long each takes to land.
 * `every` close to `move` means strictly one at a time; a smaller `every` makes them overlap.
 */
export const SEQUENCE = [
  { id: 'holes', step: 1, count: 12, every: 0.24, move: 0.3 },
  { id: 'gravel', step: 1, count: 12, every: 0.18, move: 0.3 },
  { id: 'posts', step: 2, count: 12, every: 0.42, move: 0.5 },
  { id: 'beams', step: 3, count: 3, every: 0.8, move: 0.9 },
  { id: 'floor', step: 4, count: 5, every: 0.7, move: 0.8 },
  { id: 'walls', step: 5, count: 8, every: 0.8, move: 0.9 },
  { id: 'ridge', step: 6, count: 1, every: 0.8, move: 0.8 },
  { id: 'rafters', step: 6, count: 6, every: 0.4, move: 0.5 },
  { id: 'battens', step: 6, count: 10, every: 0.28, move: 0.4 },
  { id: 'insulation', step: 7, count: 2, every: 0.7, move: 0.8 },
  { id: 'sheets', step: 7, count: 8, every: 0.5, move: 0.6 },
  { id: 'nails', step: 7, count: 2, every: 0.4, move: 0.5 },
  { id: 'leaves', step: 8, count: 4, every: 0.6, move: 0.7 },
  { id: 'opening', step: 8, count: 4, every: 0.35, move: 0.9 },
] as const;
export type GroupId = (typeof SEQUENCE)[number]['id'];

/** Pause between groups, and on the finished house before the loop restarts. */
const GAP_SECONDS = 0.2;
export const HOLD_SECONDS = 5;

export const STEP_COUNT = 8;
const groupStart = {} as Record<GroupId, number>;
const starts: number[] = [];
let cursor = 0;
for (const g of SEQUENCE) {
  starts[g.step - 1] ??= cursor;
  groupStart[g.id] = cursor;
  cursor += ((g.count - 1) * g.every + g.move + GAP_SECONDS) / SPEED;
}
export const BUILD_SECONDS = cursor;
export const LOOP_SECONDS = BUILD_SECONDS + HOLD_SECONDS;

export const stepStart = (step: number) => starts[step - 1];
export const stepEnd = (step: number) => starts[step] ?? BUILD_SECONDS;

/** Step (1–8) in progress at time `t`; the finished house counts as the last step. */
export function stepAt(t: number): number {
  let step = 1;
  starts.forEach((s, i) => { if (t >= s) step = i + 1; });
  return step;
}

/** When piece `index` of a group starts moving and when it lands. */
export function slot(id: GroupId, index: number): { start: number; end: number } {
  const g = SEQUENCE.find((x) => x.id === id)!;
  const start = groupStart[id] + (index * g.every) / SPEED;
  return { start, end: start + g.move / SPEED };
}

/** 0 before the slot, 1 after it, eased out so pieces slow down as they land. */
export function progress(t: number, start: number, end: number): number {
  const p = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return 1 - (1 - p) ** 3;
}
