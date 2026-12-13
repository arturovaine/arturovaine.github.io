// Interactive 3D model viewer (indexed GLB converted from the original STL). Three.js is bundled from npm (PERF-07, SEC-01) and only
// downloaded when the viewer scrolls into view.
export async function initModelViewer(container: HTMLElement): Promise<void> {
  const loading = container.querySelector<HTMLElement>('[data-loading]');
  const fail = () => {
    if (loading) loading.textContent = container.dataset.unavailable || '3D viewer unavailable';
  };

  try {
    const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/controls/OrbitControls.js'),
    ]);

    const scene = new THREE.Scene();
    const isLight = () => document.body.classList.contains('light-theme');
    const applyTheme = () => (scene.background = new THREE.Color(isLight() ? 0xf5f5f5 : 0x0a0a0a));
    applyTheme();

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(5, 10, 7.5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.4);
    fill.position.set(-5, -5, -5);
    scene.add(fill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    // Translate: right-drag, Shift/Ctrl+drag, or a two-finger drag on touch screens.
    controls.enablePan = true;
    controls.screenSpacePanning = true;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let interacting = false;
    let autoRotate = !reduce;
    controls.addEventListener('start', () => { interacting = true; autoRotate = false; });
    controls.addEventListener('end', () => {
      interacting = false;
      if (!reduce) setTimeout(() => { if (!interacting) autoRotate = true; }, 2000);
    });

    const gltf = await new GLTFLoader().loadAsync(container.dataset.model!);
    let source: any; // three ships without type declarations here (see the imports above)
    gltf.scene.traverse((o: any) => { if (!source && o.isMesh) source = o.geometry; });
    if (!source) throw new Error('model has no mesh');
    // Per-face normals, as the STL had: same shading as before the conversion.
    const geometry = source.toNonIndexed();
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhongMaterial({ color: 0xcccccc, specular: 0x555555, shininess: 30, wireframe: true, opacity: 0.85, transparent: true });
    const mesh = new THREE.Mesh(geometry, material);
    geometry.center();
    mesh.scale.set(0.1, 0.1, 0.1);
    mesh.position.x += 0.5;
    scene.add(mesh);

    const box = new THREE.Box3().setFromObject(mesh);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    camera.position.set(center.x + size.x * -1.25 * 0.75 - 1, center.y - size.y * -5 * 0.75, center.z + size.z * -1 * 0.75);
    // Orbit around the model itself (the default target is the scene origin, off the model).
    controls.target.copy(center);
    camera.lookAt(center);
    controls.update();
    controls.saveState();

    // Double-click / double-tap: back to the starting view.
    renderer.domElement.addEventListener('dblclick', () => controls.reset());

    if (loading) loading.hidden = true;
    container.querySelector<HTMLElement>('[data-viewer-hint]')?.removeAttribute('hidden');

    const axis = new THREE.Vector3(0.1, 0, 1).normalize();
    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(container);
    renderer.setAnimationLoop(() => {
      if (!visible) return; // don't burn GPU while off screen
      controls.update();
      if (autoRotate && !interacting) mesh.rotateOnAxis(axis, 0.01);
      renderer.render(scene, camera);
    });

    window.addEventListener('themechange', applyTheme);
    new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }).observe(container);
  } catch (error) {
    console.error('3D viewer failed:', error);
    fail();
  }
}
