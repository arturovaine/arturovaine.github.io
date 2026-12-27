// Animated assembly of TETO's emergency house. Three.js is only downloaded when the
// section scrolls near the viewport, and nothing is drawn while it is off screen.
import { BUILD_SECONDS, progress, slot, stepAt, stepEnd, stepStart, type GroupId } from './tetoHouseTimeline';

// three ships without type declarations here (same as modelViewer.ts).
type Obj = any;
interface Unit { obj: Obj; base: Obj; from: Obj; start: number; end: number; leaves: boolean; mats: Obj[] }

export async function initTetoHouse(root: HTMLElement): Promise<void> {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const loading = root.querySelector<HTMLElement>('[data-loading]')!;
  const controlsEl = root.querySelector<HTMLElement>('[data-controls]')!;
  const caption = root.querySelector<HTMLElement>('[data-caption]')!;
  const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
  const playText = play.querySelector<HTMLElement>('[data-play-text]')!;
  const steps = [...root.querySelectorAll<HTMLButtonElement>('[data-step]')];

  try {
    const [THREE, { OrbitControls }, { buildTetoHouse }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/controls/OrbitControls.js'),
      import('./tetoHouseModel.js'),
    ]);
    const V3 = THREE.Vector3;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 2, 80); // tight range: roof layers are millimetres apart;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a58c, 1.7));
    const sun = new THREE.DirectionalLight(0xfff3df, 2.4);
    sun.position.set(-7, 11, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 32 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const house = buildTetoHouse(THREE, renderer.capabilities.getMaxAnisotropy());
    scene.add(house.root);

    /* ---------- one unit per piece that moves ---------- */
    const units: Unit[] = [];
    // `perPiece` counts meshes that move together, such as the stones of one hole.
    const add = (id: GroupId, items: { obj: Obj; from: [number, number, number] }[], { leaves = false, perPiece = 1 } = {}) =>
      items.forEach(({ obj, from }, i) => {
        const mats: Obj[] = [];
        // Own materials, so each piece can fade in by itself.
        obj.traverse((o: Obj) => {
          if (!o.isMesh) return;
          o.material = o.material.clone();
          mats.push(o.material);
        });
        units.push({ obj, base: obj.position.clone(), from: new V3(...from), ...slot(id, Math.floor(i / perPiece)), leaves, mats });
      });
    const part = (id: string): Obj[] => house.pieces.filter((p: Obj) => p.userData.part === id);

    add('holes', house.plugs.map((obj: Obj) => ({ obj, from: [0, 0.4, 0] })), { leaves: true });
    const gravel = part('pedrisco')[0].children as Obj[];
    add('gravel', gravel.map((obj) => ({ obj, from: [0, 0.7, 0] })), { perPiece: gravel.length / house.plugs.length });
    add('posts', part('pilotis')[0].children.map((obj: Obj) => ({ obj, from: [0, 1.6, 0] })));
    add('beams', part('vigas').map((obj) => ({ obj, from: [0, 1.4, 0] })));
    add('floor', part('piso').map((obj) => ({ obj, from: [0, 1.5, 0] })));
    // Walls go around the house: one end, the front, the other end, the back.
    const [endA, endB] = part('quadrado');
    const [f1, f3, b1, b3] = part('diagonal');
    const [f2, b2] = part('capela');
    add('walls', [endA, f1, f2, f3, endB, b3, b2, b1].map((obj) => ({ obj, from: [obj.userData.ex.x, 0.9, obj.userData.ex.z] })));
    const [ridge, ...slopes] = part('estrutura')[0].children as Obj[];
    add('ridge', [{ obj: ridge, from: [0, 1.4, 0] }]);
    // On the slopes, z points away from the roof.
    add('rafters', slopes.flatMap((w) => w.children.slice(0, 3)).map((obj: Obj) => ({ obj, from: [0, 0, 1.2] })));
    add('battens', slopes.flatMap((w) => w.children.slice(3)).map((obj: Obj) => ({ obj, from: [0, 0, 1.2] })));
    add('insulation', part('manta').map((obj) => ({ obj, from: [0, 1.3, 0] })));
    const roof = part('telhas');
    add('sheets', roof.slice(0, 8).map((obj) => ({ obj, from: [obj.userData.ex.x * 0.6, 1.5, 0] })));
    add('nails', roof.slice(8).map((obj) => ({ obj, from: [0, 0.4, 0] })));
    add('leaves', part('aberturas').map((obj) => ({ obj, from: [obj.userData.ex.x * 0.4, 0, obj.userData.ex.z * 0.5] })));

    const pose = (t: number) => {
      for (const u of units) {
        const p = progress(t, u.start, u.end);
        const there = u.leaves ? 1 - p : p; // 1 = in place and opaque
        u.obj.visible = there > 0.001;
        u.obj.position.copy(u.base).addScaledVector(u.from, 1 - there);
        const opacity = Math.min(1, there * 1.6);
        for (const m of u.mats) {
          m.opacity = opacity;
          m.transparent = opacity < 1;
        }
      }
      house.openings.forEach((o: Obj, i: number) => {
        const { start, end } = slot('opening', i);
        o.p.rotation.y = o.closed + (o.open - o.closed) * progress(t, start, end);
      });
    };

    /* ---------- camera ---------- */
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = true;
    orbit.enablePan = false;
    orbit.enableZoom = false; // the page keeps scrolling over the model
    orbit.minPolarAngle = 0.5;
    orbit.maxPolarAngle = 1.5;
    renderer.domElement.style.touchAction = 'pan-y'; // vertical swipes scroll, horizontal ones rotate
    orbit.target.set(0, 0.3, 0);
    camera.position.setFromSphericalCoords(1, 1.16, -0.76).add(orbit.target);

    /* ---------- playback ---------- */
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The finished house is the default view; the assembly only runs when asked for.
    let playing = false;
    let time = BUILD_SECONDS;
    let swaying = !reduce;
    let dirty = true;
    let shown = 0;
    let dragging = false;
    let sway = -1; // the camera swings around the front, where the door is
    const syncPlay = () => {
      root.dataset.playing = String(playing);
      playText.textContent = (playing ? play.dataset.pause : time >= BUILD_SECONDS ? play.dataset.watch : play.dataset.resume)!;
    };
    const syncStep = () => {
      const step = stepAt(time);
      steps.forEach((b, i) => {
        const fill = Math.min(1, Math.max(0, (time - stepStart(i + 1)) / (stepEnd(i + 1) - stepStart(i + 1))));
        b.style.setProperty('--fill', String(fill));
      });
      if (step === shown) return;
      shown = step;
      root.dataset.current = String(step);
      steps.forEach((b, i) => (i + 1 === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      caption.textContent = steps[step - 1].dataset.caption!;
    };
    let slowSeconds = 0;
    play.addEventListener('click', () => {
      playing = !playing;
      if (playing && time >= BUILD_SECONDS) time = 0;
      root.dataset.started = 'true'; // reveals the steps
      syncPlay();
    });
    steps.forEach((b, i) =>
      b.addEventListener('click', () => {
        // While playing, watch the step; while paused, see it finished.
        time = playing ? stepStart(i + 1) : stepEnd(i + 1) - 0.001;
        dirty = true;
        syncPlay();
      }),
    );
    orbit.addEventListener('start', () => (dragging = true));
    orbit.addEventListener('end', () => (dragging = false));
    orbit.addEventListener('change', () => (dirty = true));

    const applyTheme = () => {
      const light = document.body.classList.contains('light-theme');
      const ground = new THREE.Color(light ? 0xb79f85 : 0x6b5a48);
      house.groundMat.color.copy(ground);
      units.filter((u) => u.leaves).forEach((u) => u.mats.forEach((m) => m.color.copy(ground)));
      house.soilMat.color.set(light ? 0xffffff : 0xb0a498);
      house.gridMat.color.set(light ? 0x9a8670 : 0x8d7a66);
      dirty = true;
    };
    window.addEventListener('themechange', applyTheme);

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const distance = 17 * Math.max(1, 1.5 / camera.aspect);
      camera.position.sub(orbit.target).setLength(distance).add(orbit.target);
      renderer.setSize(w, h);
      dirty = true;
    };

    applyTheme();
    resize();
    syncPlay();
    new ResizeObserver(resize).observe(stage);
    loading.hidden = true;
    controlsEl.hidden = false;
    root.dataset.ready = 'true';

    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(stage);
    let last = performance.now();
    renderer.setAnimationLoop((now: number) => {
      const gap = (now - last) / 1000;
      const dt = Math.min(0.25, Math.max(0, gap)); // no jump after the tab was hidden
      last = now;
      if (!visible) return;
      // Without a GPU each frame takes seconds: after 4 s of nothing but slow frames, keep the camera still.
      slowSeconds = swaying && gap > 0.3 ? slowSeconds + Math.min(gap, 1.5) : 0;
      if (slowSeconds > 4) {
        swaying = false;
        root.dataset.still = 'true';
      }
      if (playing) {
        time = Math.min(BUILD_SECONDS, time + dt);
        dirty = true;
        if (time >= BUILD_SECONDS) {
          playing = false;
          syncPlay();
        }
      }
      const azimuth = orbit.getAzimuthalAngle();
      if (azimuth > 0.8) sway = 1;
      else if (azimuth < -1) sway = -1;
      orbit.autoRotateSpeed = sway * 0.5;
      orbit.autoRotate = swaying && !dragging;
      orbit.update(dt);
      if (!dirty) return;
      dirty = false;
      pose(time);
      syncStep();
      renderer.render(scene, camera);
    });
  } catch (error) {
    console.error('TETO house animation failed:', error);
    loading.textContent = root.dataset.unavailable!;
  }
}
