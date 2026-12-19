import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

/* ------------------------------------------------------------------ *
 *  Hassan's team office — a small, warm diorama built from primitives.
 *  Everything is procedural: no model downloads, no external requests.
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');
const labelLayer = document.getElementById('labels');
const panel = document.getElementById('panel');
const panelBody = document.getElementById('panelBody');
const statsEl = document.getElementById('stats');
const hintEl = document.getElementById('hint');
const loaderEl = document.getElementById('loader');
const errEl = document.getElementById('err');

const isMobile = () => window.matchMedia('(max-width:820px)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const C = {
  floor: 0xb98a5e,
  wall: 0xe9dfcd,
  wallShade: 0xd9cdb8,
  skirting: 0xb8a58c,
  desk: 0xdcbf95,
  deskEdge: 0xb99a72,
  metal: 0x3f454e,
  chair: 0x333b46,
  dark: 0x232a33,
  leaf: 0x54734f,
  leaf2: 0x6d8d63,
  pot: 0xb9694f,
  rug: 0x2c4a52,
  accent: 0xf0a02a
};

const STATUS = {
  working: { label: 'شغال', short: 'شغال', color: 0x4c8dff },
  done: { label: 'خلّص', short: 'خلّص', color: 0x34c77b },
  waiting: { label: 'مستني منك', short: 'مستني', color: 0xf0a02a }
};

/* ---------------- renderer / scene ---------------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1219);
scene.fog = new THREE.Fog(0x0d1219, 42, 78);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
camera.position.set(0, 14, 26);

/* ---------------- lights ---------------- */
const hemi = new THREE.HemisphereLight(0xcfdcf5, 0x3b2f22, 0.62);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xfff1da, 2.9);
key.position.set(-13, 16, 15);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 1;
key.shadow.camera.far = 70;
key.shadow.camera.left = -22;
key.shadow.camera.right = 22;
key.shadow.camera.top = 22;
key.shadow.camera.bottom = -22;
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0012;
key.shadow.normalBias = 0.02;
scene.add(key);

const rim = new THREE.DirectionalLight(0x9dc0ff, 0.5);
rim.position.set(14, 8, -12);
scene.add(rim);

const warm = new THREE.PointLight(0xffb066, 34, 22, 2);
warm.position.set(0, 3.6, -7.2);
scene.add(warm);

/* ---------------- material helpers ---------------- */
const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.82, metalness: opts.metalness ?? 0, ...opts });

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5d4130'; ctx.fillRect(0, 0, 1024, 1024);
  const rows = 8, ph = 1024 / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * ph;
    const b = 104 + Math.round(Math.random() * 22);
    ctx.fillStyle = `rgb(${b},${Math.round(b * 0.71)},${Math.round(b * 0.5)})`;
    ctx.fillRect(0, y, 1024, ph - 2);
    for (let g = 0; g < 22; g++) {
      ctx.strokeStyle = `rgba(74,46,26,${0.025 + Math.random() * 0.045})`;
      ctx.lineWidth = 1 + Math.random() * 1.6;
      const gy = y + Math.random() * ph;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(340, gy + (Math.random() * 10 - 5), 680, gy + (Math.random() * 10 - 5), 1024, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(58,36,20,.30)';
    ctx.fillRect(0, y + ph - 2, 1024, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4.2, 3.4);
  t.anisotropy = 8;
  return t;
}

function wallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#efe6d5');
  g.addColorStop(0.55, '#e6dbc8');
  g.addColorStop(1, '#d6c8b2');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(120,100,74,${Math.random() * 0.045})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rugTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24444d'; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(240,160,42,.30)'; ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.strokeStyle = 'rgba(220,235,235,.10)'; ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, 424, 424);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const M = {
  floor: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.86, metalness: 0 }),
  wall: new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.97 }),
  wallShade: new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.97, color: 0xcfc2ac }),
  skirting: mat(C.skirting, { roughness: 0.9 }),
  desk: mat(C.desk, { roughness: 0.66 }),
  deskEdge: mat(C.deskEdge, { roughness: 0.7 }),
  metal: mat(C.metal, { roughness: 0.42, metalness: 0.6 }),
  chair: mat(C.chair, { roughness: 0.82 }),
  dark: mat(C.dark, { roughness: 0.6 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.35, emissive: 0x2a4a6e, emissiveIntensity: 0.55 }),
  leaf: mat(C.leaf, { roughness: 0.9 }),
  leaf2: mat(C.leaf2, { roughness: 0.9 }),
  pot: mat(C.pot, { roughness: 0.8 }),
  rug: new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }),
  paper: mat(0xf7f2e8, { roughness: 0.95 })
};

/* ---------------- geometry helpers ---------------- */
function roundedBoxGeo(w, h, d, r = 0.06) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(d - 2 * r, 0.002), bevelEnabled: true,
    bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 5
  });
  g.center();
  return g;
}

const box = (w, h, d, material, r = 0.04) => {
  const m = new THREE.Mesh(roundedBoxGeo(w, h, d, r), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
};

const cyl = (rt, rb, h, material, seg = 16) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
};

const ball = (r, material, seg = 18) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4)), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
};

/* ---------------- room ---------------- */
const room = new THREE.Group();
scene.add(room);

const floor = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 1), M.floor);
floor.receiveShadow = true;
floor.position.y = -0.2;
room.add(floor);

const plinth = new THREE.Mesh(roundedBoxGeo(1, 0.7, 1, 0.22), new THREE.MeshStandardMaterial({ color: 0x151b23, roughness: 0.9 }));
plinth.receiveShadow = true;
room.add(plinth);

