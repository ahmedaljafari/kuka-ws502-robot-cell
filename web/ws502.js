// Inside the WS502. Everything on screen is a pure function of time: setTime(t).
// Units are millimetres. World: X along the cell (robot left, racks right), Y up, +Z is the front (doors).
{
const T = THREE, $ = i => document.getElementById(i);
if (!window.THREE) { $('load').textContent = 'The 3D library could not load. Check your connection and reload.'; throw Error('three missing'); }
T.ColorManagement.enabled = true; T.ColorManagement.legacyMode = false; // r149 still uses the old name
const stage = $('stage'), V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
const win = (t, a, b, f = .4) => Math.min(ease((t - a) / f), ease((b - t) / f)); // 0..1..0 window

const gl = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true });
gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping;
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 20, 30000);

/* ---------- light ---------- */
{
  const s = new T.Scene(); s.background = new T.Color(0x50545c);
  const lamp = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(12, 8, 0, 12, 0, 6); lamp(4, 12, -13, 3, 5, 5); lamp(3, 12, 13, 4, 6, 4); lamp(14, 2, 0, 5, 14, 3); lamp(20, 20, 0, -10, 0, .35);
  const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, .03).texture;
}
const sun = new T.DirectionalLight(0xfff4e6, 1.7); sun.position.set(900, 3900, 2300); sun.target.position.set(0, 700, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 3; sun.shadow.bias = -.0004; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -1500, right: 1500, top: 1700, bottom: -1500, near: 500, far: 7000 });
const rim = new T.DirectionalLight(0xbcd2ff, .8); rim.position.set(-2500, 2200, -2600);
scene.add(sun, sun.target, rim);
const floor = new T.Mesh(new T.PlaneGeometry(14000, 14000), new T.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* ---------- materials ---------- */
const M = (color, roughness = .5, metalness = 0, more = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
const m = {
  org: M(0xee5a08, .42), blk: M(0x16171a, .5), rub: M(0x101113, .85), alu: M(0xc4c8cd, .34, .85), alu2: M(0xaeb3b9, .45, .8), steel: M(0x8e949b, .3, .95),
  cab: M(0xdfe2e4, .5), door: M(0xdfe2e4, .5), in: M(0xb9bdc0, .6), plate: M(0xa9aeb2, .5, .45), blue: M(0x1355b5, .4), grn: M(0x0e8f4f, .5), yel: M(0xf2c40c, .5), red: M(0xd01616, .4),
  wht: M(0xf0f1f2, .5), gry: M(0x5a6067, .6), duct: M(0x8f959b, .7), pane: M(0xcfe4ee, .06, 0, { transparent: true, opacity: .13, depthWrite: false }),
  beam: new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0, depthWrite: false })
};
const setOp = (mat, o) => { const tr = o < .995; if (mat.transparent !== tr) { mat.transparent = tr; mat.needsUpdate = true; } mat.opacity = o; mat.depthWrite = !tr; };

