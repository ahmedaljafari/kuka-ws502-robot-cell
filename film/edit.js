{
const { A, B, T, ease, an, cam, cell, floor, sun } = WS, D = Math.PI / 180, q = i => document.querySelector(i), cl = x => Math.min(1, Math.max(0, x)), tr0 = T;
const st = new T.Group(), bd = PCB(); st.position.set(0, 3000, 0); st.add(bd.g); WS.scene.add(st); const mt = PCB.mount();
// clip: start, scene a>b, camera, camera, title, sub, options. Studio clips (o.s) film the bare board; cam = [x,y,z of target, azimuth, elevation, distance], board lies tilted.
const run = { pip: 1, ox: .08, nh: 1 };
const W0 = f => B + 4.6 + (f - 60) * 1.06; // the whole work cycle, one continuous take filmed by several cameras
const AX = ['Turns the whole arm', 'Leans the arm forward and back', 'Bends the elbow', 'Rolls the forearm', 'Tilts the wrist', 'Spins the gripper'];
const L3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), axis = (n, a, b) => [13 + n * 2, B + .5, B + .5, L3(a, b, n % 3 / 3), L3(a, b, (n % 3 + 1) / 3), 'Axis ' + (n + 1), AX[n], { ax: n + 1, lin: 1, pip: 2, nh: 1, ox: .04 }];
const wa = [-40, 1350, 0, 12, 7, 2500], wb = [-40, 1370, 0, 40, 9, 2350], ca = [60, 1500, 0, 22, 5, 1330], cb2 = [60, 1490, 0, 52, 7, 1180];
const C = [
 [0, 4.6, 8.5, [0, 1010, 0, 20, 8, 4700], [0, 1010, 0, 38, 10, 4200], 0, 0, { big: ['WS502', 'KUKA robot with a\ngripper circuit board', 'Concept design. This board is not part of the original WS502.'], ox: -.2, door: 1 }],
 [5, A + 14.3, A + 20.45, [-230, 1290, 0, 14, 5, 2300], [-180, 1300, 0, 44, 8, 2050], 'KUKA KR 6 R700 sixx', 'Six axes, 6 kg payload, 706.7 mm reach', { nh: 1 }],
 [10.5, A + 20.45, A + 22.5, [30, 1470, 0, 10, 2, 1080], [40, 1450, 0, 28, 3, 980], 'Pneumatic gripper', 'Protected by a collision clutch', { nh: 1 }],
 axis(0, wa, wb), axis(1, wa, wb), axis(2, wa, wb), axis(3, ca, cb2), axis(4, ca, cb2), axis(5, ca, cb2),
 [25, 0, 0, [0, 0, 0, -34, 46, 215], [0, 0, 0, -8, 56, 165], 'The bare board', '56 × 40 mm', { s: 1 }],
 [29, 0, 0, [-4, 8, 0, 26, 40, 150], [-2, 8, 0, 6, 48, 128], 'Power', '24 V comes in and becomes 3.3 V', { s: 1, g: 0 }],
 [33, 0, 0, [2, -1, 0, -24, 44, 135], [2, -1, 0, 0, 54, 112], 'Microcontroller', 'Reads every signal, with a motion sensor beside it', { s: 1, g: 1 }],
 [37, 0, 0, [-4, -9, 0, 20, 38, 150], [-4, -8, 0, -4, 50, 130], 'Signal inputs', 'Four inputs with a status light for each', { s: 1, g: 2 }],
 [41, 0, 0, [2, 1, 0, 34, 36, 185], [2, 1, 0, 12, 50, 165], 'Communication', 'CAN to the controller, USB-C for service', { s: 1, g: 3 }],
 [45, 0, 0, [0, 0, 0, 8, 58, 215], [0, 0, 0, -6, 64, 200], 0, 0, { s: 1, g: 4, chips: 1, ox: 0 }],
 [49, 11, 11.8, [70, 1500, 0, 58, 10, 620], [60, 1497, 0, 80, 7, 470], 'Onto the gripper', 'Bracket, board and clear cover', { mount: 1 }],
 [54, 11.8, 12.6, [64, 1492, 0, 104, 3, 270], [64, 1486, 0, 84, 5, 235], 'Live status lights', 'Closed, cube held, clutch in place', { lv: 1 }],
 [57, B + 1, B + 3.8, [720, 1625, 150, 76, 3, 900], [720, 1630, 150, 84, 2, 780], 'Automatic mode', 'The operator starts the 4Block program', { exp: .76, ox: -.2 }],
 [60, W0(60), W0(63.3), [110, 1160, 0, 80, 9, 1350], [130, 1120, -20, 68, 10, 1100], 'Pick', 'The board sees the gripper close on the cube', run],
 [63.3, W0(63.3), W0(66.5), [240, 1130, -70, 88, 9, 1000], [250, 1085, -70, 72, 12, 800], 'Place', 'The cube signal goes off when the fingers open', run],
 [66.5, W0(66.5), W0(69.7), [40, 1190, 0, -4, 9, 2150], [60, 1170, 0, 14, 11, 1900], 'Second cube', 'From rack 2 to rack 3', run],
 [69.7, W0(69.7), W0(72.5), [150, 1110, 0, 62, 18, 1350], [150, 1090, 0, 76, 20, 1200], 'Second cube', 'Each cube moves on by one place', run],
 [72.5, W0(72.5), W0(76.3), [180, 1080, 0, 96, 12, 1050], [190, 1070, 0, 72, 16, 950], 'Third cube', 'The clutch signal stays on: no collision', run],
 [76.3, W0(76.3), W0(80), [60, 1180, 0, 14, 30, 2250], [40, 1190, 0, 34, 20, 2050], 'Job done', 'Three cubes moved, one place always free', run],
 [80, B + 26, B + 29, [0, 1010, 0, 46, 12, 4100], [0, 1010, 0, 28, 8, 4800], 0, 0, { big: ['WS502', 'With a gripper board\nKUKA KR 6 R700 sixx', 'Concept board on an unofficial 3D model. Some dimensions are estimated.'], ox: -.2, door: 1 }],
];
const bgc = (a, b, c) => { const g = document.createElement('canvas'); g.width = 1024; g.height = 576; const k = g.getContext('2d'), r = k.createRadialGradient(560, 270, 20, 540, 300, 640); r.addColorStop(0, a); r.addColorStop(.55, b); r.addColorStop(1, c); k.fillStyle = r; k.fillRect(0, 0, 1024, 576); const t = new T.CanvasTexture(g); t.encoding = T.sRGBEncoding; return t; };
const BG = bgc('#3a404c', '#1d2028', '#0b0c10'), BS = bgc('#4a505c', '#252932', '#0d0e12');
document.body.classList.add('film', 'wide'); let cur, u = 0, ft = 0;
st.rotation.x = 0; // the board stands in XY and the camera looks from elevation: tilt it back so it lies like on a bench
st.rotation.x = -Math.PI / 2;
const st3 = v => [v[0], 3000 + v[2], -v[1]]; // board coordinates to world
const sig = t => { const s = WS.robotAt(t); return [s.g < .02, s.g > .98, s.hold >= 0, true]; };
window.FAIM = () => {
  const [, , , a, b, , , o = {}] = cur, W = innerWidth, H = innerHeight, e = o.lin ? u : u + (ease(u) - u) * .45, v = a.map((x, i) => i === 5 ? Math.exp(Math.log(x) + (Math.log(b[5]) - Math.log(x)) * e) : x + (b[i] - x) * e), az = v[3] * D, el = v[4] * D, c = o.s ? st3(v) : v;
  cam.fov = 26; cam.near = o.s ? 10 : 20; cam.aspect = W / H; cam.position.set(c[0] + v[5] * Math.sin(az) * Math.cos(el), c[1] + v[5] * Math.sin(el), c[2] + v[5] * Math.cos(az) * Math.cos(el)); cam.lookAt(c[0], c[1], c[2]); cam.setViewOffset(W, H, W * (o.ox ?? (cur[5] ? -.09 : 0)), 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  PCB.led(o.s ? (o.g >= 2 ? [0, 1, 2, 3].map(i => o.g > 2 || ft > cur[0] + 2.4 + i * .3) : [0, 0, 0, 0]) : o.mount ? [0, 0, 0, 0].map((_, i) => ft > cur[0] + 3.9 && sig(WS.now)[i]) : sig(WS.now));
};
const tight = (x, y, z, r) => { const c = sun.shadow.camera; sun.target.position.set(x, y, z); sun.position.set(x + (r < 300 ? 260 : 900), y + 3200, z + (r < 300 ? 900 : 2300)); Object.assign(c, { left: -r, right: r, top: r, bottom: -r }); c.updateProjectionMatrix(); sun.shadow.normalBias = r < 100 ? .06 : r < 300 ? .4 : 3; sun.shadow.bias = r < 300 ? -.0002 : -.0004; sun.target.updateMatrixWorld(); };
const lab = [['24 V and CAN', 'J1', .1, .2], ['Voltage regulator', 'U1', .36, .08], ['Inductor', 'L1', .62, .08], ['USB-C', 'J2', .82, .36], ['Motion sensor', 'U4', .82, .56], ['Cube and clutch inputs', 'J4', .7, .9], ['Gripper inputs', 'J3', .28, .9], ['Status lights', 'D12', .06, .62], ['CAN driver', 'U3', .06, .4], ['Microcontroller', 'U2', .82, .74]];
function panel(t) { const k = q('#pip').getContext('2d'), F = (s, x, y, f, c = '#fff', w = 600) => { k.font = `${w} ${f}px "IBM Plex Sans",sans-serif`; k.fillStyle = c; k.textBaseline = 'middle'; k.fillText(s, x, y); }; k.fillStyle = '#12151b'; k.fillRect(0, 0, 1000, 560); F('Gripper board', 40, 52, 40); F('simulated signals', 660, 54, 30, '#9aa3af', 400); const v = sig(t);
  [['Open', '#3ddc6b'], ['Closed', '#3ddc6b'], ['Cube held', '#46a9ff'], ['Clutch OK', '#3ddc6b']].forEach(([n, c], i) => { const y = 150 + i * 108; k.fillStyle = v[i] ? c : '#39404b'; k.beginPath(); k.arc(62, y, 19, 0, 7); k.fill(); F(n, 104, y, 36, v[i] ? '#fff' : '#9aa3af', 500); k.strokeStyle = '#2a303a'; k.lineWidth = 2; k.beginPath(); k.moveTo(340, y + 28); k.lineTo(960, y + 28); k.stroke(); k.strokeStyle = c; k.lineWidth = 5; k.beginPath(); for (let j = 0; j <= 155; j++) { const s = sig(Math.max(B, t - 9 * (1 - j / 155)))[i], yy = y + (s ? -26 : 26); j ? k.lineTo(340 + j * 4, yy) : k.moveTo(340, yy); } k.stroke(); }); }
const wave = k => Math.sin(2 * Math.PI * k) * Math.sin(Math.PI * k) ** 2 / .65, AMP = [36, 14, 20, 48, 42, 90]; // degrees each axis swings either way
const rings = (() => { const { rob, j2, j3, j5 } = WS, j4 = j5.parent, j6 = WS.TCP.parent, mt = new T.MeshBasicMaterial({ color: 0x4fd0ff, toneMapped: false }), R = (p, r, x, y, z, ax) => { const o = new T.Mesh(new T.TorusGeometry(r, 3.2, 14, 96), mt); if (ax === 'y') o.rotation.x = Math.PI / 2; if (ax === 'x') o.rotation.y = Math.PI / 2; o.position.set(x, y, z); o.visible = false; p.add(o); return o; };
  return [R(rob, 118, 0, 208, 0, 'y'), R(j2.parent, 88, 25, 400, 110, 'z'), R(j3, 68, 0, 2, 94, 'z'), R(j4, 66, 215, 0, 0, 'x'), R(j5, 48, 0, 0, 54, 'z'), R(j6, 52, 71, 0, 0, 'x')]; })();
function angles(n) { const k = q('#pip').getContext('2d'), a = WS.kuka(WS.joints), F = (s, x, y, f, c = '#fff', w = 600, al = 'left') => { k.font = `${w} ${f}px "IBM Plex Sans",sans-serif`; k.fillStyle = c; k.textAlign = al; k.textBaseline = 'middle'; k.fillText(s, x, y); k.textAlign = 'left'; }; k.fillStyle = '#12151b'; k.fillRect(0, 0, 1000, 560); F('Joint angles', 40, 52, 40); F('simulated', 960, 54, 30, '#9aa3af', 400, 'right');
  a.forEach((v, i) => { const y = 132 + i * 74, on = i === n - 1, m = 520; F('A' + (i + 1), 40, y, 36, on ? '#fff' : '#9aa3af'); k.fillStyle = '#2a303a'; k.fillRect(150, y - 9, 740 - 0, 18); k.fillStyle = on ? '#4fd0ff' : '#5b6472'; const w = v / 180 * 370; k.fillRect(Math.min(m, m + w), y - 9, Math.abs(w), 18); k.fillStyle = '#9aa3af'; k.fillRect(m - 1.5, y - 16, 3, 32); k.fillStyle = '#12151b'; k.fillRect(815, y - 30, 180, 60); F(v.toFixed(0).replace(/^-0$/, '0') + '°', 960, y, 36, on ? '#fff' : '#9aa3af', 600, 'right'); }); }
window.FILM = f => {
  let i = C.length - 1; while (i && C[i][0] > f) i--; cur = C[i]; ft = f; const s = cur[0], e = i + 1 < C.length ? C[i + 1][0] : 85, o = cur[7] || {}, L = e - s, t = f - s; u = cl(t / L); window.FEXP = o.exp || (o.s ? .7 : .86); window.FBG = o.s ? BS : BG;
  cell.visible = !o.s; floor.visible = !o.s; st.visible = !!o.s; for (const d of FDOOR) d.children.forEach(c => c.visible = !!o.door); WS.hand.children.forEach(c => c.visible = !o.nh && !o.mount && !o.lv);
  if (o.s) { tight(0, 3000, 0, 48); for (const c of bd.cs) { const g = c.p.g, now = g < o.g || o.g === 4; let k = now ? 1 : 0; if (g === o.g) { const n = bd.cs.filter(x => x.p.g === g), j = n.indexOf(c); k = ease((t - .35 - j / n.length * 1.9) / .7); } c.o.visible = k > 0; c.o.position.z = (1 - k) * 34; } }
  else if (o.mount || o.lv) tight(50, 1480, 0, 290); else tight(0, 700, 0, 1600);
  const mk = (d, z, x) => { const k = o.mount ? ease((t - d) / .9) : 1; x.visible = f >= 49 && k > 0; x.position.z = (1 - k) * z; }; mk(.3, 120, mt.br); mk(1.1, 150, mt.bd); mk(2, 150, mt.cv); mk(2.7, 120, mt.sc); mt.cb.visible = f >= 54 || (o.mount && t > 3.5);
  const s0 = cur[1] + (cur[2] - cur[1]) * u; window.FQ = o.ax ? q => q.map((x, n) => x + (n === o.ax - 1 ? AMP[n] * D * wave(u) : 0)) : null; rings.forEach((r, n) => r.visible = o.ax === n + 1);
  WS.setTime(o.s ? 11 : Math.min(WS.END, s0));
  if (o.pip === 1) panel(s0); else if (o.pip) angles(o.ax);
  const inn = (a, d = .5) => ease((t - a) / d), out = ease((L - t) / .25), tx = q('#txt'), big = q('#big');
  tx.style.display = cur[5] ? 'block' : 'none'; if (cur[5]) { q('#txt h2').textContent = cur[5]; q('#txt p').textContent = cur[6]; q('#bar').style.transform = `scaleX(${inn(.1)})`; for (const [n, d] of [['h2', .15], ['p', .3]]) { const x = q('#txt ' + n); x.style.opacity = inn(d); x.style.transform = `translateY(${(1 - inn(d, .6)) * 22}px)`; } tx.style.opacity = out; }
  big.style.display = o.big ? 'block' : 'none'; if (o.big) { const d0 = i ? .25 : .9; ['h1', 'p', 'small'].forEach((n, j) => { const x = q('#big ' + n); x.textContent = o.big[j] || ''; x.style.opacity = inn(d0 + j * .3, .7); x.style.transform = `translateX(${(1 - inn(d0 + j * .3, .9)) * -36}px)`; }); big.style.opacity = i === C.length - 1 ? 1 : out; }
  const pip = q('#pip'); pip.style.display = o.pip ? 'block' : 'none'; if (o.pip) { const p = s === 60 || s === 13 ? inn(.1, .7) : 1; pip.style.opacity = p; pip.style.transform = `translateY(${(1 - p) * 50}px)`; }
  let l = ''; if (o.chips) lab.forEach(([n, r, x, y], j) => { const a = Math.min(inn(.15 + j * .1, .4), out), p = PCB.P.find(p => p.ref === r), v = bd.g.localToWorld(new T.Vector3(p.x, p.y, 2)).project(cam), px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight, w = n.length * 13.4 + 36, X = x * innerWidth, Y = y * innerHeight, ex = Math.min(X + w, Math.max(X, px)), ey = Math.abs(ex - px) < 1 ? (py > Y ? Y + 46 : Y) : Y + 23; l += `<g opacity="${a}"><path d="M${ex} ${ey}L${px} ${py}" stroke="#fff" stroke-width="2.4"/><circle cx="${px}" cy="${py}" r="7" fill="#ff6a13" stroke="#fff" stroke-width="2"/><rect x="${X}" y="${Y}" width="${w}" height="46" rx="4" fill="#f4f5f7"/><text x="${X + w / 2}" y="${Y + 31}" text-anchor="middle" fill="#14171c">${n}</text></g>`; }); q('#ln').innerHTML = l;
  q('#blk').style.opacity = Math.max(1 - ease(f / 1), ease((f - 83.6) / 1.2));
};
FILM(0);
}