const rug = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1), M.rug);
rug.position.y = 0.03;
rug.receiveShadow = true;
room.add(rug);

const wallBack = box(1, 4.2, 0.35, M.wall, 0.05);
wallBack.castShadow = false;
room.add(wallBack);
const wallL = box(0.35, 4.2, 1, M.wallShade, 0.05);
wallL.castShadow = false;
room.add(wallL);
const wallR = box(0.35, 4.2, 1, M.wallShade, 0.05);
wallR.castShadow = false;
room.add(wallR);

const skirtBack = box(1, 0.22, 0.1, M.skirting, 0.02);
room.add(skirtBack);
const skirtL = box(0.1, 0.22, 1, M.skirting, 0.02);
room.add(skirtL);
const skirtR = box(0.1, 0.22, 1, M.skirting, 0.02);
room.add(skirtR);

/* wall decor: framed sign + two abstract posters */
const decor = new THREE.Group();
room.add(decor);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const signCanvas = document.createElement('canvas');
signCanvas.width = 1024; signCanvas.height = 340;
const signTexture = new THREE.CanvasTexture(signCanvas);
signTexture.colorSpace = THREE.SRGBColorSpace;
signTexture.anisotropy = 4;
function drawSignTexture() {
  const ctx = signCanvas.getContext('2d');
  const w = signCanvas.width, h = signCanvas.height;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1e2731'); g.addColorStop(1, '#121922');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(240,160,42,.55)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.fillStyle = '#f0a02a';
  ctx.fillRect(w - 78, 86, 10, 128);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f6efe2';
  ctx.font = '700 106px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('فريق حسن', w - 98, 176);
  ctx.fillStyle = '#8d9bab';
  ctx.font = '600 29px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('HASSAN AHMED  ·  MEDIA BUYING TEAM', w - 98, 234);
  ctx.fillStyle = 'rgba(240,160,42,.30)';
  ctx.fillRect(w - 566, 258, 468, 3);
  signTexture.needsUpdate = true;
}
drawSignTexture();
const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.2), new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.85 }));
sign.position.set(0, 2.55, 0);
decor.add(sign);

function posterTex(c1, c2, seed) {
  return canvasTex(256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#f7f2ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = c1;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.42, w * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath(); ctx.arc(w * 0.34, h * 0.6, w * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10161d';
    ctx.fillRect(w * 0.18, h * 0.78, w * 0.64, 6);
    ctx.fillStyle = 'rgba(16,22,29,.45)';
    ctx.fillRect(w * 0.18, h * 0.83, w * 0.4, 4);
  });
}

function makePoster(x, tex) {
  const g = new THREE.Group();
  const frame = box(1.35, 1.75, 0.08, M.dark, 0.03);
  g.add(frame);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.55), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  art.position.z = 0.05;
  g.add(art);
  g.position.set(x, 2.4, 0.22);
  decor.add(g);
  return g;
}
makePoster(-6.4, posterTex('#c2762f', '#2f7d7b'));
makePoster(6.4, posterTex('#2f7d7b', '#b5654a'));

/* wall clock */
const clock = new THREE.Group();
{
  const face = cyl(0.5, 0.5, 0.06, mat(0xf7f2ea, { roughness: 0.9 }), 28);
  face.rotation.x = Math.PI / 2;
  clock.add(face);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 8, 30), M.dark);
  clock.add(ring);
  const h1 = box(0.04, 0.26, 0.02, M.dark, 0.01); h1.position.set(0, 0.1, 0.05); clock.add(h1);
  const h2 = box(0.035, 0.36, 0.02, M.dark, 0.01); h2.position.set(0.09, 0.05, 0.05); h2.rotation.z = -1.1; clock.add(h2);
  clock.position.set(3.4, 3.15, 0.2);
  decor.add(clock);
}

/* plant in the corner */
function makePlant(scale = 1) {
  const g = new THREE.Group();
  const pot = cyl(0.26, 0.2, 0.42, M.pot, 14);
  pot.position.y = 0.21; g.add(pot);
  const soil = cyl(0.24, 0.24, 0.04, mat(0x3b2f26), 14);
  soil.position.y = 0.42; g.add(soil);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), i % 2 ? M.leaf : M.leaf2);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.16, 0.62 + (i % 3) * 0.14, Math.sin(a) * 0.16);
    leaf.scale.set(0.75, 1.5, 0.75);
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}
const plantA = makePlant(1.5); plantA.position.set(-10.6, 0, -7.6); room.add(plantA);
const plantB = makePlant(1.1); plantB.position.set(10.9, 0, -7.4); room.add(plantB);

/* shelf on the back wall */
const shelf = new THREE.Group();
{
  const board = box(3.6, 0.12, 0.5, M.deskEdge, 0.03);
  board.position.set(0, 0, 0); shelf.add(board);
  const bookCols = [0xb5654a, 0x2f7d7b, 0x6e7f5c, 0x5b4b8a, 0xc2762f, 0x3b4a6b];
  for (let i = 0; i < 9; i++) {
    const b = box(0.16 + (i % 3) * 0.03, 0.42 + (i % 4) * 0.05, 0.3, mat(bookCols[i % 6], { roughness: 0.85 }), 0.015);
    b.position.set(-1.5 + i * 0.32, 0.27, 0);
    b.rotation.z = (i % 2 ? 1 : -1) * 0.02;
    shelf.add(b);
  }
  shelf.position.set(-3.4, 3.05, 0.28);
  decor.add(shelf);
}

