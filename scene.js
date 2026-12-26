// The shop that gets built as you scroll. Everything here is made in code: no model files.
import * as T from './three.js?2';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const part = (t, from, to) => clamp((t - from) / (to - from));
const pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // slight overshoot
const SLOW = 24; // ms per frame before resolution drops

export async function start() {
  const canvas = document.getElementById('gl');
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  await document.fonts.load('800 64px Archivo').catch(() => {});
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;

  const world = new T.Scene();
  const cam = new T.PerspectiveCamera(26, 1, 1, 200);
  const hemi = new T.HemisphereLight(0xffffff, 0x9fb4cc, 1.9);
  const sun = new T.DirectionalLight(0xffffff, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  const glow = new T.PointLight(0xffb45e, 0, 14, 1.6);
  glow.position.set(0.5, 1.7, 4);
  world.add(hemi, sun, sun.target, glow);

  // ---------- materials ----------
  const mat = (color, o) => new T.MeshLambertMaterial({ color, ...o });
  const M = {
    wall: mat(0xfdf6ea), wall2: mat(0xf6d9c4), roof: mat(0x27539f), trim: mat(0xffffff), door: mat(0xc2185f),
    pink: mat(0xe0347f), white: mat(0xffffff), pave: mat(0xdde4ea), slab: mat(0xc3cfd9), grass: mat(0x9ccb86),
    road: mat(0x8493a8), leaf: mat(0x5da562), bark: mat(0x8c6a52), dark: mat(0x1a2b4f), steel: mat(0xaab8c8),
    glass: mat(0x9fd0ee, { emissive: 0xffb04a, emissiveIntensity: 0 }),
    bulb: mat(0xfff3d6, { emissive: 0xffc46b, emissiveIntensity: 0 }),
    sign: mat(0xd42674, { emissive: 0xed3a90, emissiveIntensity: 0 }),
    house: mat(0xf3f6fa), houseRoof: mat(0xa9bfdc),
  };

  // ---------- the shop ----------
  const shop = new T.Group(); world.add(shop);
  const pieces = [], segs = [];
  // y is the bottom of the piece; `at` is when it pops up during the build (0..1)
  function add(geo, m, x, y, z, at, { line = true, ry = 0, rx = 0, axis = 'y' } = {}) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z); o.rotation.set(rx, ry, 0);
    o.castShadow = o.receiveShadow = true;
    shop.add(o); pieces.push({ o, at, axis });
    if (line) {
      o.updateMatrix();
      const e = new T.EdgesGeometry(geo, 25).applyMatrix4(o.matrix).attributes.position.array;
      for (let i = 0; i < e.length; i += 6) segs.push(e.slice(i, i + 6));
    }
    return o;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const prism = (w, h, d) => {
    const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]);
    return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  };
  const win = (w, h, x, y, z, at, ry = 0) => {
    const nx = Math.sin(ry), nz = Math.cos(ry);
    add(box(w + .24, h + .24, .14), M.trim, x, y - .12, z, at, { ry });
    add(box(w, h, .14), M.glass, x + nx * .05, y, z + nz * .05, at + .04, { ry, line: false });
    add(box(.07, h, .14), M.trim, x + nx * .08, y, z + nz * .08, at + .05, { ry });
  };

  add(box(10, .25, 10), M.pave, 0, -.25, 0, 0);
  add(box(3.4, .06, 4), M.grass, -3.1, 0, 2.8, .1, { line: false });
  add(box(2.4, .06, 4), M.grass, 3.6, 0, 2.8, .1, { line: false });
  add(box(6.5, .2, 4.9), M.slab, 0, 0, 0, .06);
  add(box(6, 3.1, 4.4), M.wall, 0, .2, 0, .16);
  add(box(3.7, 2.2, 4.4), M.wall2, -1.15, 3.3, 0, .36);
  add(prism(4.5, 1.6, 5), M.roof, -1.15, 5.5, 0, .5);
  add(box(.6, 1.5, .6), M.wall, -2.1, 5.9, -1, .56);
  add(box(2.3, .4, .16), M.trim, 1.87, 3.3, 2.12, .42);
  add(box(.16, .4, 4.4), M.trim, 2.92, 3.3, 0, .42);
  add(box(1.1, .7, 1), M.steel, 1.9, 3.3, -.8, .5);
  win(2.1, 1.35, -1.75, .75, 2.2, .52);
  win(1.15, 1.35, 2.15, .75, 2.2, .54);
  win(.85, 1.15, -2.05, 3.95, 2.2, .56);
  win(.85, 1.15, -.3, 3.95, 2.2, .58);
  win(1.4, 1.3, 3, 1, .3, .56, Math.PI / 2);
  win(1.4, 1.3, -3, 1, .3, .56, -Math.PI / 2);
  add(box(1.12, 2.16, .14), M.trim, .55, .2, 2.2, .54);
  add(box(.92, 2.04, .16), M.door, .55, .2, 2.24, .58);
  add(box(.6, .8, .16), M.glass, .55, 1.2, 2.27, .6, { line: false });
  add(box(5.5, 1.02, .22), M.sign, 0, 2.86, 2.28, .7);

  // awning: rolls out from the wall
  const awn = new T.Group(); awn.position.set(0, 2.72, 2.3); shop.add(awn);
  const N = 10, sw = 5.6 / N, awnParts = [];
  for (let i = 0; i < N; i++) {
    const m = i % 2 ? M.white : M.pink, x = -2.8 + sw * (i + .5);
    const s = new T.Mesh(new T.BoxGeometry(sw, .05, 1.25).translate(0, 0, .625), m);
    s.position.x = x; s.rotation.x = .42;
    const c = new T.Mesh(new T.CylinderGeometry(sw / 2, sw / 2, .05, 14, 1, false, 0, Math.PI), m);
    c.rotation.set(Math.PI / 2, -Math.PI / 2, 0); c.position.set(x, -.52, 1.15);
    s.castShadow = c.castShadow = true; s.receiveShadow = true;
    awn.add(s, c); awnParts.push(s, c);
  }
  const awnEdge = [-2.8, 2.8].flatMap(x => [[x, 2.72, 2.3, x, 2.2, 3.45]]);
  segs.push(...awnEdge, [-2.8, 2.72, 2.3, 2.8, 2.72, 2.3], [-2.8, 2.2, 3.45, 2.8, 2.2, 3.45]);

  // planters, trees, lamp
  const ico = (r, m, x, y, z, at) => add(new T.IcosahedronGeometry(r, 1).translate(0, r, 0), m, x, y, z, at, { line: false });
  for (const x of [-2.9, 2.95]) { add(box(.7, .5, .6), M.roof, x, 0, 3.3, .72); ico(.42, M.leaf, x, .4, 3.3, .78); }
  for (const [x, z, s] of [[-4.2, 1.4, 1], [4.2, 1.2, .85], [-4.1, -3.4, 1.1]]) {
    add(new T.CylinderGeometry(.12, .16, 1.3 * s, 7).translate(0, .65 * s, 0), M.bark, x, 0, z, .7, { line: false });
    ico(.95 * s, M.leaf, x, 1 * s, z, .76);
  }
  add(new T.CylinderGeometry(.06, .08, 3, 8).translate(0, 1.5, 0), M.dark, 3.6, 0, 4.4, .74, { line: false });
  add(new T.SphereGeometry(.26, 16, 12).translate(0, .2, 0), M.bulb, 3.6, 2.95, 4.4, .8, { line: false });

  // Once built, the shop is drawn as 4 merged meshes instead of 80 separate ones.
  const paintAll = new T.MeshLambertMaterial({ vertexColors: true });
  function merge(list, m) { // m: a material, or paintAll to bake each piece's colour into the mesh
    const geos = list.map(o => {
      o.updateWorldMatrix(true, false);
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), n = g.attributes.position.count;
      if (m === paintAll) { const c = o.material.color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); }
      return g;
    });
    const o = new T.Mesh(T.mergeGeometries(geos), m); o.castShadow = o.receiveShadow = true; return o;
  }
  const lights = [M.glass, M.bulb, M.sign], solids = pieces.map(p => p.o);
  const built = new T.Group(); world.add(built);
  built.add(merge([...solids.filter(o => !lights.includes(o.material)), ...awnParts], paintAll), ...lights.map(m => merge(solids.filter(o => o.material === m), m)));

  // blueprint dimension lines
  const dim = (a, b, n) => {
    segs.push([...a, ...b]);
    for (const p of [a, b]) segs.push([p[0] - n[0], p[1] - n[1], p[2] - n[2], p[0] + n[0], p[1] + n[1], p[2] + n[2]]);
  };
  dim([-3, 0, 6], [3, 0, 6], [.18, 0, .18]);
  dim([4.4, 0, 2.2], [4.4, 3.3, 2.2], [.18, .18, 0]);
  dim([-4.2, 3.3, 2.2], [-4.2, 7.1, 2.2], [.18, .18, 0]);

  // one set of lines, drawn from the ground up
  segs.sort((a, b) => (a[1] + a[4]) - (b[1] + b[4]));
  const lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute('position', new T.Float32BufferAttribute(segs.flatMap(s => [...s]), 3));
  const ink = new T.LineBasicMaterial({ color: 0xffffff, transparent: true });
  const lines = new T.LineSegments(lineGeo, ink); world.add(lines);

  // ---------- pictures with words on them ----------
  function board(w, h, draw, geoW, geoH, opts = {}) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const x = c.getContext('2d'), tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const o = new T.Mesh(new T.PlaneGeometry(geoW, geoH), new T.MeshBasicMaterial({ map: tex, transparent: true, ...opts }));
    o.redraw = (...a) => { x.clearRect(0, 0, w, h); draw(x, w, h, ...a); tex.needsUpdate = true; };
    return o;
  }
  const say = (x, s, px, X, Y, { max = 1e4, color = '#0c2350', align = 'left', weight = 800 } = {}) => {
    x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle';
    do x.font = `${weight} ${px}px Archivo, Arial, sans-serif`; while (x.measureText(s).width > max && (px -= 2) > 12);
    x.fillText(s, X, Y);
  };
  const tile = (x, X, Y, W, H, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, W, H, r); x.fill(); };

  const signText = board(1400, 250, (x, w, h, n) => say(x, n, 170, w / 2, h / 2 + 8, { max: w - 90, color: '#fff', align: 'center' }), 5.5, .98);
  signText.position.set(0, 3.37, 2.41); shop.add(signText);
  const openSign = board(256, 128, (x, w, h) => { tile(x, 4, 4, w - 8, h - 8, 16, '#fff'); say(x, 'Open', 84, w / 2, h / 2 + 4, { color: '#c2185f', align: 'center' }); }, .72, .36);
  openSign.position.set(.55, 1.62, 2.47); openSign.redraw(); shop.add(openSign);

  // ---------- the neighbourhood ----------
  const town = new T.Group(); world.add(town);
  const base = new T.Mesh(box(37, .4, 37), M.road); base.position.y = -.68; base.receiveShadow = true; town.add(base);
  const cells = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) cells.push([i * 12.3, j * 12.3]);
  const inst = (geo, m, list, cast = true) => {
    const o = new T.InstancedMesh(geo, m, list.length), d = new T.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => { d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.y = ry; d.updateMatrix(); o.setMatrixAt(i, d.matrix); });
    o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; return o;
  };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const bodies = [], roofs = [], trees = [];
  for (const [cx, cz] of cells) for (const [qx, qz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) {
    const w = 2.4 + rnd() * 1.2, d = 2.2 + rnd() * 1.2, h = 1.4 + rnd() * 1.8, x = cx + qx, z = cz + qz;
    bodies.push([x, 0, z, w, h, d]); roofs.push([x, h, z, w * 1.1, .9 + rnd() * .5, d * 1.1]);
    trees.push([x + 2.2, 0, z + 1.6 * (rnd() - .5), .55 + rnd() * .4, .8 + rnd() * .5, .55 + rnd() * .4]);
  }
  const pads = inst(box(1, 1, 1), M.grass, cells.map(([x, z]) => [x, -.28, z, 10.3, .28, 10.3]), false);
  // the row in front folds away after the map step, so it never blocks the shop
  const block = keep => {
    const g = new T.Group();
    g.add(inst(box(1, 1, 1), M.house, bodies.filter(keep)), inst(prism(1, 1, 1), M.houseRoof, roofs.filter(keep)),
      inst(new T.IcosahedronGeometry(1, 1).translate(0, 1, 0), M.leaf, trees.filter(keep)));
    return g;
  };
  const homes = block(p => p[2] < 6), front = block(p => p[2] >= 6);
  const dashes = []; for (let k = -17; k <= 17; k += 2) for (const s of [-6.15, 6.15]) dashes.push([k, -.27, s, .9, .02, .12], [s, -.27, k, .12, .02, .9]);
  const paint = inst(box(1, 1, 1), M.white, dashes, false);
  town.add(pads, homes, front, paint);

  // map pin
  const pin = new T.Group();
  const pinMat = mat(0xe0347f, { emissive: 0xe0347f, emissiveIntensity: .25 });
  const pinTop = new T.Mesh(new T.SphereGeometry(1.5, 28, 20), pinMat); pinTop.position.y = 3.6;
  const pinTip = new T.Mesh(new T.ConeGeometry(1.36, 3, 28).rotateX(Math.PI).translate(0, 1.5, 0), pinMat);
  const pinEye = new T.Mesh(new T.SphereGeometry(.72, 20, 14), M.white);
  pinEye.position.set(.46, 4.3, .55); // on the side that faces the map camera
  pin.add(pinTop, pinTip, pinEye); pinTop.castShadow = pinTip.castShadow = true; world.add(pin);

  // ---------- phone ----------
  const slab = (w, h, d, r) => {
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
    return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }).translate(0, h / 2, -d / 2);
  };
  const phone = new T.Group(); phone.position.set(-3.1, 0, 4.1); world.add(phone);
  const phoneBody = new T.Mesh(slab(2.6, 5.2, .28, .34), M.dark); phoneBody.castShadow = true; phone.add(phoneBody);
  const phoneScreen = board(520, 1040, (x, w, h, n, booked) => {
    tile(x, 0, 0, w, h, 52, '#fff'); tile(x, 0, 0, w, 210, 52, '#1b4b9b'); x.fillRect(0, 100, w, 110);
    say(x, n, 58, 40, 120, { max: w - 80, color: '#fff' });
    say(x, 'Pick a time', 58, 40, 282);
    ['Mon', 'Tue', 'Wed'].forEach((d, i) => say(x, d, 44, 112 + i * 148, 363, { align: 'center', weight: 700 }));
    ['10:00', '1:00', '2:00', '3:30'].forEach((t, r) => [0, 1, 2].forEach(c => {
      const on = booked && r === 2 && c === 1;
      tile(x, 46 + c * 148, 405 + r * 98, 132, 80, 10, on ? '#c2185f' : '#e8f1fb');
      say(x, t, 44, 112 + c * 148, 447 + r * 98, { align: 'center', weight: 700, color: on ? '#fff' : '#0c2350' });
    }));
    tile(x, 40, 850, w - 80, 120, 14, booked ? '#c2185f' : '#b9cdea');
    say(x, booked ? 'Booked, Tue 2:00' : 'Book', 52, w / 2, 912, { align: 'center', color: '#fff', max: w - 110 });
  }, 2.36, 4.94);
  phoneScreen.position.set(0, 2.6, .15); phone.add(phoneScreen);
  const bubble = board(640, 260, (x, w, h) => {
    tile(x, 6, 6, w - 12, 196, 46, '#ffffff'); x.beginPath(); x.moveTo(90, 190); x.lineTo(80, 254); x.lineTo(170, 190); x.fill();
    say(x, 'Got room Tuesday?', 72, w / 2, 108, { align: 'center', max: w - 50 });
  }, 2.9, 1.18);
  bubble.redraw(); bubble.position.set(1.7, 5.5, .5); phone.add(bubble);

  // ---------- card reader and receipt ----------
  const reader = new T.Group(); reader.position.set(3, 0, 5.5); world.add(reader);
  const rBody = new T.Mesh(slab(2.3, 3.7, .6, .28), M.roof); rBody.castShadow = true; reader.add(rBody);
  const rScreen = board(400, 240, (x, w, h, paid) => { tile(x, 0, 0, w, h, 18, '#e8f1fb'); say(x, paid ? 'Paid' : 'Tap card', paid ? 110 : 78, w / 2, h / 2 + 4, { align: 'center', color: paid ? '#c2185f' : '#0c2350' }); }, 1.85, 1.1);
  rScreen.position.set(0, 2.85, .31); reader.add(rScreen);
  const keys = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) keys.push([-.6 + c * .6, .3 + r * .45, .33, .42, .28, .1]);
  reader.add(inst(box(1, 1, 1), M.white, keys));
  const receipt = board(420, 640, (x, w, h, n) => {
    tile(x, 0, 0, w, h, 0, '#fff');
    say(x, n, 46, 34, 70, { max: w - 68 });
    [['Haircut', '45.00'], ['Invoice', '1,850.00'], ['Monthly gift', '50.00']].forEach(([a, b], i) => {
      say(x, a, 36, 34, 180 + i * 86, { weight: 500 }); say(x, b, 36, w - 34, 180 + i * 86, { align: 'right', weight: 700 });
    });
    x.fillStyle = '#b9cdea'; x.fillRect(34, 430, w - 68, 4);
    say(x, 'Thank you', 50, 34, 500, { color: '#c2185f' });
  }, 1.7, 2.6, { side: T.DoubleSide });
  receipt.geometry.translate(0, 1.3, 0); receipt.position.set(0, 3.6, 0); reader.add(receipt);
  const card = new T.Group(), cardBody = new T.Mesh(slab(2, 1.25, .07, .12), M.pink), chip = new T.Mesh(box(.32, .26, .03), mat(0xffd9a0));
  chip.position.set(-.6, .55, .05); card.add(cardBody, chip); cardBody.castShadow = true; reader.add(card);

  // ---------- customers ----------
  const people = [0xf37a22, 0x1b4b9b, 0xc2185f, 0xffc46b, 0x3f8f7a, 0x7a4fa3].map((c, i) => {
    const g = new T.Group(), b = new T.Mesh(new T.CapsuleGeometry(.24, .55, 4, 12).translate(0, .52, 0), mat(c));
    const h = new T.Mesh(new T.SphereGeometry(.23, 16, 12).translate(0, 1.28, 0), mat([0xf2c7a5, 0x9a6544, 0xd9a07a][i % 3]));
    g.add(merge([b, h], paintAll)); world.add(g); return g;
  });
  const spots = [[.55, 3.4], [.2, 4.25], [.9, 5], [2.2, 4.2], [-1.6, 4.1], [-2.3, 4.9]];

  // ---------- security check ----------
  const scan = new T.Group(); world.add(scan);
  const pane = new T.Mesh(new T.PlaneGeometry(8.4, 7).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }));
  scan.add(pane, new T.LineSegments(new T.EdgesGeometry(pane.geometry), new T.LineBasicMaterial({ color: 0xffffff })));
  const dot = draw => { const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map: t, depthTest: false }); };
  const warn = dot(x => { tile(x, 6, 6, 116, 116, 58, '#fff'); tile(x, 14, 14, 100, 100, 50, '#e8590c'); say(x, '!', 84, 64, 68, { color: '#fff', align: 'center' }); });
  const okay = dot(x => { tile(x, 6, 6, 116, 116, 58, '#1b4b9b'); tile(x, 14, 14, 100, 100, 50, '#fff'); x.strokeStyle = '#1b4b9b'; x.lineWidth = 14; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(40, 66); x.lineTo(57, 84); x.lineTo(90, 46); x.stroke(); });
  const marks = [[-.3, 4.6, 2.5], [2, 4.2, -.6], [-2.6, 1.5, 2.6], [.55, 1.1, 2.6], [3.1, 1.6, .4]].map(p => { const s = new T.Sprite(warn); s.position.set(...p); world.add(s); return s; });

  // ---------- camera and light for each step ----------
  // az/el: angle, r: how much must fit, t: what to look at
  const VIEW = [
    { az: 32, el: 24, r: 5.3, t: [0, 2.9, 1] }, { az: 24, el: 17, r: 5.2, t: [0, 2.9, 1] },
    { az: 40, el: 44, r: 12.5, t: [0, 2.5, 0] }, { az: -13, el: 13, r: 4.7, t: [-1.5, 3, 2.5] },
    { az: 21, el: 14, r: 4.8, t: [1.5, 3.1, 2.5] }, { az: 33, el: 22, r: 5.3, t: [0, 3, 0] },
    { az: 14, el: 9, r: 4.3, t: [0, 2.9, 1.5] },
  ];
  const C = h => new T.Color(h);
  const DAY = { sky: C(0xffffff), low: C(0xa9bed6), hi: 1.9, sun: C(0xfff4e0), si: 2.6, at: [7, 13, 9] };
  const SCAN = { sky: C(0x8fb4ff), low: C(0x2a4f98), hi: 1.7, sun: C(0xcfe0ff), si: 1, at: [5, 14, 6] };
  const DUSK = { sky: C(0xff9fc0), low: C(0x5a2a6b), hi: 1.25, sun: C(0xff9a4d), si: 2.1, at: [-9, 5, 8] };
  const mix = (a, b, t) => ({ sky: a.sky.clone().lerp(b.sky, t), low: a.low.clone().lerp(b.low, t), hi: lerp(a.hi, b.hi, t), sun: a.sun.clone().lerp(b.sun, t), si: lerp(a.si, b.si, t), at: a.at.map((v, i) => lerp(v, b.at[i], t)) });

  // ---------- layout ----------
  const steps = [1, 2, 3, 4, 5, 6].map(i => document.getElementById('s' + i));
  const sheets = steps.map(s => s.firstElementChild);
  const story = document.getElementById('story'), heroBox = document.querySelector('.hero>div');
  const [, day, scanSky, dusk] = document.querySelectorAll('.sky');
  const wide = matchMedia('(min-width:900px),(orientation:landscape) and (min-width:640px)'); // same rule as style.css
  let W, H, box0, tops, dpr = Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 2);
  // Moving frames stay light. Once things settle, one frame is drawn at up to twice that, so words are crisp.
  let drawn, stale = true, rest;
  const draws = ratio => { drawn = ratio; gl.setPixelRatio(ratio); gl.setSize(W, H, false); };
  function sharpen() { const full = Math.min(devicePixelRatio, dpr * 2); if (full > drawn) { draws(full); pose(); } }
  function measure() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    const phoneLayout = !wide.matches, storyTop = story.offsetTop, vh = innerHeight - storyTop; // the header covers the top strip
    draws(dpr); cam.aspect = W / H; stale = true;
    tops = steps.map(s => [storyTop + s.offsetTop, s.offsetHeight]);
    const heroEnd = (heroBox.offsetTop + heroBox.offsetHeight + 14) / H, foot = vh / H;
    const sheetTop = (vh - Math.max(...sheets.map(s => s.offsetHeight)) - 14) / H, head = 6 / H;
    // where on screen the model goes: centre x, centre y, width, height (0..1)
    box0 = phoneLayout
      ? [[.5, (heroEnd + foot) / 2, .94, Math.max(.2, foot - heroEnd)], [.5, (head + sheetTop) / 2, .94, Math.max(.25, sheetTop - head)]]
      : [[.71, .54, .52, .78], [.7, .54, .54, .8]];
  }

  // ---------- one frame ----------
  let label = 'Your business', booked, paid, intro = 0, running = false, frame = 0;
  const goal = Array(7).fill(0), now = Array(7).fill(0);
  function readScroll() {
    const y = scrollY, vh = innerHeight;
    tops.forEach(([top, h], i) => { goal[i + 1] = clamp((y + .65 * vh - top) / (h * .6)); });
    if (calm.matches) for (let i = 1; i < 7; i++) goal[i] = goal[i] > .12 ? 1 : 0; // finished pictures, no movement
    const low = sheets.map(s => s.getBoundingClientRect().bottom); // read all first, then write
    sheets.forEach((s, i) => { const v = wide.matches ? 1 : Math.round(clamp((low[i] - .3 * vh) / (.3 * vh)) * 50) / 50; if (s._v !== v) s.style.opacity = s._v = v; });
  }
  const fade = (el, v) => { v = Math.round(v * 100) / 100; if (el._v !== v) { el.style.opacity = el._v = v; el.style.visibility = v ? 'visible' : 'hidden'; } };
  function pose() {
    const [, t1, t2, t3, t4, t5, t6] = now;
    fade(day, smooth(part(t1, 0, .5))); fade(scanSky, smooth(part(t5, 0, .3))); fade(dusk, smooth(part(t6, 0, .5)));

    lineGeo.setDrawRange(0, Math.floor(segs.length * intro) * 2);
    ink.opacity = Math.max(1 - part(t1, .35, .9), part(t5, .05, .3) * (1 - part(t6, 0, .25)) * .85);
    lines.visible = ink.opacity > .01;

    const done = t1 > .999; built.visible = done;
    for (const { o, at } of pieces) { if (done) { o.visible = false; continue; } const k = pop(part(t1, at * .85, at * .85 + .22)); o.visible = k > .002; o.scale.y = Math.max(k, .002); }
    const roll = smooth(part(t1, .74, 1)); awn.visible = roll > 0 && !done; awn.scale.set(1, 1, Math.max(roll, .01));
    signText.visible = intro > .75;

    const spread = smooth(part(t2, 0, .45)); town.visible = spread > 0;
    base.scale.set(lerp(.28, 1, spread), 1, lerp(.28, 1, spread)); pads.visible = spread > .97;
    paint.visible = homes.visible = pads.visible; homes.scale.y = Math.max(.01, pop(part(t2, .35, .75)));
    front.scale.y = Math.max(.01, homes.scale.y * (1 - smooth(part(t3, 0, .22)))); front.visible = pads.visible && front.scale.y > .02;
    const fall = part(t2, .55, .95), out = 1 - smooth(part(t3, 0, .3));
    pin.visible = fall > 0 && out > .01; pin.scale.setScalar(Math.max(.01, out * 1.35));
    pin.position.set(-.4, 7 + (1 - pop(fall)) * 16, 0);

    const up = pop(part(t3, .12, .45)) * (1 - smooth(part(t4, 0, .3)));
    phone.visible = up > .01; phone.scale.setScalar(Math.max(.01, up)); phone.rotation.y = lerp(-1.2, -.2, up);
    bubble.scale.setScalar(Math.max(.001, pop(part(t3, .5, .68))));
    const b = t3 > .74; if (b !== booked) phoneScreen.redraw(label, booked = b);

    const rUp = pop(part(t4, .15, .42)) * (1 - smooth(part(t5, 0, .25)));
    reader.visible = rUp > .01; reader.scale.setScalar(Math.max(.01, rUp)); reader.rotation.set(-.12, .32, 0);
    const tap = smooth(part(t4, .42, .6)), leave = smooth(part(t4, .66, .8));
    card.position.set(lerp(3.4, .1, tap) + leave * .5, lerp(3, 1.7, tap) - leave * 1.2, .75 + leave * .5); card.rotation.z = lerp(-.5, .12, tap);
    const p = t4 > .6; if (p !== paid) rScreen.redraw(paid = p);
    const roll2 = smooth(part(t4, .62, .92)); receipt.visible = roll2 > 0; receipt.scale.y = Math.max(.01, roll2);

    people.forEach((g, i) => {
      const k = i < 3 ? part(t3, .45 + i * .08, .85 + i * .05) : part(t6, .15 + i * .06, .55 + i * .06);
      const [x, z] = spots[i], away = 1 - smooth(k), side = i % 2 ? 1 : -1;
      g.visible = k > 0; g.position.set(x + side * away * 4.6, Math.abs(Math.sin(away * 14)) * .14, z + away * 1.4);
      g.scale.setScalar(Math.min(1, k * 6));
    });

    const sy = lerp(7.8, 0, part(t5, .35, .9)); scan.visible = t5 > .3 && t5 < .93; scan.position.y = sy;
    marks.forEach((s, i) => {
      const k = pop(part(t5, .16 + i * .03, .3 + i * .03)) * (1 - part(t6, 0, .2)); s.visible = k > .01;
      s.material = t5 > .3 && sy < s.position.y ? okay : warn; s.scale.setScalar(Math.max(.01, k * .95));
    });

    const lit = smooth(part(t6, .3, .7));
    M.glass.emissiveIntensity = lit * 1.1; M.bulb.emissiveIntensity = lit * 1.6; M.sign.emissiveIntensity = lit * .45; glow.intensity = lit * 26;
    openSign.visible = t6 > .4;
    const L = mix(mix(DAY, SCAN, smooth(part(t5, 0, .35))), DUSK, smooth(part(t6, 0, .5)));
    hemi.color.copy(L.sky); hemi.groundColor.copy(L.low); hemi.intensity = L.hi; sun.color.copy(L.sun); sun.intensity = L.si; sun.position.set(...L.at);

    // camera moves early in each step so the action happens in a settled frame
    let v = VIEW[0]; const spin = intro < 1 ? (1 - smooth(intro)) * 26 : 0;
    for (let i = 1; i < 7; i++) { const k = smooth(part(now[i], 0, i === 1 ? .7 : .45)), n = VIEW[i]; v = { az: lerp(v.az, n.az, k), el: lerp(v.el, n.el, k), r: lerp(v.r, n.r, k), t: v.t.map((q, j) => lerp(q, n.t[j], k)) }; }
    const shift = smooth(part(t1, 0, .5)), [cx, cy, bw, bh] = box0[0].map((q, i) => lerp(q, box0[1][i], shift));
    const tan = Math.tan(cam.fov * Math.PI / 360), dist = v.r * .93 / Math.min(tan * bh, tan * cam.aspect * bw);
    const az = (v.az + spin) * Math.PI / 180, el = v.el * Math.PI / 180;
    cam.position.set(v.t[0] + dist * Math.sin(az) * Math.cos(el), v.t[1] + dist * Math.sin(el), v.t[2] + dist * Math.cos(az) * Math.cos(el));
    cam.near = Math.max(1, dist - 40); cam.far = dist + 60;
    cam.lookAt(...v.t);
    cam.setViewOffset(W, H, (.5 - cx) * W, (.5 - cy) * H, W, H);
    const reach = lerp(8.5, 24, clamp((v.r - 5.3) / 7)), sc = sun.shadow.camera;
    sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.near = .5; sc.far = 60; sc.updateProjectionMatrix();
    gl.shadowMap.needsUpdate = ++frame % 2 === 0 || !running; // shadows at half rate, and once more when it settles
    gl.render(world, cam);
  }

  // Only draws while something is changing, so the page costs nothing when you stop scrolling.
  let last = 0, slowFrames = 0;
  function tick(ms) {
    const gap = ms - last, dt = Math.min(.05, gap / 1000 || .016); last = ms;
    if (gap > SLOW && gap < 400) { if (++slowFrames === 8 && dpr > .75) { dpr = Math.max(.75, dpr - .25); slowFrames = 0; measure(); } } else slowFrames = Math.max(0, slowFrames - 1);
    readScroll();
    let moving = intro < 1; stale ||= moving;
    intro = calm.matches ? 1 : Math.min(1, intro + dt / 1.8);
    for (let i = 1; i < 7; i++) {
      const d = goal[i] - now[i]; stale ||= d !== 0;
      if (calm.matches || Math.abs(d) < .0008) now[i] = goal[i]; else { now[i] += d * (1 - Math.exp(-dt * 16)); moving = true; }
    }
    running = moving;
    clearTimeout(rest);
    if (stale && story.getBoundingClientRect().bottom > 0) { if (moving && drawn > dpr) draws(dpr); pose(); stale = false; }
    if (moving) requestAnimationFrame(tick); else if (!stale) rest = setTimeout(sharpen, 120);
  }
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  const resize = () => { measure(); wake(); };
  measure();
  // Draw everything once off screen, so no step stutters the first time it appears.
  signText.redraw(label); phoneScreen.redraw(label, false); rScreen.redraw(false); receipt.redraw(label);
  const hidden = []; world.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  await gl.compileAsync(world, cam); world.traverse(o => { o.frustumCulled = false; }); gl.shadowMap.needsUpdate = true; gl.render(world, cam);
  for (const o of hidden) o.visible = false; pose();
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(resize).observe(canvas);
  calm.addEventListener('change', wake);
  document.addEventListener('visibilitychange', () => { stale = true; wake(); }); // some phones drop the picture while you're in another app
  canvas.addEventListener('webglcontextrestored', () => { stale = true; wake(); });

  return {
    setName(n) { label = n; signText.redraw(n); phoneScreen.redraw(n, booked); receipt.redraw(n); stale = true; wake(); },
  };
}
