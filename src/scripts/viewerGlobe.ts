// Wireframe globe for the 3D viewer badge, drawn with a real sphere projection so it
// reads as round at any tilt (squashed upright ellipses look like a flat disc).
// Lines on the near side go in one SVG path, the far side in another (drawn fainter).

export interface GlobeOptions {
  /** Radius in SVG units. */
  r: number;
  cx: number;
  cy: number;
  /** Forward tilt in radians: the north pole leans towards the viewer. */
  tilt: number;
}

const PARALLELS = [-60, -30, 0, 30, 60];
const MERIDIANS = 12; // half-meridians, every 30°
const STEPS = 48; // segments per full circle

const rad = (d: number) => (d * Math.PI) / 180;

/** SVG path data for the near and far halves of the globe, spun by `spin` radians. */
export function globePaths(spin: number, o: GlobeOptions): { front: string; back: string } {
  const cosT = Math.cos(o.tilt);
  const sinT = Math.sin(o.tilt);
  const project = (lat: number, lon: number): [number, number, number] => {
    const x = Math.cos(lat) * Math.sin(lon + spin);
    const y = Math.sin(lat);
    const z = Math.cos(lat) * Math.cos(lon + spin);
    // Tilt about the horizontal axis; +z points at the viewer.
    const y2 = y * cosT - z * sinT;
    const z2 = y * sinT + z * cosT;
    return [o.cx + x * o.r, o.cy - y2 * o.r, z2];
  };
  let front = '';
  let back = '';
  const seg = (a: [number, number, number], b: [number, number, number]) => {
    // 0.1 unit precision is invisible at 60px and halves the path size.
    const d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    if (a[2] + b[2] >= 0) front += d;
    else back += d;
  };
  for (const latDeg of PARALLELS) {
    const lat = rad(latDeg);
    for (let i = 0; i < STEPS; i++)
      seg(project(lat, (i / STEPS) * 2 * Math.PI), project(lat, ((i + 1) / STEPS) * 2 * Math.PI));
  }
  for (let k = 0; k < MERIDIANS; k++) {
    const lon = (k / MERIDIANS) * 2 * Math.PI;
    for (let i = 0; i < STEPS / 2; i++)
      seg(project(-Math.PI / 2 + (i / (STEPS / 2)) * Math.PI, lon), project(-Math.PI / 2 + ((i + 1) / (STEPS / 2)) * Math.PI, lon));
  }
  return { front, back };
}

/** The globe looks the same after each meridian step, so the spin is one short loop. */
export const SPIN_PERIOD = (2 * Math.PI) / MERIDIANS;

/** Animates the globe inside `svg` (paths [data-globe-front] / [data-globe-back]). Returns start/stop.
    The frames of one meridian step are computed once and replayed: no math or new strings per frame. */
export function animateGlobe(svg: SVGSVGElement, o: GlobeOptions, turnMs = 9000) {
  const front = svg.querySelector('[data-globe-front]')!;
  const back = svg.querySelector('[data-globe-back]')!;
  const stepMs = (turnMs * SPIN_PERIOD) / (2 * Math.PI); // time to rotate one meridian step
  const FPS = 30;
  const count = Math.max(1, Math.round((stepMs / 1000) * FPS));
  let frames: { front: string; back: string }[] | null = null;
  const show = (f: { front: string; back: string }) => {
    front.setAttribute('d', f.front);
    back.setAttribute('d', f.back);
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let shown = -1;
  const frame = (t: number) => {
    raf = requestAnimationFrame(frame);
    const i = Math.floor(((t % stepMs) / stepMs) * count);
    if (i === shown) return;
    shown = i;
    show(frames![i]);
  };
  show(globePaths(0.35 * SPIN_PERIOD, o));
  return {
    start() {
      if (reduce || raf) return;
      frames ??= Array.from({ length: count }, (_, i) => globePaths((i / count) * SPIN_PERIOD, o));
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