/* ---------------- furniture ---------------- */
function makeDesk(w = 1.7, h = 0.74, d = 0.82) {
  const g = new THREE.Group();
  const top = box(w, 0.075, d, M.desk, 0.035);
  top.position.y = h;
  g.add(top);
  const edge = box(w - 0.08, 0.02, d - 0.08, M.deskEdge, 0.02);
  edge.position.y = h - 0.048;
  g.add(edge);
  const legGeo = new THREE.CylinderGeometry(0.035, 0.035, h - 0.08, 8);
  [[-w / 2 + 0.12, -d / 2 + 0.12], [w / 2 - 0.12, -d / 2 + 0.12], [-w / 2 + 0.12, d / 2 - 0.12], [w / 2 - 0.12, d / 2 - 0.12]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, M.metal);
    leg.position.set(x, (h - 0.08) / 2, z);
    leg.castShadow = true;
    g.add(leg);
  });
  return g;
}

function makeChair() {
  const g = new THREE.Group();
  const seat = box(0.52, 0.08, 0.5, M.chair, 0.05);
  seat.position.y = 0.44;
  g.add(seat);
  const back = box(0.52, 0.56, 0.08, M.chair, 0.06);
  back.position.set(0, 0.76, -0.24);
  back.rotation.x = -0.08;
  g.add(back);
  const stem = cyl(0.045, 0.045, 0.4, M.metal, 10);
  stem.position.y = 0.22;
  g.add(stem);
  const base = cyl(0.28, 0.3, 0.04, M.metal, 14);
  base.position.y = 0.04;
  g.add(base);
  return g;
}

/* ---------------- character ---------------- */
function makeCharacter(p) {
  const g = new THREE.Group();
  const skin = mat(p.skin, { roughness: 0.72 });
  const shirt = mat(p.shirt, { roughness: 0.78 });
  const hair = mat(p.hair, { roughness: 0.85 });
  const pants = mat(0x39414d, { roughness: 0.85 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.3, 6, 14), shirt);
  torso.position.y = 0.86;
  torso.scale.set(1, 1, 0.86);
  torso.castShadow = true;
  g.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 14), skin);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.13;
  g.add(collar);

  const neck = cyl(0.085, 0.09, 0.1, skin, 10);
  neck.position.y = 1.16;
  g.add(neck);

  const head = new THREE.Group();
  const skull = ball(0.225, skin, 20);
  skull.scale.set(1, 1.06, 1);
  head.add(skull);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.233, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), hair);
  hairCap.position.y = 0.008;
  hairCap.castShadow = true;
  head.add(hairCap);
  const eyeGeo = new THREE.SphereGeometry(0.031, 10, 10);
  const eyeMat = mat(0x241d18, { roughness: 0.4 });
  [-0.078, 0.078].forEach((x) => {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(x, 0.005, 0.208);
    head.add(e);
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 10, Math.PI), mat(0x8d5a4a, { roughness: 0.6 }));
  mouth.position.set(0, -0.085, 0.206);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  head.position.y = 1.38;
  g.add(head);

  const armGeo = new THREE.CapsuleGeometry(0.07, 0.3, 4, 10);
  const arms = [];
  [-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(armGeo, shirt);
    arm.position.set(s * 0.28, 0.95, 0.1);
    arm.rotation.set(-0.75, 0, s * 0.16);
    arm.castShadow = true;
    g.add(arm);
    const hand = ball(0.075, skin, 12);
    hand.position.set(s * 0.22, 0.79, 0.42);
    g.add(hand);
    arms.push({ arm, hand, side: s });
  });

  const thigh = box(0.34, 0.14, 0.4, pants, 0.06);
  thigh.position.set(0, 0.48, 0.14);
  g.add(thigh);
  const shinGeo = new THREE.CapsuleGeometry(0.075, 0.3, 4, 10);
  [-1, 1].forEach((s) => {
    const shin = new THREE.Mesh(shinGeo, pants);
    shin.position.set(s * 0.12, 0.24, 0.3);
    g.add(shin);
  });

  g.userData = { head, arms, torso, phase: Math.random() * Math.PI * 2 };
  return g;
}

/* ---------------- per-role desk props ---------------- */
function makeMonitor(emissive = 0x2a4a6e) {
  const g = new THREE.Group();
  const body = box(0.86, 0.52, 0.05, M.dark, 0.03);
  body.position.y = 0.26;
  g.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.44), new THREE.MeshStandardMaterial({
    color: 0x121a24, emissive, emissiveIntensity: 0.9, roughness: 0.3
  }));
  screen.position.set(0, 0.26, 0.031);
  g.add(screen);
  const stand = cyl(0.03, 0.03, 0.16, M.metal, 8);
  stand.position.y = -0.08;
  g.add(stand);
  const foot = box(0.3, 0.025, 0.18, M.metal, 0.01);
  foot.position.y = -0.17;
  g.add(foot);
  g.userData.screen = screen;
  return g;
}

function makeMug(color = 0xe8e1d4) {
  const g = new THREE.Group();
  const cup = cyl(0.07, 0.06, 0.12, mat(color, { roughness: 0.6 }), 12);
  cup.position.y = 0.06;
  g.add(cup);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 6, 10, Math.PI * 1.3), mat(color, { roughness: 0.6 }));
  handle.position.set(0.075, 0.06, 0);
  handle.rotation.y = Math.PI / 2;
  g.add(handle);
  return g;
}

function makeKeyboard() {
  const g = new THREE.Group();
  const base = box(0.52, 0.025, 0.18, mat(0xe4dcd0, { roughness: 0.8 }), 0.012);
  g.add(base);
  const keys = box(0.46, 0.012, 0.13, mat(0xcfc6b8, { roughness: 0.8 }), 0.008);
  keys.position.y = 0.017;
  g.add(keys);
  return g;
}

