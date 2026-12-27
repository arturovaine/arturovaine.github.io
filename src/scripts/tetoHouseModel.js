// Geometry of TETO's 18 m² emergency house, ported from the standalone page
// (public/teto-emergency-housing/app.js) to the bundled three.js. Keep the measurements of both in sync.
const STEP_OF = { escavacao: 1, pedrisco: 1, pilotis: 2, vigas: 3, piso: 4, quadrado: 5, diagonal: 5, capela: 5, estrutura: 6, manta: 7, telhas: 7, aberturas: 8 };

/** Builds the plot and the house. `pieces` are groups tagged with `userData.part`, `step` and `ex` (exploded offset). */
export function buildTetoHouse(THREE, maxAnisotropy) {
  const V3 = THREE.Vector3;
  const col = (hex) => new THREE.Color(hex);
  const root = new THREE.Group();
  const groundMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const GX = 5, GZ = 3.5;        // half plot: 10 × 7 m (smaller than on the standalone page, so its edges fit the frame)
  const PIL_X = [0.43, 2.143, 3.857, 5.57], PIL_Z = [0.07, 1.5, 2.93]; // 4 × 3 post grid (house coordinates)
  // uneven ground from seeded value noise, plus a slight slope
  const terrainY = (function(){
    const NX = 9, NZ = 7, AMP = 0.17, r = rng(1337), h = [];
    for (let i = 0; i < NX; i++){ h[i] = []; for (let j = 0; j < NZ; j++) h[i][j] = r() * 2 - 1; }
    const sm = t => t * t * (3 - 2 * t);
    return (x, z) => {
      const fx = (x + GX) / (2 * GX) * (NX - 1), fz = (z + GZ) / (2 * GZ) * (NZ - 1);
      const i = Math.max(0, Math.min(NX - 2, Math.floor(fx))), j = Math.max(0, Math.min(NZ - 2, Math.floor(fz)));
      const tx = sm(fx - i), tz = sm(fz - j);
      const n = h[i][j]*(1-tx)*(1-tz) + h[i+1][j]*tx*(1-tz) + h[i][j+1]*(1-tx)*tz + h[i+1][j+1]*tx*tz;
      return n * AMP + x * 0.018 - z * 0.012;
    };
  })();

  /* ---------- measurements (m) ---------- */
  const L = 6, W = 3;            // plan
  const HP = 0.50;               // posts above ground
  const BEAM = 0.10, FLOOR = 0.10;
  const FT = HP + BEAM + FLOOR;  // top of the floor
  const HE = 1.90, HR = 2.45;    // wall at the eaves and at the ridge
  const RAIL = 1.76;             // rail: top of door and windows
  const SILL = 1.14;
  const TC = 0.022, TF = 0.045, TW = TC + TF; // board, batten, wall
  const ANG = Math.atan((HR - HE) / (L/2)), CA = Math.cos(ANG), SA = Math.sin(ANG);
  const Hx = x => HE + (HR - HE) * (1 - Math.abs(x - L/2) / (L/2));

  /* ---------- ground with real holes, and a draped grid ---------- */
  const holeC = [];
  PIL_X.forEach(x => PIL_Z.forEach(z => holeC.push([x - L/2, z - W/2])));   // hole centres (world coordinates)
  const R_RIM = 0.20, RIM_D = 0.06, R_OPEN = 0.12;   // dished rim, and radius of the hole cut in the mesh
  const distHole = (x, z) => { let m = Infinity; for (let c = 0; c < holeC.length; c++){ const d = Math.hypot(x - holeC[c][0], z - holeC[c][1]); if (d < m) m = d; } return m; };
  {
    const geo = new THREE.PlaneGeometry(GX*2, GZ*2, 260, 182); geo.rotateX(-Math.PI/2);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++){
      const x = p.getX(k), z = p.getZ(k); let y = terrainY(x, z);
      const d = distHole(x, z);
      if (d < R_RIM){ const t = 1 - d / R_RIM; y -= RIM_D * (t * t * (3 - 2 * t)); }   // disturbed soil
      p.setY(k, y);
    }
    // cut the holes: drop faces whose centre is inside one
    const idx = geo.index.array, keep = [];
    for (let t = 0; t < idx.length; t += 3){
      const a = idx[t], b = idx[t+1], c = idx[t+2];
      const cx = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, cz = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      if (distHole(cx, cz) >= R_OPEN) keep.push(a, b, c);
    }
    geo.setIndex(keep); geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, groundMat); ground.receiveShadow = true; root.add(ground);
  }
  const gpts = [], gst = 0.2, gY = (x, z) => terrainY(x, z) + 0.012;
  for (let x = -GX; x <= GX + 1e-6; x += 1) for (let z = -GZ; z < GZ - 1e-6; z += gst){ const z2 = Math.min(z + gst, GZ); gpts.push(new V3(x, gY(x, z), z), new V3(x, gY(x, z2), z2)); }
  for (let z = -GZ; z <= GZ + 1e-6; z += 1) for (let x = -GX; x < GX - 1e-6; x += gst){ const x2 = Math.min(x + gst, GX); gpts.push(new V3(x, gY(x, z), z), new V3(x2, gY(x2, z), z)); }
  const grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gpts), new THREE.LineBasicMaterial({transparent:true, opacity:0.3}));
  root.add(grid);

  const house = new THREE.Group(); house.position.set(-L/2, 0, -W/2); root.add(house);
  const pieces = [];
  const mat = (_id, opts) => new THREE.MeshStandardMaterial(opts);
  function piece(id, ex){
    const g = new THREE.Group();
    g.userData = {part:id, step:STEP_OF[id], ex:new V3(ex[0], ex[1], ex[2])};
    house.add(g); pieces.push(g); return g;
  }
  function addMesh(g, geo, m){ const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; }
  function box(g, m, sx, sy, sz, x, y, z, rz){
    const me = addMesh(g, new THREE.BoxGeometry(sx, sy, sz), m);
    me.position.set(x, y, z); if (rz) me.rotation.z = rz; return me;
  }

  /* ---------- pine board textures ---------- */
  function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function planks(vertical, n, seed){
    const S = 512, r = rng(seed);
    const c = document.createElement('canvas'), b = document.createElement('canvas');
    c.width = c.height = b.width = b.height = S;
    const g = c.getContext('2d'), gb = b.getContext('2d');
    if (vertical){ [g, gb].forEach(x => { x.translate(S, 0); x.rotate(Math.PI/2); }); }
    const h = S / n;
    gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++){
      const y0 = i * h;
      g.fillStyle = 'hsl(' + (36 + r()*6) + ',' + (46 + r()*10) + '%,' + (66 + r()*7) + '%)';
      g.fillRect(0, y0, S, h);
      for (let k = 0; k < 16; k++){
        const yy = y0 + 3 + r() * (h - 6), amp = r() * 2.5, ph = r() * 6.28, f = 0.008 + r() * 0.012;
        g.strokeStyle = 'rgba(128,84,30,' + (0.07 + r() * 0.13) + ')'; g.lineWidth = 0.6 + r() * 1.2;
        g.beginPath();
        for (let x = 0; x <= S; x += 16){ const y = yy + Math.sin(x * f + ph) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      if (r() < 0.6){
        const kx = 30 + r() * (S - 60), ky = y0 + h * (0.3 + r() * 0.4), kr = 3 + r() * 5;
        g.fillStyle = 'rgba(105,64,22,.55)'; g.beginPath(); g.ellipse(kx, ky, kr * 1.7, kr, 0, 0, 6.3); g.fill();
        g.strokeStyle = 'rgba(105,64,22,.25)'; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, kr * 3.2, kr * 1.9, 0, 0, 6.3); g.stroke();
      }
      if (vertical){            // board and batten
        const w = h * 0.16;
        g.fillStyle = 'hsl(38,50%,72%)'; g.fillRect(0, y0 - w/2, S, w); g.fillRect(0, y0 + h - w/2, S, w);
        g.fillStyle = 'rgba(70,45,15,.5)'; g.fillRect(0, y0 + w/2, S, 1.5); g.fillRect(0, y0 + h - w/2 - 1.5, S, 1.5);
        gb.fillStyle = '#ffffff'; gb.fillRect(0, y0 - w/2, S, w); gb.fillRect(0, y0 + h - w/2, S, w);
      } else {                   // lapped boards
        g.fillStyle = 'rgba(60,38,12,.6)'; g.fillRect(0, y0 + h - 2, S, 2);
        g.fillStyle = 'rgba(255,240,205,.35)'; g.fillRect(0, y0, S, 1.5);
        const gr = gb.createLinearGradient(0, y0, 0, y0 + h);
        gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(1, '#ffffff');
        gb.fillStyle = gr; gb.fillRect(0, y0, S, h);
        gb.fillStyle = '#000000'; gb.fillRect(0, y0 + h - 2, S, 2);
      }
    }
    const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1/1.2, 1/1.2); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAnisotropy; return t; };
    return {map:mk(c, true), bump:mk(b, false)};
  }
  const TEX = {h:planks(false, 8, 7), v:planks(true, 10, 11)};
  function texClone(t, rx, ry){ const k = t.clone(); k.repeat.set(rx, ry); k.needsUpdate = true; return k; }

  const cladMat = id => mat(id, {map:TEX.h.map, bumpMap:TEX.h.bump, bumpScale:1.2, roughness:0.85, metalness:0});
  const frameMat = id => mat(id, {color:col('#dcbb7e'), roughness:0.9, metalness:0});

  /* ---------- 2. posts ---------- */
  (function(){
    const g = piece('pilotis', [0,0,0]);
    const m = mat('pilotis', {color:col('#a47f52'), roughness:0.95});
    PIL_X.forEach(x => PIL_Z.forEach(z => {
      const tY = terrainY(x - L/2, z - W/2);         // ground under this post
      const hgt = HP + 0.45 - tY, cy = (HP - 0.45 + tY) / 2;   // top fixed at HP; 0.45 m buried
      const me = addMesh(g, new THREE.CylinderGeometry(0.06, 0.065, hgt, 14), m);
      me.position.set(x, cy, z);
    }));
  })();

  /* ---------- 1. dug holes ---------- */
  (function(){
    const g = piece('escavacao', [0, 0, 0]);
    const wall = mat('escavacao', {color:col('#3f3224'), roughness:1, side:THREE.BackSide});
    const floor = mat('escavacao', {color:col('#4a3a28'), roughness:1});
    const rim = mat('escavacao', {color:col('#7a6346'), roughness:1, side:THREE.DoubleSide});
    PIL_X.forEach(x => PIL_Z.forEach(z => {
      const tY = terrainY(x - L/2, z - W/2);
      const top = tY - RIM_D, bot = tY - 0.46;           // lining of the hole
      const sock = addMesh(g, new THREE.CylinderGeometry(0.17, 0.085, top - bot, 20, 1, true), wall);
      sock.position.set(x, (top + bot) / 2, z); sock.castShadow = false;
      const collar = addMesh(g, new THREE.RingGeometry(0.125, 0.22, 28), rim);   // rim of disturbed soil
      collar.rotation.x = -Math.PI / 2; collar.position.set(x, top + 0.008, z); collar.castShadow = false;
      const base = addMesh(g, new THREE.CircleGeometry(0.088, 18), floor);
      base.rotation.x = -Math.PI / 2; base.position.set(x, bot + 0.002, z); base.castShadow = false;
    }));
  })();

  /* ---------- 1. gravel at the bottom of each hole ---------- */
  (function(){
    const g = piece('pedrisco', [0, 0, 0]);
    const m = mat('pedrisco', {color:col('#a9abae'), roughness:0.95, metalness:0.02});
    const r = rng(99);
    PIL_X.forEach(x => PIL_Z.forEach(z => {
      const bot = terrainY(x - L/2, z - W/2) - 0.46;
      const disc = addMesh(g, new THREE.CylinderGeometry(0.085, 0.075, 0.035, 14), m);
      disc.position.set(x, bot + 0.018, z); disc.castShadow = false;
      for (let k = 0; k < 5; k++){
        const ang = r() * 6.28, rr = r() * 0.06, s = 0.012 + r() * 0.012;
        const st = addMesh(g, new THREE.DodecahedronGeometry(s, 0), m);
        st.position.set(x + Math.cos(ang) * rr, bot + 0.035 + r() * 0.015, z + Math.sin(ang) * rr);
        st.rotation.set(r() * 3, r() * 3, r() * 3);
      }
    }));
  })();

  /* ---------- 3. main beams ---------- */
  (function(){
    const m = mat('vigas', {color:col('#cfa868'), roughness:0.9});
    [0.07, 1.5, 2.93].forEach(z => { const g = piece('vigas', [0, 0.45, 0]); box(g, m, L, BEAM, 0.075, L/2, HP + BEAM/2, z); });
  })();

  /* ---------- 4. floor panels ---------- */
  (function(){
    const top = mat('piso', {map:texClone(TEX.h.map, 1, 2.5), bumpMap:texClone(TEX.h.bump, 1, 2.5), bumpScale:1.2, roughness:0.8});
    const jm = frameMat('piso');
    const bt = 0.022, jh = FLOOR - bt;
    for (let i = 0; i < 5; i++){
      const g = piece('piso', [(i - 2) * 0.24, 0.95, 0]);
      const x0 = i * 1.2;
      box(g, top, 1.2 - 0.006, bt, W - 0.006, x0 + 0.6, FT - bt/2, W/2);
      [0.0255, 0.6, 1.1745].forEach(dx => box(g, jm, 0.045, jh, W - 0.006, x0 + dx, FT - bt - jh/2, W/2));
    }
  })();

  /* ---------- 5. walls ---------- */
  const openings = [];
  function leafMat(w, h){
    return mat('aberturas', {map:texClone(TEX.v.map, w/1.2, h/1.2), bumpMap:texClone(TEX.v.bump, w/1.2, h/1.2), bumpScale:1.2, roughness:0.85});
  }
  const battenMat = frameMat('aberturas');
  function leaf(ex, w, h, pos, closed, open, zSign){
    const g = piece('aberturas', ex);
    const p = new THREE.Group(); p.position.set(pos[0], pos[1], pos[2]); p.rotation.y = closed; g.add(p);
    const t = 0.022;
    const m = addMesh(p, new THREE.BoxGeometry(w - 0.012, h - 0.012, t), leafMat(w, h));
    m.position.set(w/2, h/2, zSign * t/2);
    [0.16, 0.84].forEach(f => { const b = addMesh(p, new THREE.BoxGeometry(w - 0.06, 0.07, 0.02), battenMat); b.position.set(w/2, h * f, zSign * (t + 0.01)); });
    openings.push({p, closed, open});
  }

  function longPanel(id, x0, x1, front, ops, studs, ex){
    const g = piece(id, ex), e = 0.003, a = x0 + e, b = x1 - e;
    const door = ops.find(o => o.door), wins = ops.filter(o => !o.door);
    const s = new THREE.Shape();
    s.moveTo(a, 0);
    if (door){ s.lineTo(door.x0, 0); s.lineTo(door.x0, RAIL); s.lineTo(door.x1, RAIL); s.lineTo(door.x1, 0); }
    s.lineTo(b, 0); s.lineTo(b, Hx(b));
    if (a < L/2 && b > L/2) s.lineTo(L/2, HR);
    s.lineTo(a, Hx(a)); s.closePath();
    wins.forEach(w => { const h = new THREE.Path(); h.moveTo(w.x0, SILL); h.lineTo(w.x0, RAIL); h.lineTo(w.x1, RAIL); h.lineTo(w.x1, SILL); h.closePath(); s.holes.push(h); });
    const me = addMesh(g, new THREE.ExtrudeGeometry(s, {depth:TC, bevelEnabled:false}), cladMat(id));
    me.position.set(0, FT, front ? W - TC : 0);

    const fm = frameMat(id), zf = front ? W - TC - TF/2 : TC + TF/2;
    // bottom batten, interrupted by the door
    const segs = door ? [[a, door.x0], [door.x1, b]] : [[a, b]];
    segs.forEach(q => { if (q[1] - q[0] > 0.02) box(g, fm, q[1] - q[0], TF, TF, (q[0] + q[1])/2, FT + TF/2, zf); });
    // studs
    studs.forEach(x => {
      const top = Math.min(Hx(x - TF/2), Hx(x + TF/2)) - TF / CA - 0.004;
      box(g, fm, TF, top - TF, TF, x, FT + TF + (top - TF)/2, zf);
    });
    // rails at 1.76 m
    for (let i = 0; i < studs.length - 1; i++){
      const l = studs[i] + TF/2, r = studs[i+1] - TF/2;
      box(g, fm, r - l, TF, TF, (l + r)/2, FT + RAIL + TF/2, zf);
      wins.forEach(w => { if (w.x0 >= l - 0.01 && w.x1 <= r + 0.01){
        box(g, fm, r - l, TF, TF, (l + r)/2, FT + SILL - TF/2, zf);
        box(g, fm, r - l, TF, TF, (l + r)/2, FT + SILL/2, zf);
      }});
    }
    // sloped top batten
    const tops = (a < L/2 && b > L/2) ? [[a, L/2], [L/2, b]] : [[a, b]];
    tops.forEach(q => {
      const mx = (q[0] + q[1])/2, up = mx < L/2 ? 1 : -1;
      const len = (q[1] - q[0]) / CA;
      box(g, fm, len, TF, TF, mx + up * SA * TF/2, FT + Hx(mx) - CA * TF/2, zf, up * ANG);
    });
    return g;
  }

  const DOOR = {door:true, x0:3.65, x1:4.43};
  const WIN_F = {x0:4.80, x1:5.57};
  const WIN_B = {x0:0.82, x1:1.58};
  // front (z = 3): plain panel, gable, panel with door and window
  longPanel('diagonal', 0, 2.4, true, [], [0.0255, 0.8, 1.6, 2.3745], [-0.45, 1.5, 1.3]);
  longPanel('capela', 2.4, 3.6, true, [], [2.4255, 3.0, 3.5745], [0, 1.9, 1.3]);
  longPanel('diagonal', 3.6, 6, true, [DOOR, WIN_F], [3.6255, 4.4555, 4.7745, 5.5955, 5.9745], [0.45, 1.5, 1.3]);
  // back (z = 0): panel with window, gable, plain panel
  longPanel('diagonal', 0, 2.4, false, [WIN_B], [0.0255, 0.7945, 1.6055, 2.3745], [-0.45, 1.5, -1.3]);
  longPanel('capela', 2.4, 3.6, false, [], [2.4255, 3.0, 3.5745], [0, 1.9, -1.3]);
  longPanel('diagonal', 3.6, 6, false, [], [3.6255, 4.4, 5.2, 5.9745], [0.45, 1.5, -1.3]);

  const WIN_Q = {z0:1.5225, z1:2.2275};
  function quadPanel(left, win, ex){
    const g = piece('quadrado', ex), e = 0.003, a = TW + e, b = W - TW - e;
    const s = new THREE.Shape();
    s.moveTo(a, 0); s.lineTo(b, 0); s.lineTo(b, HE); s.lineTo(a, HE); s.closePath();
    if (win){ const h = new THREE.Path(); h.moveTo(win.z0, SILL); h.lineTo(win.z0, RAIL); h.lineTo(win.z1, RAIL); h.lineTo(win.z1, SILL); h.closePath(); s.holes.push(h); }
    const geo = new THREE.ExtrudeGeometry(s, {depth:TC, bevelEnabled:false}); geo.rotateY(-Math.PI/2);
    const me = addMesh(g, geo, cladMat('quadrado')); me.position.set(left ? TC : L, FT, 0);
    const fm = frameMat('quadrado'), xf = left ? TC + TF/2 : L - TC - TF/2;
    box(g, fm, TF, TF, b - a, xf, FT + TF/2, W/2);
    box(g, fm, TF, TF, b - a, xf, FT + HE - TF/2, W/2);
    const studs = [a + TF/2, 0.75, 1.5, 2.25, b - TF/2];
    studs.forEach(z => box(g, fm, TF, HE - 2*TF, TF, xf, FT + HE/2, z));
    if (win){
      const l = 1.5 + TF/2, r = 2.25 - TF/2;
      [RAIL + TF/2, SILL - TF/2, SILL/2].forEach(y => box(g, fm, TF, TF, r - l, xf, FT + y, (l + r)/2));
    }
  }
  quadPanel(true, WIN_Q, [-1.3, 1.5, 0]);
  quadPanel(false, null, [1.3, 1.5, 0]);

  /* ---------- 6 and 7. roof ---------- */
  const LS = (L/2) / CA, OV = 0.25 / CA, SIDE = 0.10, RW = W + 2*SIDE;
  function water(side){
    const g = new THREE.Group(), m = new THREE.Matrix4();
    if (side < 0){ m.makeBasis(new V3(0,0,1), new V3(CA,SA,0), new V3(-SA,CA,0)); m.setPosition(0, FT + HE, W/2); }
    else { m.makeBasis(new V3(0,0,-1), new V3(-CA,SA,0), new V3(SA,CA,0)); m.setPosition(L, FT + HE, W/2); }
    g.applyMatrix4(m); return g;
  }
  (function(){
    const g = piece('estrutura', [0, 3.1, 0]);
    const m = mat('estrutura', {color:col('#c9a05c'), roughness:0.9});
    box(g, m, 0.05, 0.10, W - 2*TW - 0.004, L/2, FT + HR - 0.065, W/2);       // ridge beam
    [-1, 1].forEach(sd => {
      const w = water(sd); g.add(w);
      const y0 = (TW + 0.012) / CA, y1 = LS - 0.032 / CA;
      [-0.75, 0, 0.75].forEach(lx => box(w, m, 0.045, y1 - y0, 0.07, lx, (y0 + y1)/2, -0.036)); // rafters
      [0.08, 0.80, 1.52, 2.24, 2.94].forEach(ly => box(w, m, RW, 0.045, 0.04, 0, ly, 0.02));     // battens
    });
  })();
  (function(){
    const m = mat('manta', {color:col('#d9dee0'), roughness:0.35, metalness:0.2, side:THREE.DoubleSide});
    [-1, 1].forEach(sd => { const g = piece('manta', [sd * 0.35, 3.8, 0]); const w = water(sd); g.add(w); box(w, m, RW - 0.02, LS + OV, 0.005, 0, (LS - OV)/2, 0.043).castShadow = false; });
  })();
  (function(){
    const pitch = 0.078, amp = 0.009, sw = pitch * 11, stepW = pitch * 10;
    const len = LS + OV + 0.011;
    const m = mat('telhas', {color:col('#c3c9cb'), roughness:0.42, metalness:0.3, side:THREE.DoubleSide});
    const geo = new THREE.PlaneGeometry(sw, len, 88, 1), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, amp * Math.cos(2 * Math.PI * (pos.getX(i) + sw/2) / pitch));
    geo.computeVertexNormals();
    [-1, 1].forEach(sd => { for (let i = 0; i < 4; i++){
      const g = piece('telhas', [sd * 0.75, 4.5, -sd * (i - 1.5) * 0.32]);
      const w = water(sd); g.add(w);
      const me = addMesh(w, geo, m); me.receiveShadow = false;
      me.position.set(-RW/2 + sw/2 + i * stepW, (LS + 0.011 - OV)/2, 0.057 + (i % 2) * 0.003);
    }});
  })();
  (function(){
    /* roofing nails, where each rafter crosses a batten */
    const m = mat('telhas', {color:col('#6b7075'), roughness:0.5, metalness:0.72});
    const headGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.006, 10); // head with sealing washer
    const shankGeo = new THREE.CylinderGeometry(0.004, 0.003, 0.095, 8);  // shank down to the rafter
    const caibroX = [-0.75, 0, 0.75], ripaY = [0.08, 0.80, 1.52, 2.24, 2.94];
    [-1, 1].forEach(sd => {
      const g = piece('telhas', [sd * 0.75, 4.6, 0]);
      const w = water(sd); g.add(w);
      caibroX.forEach(x => ripaY.forEach(y => {
        const head = addMesh(w, headGeo, m); head.rotation.x = Math.PI / 2; head.position.set(x, y, 0.072);
        const shank = addMesh(w, shankGeo, m); shank.rotation.x = Math.PI / 2; shank.position.set(x, y, 0.025);
      }));
    });
  })();

  /* ---------- 8. door and windows ---------- */
  const OPEN = 1.25;
  leaf([0.45, 1.5, 1.95], DOOR.x1 - DOOR.x0, RAIL, [DOOR.x0, FT, W], 0, -OPEN, 1);
  leaf([0.45, 1.5, 1.95], WIN_F.x1 - WIN_F.x0, RAIL - SILL, [WIN_F.x0, FT + SILL, W], 0, -1.9, 1);
  leaf([-0.45, 1.5, -1.95], WIN_B.x1 - WIN_B.x0, RAIL - SILL, [WIN_B.x0, FT + SILL, 0], 0, 1.9, -1);
  leaf([-1.95, 1.5, 0], WIN_Q.z1 - WIN_Q.z0, RAIL - SILL, [0, FT + SILL, WIN_Q.z0], -Math.PI/2, -Math.PI/2 - 1.9, 1);

  /* ---------- soil block: the cut sides of the plot, topsoil over subsoil ---------- */
  const SOIL_BOTTOM = -1, TOPSOIL = 0.16; // 1 m thick, measured from the mean ground level
  const soilMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
  {
    const pos = [], colors = [], index = [];
    const dark = new THREE.Color(0x5a4330), light = new THREE.Color(0xa9814f);
    const side = (n, at) => {
      const rows = [[(y) => y, dark], [(y) => y - TOPSOIL, dark], [(y) => y - TOPSOIL, light], [() => SOIL_BOTTOM, light]];
      const base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(i / n), y = terrainY(x, z);
        const wave = 0.03 * Math.sin((x + z) * 3.1) + 0.02 * Math.sin((x - z) * 7.3); // uneven line between the layers
        rows.forEach(([f, c], k) => {
          pos.push(x, f(y) + (k === 1 || k === 2 ? wave : 0), z);
          colors.push(c.r, c.g, c.b);
        });
      }
      for (let i = 0; i < n; i++) for (const k of [0, 2]) {
        const a = base + i * 4 + k, b = a + 4;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    };
    const lerp = (a, b, t) => a + (b - a) * t;
    side(260, (t) => [lerp(-GX, GX, t), GZ]);
    side(182, (t) => [GX, lerp(GZ, -GZ, t)]);
    side(260, (t) => [lerp(GX, -GX, t), -GZ]);
    side(182, (t) => [-GX, lerp(-GZ, GZ, t)]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const soil = new THREE.Mesh(geo, soilMat); soil.receiveShadow = true; root.add(soil);
  }

  /* ---------- soil that covers each hole until it is dug ---------- */
  const plugs = holeC.map(([x, z]) => {
    const geo = new THREE.CircleGeometry(0.23, 28); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const y0 = terrainY(x, z);
    for (let i = 0; i < p.count; i++) p.setY(i, terrainY(x + p.getX(i), z + p.getZ(i)) - y0 + 0.006);
    geo.computeVertexNormals();
    const plug = new THREE.Mesh(geo, groundMat); plug.position.set(x, y0, z); plug.receiveShadow = true; root.add(plug);
    return plug;
  });

  return { root, pieces, openings, plugs, groundMat, soilMat, gridMat: grid.material };
}