/* ---------- shape helpers ---------- */
const mesh = (g, mat, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = mat !== m.pane && mat !== m.beam; o.receiveShadow = o.castShadow; p.add(o); return o; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
const box = (p, mat, w, h, d, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, p, x, y, z);
const cyl = (p, mat, r1, r2, h, x, y, z, ax = 'y', seg = 40) => { const g = new T.CylinderGeometry(r2, r1, h, seg); if (ax === 'x') g.rotateZ(-Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); return mesh(g, mat, p, x, y, z); };
const rshape = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
// box with rounded edges
const rbox = (p, mat, w, h, d, r, x, y, z) => { const g = new T.ExtrudeGeometry(rshape(w - 2 * r, h - 2 * r, Math.min(r, (Math.min(w, h) - 2 * r) / 2 - .01)), { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 6 }); g.translate(0, 0, -d / 2 + r); return mesh(g, mat, p, x, y, z); };
// solid round two circles in the XY plane, thickness along Z, soft edges
const hull = (p, mat, x1, y1, r1, x2, y2, r2, th, bev = 16, z = 0) => {
  const a = Math.atan2(y2 - y1, x2 - x1), d = Math.hypot(x2 - x1, y2 - y1), b = Math.acos(clamp((r1 - r2) / d, -1, 1)); r1 -= bev; r2 -= bev;
  const s = new T.Shape(); s.absarc(x1, y1, r1, a + b, a - b + 2 * Math.PI); s.absarc(x2, y2, r2, a - b, a + b);
  const g = new T.ExtrudeGeometry(s, { depth: th - 2 * bev, bevelThickness: bev, bevelSize: bev, bevelSegments: 7, curveSegments: 48 }); g.translate(0, 0, -th / 2 + bev); return mesh(g, mat, p, 0, 0, z);
};
const lathe = (p, mat, pts, ax = 'y', x = 0, y = 0, z = 0) => { const g = new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), 56); if (ax === 'x') g.rotateZ(-Math.PI / 2); return mesh(g, mat, p, x, y, z); };
const tube = (p, mat, r, pts) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V(...q))), 40, r, 10), mat, p);
// slotted aluminium profile: nx by ny modules of 45 mm, running along `ax`
const profile = (p, nx, ny, len, x, y, z, ax = 'y', mat = m.alu) => {
  const W = nx * 45 / 2, H = ny * 45 / 2, s = new T.Shape(), pts = [], side = (n, L, f) => { for (let i = 0; i < n; i++) { const c = -L + 22.5 + i * 45; [[c - 5, 0], [c - 5, 5], [c - 10, 6], [c - 10, 13], [c + 10, 13], [c + 10, 6], [c + 5, 5], [c + 5, 0]].forEach(q => pts.push(f(...q))); } };
  pts.push([-W, -H]); side(nx, W, (u, v) => [u, -H + v]); pts.push([W, -H]); side(ny, H, (u, v) => [W - v, u]); pts.push([W, H]); side(nx, W, (u, v) => [-u, H - v]); pts.push([-W, H]); side(ny, H, (u, v) => [-W + v, -u]);
  pts.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); if (ax === 'y') g.rotateX(-Math.PI / 2); if (ax === 'x') g.rotateY(Math.PI / 2); return mesh(g, mat, p, x, y, z);
};
const decal = (p, text, w, h, x, y, z, ry, color, rz = 0) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512 * h / w; const k = c.getContext('2d'); k.fillStyle = color; k.font = `700 ${c.height * .86}px Arial, sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 256, c.height * .54, 500);
  const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
  const o = mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }), p, x, y, z); o.rotation.set(0, ry, rz, 'YXZ'); o.castShadow = false; return o;
};
const bolts = (p, r, n, x, y, z, ax = 'z', off = 0, br = 4) => { for (let i = 0; i < n; i++) { const a = off + i / n * 2 * Math.PI, c = r * Math.cos(a), s = r * Math.sin(a); ax === 'z' ? cyl(p, m.steel, br, br, 4, x + c, y + s, z, 'z', 12) : cyl(p, m.steel, br, br, 4, x, y + c, z + s, 'x', 12); } };

/* ---------- parts that fly in during the assembly ---------- */
const parts = []; // {o, t0, d, off}
const part = (o, t0, off, d = 1) => { parts.push({ o, t0, d, off: V(...off), home: o.position.clone() }); return o; };
const A = 47, B = A + 44; // chapter starts: tour 0, assembly A, test run B

const cell = grp(scene), TY = 900, LX = 675, LZ = 400;

/* ---------- frame ---------- */
{
  let i = 0; const X = LX - 22.5, Z = LZ - 22.5, at = () => A + .7 + .13 * i++;
  for (const [x, z] of [[-X, Z], [X, Z], [X, -Z], [-X, -Z]]) {
    const g = part(grp(cell), at(), [0, 900, 0], .9); profile(g, 1, 1, 1950, x, 1025, z);
    cyl(g, m.steel, 8, 8, 50, x, 30, z); cyl(g, m.rub, 34, 26, 14, x, 7, z); cyl(g, m.steel, 14, 14, 8, x, 42, z, 'y', 6);
  }
  const lx = 2 * LX - 90, lz = 2 * LZ - 90;
  for (const z of [Z, -Z]) { profile(part(grp(cell), at(), [0, 0, Math.sign(z) * 900]), 1, 1, lx, 0, 160, z, 'x'); profile(part(grp(cell), at(), [0, 0, Math.sign(z) * 900]), 1, 2, lx, 0, 847, z, 'x'); profile(part(grp(cell), at(), [0, 0, Math.sign(z) * 900]), 1, 1, lx, 0, 1977, z, 'x'); }
  for (const x of [X, -X]) { profile(part(grp(cell), at(), [Math.sign(x) * 900, 0, 0]), 1, 1, lz, x, 160, 0, 'z'); profile(part(grp(cell), at(), [Math.sign(x) * 900, 0, 0]), 1, 2, lz, x, 847, 0, 'z'); profile(part(grp(cell), at(), [Math.sign(x) * 900, 0, 0]), 1, 1, lz, x, 1977, 0, 'z'); }
  const c = part(grp(cell), at(), [0, 700, 0]); profile(c, 1, 1, 620, -40, 492, Z); profile(c, 1, 1, lz, -40, 160, 0, 'z');
}
/* ---------- control cabinet (inside follows the manual's layout drawing) ---------- */
const cabX = 305, cabY = 515, cabZ = 215;
const cabinet = part(grp(cell, cabX, cabY, cabZ), A + 5.6, [1100, 0, 0], 1.3);
let doorG;
{
  const g = cabinet, w = 600, h = 620, d = 300;
  box(g, m.cab, w, h, 4, 0, 0, -d / 2); for (const s of [-1, 1]) { box(g, m.cab, 4, h, d, s * w / 2, 0, 0); box(g, m.cab, w, 4, d, 0, s * h / 2, 0); }
  const z = -d / 2 + 8, f = z + 32, rail = y => box(g, m.steel, w - 60, 34, 10, 0, y, z + 6), duct = (y, hh) => box(g, m.duct, w - 30, hh, 60, 0, y, z + 30);
  duct(95, 60); duct(-85, 36); duct(-265, 44); box(g, m.duct, 34, h - 20, 60, w / 2 - 22, 0, z + 30);
  rail(205); rail(5); rail(-175);
  box(g, m.wht, 56, 118, 90, -250, 205, f + 10); box(g, m.grn, 40, 16, 92, -246, 256, f + 12); box(g, m.grn, 4, 60, 92, -272, 215, f + 12);
  // XM2200 controller and its I/O modules
  g.xm = rbox(g, m.wht, 120, 120, 90, 4, -155, 205, f + 10); box(g, m.gry, 34, 96, 3, -190, 205, f + 57); box(g, M(0x0a2a4a, .3), 44, 20, 3, -138, 236, f + 57); decal(g, 'XM2200', 60, 14, -134, 212, f + 56.5, 0, '#22303c');
  for (let i = 0; i < 5; i++) { const x = -72 + i * 40; box(g, m.wht, 37, 116, 84, x, 205, f + 8); for (let r = 0; r < 8; r++) for (const s of [-8, 8]) box(g, r < 4 && (i + r) % 3 ? m.grn : m.gry, 8, 5, 2, x + s, 248 - r * 11, f + 51); }
  for (let i = 0; i < 4; i++) { const x = 140 + i * 19; box(g, m.wht, 17, 86, 60, x, 205, f); box(g, m.blk, 9, 20, 16, x, 200, f + 34); }
  box(g, m.gry, 24, 100, 60, 236, 205, f); for (let i = 0; i < 5; i++) box(g, m.yel, 13, 10, 3, 236, 238 - i * 16, f + 31);
  for (const x of [-250, -202]) { box(g, m.gry, 46, 96, 90, x, 5, f + 10); cyl(g, m.blk, 13, 13, 16, x, 0, f + 60, 'z'); box(g, m.red, 5, 20, 6, x, 0, f + 70); }
  box(g, m.wht, 46, 70, 70, -150, 5, f + 4); cyl(g, m.gry, 17, 17, 4, -150, 8, f + 38, 'z');
  for (let i = 0; i < 24; i++) box(g, i < 4 || i > 18 ? m.grn : m.gry, 7, 74, 50, -112 + i * 8.4, 5, f - 6);
  for (let i = 0; i < 5; i++) { box(g, m.yel, 24, 64, 96, 116 + i * 25.5, 5, f + 12); for (const s of [-1, 1]) box(g, m.grn, 24, 14, 90, 116 + i * 25.5, 5 + s * 40, f + 9); }
  for (let i = 0; i < 58; i++) box(g, [m.gry, m.gry, m.duct][i % 3], 7.4, 66, 48, -262 + i * 8.6, -175, f - 6);
  for (let i = 0; i < 9; i++) { const x = -240 + i * 56; tube(g, [m.blk, m.red, m.blue, m.blk][i % 4], 2.4, [[x, 145, f + 30], [x + 8, 122, f + 42], [x + 14, 104, f + 26]]); tube(g, [m.blue, m.blk, m.grn][i % 3], 2.4, [[x, -42, f + 18], [x + 6, -60, f + 34], [x + 12, -76, f + 20]]); }
  doorG = grp(g, 0, 0, d / 2); box(doorG, m.door, w, h, 4, 0, 0, 2); cyl(doorG, m.blk, 10, 10, 12, 270, 0, 8, 'z');
  // connector panel and main switch on the right-hand side
  const s = grp(g, w / 2 + 2, 120, 20); rbox(s, m.cab, 26, 210, 84, 4, 13, 0, 0); for (const y of [70, 35]) cyl(s, m.gry, 13, 13, 8, 28, y, 14, 'x'); cyl(s, m.blue, 12, 12, 8, 28, 0, 14, 'x'); cyl(s, m.blk, 24, 24, 10, 28, -56, 0, 'x'); box(s, m.red, 14, 10, 40, 36, -56, 0);
}
/* ---------- KUKA robot controller + air preparation panel ---------- */
const krc = part(grp(cell, -365, 325, 130), A + 6.6, [-1100, 0, 0], 1.3);
{
  const g = krc, w = 483, h = 271, d = 420, f = d / 2; rbox(g, M(0xa7abaf, .45, .5), w, h, d, 5, 0, 0, 0);
  box(g, m.gry, w - 24, 3, 2, 0, 18, f + 1); box(g, m.gry, w - 24, 118, 2, 0, 80, f); decal(g, 'KUKA', 90, 24, 160, 112, f + 2, 0, '#ff7a1a');
  for (let i = 0; i < 6; i++) { box(g, m.blk, 34, 26, 12, -190 + i * 46, 90, f + 6); box(g, i % 2 ? m.yel : m.steel, 22, 14, 14, -190 + i * 46, 90, f + 7); }
  for (let i = 0; i < 3; i++) cyl(g, m.blk, 17, 17, 22, -170 + i * 60, 46, f + 8, 'z'); cyl(g, m.blk, 15, 15, 12, 170, 58, f + 6, 'z'); box(g, m.red, 6, 24, 10, 170, 58, f + 14);
  for (let i = 0; i < 9; i++) box(g, m.blk, w - 120, 5, 2, 0, -20 - i * 11, f + 1);
  for (const x of [-200, 200]) for (const z of [-150, 150]) cyl(g, m.rub, 18, 18, 8, x, -h / 2 - 4, z);
  box(g, m.wht, 470, 200, 5, 0, 270, 120); rbox(g, m.gry, 60, 70, 60, 6, -110, 285, 155); cyl(g, m.gry, 24, 20, 70, -110, 215, 155); cyl(g, m.blk, 26, 26, 24, -110, 332, 155); cyl(g, m.wht, 22, 22, 10, -110, 288, 190, 'z');
  rbox(g, m.gry, 120, 50, 50, 5, 30, 285, 150); for (let i = 0; i < 3; i++) { box(g, m.blk, 28, 46, 40, -8 + i * 36, 330, 150); tube(g, m.blue, 4, [[-8 + i * 36, 262, 160], [-6 + i * 38, 225, 172], [60 + i * 30, 200, 160], [150, 300 + i * 14, 150], [170, 420, 120]]); }
}
/* ---------- base plate and chute ---------- */
const RX = -350, SLOT = { 1: [615, 78], 2: [480, 78], 3: [480, -78], 4: [615, -78] }, HOLE = [RX + 327, -12];
const table = part(grp(cell), A + 10.2, [0, 1000, 0], 1.2);
{
  const s = rshape(2 * LX - 92, 2 * LZ - 92, 3), hole = (x, y, r) => { const p = new T.Path(); p.absarc(x, y, r, 0, 2 * Math.PI, true); s.holes.push(p); };
  hole(HOLE[0], -HOLE[1], 40); hole(HOLE[0] - 78, -95, 22); hole(HOLE[0] - 78, 112, 22);
  const g = new T.ExtrudeGeometry(s, { depth: 10, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-Math.PI / 2); mesh(g, m.plate, table, 0, TY - 10, 0);
}
const chute = part(grp(cell), A + 11.2, [900, -350, 0], 1.1);
{
  const x0 = HOLE[0] - 60, y0 = 865, x1 = 742, y1 = 610, L = Math.hypot(x1 - x0, y1 - y0), g = grp(chute, (x0 + x1) / 2, (y0 + y1) / 2, HOLE[1]); g.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  box(g, m.alu2, L, 4, 84, 0, -42, 0); for (const s of [-1, 1]) { box(g, m.alu2, L, 52, 4, 0, -18, s * 42); profile(g, 1, 1, L, 0, -66, s * 22, 'x'); } box(g, m.alu2, 4, 60, 84, L / 2, -14, 0);
}
/* ---------- racks with fork light sensors ---------- */
const beams = {}, forkA = {};
{
  const lay = [[480, A + 23.6], [615, A + 23.9]];
  for (const [x, t] of lay) { const g = part(grp(cell, RX + x, TY + 22.5, 0), t, [0, 0, 900], .9); profile(g, 1, 1, 640, 0, 0, 20, 'z'); box(g, m.blk, 45, 45, 5, 0, 0, 342); cyl(g, m.blk, 25, 25, 45, 0, -1, 330, 'x'); }
  for (let n = 1; n <= 4; n++) {
    const [x, z] = SLOT[n], g = part(grp(cell, RX + x, TY + 45, z), A + 24.6 + n * .22, [0, 500, 0], .8);
    rbox(g, m.alu, 100, 100, 10, 1.5, 0, 5, 0).rotation.x = Math.PI / 2; for (const s of [-1, 1]) cyl(g, m.steel, 6, 6, 3, 0, 11, s * 40, 'y', 20);
    for (const [px, pz] of [[-29, 14], [29, 14], [-12, -29], [14, -29]]) cyl(g, m.steel, 2.8, 2.2, 12, px, 15, pz, 'y', 14);
    const f = part(grp(cell, RX + x, TY + 78, z), A + 25.9 + n * .22, [0, 0, 420], .8); rbox(f, m.blue, 108, 24, 16, 3, 0, 0, 58); for (const s of [-1, 1]) { cyl(f, m.blue, 8, 8, 92, s * 46, 0, 6, 'z', 24); cyl(f, m.steel, 7, 7, 4, s * 46, 0, -42, 'z', 20); cyl(f, m.steel, 5, 5, 3, s * 34, 0, 67, 'z', 12); }
    decal(f, 'B1' + n, 30, 12, 0, 0, 66.5, 0, '#fff'); cyl(f, m.grn, 7, 7, 26, -46, 0, 78, 'z', 20); tube(f, m.blk, 3.5, [[-46, 0, 90], [-52, -10, 124], [-66 , -44, 158 - z * .2], [-101 - RX - x + 40, -72, 150 - z], [-101 - RX - x + 6, -74, 118 - z], [-101 - RX - x, -100, 112 - z]]);
    beams[n] = mesh(new T.CylinderGeometry(1.1, 1.1, 76, 8).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff3a20, transparent: true, opacity: 0, depthWrite: false }), f, 0, 0, -36); beams[n].castShadow = false;
    forkA[n] = grp(f, 46, 8, 20); g.pin = 1;
  }
}
/* ---------- panes, doors, switches, signal tower ---------- */
const paneT = A + 30.4, paneEdge = new T.LineBasicMaterial({ color: 0x8fa3ad, transparent: true, opacity: .5 });
const pane = (w, h, x, y, z, ry, t, off) => { const g = part(grp(cell, x, y, z), t, off, 1); g.rotation.y = ry; const o = box(g, m.pane, w, h, 5, 0, 0, 0); o.renderOrder = 5; g.add(new T.LineSegments(new T.EdgesGeometry(o.geometry), paneEdge)); return g; };
{
  const h = 1055, y = 1423, Z = LZ - 20, X = LX - 20;
  const fl = pane(622, h, -314, y, Z, 0, paneT, [-900, 0, 300]), fr = pane(622, h, 314, y, Z, 0, paneT + .15, [900, 0, 300]);
  for (const [g, s] of [[fl, 1], [fr, -1]]) { tube(g, m.gry, 9, [[s * 285, -110, 4], [s * 285, -108, 34], [s * 285, -60, 44], [s * 285, 60, 44], [s * 285, 108, 34], [s * 285, 110, 4]]); for (const u of [-110, 110]) cyl(g, m.gry, 14, 14, 6, s * 285, u, 5, 'z', 20); for (const yy of [-440, 0, 440]) rbox(g, m.blk, 44, 60, 16, 3, -s * 318, yy, 6); }
  pane(705, h, -X, y, 0, Math.PI / 2, paneT + .4, [-800, 0, 0]); pane(705, h, X, y, 0, Math.PI / 2, paneT + .55, [800, 0, 0]);
  const r = pane(1250, h, 0, y, -Z, 0, paneT + .7, [0, 0, -800]); for (const yy of [-535, 535]) box(r, m.blk, 1250, 14, 12, 0, yy, 0);
  pane(640, 600, 300, 495, Z, 0, paneT + .3, [900, 0, 300]);
  const sw = part(grp(cell, 0, 1950, Z - 28), paneT + 1.4, [0, 400, 0], .8); for (const s of [-1, 1]) rbox(sw, m.blk, 60, 34, 24, 3, s * 42, 0, 0);
}
const es = (x, y, z, ry, body, t) => { const g = part(grp(cell, x, y, z), t, [Math.sin(ry) * 400, 0, Math.cos(ry) * 400], .8); g.rotation.y = ry; rbox(g, body, 76, 76, 60, 6, 0, 0, 30); cyl(g, m.yel, 26, 26, 6, 0, 0, 63, 'z'); cyl(g, m.red, 14, 14, 18, 0, 0, 70, 'z'); lathe(g, m.red, [[0, 12], [14, 11], [20, 6], [21, 0], [0, 0]], 'y', 0, 0, 78).rotation.x = Math.PI / 2; return g; };
es(-560, 775, LZ - 25, 0, m.blk, paneT + 1.5); const eR = es(LX, 775, -300, Math.PI / 2, m.yel, paneT + 1.6); es(-LX, 775, 200, -Math.PI / 2, m.yel, paneT + 1.7);
const tower = part(grp(cell, -470, 1950, -250), paneT + 1.9, [0, 500, 0], .9), lamp = {};
{
  const g = tower; profile(g, 1, 1, 710, 0, 27, 250, 'z'); cyl(g, m.blk, 24, 24, 14, 0, -4, 0); cyl(g, m.blk, 12, 12, 60, 0, -40, 0); cyl(g, m.blk, 27, 27, 26, 0, -80, 0);
  [['g', 0x0fae3c], ['y', 0xf0a500], ['r', 0xd81010]].forEach(([k, c], i) => { lamp[k] = new T.MeshStandardMaterial({ color: c, roughness: .25, emissive: c, emissiveIntensity: 0 }); cyl(g, lamp[k], 26, 26, 42, 0, -115 - i * 45, 0); cyl(g, m.blk, 27, 27, 3, 0, -137.5 - i * 45, 0); }); cyl(g, m.blk, 27, 24, 10, 0, -232, 0);
}
/* ---------- VH2110 hand control ---------- */
const hmiC = $('hmi'), hk = hmiC.getContext('2d'), hmiT = new T.CanvasTexture(hmiC); hmiT.encoding = T.sRGBEncoding; hmiT.anisotropy = 8;
const hand = part(grp(cell, LX + 48, 1640, 150), paneT + 2.3, [600, 0, 0], 1);
{
  const g = hand; g.rotation.y = Math.PI / 2; g.rotation.order = 'YXZ'; g.rotation.x = -.12;
  rbox(g, m.wht, 300, 196, 34, 6, 0, 0, 0); for (const s of [-1, 1]) { rbox(g, m.blk, 50, 226, 52, 12, s * 166, 0, 0); for (const u of [-1, 1]) rbox(g, m.rub, 56, 44, 60, 14, s * 168, u * 96, 0); }
  const scr = mesh(new T.PlaneGeometry(270, 172.8), new T.MeshBasicMaterial({ map: hmiT, toneMapped: false }), g, 0, 0, 17.6); scr.castShadow = false;
  cyl(g, m.red, 19, 17, 18, -166, 74, 36, 'z'); cyl(g, m.steel, 14, 14, 6, -166, 26, 28, 'z'); cyl(g, m.blk, 11, 11, 18, -166, 26, 34, 'z'); rbox(g, m.yel, 24, 52, 14, 5, 166, 26, 28);
  box(g, m.gry, 60, 60, 30, 0, 0, -30); tube(g, m.blk, 6, [[-166, -110, 0], [-168, -170, 0], [-160, -400, 6], [-120, -700, 10], [-70, -930, 0], [-64, -970, -26]]);
}

/* ---------- KUKA KR 6 R700 sixx: real link lengths 400 / 25 / 315 / 35 / 365 / 80 ---------- */
const TOOL = 190, L1 = 315, FW = 365, FO = 35, L2 = Math.hypot(FW, FO), DEL = Math.atan2(FO, FW);
const rob = grp(cell, RX, TY, 0), vis = []; // vis: robot covers, placed in world directions while assembling
const link = (p, t0) => { const g = grp(p); vis.push({ o: g, t0 }); return g; };
const j1 = grp(rob), j2 = grp(j1, 25, 400, 0), j3 = grp(j2, L1, 0, 0), j4 = grp(j3, 0, FO, 0), j5 = grp(j4, FW, 0, 0), j6 = grp(j5);
const R0 = A + 14.4;
{
  const b = link(rob, R0); rbox(b, m.org, 236, 236, 26, 8, 0, 13, 0).rotation.x = Math.PI / 2; lathe(b, m.org, [[0, 24], [112, 24], [106, 44], [94, 84], [90, 150], [90, 196], [86, 202], [0, 202]]);
  for (const x of [-98, 98]) for (const z of [-98, 98]) { cyl(b, m.steel, 9, 9, 10, x, 30, z, 'y', 6); }
  rbox(b, m.org, 90, 120, 130, 14, -112, 88, 0); box(b, m.alu, 6, 96, 104, -158, 88, 0); for (const [y, z] of [[112, -28], [112, 28], [66, -28], [66, 0], [66, 28]]) cyl(b, m.blk, 11, 11, 24, -170, y, z, 'x', 20);
  tube(b, m.blk, 9, [[-180, 112, -28], [-220, 104, -30], [-232, 60, -60], [-200, 14, -120], [-120, 8, -190], [60, 8, -190], [240, 8, -120], [247, -40, -95]]);
  const c = link(j1, R0 + 1.1); lathe(c, m.blk, [[0, 203], [88, 203], [88, 212], [0, 212]]); lathe(c, m.org, [[0, 212], [92, 212], [96, 232], [94, 290], [80, 330], [0, 344]]);
  for (const s of [-1, 1]) { hull(c, m.org, 6, 285, 80, 25, 400, 82, 42, 15, s * 80); cyl(c, m.blk, 62, 58, 8, 25, 400, s * 104, 'z', 48); bolts(c, 70, 8, 25, 400, s * 101); }
  hull(c, m.org, -52, 300, 52, -30, 396, 42, 130, 18); rbox(c, m.org, 60, 62, 150, 14, 74, 268, 0).rotation.z = -.35;
  const d = link(j2, R0 + 2.2); hull(d, m.org, 0, 0, 86, 120, 14, 62, 116, 18); hull(d, m.org, 90, 12, 62, L1, 0, 58, 92, 20); hull(d, m.org, 60, 26, 40, 260, 30, 28, 58, 12); decal(d, 'KUKA', 92, 26, 176, 2, 46.6, 0, '#1a1a1a'); decal(d, 'KUKA', 92, 26, 176, 2, -46.6, Math.PI, '#1a1a1a', 0);
  const e = link(j3, R0 + 3.3); for (const s of [-1, 1]) { hull(e, m.org, 0, 0, 62, 22, FO, 60, 34, 12, s * 64); cyl(e, m.blk, 58, 52, 12, 0, 2, s * 86, 'z', 48); bolts(e, 47, 6, 0, 2, s * 93, 'z', .3, 3.4); }
  hull(e, m.org, 48, FO, 62, 170, FO, 50, 150, 24); hull(e, m.org, -20, FO + 26, 38, 60, FO + 30, 34, 120, 14); cyl(e, m.steel, 7, 7, 26, 80, 100, 26, 'y', 14); cyl(e, m.steel, 7, 7, 26, 80, 100, 0, 'y', 14); cyl(e, m.blk, 5, 5, 18, 104, 96, 14, 'y', 14);
  const f = link(j4, R0 + 4.2); lathe(f, m.blk, [[0, 176], [50, 176], [50, 184], [0, 184]], 'x'); lathe(f, m.org, [[0, 184], [53, 184], [53, 200], [49, 250], [47, 290], [40, 312], [0, 318]], 'x'); decal(f, 'KUKA', 70, 20, 257, 0, 50.5, 0, '#1a1a1a');
  for (const s of [-1, 1]) { hull(f, m.org, 286, 0, 40, FW, 0, 41, 20, 8, s * 37); cyl(f, m.blk, 30, 27, 5, FW, 0, s * 49, 'z', 40); }
  const g = link(j5, R0 + 4.9); cyl(g, m.org, 38, 38, 50, 0, 0, 0, 'z', 48); lathe(g, m.org, [[0, 0], [30, 0], [36, 24], [36, 56], [32, 62], [0, 62]], 'x');
  const h = link(j6, R0 + 5.3); cyl(h, m.steel, 31, 31, 18, 71, 0, 0, 'x', 48); bolts(h, 22, 7, 79, 0, 0, 'x', 0, 2.6);
}
/* ---------- collision clutch, gripper, cube sensor ---------- */
const clutch = link(j6, A + 20.5), grip = link(j6, A + 21.1), jaw = [], TCP = grp(j6, 80 + TOOL, 0, 0);
{
  const g = clutch; cyl(g, m.alu, 38, 38, 46, 103, 0, 0, 'x', 56); cyl(g, m.steel, 40, 40, 4, 82, 0, 0, 'x', 56);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; const s = cyl(g, m.blk, 6, 6, 12, 110, 40 * Math.cos(a), 40 * Math.sin(a), 'y', 14); s.rotation.x = a; }
  cyl(g, m.steel, 7, 7, 22, 104, 0, 46, 'z', 18); cyl(g, m.grn, 8, 8, 26, 104, 0, 68, 'z', 20); decal(g, '-B2', 20, 10, 92, 38.5, 12, 0, '#111').rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  const h = grip; cyl(h, m.blk, 32, 30, 10, 130, 0, 0, 'x', 48); rbox(h, m.alu, 58, 46, 52, 3, 161, 0, 0); for (const z of [-11, 11]) box(h, m.gry, 52, 1.5, 4, 161, 23.4, z);
  rbox(h, m.blk, 22, 40, 48, 3, 197, 0, 0);
  rbox(h, m.blue, 34, 24, 52, 4, 192, 36, 0); decal(h, '-B1', 30, 14, 190, 48.5, 0, 0, '#fff').rotation.set(-Math.PI / 2, 0, Math.PI / 2); cyl(h, m.steel, 7, 7, 12, 192, 36, 32, 'z', 18); cyl(h, m.grn, 8, 8, 24, 192, 36, 50, 'z', 20);
  for (const s of [-1, 1]) { const f = grp(h); jaw.push([f, s]); box(f, m.blk, 16, 30, 12, 205, 0, s * 19); rbox(f, m.alu, 106, 26, 5, .8, 236, 0, s * 27.5); for (const x of [200, 212]) cyl(f, m.blk, 4, 4, 5, x, 0, s * 32, 'z', 12); for (const x of [246, 262, 278]) box(f, m.rub, 9, 16, .8, x, 0, s * 25.2); }
  tube(h, m.blk, 3, [[150, -24, 10], [142, -44, 14], [110, -54, 18], [84, -46, 12], [66, -36, 6]]); tube(h, m.blk, 3, [[170, -24, -10], [160, -50, -12], [112, -60, -10], [84, -50, -8], [66, -36, -6]]);
  tube(h, m.blk, 3, [[192, 36, 62], [170, 34, 80], [120, 10, 88], [84, -10, 60], [60, -20, 38]]);
}
/* ---------- the three demo cubes ---------- */
const cubes = [0x17181b, 0xe4e6e8, 0x7c1f2b].map((c, i) => { const g = grp(cell); const k = M(c, .38); rbox(g, k, 50, 24.3, 50, 4, 0, -12.6, 0); rbox(g, k, 50, 24.3, 50, 4, 0, 12.6, 0); box(g, m.blk, 47, 3, 47, 0, 0, 0); g.t0 = A + 27.6 + i * .3; return g; });
const cubeAt = n => V(RX + SLOT[n][0], TY + 81, SLOT[n][1]);

/* ---------- robot motion ---------- */
const HOME = [390, 480, 0]; // tool centre in robot axes (x, up, z)
function ik(p) {
  const th = Math.atan2(-p[2], p[0]), r = Math.hypot(p[0], p[2]) - 25, h = p[1] + 80 + TOOL - 400, d = Math.hypot(r, h);
  const al = Math.atan2(h, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), fo = Math.atan2(h - L1 * Math.sin(al), r - L1 * Math.cos(al)) - DEL;
  return [th, al, fo - al, 0, -Math.PI / 2 - fo, th];
}
const kuka = q => [-q[0], -q[1], -q[2], q[3], -q[4], q[5]].map(a => a / D);
// The 4Block run. Racks 1-3 start full, 4 empty; each cube moves on by one place. (Order is illustrative.)
const segs = [], TEST0 = 4.6; let endRun;
{
  let t = TEST0, p = HOME, g = 0, hold = -1; const slots = [1, 2, 3];
  const go = (q, d, step, g1 = g) => { segs.push({ a: t, b: t + d, p, q, g0: g, g1, hold, slots: [...slots], step }); t += d; p = q; g = g1; };
  const up = n => [SLOT[n][0], 215, SLOT[n][1]], dn = n => [SLOT[n][0], 81, SLOT[n][1]];
  for (const [c, a, b] of [[2, 3, 4], [1, 2, 3], [0, 1, 2]]) {
    go(up(a), c === 2 ? 1.6 : 1.1, ['Move', a]); go(dn(a), .9, ['Pick', a]); go(dn(a), .45, ['Pick', a], 1); hold = c; slots[c] = 0; go(up(a), .8, ['Lift', a]);
    go(up(b), 1.1, ['Carry', b]); go(dn(b), .9, ['Place', b]); hold = -1; slots[c] = b; go(dn(b), .45, ['Place', b], 0); go(up(b), .7, ['Leave', b]);
  }
  go(HOME, 1.5, ['Home', 0]); endRun = t;
}
const END = B + endRun + 4.2;
function run(t) { // t since the start of the test chapter
  if (t <= segs[0].a) return { p: HOME, g: 0, hold: -1, slots: [1, 2, 3], step: null };
  const s = segs.find(s => t < s.b); if (!s) { const l = segs[segs.length - 1]; return { p: HOME, g: 0, hold: -1, slots: l.slots, step: null, done: true }; }
  const k = ease((t - s.a) / (s.b - s.a)); return { p: s.p.map((v, i) => lerp(v, s.q[i], k)), g: lerp(s.g0, s.g1, k), hold: s.hold, slots: s.slots, step: s.step };
}
function robotAt(t) {
  if (t >= B) return run(t - B);
  if (t >= A) return { p: HOME, g: 0, hold: -1, slots: [1, 2, 3], step: null };
  const k = win(t, 4.6, 10.4, 2.2), a = Math.sin((t - 4.6) * 1.1) * .5 * k; // tour: holds the pale cube, looks around once
  return { p: [(390 + 90 * k) * Math.cos(a), 480 - 110 * k, -(390 + 90 * k) * Math.sin(a)], g: 1, hold: 1, slots: [1, 0, 3], step: null };
}

/* ---------- camera ---------- */
// t start, target, azimuth from the front towards +X, elevation, radius of the subject to fit, drift deg/s
const an = (o, x = 0, y = 0, z = 0) => () => o.localToWorld(V(x, y, z));
const shots = [
  [0, [0, 1000, 0], 32, 9, 1130, 2.2, 0], [4.2, [-190, 1330, 0], 38, 6, 520, 2.4], [10.4, [40, 1545, 0], 62, 4, 125, 3], [15, [40, 1450, 0], 48, 2, 150, 3], [19.6, [40, 1400, 0], 128, 8, 118, -3],
  [24.4, [200, 965, 0], 58, 36, 205, 3], [29.4, [250, 800, -10], 118, 30, 420, -2.5], [34, [310, 530, 300], 14, 5, 385, 2], [38.4, [-365, 370, 250], -16, 7, 330, 2], [42.2, [720, 1640, 150], 74, 6, 235, 2], [46 - 2.6 + 1.9, [0, 1000, 0], 40, 9, 1130, 2, 2],
  [A, [0, 1000, 0], 30, 14, 1130, 1.6, 0], [A + 5.2, [0, 520, 100], 22, 10, 780, 1.6], [A + 10, [60, 820, 0], 34, 26, 760, 1.6], [A + 14, [-250, 1290, 0], 40, 8, 520, 2], [A + 20.3, [40, 1500, 0], 56, 4, 190, 2], [A + 23.3, [190, 950, 20], 2, 36, 300, 2.2], [A + 30, [0, 1000, 0], 36, 11, 1130, 1.6], [A + 35.6, [0, 1000, 0], 46, 9, 1150, .6, 2.4],
  [B, [560, 1430, 100], 60, 8, 470, 1.2, 0], [B + 4, [60, 1190, 0], 8, 13, 420, 1, 2.2], [B + 4 + 7.4, [165, 1085, 0], 4, 20, 300, 1.6, 2], [B + 4 + 14.2, [60, 1190, 0], 24, 16, 430, -1.4, 2.2], [B + endRun - .6, [0, 1000, 0], 42, 10, 1130, 1.4, 2.4]
].map(([t, c, az, el, r, dr, mv = 1.9]) => ({ t, c: V(...c), az, el, r, dr, mv }));
const hmiOn = t => t < B ? 0 : manualScreen === null ? (W >= 1000 ? win(t, B + 3.9, B + endRun + .6, 1.4) : 0) : +manualScreen;
const drag = { az: 0, el: 0, z: 1 };
let W = 1, H = 1;
function aim(t) {
  let i = shots.length - 1; while (i && shots[i].t > t) i--;
  const s = shots[i], q = shots[Math.max(0, i - 1)], k = s.mv ? ease((t - s.t) / s.mv) : 1, az = o => o.az + o.dr * (t - o.t), c = q.c.clone().lerp(s.c, k);
  const a = (lerp(az(q), az(s), k) + drag.az) * D, e = clamp(lerp(q.el, s.el, k) + drag.el, 1, 85) * D, r = Math.exp(lerp(Math.log(q.r), Math.log(s.r), k)) * drag.z;
  const fv = cam.fov * D / 2, asp = W / H, tall = asp < .8, fh = Math.atan(Math.tan(fv) * asp), d = r / Math.sin(Math.min(fv, fh * 1.18)) * (tall ? .92 : .96);
  cam.position.set(c.x + d * Math.sin(a) * Math.cos(e), Math.max(60, c.y + d * Math.sin(e)), c.z + d * Math.cos(a) * Math.cos(e)); cam.lookAt(c);
  cam.setViewOffset(W, H, tall || W < 700 ? 0 : W * lerp(-.1, .17, hmiOn(t)), tall ? -H * .045 : 0, W, H); cam.updateMatrixWorld();
}

/* ---------- words ---------- */
const caps = [
  [.3, 4.1, 'Inside the WS502', 'A robot training cell with a KUKA arm'],
  [5.2, 10.2, 'KUKA KR 6 R700', 'Six axes, about 0.7 m of reach', an(j2, 190, 20, 40)],
  [11.4, 14.8, 'Collision clutch', 'Lets go before the gripper breaks', an(clutch, 103, 20, 32)],
  [16, 19.4, 'Gripper', 'Two fingers, moved by air', an(grip, 246, 13, 29)],
  [20.8, 24.2, 'Cube sensor', 'Knows when a cube is held', an(grip, 192, 48, 8)],
  [25.8, 29.2, 'Cube racks', 'Four places, each with a light sensor', forkA && (() => forkA[1].getWorldPosition(V()))],
  [30.8, 33.8, 'Cube chute', 'Unloaded cubes slide out here', an(chute, 330, 735, -12)],
  [35.4, 38.2, 'Control cabinet', 'The XM2200 runs the whole cell', an(cabinet, -140, 200, -50)],
  [39.9, 42, 'Robot controller', 'Drives the six axes', an(krc, 60, 60, 212)],
  [43.4, 45.6, 'Hand control', 'Touch screen for the operator', an(hand, -20, 20, 20)],
  [A + .3, A + 5, 'The frame', 'Aluminium profiles on adjustable feet.'],
  [A + 5.3, A + 9.8, 'The controls', 'The control cabinet goes on the right, the KUKA controller on the left.'],
  [A + 10, A + 13.9, 'Base plate and chute', 'One hole lets cubes drop onto the chute.'],
  [A + 14.1, A + 20.1, 'The robot', 'Base, shoulder, arm and wrist, axis by axis.'],
  [A + 20.4, A + 23.4, 'Clutch and gripper', 'The clutch sits between the robot and the gripper.'],
  [A + 23.4, A + 29.8, 'Cube racks', 'Guide pins hold each cube. A light sensor checks that it is there.'],
  [A + 30, A + 35.4, 'Panes and safety', 'Clear panes, door switches, emergency stops and a signal tower.'],
  [A + 35.6, A + 43.7, 'The WS502, complete', 'Everything needed to learn robot handling.'],
  [B + .3, B + 4.4, 'Start the program', 'The operator chooses Automatic, then 4Block, then Automatic Start.'],
  [B + endRun, END + 9, 'Done', 'Three cubes, four racks. One place is always free for the next move.']
].map(([a, b, h, s, at]) => ({ a, b, h, s, at }));
const WORDS = { Move: n => ['Approach', `The open gripper moves above rack ${n}.`], Pick: n => [`Pick from rack ${n}`, 'The fingers close, and the sensor detects the cube.'], Lift: n => [`Pick from rack ${n}`, 'Up it goes. The rack sensor now reads empty.'], Carry: n => ['Carry', `The cube travels to rack ${n}.`], Place: n => [`Place in rack ${n}`, 'The guide pins take the cube and the fingers open.'], Leave: n => [`Place in rack ${n}`, 'The rack sensor sees the cube.'], Home: () => ['Back home', 'All moves done. The arm returns to its start position.'] };
// chips: text, anchor, position on a wide screen, position on a narrow one (fractions of the stage)
const chips = [
  [A + 7.6, A + 9.7, 'Control cabinet', an(cabinet, 100, 120, 152), .8, .2, .62, .24], [A + 8, A + 9.7, 'KUKA controller', an(krc, -120, -40, 212), .16, .74, .04, .72],
  [A + 11.8, A + 13.8, 'Hole to the chute', () => V(HOLE[0], TY, HOLE[1]), .36, .3, .08, .3], [A + 12.4, A + 13.8, 'Cube chute', an(chute, 640, 650, 10), .82, .62, .64, .74],
  [A + 21.9, A + 23.5, 'Collision clutch', an(clutch, 103, 10, 36), .72, .3, .56, .3], [A + 22.3, A + 23.5, 'Gripper', an(grip, 246, 13, 29), .72, .72, .62, .76],
  [A + 26.9, A + 29.7, 'Light sensor', () => forkA[1].getWorldPosition(V()), .8, .74, .6, .8], [A + 25.8, A + 29.7, 'Guide pins', () => V(RX + SLOT[4][0] + 14, TY + 66, SLOT[4][1] - 29), .84, .3, .66, .3], [A + 28.6, A + 29.7, 'Demo cube', () => cubeAt(2), .22, .64, .05, .74],
  ...[['Signal tower', an(tower, 0, -160, 20), .22, .3, .03, .27], ['KUKA robot', an(j2, 200, 0, 40), .2, .43, .03, .38], ['Clear panes', () => V(-420, 1180, LZ - 18), .2, .56, null, 0], ['Emergency stop', () => V(-560, 775, LZ + 55), .2, .7, .03, .72], ['Robot controller', an(krc, 60, -90, 212), .2, .84, .03, .86], ['Hand control', an(hand, 0, 60, 20), .82, .24, .68, .24], ['Cube racks', () => V(RX + 615, TY + 80, 78), .84, .42, .7, .4], ['Cube chute', an(chute, 735, 640, 0), .84, .58, .7, .7], ['Control cabinet', an(cabinet, 220, 0, 152), .82, .76, .62, .82]].map((c, i) => [A + 38 + i * .22, A + 43.6, ...c])
].map(([a, b, s, at, x, y, nx, ny]) => { const el = document.createElement('div'); el.className = 'chip'; el.textContent = s; el.hidden = true; $('chips').append(el); return { a, b, at, x, y, nx, ny, el }; });

/* ---------- operator screen (same sections as the real main screen) ---------- */
function drawHmi(t, st, q) {
  const k = hk, G = '#0be00b', c = (s, x, y, f = 21, al = 'left', w = 600, col = '#111') => { k.font = `${w} ${f}px Arial, sans-serif`; k.textAlign = al; k.textBaseline = 'middle'; k.fillStyle = col; k.fillText(s, x, y); };
  const b = (s, x, y, w, h, on, flat) => { k.fillStyle = on ? G : flat ? '#eef2f6' : '#d3d5d8'; k.fillRect(x, y, w, h); k.strokeStyle = flat ? '#3b6ea5' : '#9a9da1'; k.lineWidth = 2; k.strokeRect(x, y, w, h); if (!on && !flat) { k.fillStyle = '#f1f2f3'; k.fillRect(x + 2, y + 2, w - 4, 6); } const l = s.split('|'); l.forEach((u, i) => c(u, x + w / 2, y + h / 2 + (i - (l.length - 1) / 2) * 19, 16, 'center')); };
  const h = (s, x, y, w) => { c(s, x, y); k.fillStyle = '#3b6ea5'; k.fillRect(x - 6, y + 15, w, 2); };
  const u = t - B, live = t >= B && u < endRun, sel = u > 1.3 || t < A, four = u > 2.2, start = u > 3.1, running = live && u >= TEST0 - .8;
  k.fillStyle = '#fafbfc'; k.fillRect(0, 0, 1000, 640); k.fillStyle = '#c6d6e8'; k.fillRect(0, 0, 1000, 20); k.fillStyle = '#3b6ea5'; k.fillRect(126, 34, 2, 486); k.fillRect(342, 34, 2, 486); k.fillRect(575, 80, 2, 440); k.fillRect(14, 534, 972, 2);
  h('Gripper', 28, 46, 92); b('Open', 28, 74, 78, 60, st.g < .02); b('Close', 28, 138, 78, 60, st.g > .98); b('Part|detected', 28, 212, 78, 60, st.hold >= 0, 1);
  h('Robot', 28, 304, 92); b('Ready', 28, 334, 78, 60, 1, 1); b('Run', 28, 394, 78, 60, running, 1); b('Start Auto|Extern', 28, 464, 78, 50, 0); c('Override:', 28, 562, 19); c(running ? '50 %' : '0 %', 44, 588, 19);
  h('OperationMode', 150, 46, 180); b('Automatic', 156, 74, 80, 60, t >= B && sel); b('Manual', 238, 74, 80, 60, t >= B ? !sel : false); h('AutomaticMode', 150, 164, 180); b('4Block', 156, 192, 80, 60, t >= B && four); b('Rack', 238, 192, 80, 60, 0);
  b('Automatic|Start', 197, 264, 80, 60, t >= B && start); b('Automatic|Stop', 197, 328, 80, 56, 0);
  [[3, 156, 404], [4, 238, 404], [2, 156, 464], [1, 238, 464]].forEach(([n, x, y]) => b(`Part|Pos${n}`, x, y, 82, 60, st.slots.includes(n), 1));
  h('ManualMode', 366, 46, 610); b('MoveTyp|Pos', 360, 74, 80, 60, 0); c('Index:', 372, 160); c('0', 396, 184); b('Touch Up', 360, 212, 80, 60, 0); c('TargetPos:', 462, 86, 19); c('ActualPos:', 686, 86, 19); b('MoveTyp|Jog', 590, 74, 80, 60, 0); b('Axis', 590, 212, 80, 60, 0); b('World', 590, 276, 80, 60, 1);
  const act = [st.p[0], -st.p[2], st.p[1] + TOOL, 0, 0, 180], tg = (segs.find(s => u < s.b) || {}).q || HOME, tar = t >= B && u >= TEST0 ? [tg[0], -tg[2], tg[1] + TOOL, 0, 0, 180] : [390, 0, 670, 0, 0, 180];
  'XYZABC'.split('').forEach((a, i) => { const y = 118 + i * 62; c(a + ':', 462, y, 19); c(tar[i].toFixed(1), 562, y, 19, 'right'); c(a + ':', 686, y, 19); c((act[i] + 0).toFixed(1).replace(/^-0\.0$/, '0.0'), 800, y, 19, 'right'); b('–', 824, y - 30, 72, 56, 0); b('+', 904, y - 30, 72, 56, 0); });
  b('Execute', 360, 464, 200, 50, 0); b('Jog Enable', 590, 474, 386, 40, 0); b('Reset/|Abort', 156, 556, 96, 60, 0); b('position|screen', 880, 556, 96, 60, 0);
  const act2 = t < B ? 'Robot at home' : !sel ? 'Select operation mode' : !four ? 'Select program' : !start ? 'Press Automatic Start' : u >= endRun ? '4Block finished, robot at home' : st.step ? { Move: 'Move to Pos', Pick: 'Pick at Pos', Lift: 'Lift from Pos', Carry: 'Carry to Pos', Place: 'Place at Pos', Leave: 'Leave Pos', Home: 'Move home' }[st.step[0]] + (st.step[1] || '') : 'Start robot';
  c('Action text:', 274, 566); c(act2, 280, 594);
  if (t >= B && u < 3.9) { const pt = [[196, 104], [196, 222], [237, 294]], i = u < 1.3 ? 0 : u < 2.2 ? 1 : 2, pr = [1.3, 2.2, 3.1][i], f = ease((u - (pr - .7)) / .6), o = i ? pt[i - 1] : [420, 420]; k.beginPath(); k.arc(lerp(o[0], pt[i][0], f), lerp(o[1], pt[i][1], f), 24, 0, 7); k.fillStyle = `rgba(255,110,20,${u > pr && i === 2 ? .3 : .55})`; k.fill(); k.strokeStyle = '#d9540b'; k.lineWidth = 4; k.stroke(); }
  hmiT.needsUpdate = true;
}

/* ---------- the whole picture at time t ---------- */
const tmpQ = new T.Quaternion(), bgD = new T.Color(0x1a1d25), bgL = new T.Color(0xdde1e4); let now = 0, state, joints, manualScreen = null;
const cap = $('cap'), svg = $('lines'); let lastCap = '';
function pose(t) {
  state = robotAt(t); const q = joints = ik(state.p); j1.rotation.y = q[0]; j2.rotation.z = q[1]; j3.rotation.z = q[2]; j4.rotation.x = q[3]; j5.rotation.z = q[4]; j6.rotation.x = q[5];
  for (const [f, s] of jaw) f.position.z = s * 8 * (1 - state.g);
  const asm = t >= A && t < B;
  for (const p of parts) { const k = asm ? ease((t - p.t0) / p.d) : 1; p.o.visible = !asm || t >= p.t0; p.o.position.copy(p.home).addScaledVector(p.off, 1 - k); }
  rob.updateWorldMatrix(true, true);
  for (const v of vis) { const k = asm ? ease((t - v.t0) / 1) : 1; v.o.visible = !asm || t >= v.t0; v.o.parent.getWorldQuaternion(tmpQ).invert(); v.o.position.set(0, (v.o === clutch || v.o === grip ? -260 : 620) * (1 - k), 0).applyQuaternion(tmpQ); }
  cubes.forEach((c, i) => { c.visible = !asm || t >= c.t0; if (state.hold === i) { TCP.getWorldPosition(c.position); } else { c.position.copy(cubeAt(state.slots[i] || 1)); if (asm) c.position.y += 380 * (1 - ease((t - c.t0) / .9)); } });
  scene.updateMatrixWorld();
}
const proj = p => { const v = p.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
function setTime(t) {
  now = t = clamp(t, 0, END); const tour = t < A, test = t >= B; pose(t);
  // ghosting: things fade so that you can see what the words are about
  const see = tour ? win(t, 3.4, 44.8, 1.2) : 0; m.pane.opacity = tour ? lerp(.2, .035, see) : test ? lerp(.13, .04, win(t, B + 3.6, B + endRun, 1.4)) : .13; paneEdge.opacity = m.pane.opacity * 2.6;
  setOp(m.door, tour ? 1 - .93 * win(t, 33.6, 43, 1) : t < B ? 1 - .93 * win(t, A + 5.2, A + 9.4, .8) : 1); doorG.visible = m.door.opacity > .08;
  setOp(m.plate, tour ? 1 - .72 * win(t, 29.8, 34, 1) : 1);
  for (const n in beams) { const full = state.slots.includes(+n) && cubes.some((c, i) => state.slots[i] == n && c.visible); beams[n].material.opacity = full ? .0 : .75 * (tour ? win(t, 25, 29.6) : t > A + 27 ? 1 : 0); }
  const running = test && t > B + 3.1 && t < B + endRun; lamp.g.emissiveIntensity = running ? 1.6 : .12; lamp.y.emissiveIntensity = running ? .08 : .9; lamp.r.emissiveIntensity = .05;
  const light = !tour; scene.background = light ? bgL : bgD; document.body.classList.toggle('light', light); stage.style.background = light ? '#dde1e4' : '#1a1d25'; $('fade').style.background = light ? '#dde1e4' : '#1a1d25';
  $('fade').style.opacity = Math.max(1 - ease(t / .5), t < A ? ease((t - A + .5) / .5) : 1 - ease((t - A) / .5), t < B ? t > A ? ease((t - B + .4) / .4) : 0 : 1 - ease((t - B) / .4));
  gl.toneMappingExposure = light ? .92 : .74; floor.material.opacity = light ? .22 : .5;
  aim(t); drawHmi(t, state, joints); gl.render(scene, cam);
  // caption and leader lines
  let c = caps.find(c => t >= c.a && t < c.b), txt = c, op = c ? win(t, c.a, c.b, .3) : 0;
  if (test && !c && state.step) { const [h, s] = WORDS[state.step[0]](state.step[1]); txt = { h, s }; op = 1; }
  if (txt && lastCap !== txt.h + txt.s) { lastCap = txt.h + txt.s; $('ct').textContent = txt.h; $('cs').textContent = txt.s; }
  cap.style.opacity = op; let s = ''; const film = document.body.classList.contains('film'), sw = film ? 2.6 : 1.4, dot = film ? 7 : 4;
  if (tour && c) {
    const a = stage.getBoundingClientRect(), r = $('cs').getBoundingClientRect(), x0 = r.left - a.left, x1 = r.right - a.left, y = r.bottom - a.top, k = ease((t - c.a) / .6);
    if (c.at) { const [px, py] = proj(c.at()), k2 = ease((t - c.a - .3) / .6); s = `<g stroke="#f3f4f6" stroke-width="${sw}" fill="#f3f4f6" opacity="${op}"><path d="M${x0} ${y}H${lerp(x0, x1, k)}"/>${k2 > 0 ? `<path d="M${x1} ${y}L${lerp(x1, px, k2)} ${lerp(y, py, k2)}"/><circle cx="${lerp(x1, px, k2)}" cy="${lerp(y, py, k2)}" r="${dot}" stroke="none"/>` : ''}</g>`; }
  }
  const nar = W < 700;
  for (const h of chips) { const o = nar && h.nx === null ? 0 : win(t, h.a, h.b, .3); h.el.hidden = o <= 0; if (o <= 0) continue; h.el.style.opacity = o; const w = h.el.offsetWidth, hh = h.el.offsetHeight, x = clamp((nar ? h.nx : W < 1000 && h.x < .3 ? .02 : h.x) * W, 6, W - w - 6), y = (nar ? h.ny : h.y) * H; h.el.style.transform = `translate(${x}px,${y}px)`; const [px, py] = proj(h.at()), ex = px > x + w / 2 ? x + w : x; s += `<g stroke="#15181d" stroke-width="${sw}" fill="#fff" opacity="${o}"><path d="M${ex} ${y + hh / 2}L${px} ${py}"/><circle cx="${px}" cy="${py}" r="${dot}"/></g>`; }
  svg.innerHTML = s;
  const auto = test && t > B + 4 && t < B + endRun && W >= 1000, on = test && (manualScreen ?? auto); $('hmi').style.display = on ? 'block' : 'none'; $('scr').hidden = !test; $('scr').setAttribute('aria-pressed', on);
  ui();
}

/* ---------- controls ---------- */
const chap = [['Inside', 0, A], ['Assembly', A, B], ['Test run', B, END]]; let playing = false, prev = 0;
$('chs').innerHTML = chap.map(([n], i) => `<label class="ch"><span>${n}</span><input type="range" id="ch${i}" min="0" max="1" step="0.001" value="0" aria-label="${n}, position"></label>`).join('');
const inp = chap.map((_, i) => $('ch' + i));
function ui() { chap.forEach(([, a, b], i) => { const p = clamp((now - a) / (b - a)); if (document.activeElement !== inp[i] || playing) inp[i].value = p; inp[i].style.setProperty('--p', p * 100 + '%'); inp[i].parentNode.classList.toggle('on', now >= a && now < b); }); $('play').textContent = playing ? 'Pause' : now >= END - .01 ? 'Replay' : 'Play'; $('reset').hidden = !(drag.az || drag.el || drag.z !== 1); }
inp.forEach((e, i) => e.addEventListener('input', () => { const [, a, b] = chap[i]; setTime(Math.min(a + e.value * (b - a), b - (i < 2 ? .01 : 0))); }));
const play = on => { if (on && now >= END - .01) now = 0; playing = on; prev = performance.now(); ui(); if (on) requestAnimationFrame(tick); };
function tick(n) { if (!playing) return; const d = Math.min(.1, (n - prev) / 1000); prev = n; if (now + d >= END) { playing = false; setTime(END); return; } setTime(now + Math.max(0, d)); requestAnimationFrame(tick); }
$('play').onclick = () => play(!playing); $('reset').onclick = () => { drag.az = drag.el = 0; drag.z = 1; setTime(now); }; $('scr').onclick = () => { manualScreen = $('scr').getAttribute('aria-pressed') !== 'true'; setTime(now); };
addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON' && e.key === ' ') return; if (e.key === ' ') { e.preventDefault(); play(!playing); } if (e.target.tagName !== 'INPUT' && /^Arrow(Left|Right)$/.test(e.key)) setTime(now + (e.key === 'ArrowLeft' ? -2 : 2)); });
const ptr = new Map(); let pinch = 0;
stage.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); pinch = 0; });
stage.addEventListener('pointermove', e => { const o = ptr.get(e.pointerId); if (!o) return; if (ptr.size === 1) { drag.az -= (e.clientX - o[0]) * .3; drag.el = clamp(drag.el + (e.clientY - o[1]) * .25, -60, 80); } ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) drag.z = clamp(drag.z * pinch / d, .4, 2); pinch = d; } if (!playing) setTime(now); });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
stage.addEventListener('wheel', e => { e.preventDefault(); drag.z = clamp(drag.z * Math.exp(e.deltaY * .001), .4, 2); if (!playing) setTime(now); }, { passive: false });
function size() { W = stage.clientWidth || 1; H = stage.clientHeight || 1; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); setTime(now); }
const ro = new ResizeObserver(size); ro.observe(stage);
$('load').remove(); size();
window.WS = { setTime, pose, play, A, B, END, caps, chips, segs, ik, kuka, HOME, TCP, j2, j3, j5, rob, cubes, forkA, get state() { return state; }, get joints() { return joints; }, get now() { return now; }, proj, T };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ now }));
const go = d => { if (d?.now) { setTime(d.now); return; } if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !location.search.includes('film')) play(true); else setTime(2); };
hot?.ready ? hot.ready(go) : go(hot?.data);
}