function makePlantSmall() {
  const g = new THREE.Group();
  const pot = cyl(0.075, 0.06, 0.11, M.pot, 10);
  pot.position.y = 0.055;
  g.add(pot);
  for (let i = 0; i < 4; i++) {
    const l = ball(0.06, i % 2 ? M.leaf : M.leaf2, 8);
    const a = (i / 4) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.045, 0.15 + (i % 2) * 0.04, Math.sin(a) * 0.045);
    l.scale.set(0.8, 1.3, 0.8);
    g.add(l);
  }
  return g;
}

function roleProp(id) {
  const g = new THREE.Group();
  switch (id) {
    case 'manager': { // folder stack + pen cup
      const colors = [0xc2762f, 0x2f7d7b, 0x3b4a6b];
      colors.forEach((c, i) => {
        const f = box(0.34, 0.035, 0.26, mat(c, { roughness: 0.85 }), 0.01);
        f.position.set(0, 0.02 + i * 0.038, 0);
        f.rotation.y = i * 0.06;
        g.add(f);
      });
      break;
    }
    case 'pages': { // phone on a stand
      const phone = box(0.14, 0.24, 0.02, M.dark, 0.015);
      phone.position.set(0, 0.13, 0);
      phone.rotation.x = -0.18;
      g.add(phone);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.2), new THREE.MeshStandardMaterial({ color: 0x101820, emissive: 0x2f7d7b, emissiveIntensity: 0.7 }));
      scr.position.set(0, 0.13, 0.012);
      scr.rotation.x = -0.18;
      g.add(scr);
      break;
    }
    case 'images': { // small framed photo + camera
      const frame = box(0.3, 0.22, 0.02, mat(0xf7f2ea, { roughness: 0.9 }), 0.01);
      frame.position.set(-0.16, 0.12, 0);
      frame.rotation.x = -0.22;
      g.add(frame);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), new THREE.MeshStandardMaterial({ color: 0xb5654a, roughness: 0.9 }));
      pic.position.set(-0.16, 0.12, 0.013);
      pic.rotation.x = -0.22;
      g.add(pic);
      const cam = box(0.16, 0.11, 0.08, M.dark, 0.02);
      cam.position.set(0.18, 0.06, 0);
      g.add(cam);
      const lens = cyl(0.045, 0.045, 0.06, M.metal, 12);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(0.27, 0.06, 0);
      g.add(lens);
      break;
    }
    case 'video': { // camera on tripod + clapperboard
      const cam = box(0.2, 0.14, 0.1, M.dark, 0.02);
      cam.position.set(0, 0.42, 0);
      g.add(cam);
      const lens = cyl(0.05, 0.055, 0.08, M.metal, 12);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.42, 0.09);
      g.add(lens);
      const t1 = cyl(0.012, 0.012, 0.36, M.metal, 6);
      t1.position.set(0, 0.18, 0);
      g.add(t1);
      const clap = box(0.22, 0.02, 0.16, mat(0x2a2f36, { roughness: 0.8 }), 0.01);
      clap.position.set(0.24, 0.02, 0.02);
      clap.rotation.y = 0.3;
      g.add(clap);
      break;
    }
    case 'motion': { // floating rotating cube
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({
        color: 0x2e6e8e, roughness: 0.35, metalness: 0.25, emissive: 0x14384a, emissiveIntensity: 0.6
      }));
      cube.position.y = 0.55;
      cube.castShadow = true;
      g.add(cube);
      g.userData.spin = cube;
      break;
    }
    case 'memory': { // book stack
      const cols = [0x6e7f5c, 0xb5654a, 0x3b4a6b, 0xc2762f];
      cols.forEach((c, i) => {
        const b = box(0.3 - i * 0.01, 0.045, 0.22, mat(c, { roughness: 0.85 }), 0.008);
        b.position.set(0, 0.025 + i * 0.048, 0);
        b.rotation.y = (i % 2 ? 1 : -1) * 0.05;
        g.add(b);
      });
      break;
    }
    case 'hr': { // whiteboard on a stand
      const board = box(0.5, 0.36, 0.03, mat(0xf7f2ea, { roughness: 0.9 }), 0.02);
      board.position.y = 0.62;
      g.add(board);
      const l1 = box(0.3, 0.02, 0.005, mat(0xa45c6b, { roughness: 0.7 }), 0.004);
      l1.position.set(-0.02, 0.7, 0.02);
      g.add(l1);
      const l2 = box(0.22, 0.02, 0.005, mat(0x4c6b4f, { roughness: 0.7 }), 0.004);
      l2.position.set(-0.06, 0.63, 0.02);
      g.add(l2);
      [-0.2, 0.2].forEach((x) => {
        const leg = cyl(0.014, 0.014, 0.5, M.metal, 6);
        leg.position.set(x, 0.24, 0);
        g.add(leg);
      });
      break;
    }
    case 'research': { // magnifier + open book
      const handle = cyl(0.018, 0.018, 0.22, mat(0x6b5540, { roughness: 0.7 }), 8);
      handle.rotation.z = 0.5;
      handle.position.set(0.14, 0.12, 0);
      g.add(handle);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 18), M.metal);
      ring.position.set(-0.02, 0.22, 0);
      ring.rotation.x = 0.3;
      g.add(ring);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.095, 18), new THREE.MeshStandardMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.35, roughness: 0.1 }));
      glass.position.set(-0.02, 0.22, 0.001);
      glass.rotation.x = 0.3;
      g.add(glass);
      break;
    }
    case 'trends': { // rising bars + arrow
      const heights = [0.1, 0.17, 0.26];
      heights.forEach((h, i) => {
        const bar = box(0.08, h, 0.1, mat(0xc2762f, { roughness: 0.6 }), 0.015);
        bar.position.set(-0.12 + i * 0.12, h / 2, 0);
        g.add(bar);
      });
      break;
    }
    case 'seo': { // globe
      const globe = ball(0.13, mat(0x2f5f7d, { roughness: 0.5 }), 18);
      globe.position.y = 0.14;
      g.add(globe);
      const lat = new THREE.Mesh(new THREE.TorusGeometry(0.131, 0.006, 6, 20), mat(0xdfe9f0, { roughness: 0.6 }));
      lat.rotation.x = Math.PI / 2;
      lat.position.y = 0.14;
      g.add(lat);
      const lon = new THREE.Mesh(new THREE.TorusGeometry(0.131, 0.006, 6, 20), mat(0xdfe9f0, { roughness: 0.6 }));
      lon.position.y = 0.14;
      g.add(lon);
      const stand = cyl(0.03, 0.05, 0.06, M.metal, 10);
      stand.position.y = 0.03;
      g.add(stand);
      break;
    }
  }
  return g;
}

