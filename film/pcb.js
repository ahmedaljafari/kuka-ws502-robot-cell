// Concept gripper board, 56 x 40 mm. Local axes: X right, Y up, Z out of the board. One part list drives pads, silkscreen and 3D bodies.
{
const { T, box, cyl, rbox, tube, mesh, grp, M, m, rshape } = WS; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const W = 56, H = 40, P = [];
const add = (g, ref, kind, x, y, o = {}) => P.push({ g, ref, kind, x, y, r: 0, ...o });
// g = assembly group: 0 power, 1 brain, 2 inputs, 3 communication
add(0, 'J1', 'mf', -13, 13.8); add(0, 'D1', 'sma', -3.5, 16.6); add(0, 'U1', 'so8', -2, 10.6, { t: 'BUCK' }); add(0, 'L1', 'ind', 7, 11.2); add(0, 'D2', 'sma', 6, 17.2);
[[13.2, 13.6], [13.2, 11.4], [13.2, 9.2]].forEach(([x, y], i) => add(0, 'C' + (i + 1), 'c8', x, y)); [[-6.6, 6.8], [-4.4, 6.8], [-2.2, 6.8], [0, 6.8], [2.2, 6.8]].forEach(([x, y], i) => add(0, (i % 2 ? 'R' : 'C') + (i + 4), i % 2 ? 'r' : 'c', x, y, { r: 1 }));
add(1, 'U2', 'qfp', 0, -.6, { t: 'MCU' }); add(1, 'Y1', 'xt', -8.2, 1.6); add(1, 'SW1', 'sw', 9.4, 4.4); [[-8.8, -1.6], [-8.8, -3.4], [6.6, -3.6], [6.6, -1.8], [6.6, 0], [-4, -6.6], [-1.8, -6.6], [.4, -6.6], [2.6, -6.6]].forEach(([x, y], i) => add(1, 'C' + (10 + i), 'c', x, y, { r: i > 4 }));
add(1, 'U4', 'lga', 12, -2.4, { t: 'IMU' }); [[12, .8], [15, -2.4]].forEach(([x, y], i) => add(1, 'C' + (20 + i), 'c', x, y, { r: i }));
for (let i = 0; i < 4; i++) { add(2, 'U' + (6 + i), 'opt', -15.6 + i * 6.6, -9.8); add(2, 'R' + (30 + i), 'r', -12.4 + i * 6.6, -9.8, { r: 1 }); }
add(2, 'J3', 'jst', -8.5, -16.2, { n: 6, s: 'GRIPPER' }); add(2, 'J4', 'jst', 10, -16.2, { n: 4, s: 'CUBE+CLUTCH' });
['OPEN', 'CLOSED', 'CUBE', 'CLUTCH'].forEach((s, i) => { add(2, 'D' + (10 + i), 'led', -25.4, 7.4 - i * 4, { led: i, s }); });
add(3, 'U3', 'so8', -15.4, 2.2, { t: 'CAN' }); add(3, 'J2', 'usb', 24.2, 1); add(3, 'U5', 'sot', 17.6, 3.4); add(3, 'R40', 'r', 17.6, .2); add(3, 'R41', 'r', 17.6, -1.6); add(3, 'C40', 'c', -15.4, -2.2); add(3, 'R42', 'r', -15.4, -4);
[[14, -7.6], [14, -9.4], [14, -11.2], [17.4, -7.6], [17.4, -9.4], [17.4, 8]].forEach(([x, y], i) => add(3, 'C' + (50 + i), i % 2 ? 'r' : 'c', x, y));
const row = (n, p, f) => Array.from({ length: n }, (_, i) => f((i - (n - 1) / 2) * p));
const pads = k => ({ mf: [[-1.5, 5.4, 1.5, 1.6], [1.5, 5.4, 1.5, 1.6], [-1.5, -4.9, 1.5, 1.6], [1.5, -4.9, 1.5, 1.6]], sma: [[-2, 0, 1.6, 1.8], [2, 0, 1.6, 1.8]], so8: [-2.7, 2.7].flatMap(x => row(4, 1.27, y => [x, y, 1.5, .6])), ind: [[-2.4, 0, 1.8, 4.6], [2.4, 0, 1.8, 4.6]], c8: [[-1, 0, 1, 1.3], [1, 0, 1, 1.3]], c: [[-.75, 0, .75, .85], [.75, 0, .75, .85]], r: [[-.75, 0, .75, .85], [.75, 0, .75, .85]],
  qfp: [[0, 0, 5, 5], ...[-4.1, 4.1].flatMap(a => row(12, .5, b => [[a, b, 1.1, .28], [b, a, .28, 1.1]]).flat())], xt: [[-1.1, -.8, 1.2, 1], [1.1, -.8, 1.2, 1], [-1.1, .8, 1.2, 1], [1.1, .8, 1.2, 1]], sw: [[-2.1, 0, 1, 1.4], [2.1, 0, 1, 1.4]], lga: [-1.25, 1.25].flatMap(a => row(4, .6, b => [[a, b, .7, .32]]).flat()), opt: [-2, 2].flatMap(y => row(2, 2.2, x => [x, y, .8, 1.3])),
  led: [[-.75, 0, .75, .85], [.75, 0, .75, .85]], usb: [...row(8, .8, y => [-4.2, y, 1.3, .4]), [-1.6, 4.5, 1.6, 1.1], [-1.6, -4.5, 1.6, 1.1]], sot: [[-1.1, .95, 1, .6], [-1.1, -.95, 1, .6], [1.1, 0, 1, .6]] })[k];
const padsOf = p => (p.kind === 'jst' ? [...row(p.n, 1.5, x => [x, 3.2, .7, 1.7]), [-(p.n * .75 + 1.5), -.6, 1.2, 2.4], [p.n * .75 + 1.5, -.6, 1.2, 2.4]] : pads(p.kind)).map(([x, y, w, h]) => p.r ? [p.x - y, p.y + x, h, w] : [p.x + x, p.y + y, w, h]);
/* board artwork */
const S = 44, c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const k = c.getContext('2d'), X = x => (x + W / 2) * S, Y = y => (H / 2 - y) * S;
k.fillStyle = '#7d0a14'; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#880e19'; for (const [x, y, w, h] of [[-27, 19, 24, 9], [-1, 19, 27, 13], [-27, -6, 17, 12], [9, -4, 17, 14]]) k.fillRect(X(x), Y(y), w * S, h * S);
const all = P.flatMap(p => padsOf(p).map(q => ({ p, x: q[0], y: q[1] }))); k.lineCap = k.lineJoin = 'round';
const tr = (a, b, w, col) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.min(Math.abs(dx), Math.abs(dy)); k.strokeStyle = col; k.lineWidth = w * S; k.beginPath(); k.moveTo(X(a.x), Y(a.y)); Math.abs(dx) > Math.abs(dy) ? k.lineTo(X(b.x - Math.sign(dx) * d), Y(a.y)) : k.lineTo(X(a.x), Y(b.y - Math.sign(dy) * d)); k.lineTo(X(b.x), Y(b.y)); k.stroke(); };
for (const a of all) { const n = all.filter(b => b.p !== a.p).map(b => [Math.hypot(b.x - a.x, b.y - a.y), b]).sort((u, v) => u[0] - v[0]); const b = n[Math.floor(rnd() * 5)][1]; if (Math.hypot(b.x - a.x, b.y - a.y) < 13) tr(a, b, .2, rnd() < .5 ? '#a01523' : '#ab1c2a'); }
const dot = (x, y, r, col) => { k.fillStyle = col; k.beginPath(); k.arc(X(x), Y(y), r * S, 0, 7); k.fill(); };
for (let i = 0; i < 90; i++) { const x = (rnd() - .5) * 53, y = (rnd() - .5) * 37; dot(x, y, .3, '#c39a4a'); dot(x, y, .14, '#3a0508'); }
for (const p of P) for (const [x, y, w, h] of padsOf(p)) { k.fillStyle = '#d9ab50'; k.fillRect(X(x - w / 2), Y(y + h / 2), w * S, h * S); k.fillStyle = '#ecca7c'; k.fillRect(X(x - w / 2 + w * .12), Y(y + h / 2 - h * .12), w * .76 * S, h * .5 * S); }
const HO = [[-24.6, 16.6], [24.6, 16.6], [-24.6, -16.6], [24.6, -16.6]]; for (const [x, y] of HO) dot(x, y, 3, '#d9ab50');
k.fillStyle = k.strokeStyle = '#fbeeee'; k.textAlign = 'center'; k.textBaseline = 'middle'; const tx = (s, x, y, f, r = 0) => { k.save(); k.translate(X(x), Y(y)); k.rotate(r); k.font = `600 ${f * S}px Arial`; k.fillText(s, 0, 0); k.restore(); };
const big = { mf: [10.4, 9.4], so8: [4.4, 5.6], ind: [7.4, 7.4], qfp: [8, 8], jst: 0, opt: [4.8, 3], sma: [5.4, 3] }; k.lineWidth = .14 * S;
for (const p of P) { const b = p.kind === 'jst' ? [p.n * 1.5 + 5, 6.6] : big[p.kind]; if (b) { k.strokeRect(X(p.x - b[0] / 2), Y(p.y + b[1] / 2), b[0] * S, b[1] * S); } if (p.kind === 'led') tx(p.s, p.x + 4, p.y, 1.25); else if (p.kind === 'jst') tx(p.s, p.x < 0 ? -19.2 : 20.2, -12.3, 1.05); else if (!['c', 'r'].includes(p.kind)) tx(p.ref, p.x + (b ? b[0] / 2 + 1.1 : 0), p.y + (b ? 0 : 2.9), 1); }
tx('24V  CAN', -14.6, 6.5, 1.15); tx('USB-C', 21, -5.6, 1.2); tx('WS502', 18.4, 14.4, 1.7); tx('CONCEPT', 18.4, 12.3, 1.05);
const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding; map.anisotropy = 16;
/* materials */
const face = new T.MeshStandardMaterial({ map, roughness: .42, metalness: .12 }), edge = M(0x7d1018, .6), gold = M(0xe0b04e, .3, .9), tin = M(0xd2d5d8, .28, .95), ic = M(0x1b1c1f, .55), cer = M(0xb08d62, .5), cream = M(0xf1ead2, .55), dark = M(0x0f1012, .5);
const label = (p, s, w, x, y, z) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const k = c.getContext('2d'); k.fillStyle = '#c9ccd0'; k.font = '600 74px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(s, 128, 50); const t = new T.CanvasTexture(c); t.anisotropy = 8; const o = mesh(new T.PlaneGeometry(w, w * .375), new T.MeshStandardMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), p, x, y, z); o.castShadow = false; };
const ledM = [0x35ff6a, 0x35ff6a, 0x38a8ff, 0x35ff6a].map(e => new T.MeshStandardMaterial({ color: 0xe9f2ea, roughness: .3, emissive: e, emissiveIntensity: 0 }));
const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const k = gc.getContext('2d'), r = k.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.2, '#fff9'); r.addColorStop(1, '#fff0'); k.fillStyle = r; k.fillRect(0, 0, 128, 128); }
const LC = [0x18ff50, 0x18ff50, 0x2090ff, 0x18ff50], glowM = LC.map(color => new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), color, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
const body = (g, p) => { const B = (mat, w, h, d, x = 0, y = 0, z = 0) => box(g, mat, w, h, d, x, y, z + d / 2); switch (p.kind) {
  case 'mf': B(dark, 9.6, 8.6, 8.4, 0, 0, .2); B(ic, 4, 1.4, 3, 0, 4.9, 5); for (const x of [-2.1, 2.1]) for (const z of [2.4, 6]) { B(edge, 0.01, .01, .01); const h = box(g, M(0x000000, .9), 2.8, .1, 2.6, x, 4.34, z); box(g, gold, .7, .2, .7, x, 4.4, z); } for (const x of [-1.5, 1.5]) B(tin, .9, 2, .5, x, -5); break;
  case 'sma': B(ic, 4.2, 2.5, 2, 0, 0, .1); B(tin, 5, 1.4, .4); B(tin, .4, 2.5, .02, -1.4, 0, 2.1); break;
  case 'so8': case 'opt': { const v = p.kind === 'opt', w = v ? 4 : 3.9, h = v ? 2.7 : 4.9; B(ic, w, h, 1.4, 0, 0, .15); if (v) for (const y of [-2, 2]) for (const x of [-1.1, 1.1]) B(tin, .42, 1.3, .3, x, y * .92); else for (const x of [-2.6, 2.6]) for (let i = 0; i < 4; i++) B(tin, 1.3, .42, .3, x, (i - 1.5) * 1.27); cyl(g, m.gry, .28, .28, .03, -w / 2 + .7, h / 2 - .7, 1.56, 'z', 16); if (p.t) label(g, p.t, 3, 0, 0, 1.57); break; }
  case 'ind': rbox(g, M(0x3a3d42, .7), 6.6, 6.6, 3.6, .7, 0, 0, 1.9); label(g, '220', 3.6, 0, 0, 3.72); for (const x of [-3.2, 3.2]) B(tin, .5, 4, 1.4, x); break;
  case 'c8': B(cer, 1.2, 1.25, 1.1); for (const x of [-.8, .8]) B(tin, .45, 1.27, 1.12, x); break;
  case 'c': B(cer, .9, .8, .75); for (const x of [-.62, .62]) B(tin, .36, .82, .77, x); break;
  case 'r': B(ic, .95, .8, .42); for (const x of [-.62, .62]) B(tin, .36, .82, .44, x); break;
  case 'qfp': B(ic, 7, 7, 1.2, 0, 0, .12); for (const a of [-4, 4]) for (let i = 0; i < 12; i++) { B(tin, 1.1, .22, .22, a, (i - 5.5) * .5); B(tin, .22, 1.1, .22, (i - 5.5) * .5, a); } cyl(g, m.gry, .4, .4, .03, -2.6, 2.6, 1.33, 'z', 20); label(g, p.t, 4.6, 0, 0, 1.34); break;
  case 'xt': rbox(g, tin, 3.2, 2.5, .9, .2, 0, 0, .5); break;
  case 'sw': B(tin, 3.8, 3, 1.4); cyl(g, dark, .85, .85, 1, 0, 0, 1.8, 'z', 24); break;
  case 'lga': B(ic, 3, 3, .9, 0, 0, .05); label(g, p.t, 2.3, 0, 0, .97); break;
  case 'sot': B(ic, 1.4, 2.9, 1, 0, 0, .1); for (const [x, y] of [[-1, .95], [-1, -.95], [1, 0]]) B(tin, .8, .4, .25, x, y); break;
  case 'led': B(tin, 1.7, .8, .3); box(g, ledM[p.led], 1.15, .9, .5, 0, 0, .5); { const h = new T.Mesh(new T.PlaneGeometry(6, 6), glowM[p.led]); h.position.z = .95; h.renderOrder = 7; g.add(h); } break;
  case 'usb': rbox(g, tin, 7.4, 8.9, 3.2, .9, 0, 0, 1.7); box(g, dark, .1, 7.2, 1.7, 3.71, 0, 1.7); box(g, tin, .14, 5.6, .5, 3.74, 0, 1.7); break;
  case 'jst': { const w = p.n * 1.5 + 3; B(cream, w, 5.2, .9, 0, 0, .1); B(cream, w, 1, 4.4, 0, 2.1, .1); B(cream, w, .9, 4.4, 0, -2.15, .1); for (const s of [-1, 1]) B(cream, .9, 5.2, 4.4, s * (w / 2 - .45), 0, .1); for (let i = 0; i < p.n; i++) { const x = (i - (p.n - 1) / 2) * 1.5; B(tin, .5, .5, 3.6, x, -.1, .8); B(tin, .5, 1.6, .3, x, 3.1); } break; }
} };
window.PCB = () => {
  const g = new T.Group(), s = rshape(W, H, 2.4); for (const [x, y] of HO) { const h = new T.Path(); h.absarc(x, y, 1.65, 0, Math.PI * 2, true); s.holes.push(h); }
  const geo = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 20 }), uv = geo.attributes.uv, ps = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / W + .5, ps.getY(i) / H + .5);
  geo.translate(0, 0, -1.6); mesh(geo, [face, edge], g); for (const [x, y] of HO) mesh(new T.CylinderGeometry(1.66, 1.66, 1.62, 28, 1, true).rotateX(Math.PI / 2), M(0xd9ab50, .35, .8, { side: 2 }), g, x, y, -.8);
  const cs = P.map((p, i) => { const o = grp(g, p.x, p.y, 0); if (p.r) o.rotation.z = Math.PI / 2; body(o, p); return { o, p, i }; }); g.traverse(o => o.isMesh && (o.receiveShadow = true)); return { g, cs };
};
PCB.led = v => ledM.forEach((x, i) => { x.color.setHex(v[i] ? LC[i] : 0xc9cfca); x.emissive.setHex(LC[i]); x.emissiveIntensity = v[i] ? .9 : 0; glowM[i].opacity = v[i] ? .85 : 0; }); PCB.P = P; PCB.HO = HO;
/* bracket, cover and screws on the gripper */
PCB.mount = () => {
  const { grip } = WS, h = grp(grip, 153, 24, 0); h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0)));
  const br = grp(h), bd = grp(h), cv = grp(h), sc = grp(h), red = M(0xb3121f, .42); rbox(br, red, 60, 42, 2.4, 1, 0, 0, .6); for (const [x, y] of HO) cyl(br, tin, 2.7, 2.7, 3.4, x, y, 3.4, 'z', 24);
  const b = PCB(); b.g.position.z = 6.7; bd.add(b.g);
  const gl = new T.MeshStandardMaterial({ color: 0xdff1f7, transparent: true, opacity: .16, roughness: .05, depthWrite: false }), pc = (w, hh, d, x, y, z) => { const o = box(cv, gl, w, hh, d, x, y, z); o.castShadow = false; o.renderOrder = 6; cv.add(new T.LineSegments(new T.EdgesGeometry(o.geometry), new T.LineBasicMaterial({ color: 0xcfe6ee, transparent: true, opacity: .35 }))); cv.children[cv.children.length - 1].position.copy(o.position); };
  pc(60, 42, 1.6, 0, 0, 17.2); pc(60, 1.4, 10, 0, -20.4, 11.6); for (const s of [-1, 1]) pc(1.4, 39, 10, s * 29.3, 0, 11.6);
  for (const [x, y] of HO) { cyl(sc, tin, 2.7, 2.7, 2, x, y, 19, 'z', 24); cyl(sc, dark, 1.3, 1.3, .1, x, y, 20.05, 'z', 6); cyl(sc, tin, 1.4, 1.4, 14, x, y, 11, 'z', 12); }
  const cb = grp(grip); tube(cb, m.blk, 2.6, [[132, 36, 13], [120, 46, 14], [100, 54, 10], [78, 48, 2], [62, 38, -4]]); return { h, br, bd, cv, sc, cb, b };
};
}