/* side furniture */
const sideboard = new THREE.Group();
{
  const body = box(2.4, 0.9, 0.62, mat(0xd9c6a8, { roughness: 0.8 }), 0.04);
  body.position.y = 0.45;
  sideboard.add(body);
  const top = box(2.5, 0.07, 0.68, M.deskEdge, 0.03);
  top.position.y = 0.93;
  sideboard.add(top);
  const kettle = cyl(0.14, 0.17, 0.26, mat(0x9aa3ad, { roughness: 0.35, metalness: 0.5 }), 14);
  kettle.position.set(-0.6, 1.1, 0);
  sideboard.add(kettle);
  const pot = cyl(0.16, 0.13, 0.3, M.pot, 12);
  pot.position.set(0.55, 1.12, 0);
  sideboard.add(pot);
  for (let i = 0; i < 5; i++) {
    const l = ball(0.11, i % 2 ? M.leaf : M.leaf2, 8);
    l.position.set(0.55 + Math.cos(i) * 0.1, 1.35 + (i % 3) * 0.08, Math.sin(i) * 0.1);
    l.scale.set(0.8, 1.4, 0.8);
    sideboard.add(l);
  }
  const mug1 = makeMug(0xe8e1d4); mug1.position.set(0.1, 0.97, 0.1); sideboard.add(mug1);
  room.add(sideboard);
}

const floorLamp = new THREE.Group();
{
  const base = cyl(0.26, 0.3, 0.05, M.metal, 16);
  floorLamp.add(base);
  const pole = cyl(0.03, 0.03, 2.2, M.metal, 8);
  pole.position.y = 1.1;
  floorLamp.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.42, 20, 1, true), new THREE.MeshStandardMaterial({
    color: 0xf0e3cc, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffcf94, emissiveIntensity: 0.5
  }));
  shade.position.y = 2.25;
  floorLamp.add(shade);
  const bulb = new THREE.PointLight(0xffc182, 7, 8, 2);
  bulb.position.y = 2.15;
  floorLamp.add(bulb);
  room.add(floorLamp);
}

/* pendant lamps */
function makePendant() {
  const g = new THREE.Group();
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6), M.metal);
  cable.position.y = 1.3;
  g.add(cable);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 20, 1, true), new THREE.MeshStandardMaterial({
    color: 0x2b333d, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide
  }));
  shade.position.y = 0.06;
  shade.rotation.x = Math.PI;
  shade.castShadow = false;
  g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshStandardMaterial({
    color: 0xffd9a0, emissive: 0xffb066, emissiveIntensity: 2.4, roughness: 0.4
  }));
  bulb.position.y = -0.08;
  g.add(bulb);
  const l = new THREE.PointLight(0xffc182, 9, 9, 2);
  l.position.y = -0.16;
  g.add(l);
  return g;
}
const pendants = [makePendant(), makePendant()];
pendants.forEach((p) => { p.position.y = 3.05; scene.add(p); });

/* ---------------- seats / layout ---------------- */
const LAYOUT = {
  wide: {
    W: 24, D: 16.5, cz: -1.0, backZ: -8.2,
    seats: [[0, -5.6], [-4.4, -5.6], [4.4, -5.6], [-8.8, -5.6], [8.8, -5.6],
            [-6.6, -0.4], [-2.2, -0.4], [2.2, -0.4], [6.6, -0.4], [0, 4.6]],
    decorX: [-6.4, 6.4, -3.4, 3.4]
  },
  tall: {
    W: 14.6, D: 25, cz: -0.2, backZ: -12.2,
    seats: [[0, -9.4], [-3.8, -10.7], [3.8, -10.7], [-3.8, -6.3], [3.8, -6.3],
            [-3.8, -2.2], [3.8, -2.2], [-3.8, 1.9], [3.8, 1.9], [0, 6.0]],
    decorX: [-4.6, 4.6, -3.2, 3.2]
  }
};

const teamGroup = new THREE.Group();
scene.add(teamGroup);
const seatObjects = [];
let mode = 'wide';

function buildSeats(team) {
  team.forEach((p, i) => {
    const g = new THREE.Group();

    if (p.id === 'manager') {
      const plat = box(2.9, 0.14, 2.5, mat(0xcbb99e, { roughness: 0.85 }), 0.04);
      plat.position.set(0, 0.07, 0.1);
      g.add(plat);
    }
    const chair = makeChair();
    chair.position.set(0, 0, -0.34);
    g.add(chair);

    const ch = makeCharacter(p);
    ch.position.set(0, 0, -0.28);
    g.add(ch);

    const desk = makeDesk(p.id === 'manager' ? 1.95 : 1.7, p.id === 'manager' ? 0.78 : 0.74, p.id === 'manager' ? 0.9 : 0.82);
    desk.position.set(0, 0, 0.46);
    g.add(desk);

    const mon = makeMonitor(new THREE.Color(p.accent).getHex());
    mon.position.set(-0.14, 0.75, 0.34);
    mon.rotation.y = Math.PI + 0.5;
    mon.scale.setScalar(0.8);
    g.add(mon);

    const kb = makeKeyboard();
    kb.position.set(-0.02, 0.755, 0.6);
    g.add(kb);

    const mug = makeMug(i % 2 ? 0xe8e1d4 : 0xd9cdb8);
    mug.position.set(0.62, 0.755, 0.55);
    g.add(mug);

    const prop = roleProp(p.id);
    prop.position.set(-0.52, 0.755, 0.42);
    g.add(prop);

    if (i % 3 === 1) {
      const pl = makePlantSmall();
      pl.position.set(0.66, 0.755, 0.24);
      g.add(pl);
    }

    // status pool on the floor
    const stColor = new THREE.Color(STATUS[p.status].color);
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 26),
      new THREE.MeshBasicMaterial({ color: stColor, transparent: true, opacity: 0.22, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.05, 0.1);
    g.add(pool);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 14, 12),
      new THREE.MeshStandardMaterial({ color: stColor, emissive: stColor, emissiveIntensity: 1.6, roughness: 0.3 })
    );
    orb.position.set(0, 1.98, -0.28);
    g.add(orb);

    // hit box for easier tapping
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.0, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.0, 0.2);
    hit.userData.id = p.id;
    g.add(hit);

    teamGroup.add(g);
    seatObjects.push({ data: p, group: g, char: ch, orb, pool, hit, x: 0, z: 0, index: i });
  });
}

function applyLayout() {
  const L = LAYOUT[mode];
  mode === 'tall';
  const W = L.W, D = L.D, cz = L.cz, bz = L.backZ;

  floor.scale.set(W, 1, D);
  floor.position.set(0, -0.2, cz);
  plinth.scale.set(W - 0.5, 1, D - 0.5);
  plinth.position.set(0, -0.6, cz);
  rug.scale.set(W * 0.68, 1, D * 0.58);
  rug.position.set(0, 0.03, cz);

  wallBack.scale.set(W, 1, 1);
  wallBack.position.set(0, 2.1, bz);
  wallL.scale.set(1, 1, D);
  wallL.position.set(-W / 2, 2.1, cz);
  wallR.scale.set(1, 1, D);
  wallR.position.set(W / 2, 2.1, cz);

  skirtBack.scale.set(W, 1, 1);
  skirtBack.position.set(0, 0.11, bz + 0.22);
  skirtL.scale.set(1, 1, D);
  skirtL.position.set(-W / 2 + 0.22, 0.11, cz);
  skirtR.scale.set(1, 1, D);
  skirtR.position.set(W / 2 - 0.22, 0.11, cz);

  sign.position.set(0, 2.45, bz + 0.2);
  sign.scale.setScalar(mode === 'tall' ? 0.78 : 1);
  const posters = decor.children.filter((o) => o.isGroup && o.children.length === 2);
  if (posters[0]) posters[0].position.set(L.decorX[0], 2.45, bz + 0.22);
  if (posters[1]) posters[1].position.set(L.decorX[1], 2.45, bz + 0.22);
  shelf.position.set(L.decorX[2], 3.12, bz + 0.3);
  shelf.scale.setScalar(mode === 'tall' ? 0.8 : 1);
  clock.position.set(L.decorX[3], 3.2, bz + 0.22);
  plantA.position.set(-W / 2 + 1.1, 0, bz + 1.0);
  plantB.position.set(W / 2 - 1.1, 0, bz + 1.1);

  sideboard.position.set(W / 2 - 1.7, 0, bz + 2.6);
  sideboard.rotation.y = -Math.PI / 2;
  sideboard.scale.setScalar(mode === 'tall' ? 0.82 : 1);
  floorLamp.position.set(-W / 2 + 1.1, 0, cz + 1.6);
  floorLamp.scale.setScalar(mode === 'tall' ? 0.85 : 1);
  if (mode === 'wide') {
    pendants[0].position.set(-5.2, 3.05, -3.2);
    pendants[1].position.set(5.2, 3.05, -3.2);
  } else {
    pendants[0].position.set(0, 3.05, -7.5);
    pendants[1].position.set(0, 3.05, 1.5);
  }
  seatObjects.forEach((s, i) => {
    const [x, z] = L.seats[i] || [0, 0];
    s.x = x; s.z = z;
    s.group.position.set(x, 0, z);
  });

  fitCamera(true);
}

/* ---------------- camera framing ---------------- */
const cam = {
  target: new THREE.Vector3(0, 1.1, 0),
  dist: 40, azim: 0, polar: 1.0,
  dTarget: new THREE.Vector3(0, 1.1, 0),
  dDist: 40, dAzim: 0, dPolar: 1.0,
  base: { target: new THREE.Vector3(), dist: 40, azim: 0, polar: 1.0 }
};

const BOUNDS = new THREE.Box3();
const CORNERS = [];

function fitCamera(instant = false) {
  const L = LAYOUT[mode];
  let minX = -8.8, maxX = 8.8, minZ = -6.2, maxZ = 5.2;
  if (seatObjects.length) {
    minX = Infinity; maxX = -Infinity; minZ = Infinity; maxZ = -Infinity;
    seatObjects.forEach((s) => {
      minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
      minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z);
    });
  }
  const padX = 1.7, padZ = 1.5;
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const hw = (maxX - minX) / 2 + padX, hd = (maxZ - minZ) / 2 + padZ;
  CORNERS.length = 0;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
    CORNERS.push(new THREE.Vector3(cx + sx * hw, 1.35 + sy * 1.45, cz + sz * hd));

  const polar = mode === 'tall' ? 0.9 : 0.98;
  const dir = new THREE.Vector3(0, Math.cos(polar), Math.sin(polar));
  const target = new THREE.Vector3(cx, 1.05, cz + 0.2);
  const v = new THREE.Vector3();
  const test = (d) => {
    const pos = target.clone().add(dir.clone().multiplyScalar(d));
    const m = new THREE.Matrix4().lookAt(pos, target, new THREE.Vector3(0, 1, 0));
    const p = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 400);
    p.position.copy(pos); p.quaternion.setFromRotationMatrix(m); p.updateMatrixWorld(); p.updateProjectionMatrix();
    let ok = true;
    for (const c of CORNERS) {
      v.copy(c).project(p);
      if (Math.abs(v.x) > 0.96 || v.y > 0.88 || v.y < -1.06) { ok = false; break; }
    }
    return ok;
  };
  let lo = 6, hi = 160;
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2;
    if (test(mid)) hi = mid; else lo = mid;
  }
  cam.base.dist = hi;
  cam.base.target.copy(target);
  cam.base.azim = 0.15;
  cam.base.polar = polar;
  if (instant) {
    cam.target.copy(target); cam.dTarget.copy(target);
    cam.dist = hi; cam.dDist = hi;
    cam.azim = 0.15; cam.dAzim = 0.15;
    cam.polar = polar; cam.dPolar = polar;
  } else if (!selectedId) {
    cam.dTarget.copy(target);
    cam.dDist = hi;
    cam.dAzim = 0.15;
    cam.dPolar = polar;
  }
}

/* ---------------- data → labels + panel ---------------- */
let DATA = null;

function stateChip(status) {
  return `<span class="dot ${status}"></span>${STATUS[status].label}`;
}

function buildLabels(team) {
  labelLayer.innerHTML = '';
  team.forEach((p) => {
    const el = document.createElement('button');
    el.className = 'label';
    el.type = 'button';
    el.dataset.id = p.id;
    el.setAttribute('aria-label', `${p.name} — ${p.role} — ${STATUS[p.status].label}`);
    el.innerHTML = `<div class="nm"><span class="dot ${p.status}"></span>${p.name}</div>
      <div class="rl">${p.role} · ${STATUS[p.status].short}</div>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); select(p.id); });
    labelLayer.appendChild(el);
    const seat = seatObjects.find((s) => s.data.id === p.id);
    if (seat) seat.label = el;
  });
}

function renderStats(team) {
  const n = (s) => team.filter((p) => p.status === s).length;
  statsEl.innerHTML = `
    <span class="chip"><span class="dot working"></span><b>${n('working')}</b> شغالين</span>
    <span class="chip"><span class="dot done"></span><b>${n('done')}</b> خلّصوا</span>
    <span class="chip"><span class="dot waiting"></span><b>${n('waiting')}</b> مستنيين منك</span>
    <span class="chip time">${DATA.updated_label}</span>`;
}

function openPanel(p) {
  panelBody.innerHTML = `
    <div class="p-head">
      <div class="p-face" style="background:${p.accent}">${p.name.trim().charAt(0)}</div>
      <div><h2>${p.name}</h2><p class="role">${p.role}</p></div>
      <button class="p-close" id="pClose" aria-label="قفل">✕</button>
    </div>
    <div class="p-state ${p.status}">${stateChip(p.status)}</div>
    <div class="p-sec" style="--accent:${p.accent}">
      <h3>مسؤول عن</h3>
      <ul>${p.duties.map((d) => `<li>${d}</li>`).join('')}</ul>
    </div>
    <div class="p-sec">
      <h3>آخر تسليم</h3>
      <div class="delivery">
        <p>${p.last.title}</p>
        <span class="when">${p.last.when}</span>
        ${p.last.url ? `<a href="${p.last.url}" target="_blank" rel="noopener">افتح المخرج ↗</a>` : `<span class="when" style="margin:0">لسه مفيش لينك</span>`}
      </div>
    </div>
    <div class="p-sec">
      <h3>المدير بيتحقق إزاي</h3>
      <p class="check">${p.check}</p>
    </div>
    <div class="p-foot">الحالة محدّثة ${DATA.updated_label} — المصدر: ${DATA.source}</div>`;
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  const close = document.getElementById('pClose');
  if (close) close.addEventListener('click', closePanel);
}

function closePanel() {
  document.body.classList.remove('focused');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  selectedId = null;
  seatObjects.forEach((s) => {
    s.label && s.label.classList.remove('is-active');
    s.orb.scale.setScalar(1);
  });
  cam.dTarget.copy(cam.base.target);
  cam.dDist = cam.base.dist;
  cam.dAzim = cam.base.azim;
  cam.dPolar = cam.base.polar;
}

let selectedId = null;

function select(id) {
  const seat = seatObjects.find((s) => s.data.id === id);
  if (!seat) return;
  selectedId = id;
  document.body.classList.add('focused');
  seatObjects.forEach((s) => {
    s.label && s.label.classList.toggle('is-active', s.data.id === id);
    s.orb.scale.setScalar(s.data.id === id ? 1.5 : 1);
  });
  openPanel(seat.data);
  hintEl.classList.add('gone');

  cam.dTarget.set(seat.x, 1.15, seat.z + 0.1);
  cam.dDist = Math.max(4.6, cam.base.dist * (isMobile() ? 0.45 : 0.34));
  cam.dAzim = 0.15;
  cam.dPolar = 1.14;
}

/* ---------------- interaction ---------------- */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let dragging = false, moved = 0, lastX = 0, lastY = 0, downX = 0, downY = 0;

canvas.addEventListener('pointerdown', (e) => {
  dragging = true; moved = 0;
  lastX = downX = e.clientX; lastY = downY = e.clientY;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  cam.dAzim = Math.max(-0.42, Math.min(0.42, cam.dAzim + dx * 0.0035));
  cam.dPolar = Math.max(0.78, Math.min(1.22, cam.dPolar - dy * 0.0028));
});
canvas.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false;
  if (moved > 9) return;
  const r = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(seatObjects.map((s) => s.hit), false);
  if (hits.length) {
    const id = hits[0].object.userData.id;
    select(id);
  }
});
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const f = 1 + Math.sign(e.deltaY) * 0.08;
  cam.dDist = Math.max(cam.base.dist * 0.5, Math.min(cam.base.dist * 1.6, cam.dDist * f));
}, { passive: false });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

/* ---------------- loop ---------------- */
const clockT = new THREE.Clock();
const tmp = new THREE.Vector3();
let firstFrame = true;
const smooth = (a, b, dt, speed = 7) => a + (b - a) * (1 - Math.exp(-speed * dt));

function updateCamera(dt) {
  cam.target.lerp(cam.dTarget, 1 - Math.exp(-7 * dt));
  cam.dist = smooth(cam.dist, cam.dDist, dt, 6);
  cam.azim = smooth(cam.azim, cam.dAzim, dt, 8);
  cam.polar = smooth(cam.polar, cam.dPolar, dt, 8);

  const dir = new THREE.Vector3(
    Math.sin(cam.polar) * Math.sin(cam.azim),
    Math.cos(cam.polar),
    Math.sin(cam.polar) * Math.cos(cam.azim)
  );
  camera.position.copy(cam.target).addScaledVector(dir, cam.dist);
  camera.lookAt(cam.target);
  camera.updateMatrixWorld();

  if (selectedId) {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const look = cam.target.clone();
    if (isMobile()) look.addScaledVector(up, -cam.dist * 0.145);
    else look.addScaledVector(right, cam.dist * 0.14);
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }
}

function updateLabels() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  seatObjects.forEach((s) => {
    if (!s.label) return;
    tmp.set(s.x, 1.74, s.z - 0.28).project(camera);
    if (tmp.z > 1) { s.label.style.opacity = '0'; s.label.style.pointerEvents = 'none'; return; }
    const x = (tmp.x * 0.5 + 0.5) * w;
    const y = (-tmp.y * 0.5 + 0.5) * h;
    const off = x < -80 || x > w + 80 || y < -40 || y > h + 120;
    s.label.style.opacity = off ? '0' : '1';
    s.label.style.pointerEvents = off ? 'none' : 'auto';
    s.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
  });
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clockT.getDelta(), 0.05);
  const t = clockT.elapsedTime;

  updateCamera(dt);

  if (!reduceMotion) {
    seatObjects.forEach((s) => {
      const ph = s.char.userData.phase;
      s.char.position.y = Math.sin(t * 1.25 + ph) * 0.012;
      s.char.userData.head.rotation.y = Math.sin(t * 0.5 + ph) * 0.16;
      s.char.userData.head.rotation.x = Math.sin(t * 0.35 + ph) * 0.03;
      s.char.userData.arms.forEach((a, i) => {
        const k = Math.sin(t * 5.5 + ph + i * 1.7);
        a.hand.position.y = 0.79 + k * 0.012;
        a.hand.position.z = 0.42 + k * 0.008;
      });
      s.orb.position.y = 1.98 + Math.sin(t * 1.8 + ph) * 0.045;
      const spin = s.group.children.find((c) => c.userData && c.userData.spin);
      if (spin) { spin.userData.spin.rotation.y += dt * 0.9; spin.userData.spin.rotation.x += dt * 0.35; }
    });
  }

  renderer.render(scene, camera);
  updateLabels();

  if (firstFrame) {
    firstFrame = false;
    renderer.shadowMap.autoUpdate = false;
    loaderEl.classList.add('gone');
  }
}

/* ---------------- resize ---------------- */
let resizeTimer = null;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const want = (w / h < 0.92) ? 'tall' : 'wide';
  if (want !== mode) { mode = want; applyLayout(); }
  else fitCamera(false);
}
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resize, 120);
});

/* ---------------- boot ---------------- */
async function boot() {
  try {
    const res = await fetch('./data.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('http ' + res.status);
    DATA = await res.json();
  } catch (e) {
    loaderEl.classList.add('gone');
    errEl.style.display = 'block';
    return;
  }
  buildSeats(DATA.team);
  buildLabels(DATA.team);
  renderStats(DATA.team);
  resize();
  applyLayout();
  cam.dist = cam.base.dist;
  cam.target.copy(cam.base.target);

  try {
    await document.fonts.load('700 92px "IBM Plex Sans Arabic"');
    await document.fonts.load('600 38px "IBM Plex Sans Arabic"');
    drawSignTexture();
  } catch (e) { /* font fallback is fine */ }

  animate();
  const hash = decodeURIComponent(location.hash.replace('#', ''));
  if (hash && DATA.team.some((p) => p.id === hash)) setTimeout(() => {
    select(hash);
    cam.target.copy(cam.dTarget); cam.dist = cam.dDist;
    cam.azim = cam.dAzim; cam.polar = cam.dPolar;
  }, 300);
  setTimeout(() => hintEl.classList.add('gone'), 14000);
}

boot();
