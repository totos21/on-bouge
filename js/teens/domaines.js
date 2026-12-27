// Les décors de l'équitation : cinq domaines, le chemin de terre, les herbes et les obstacles. Rien n'est téléchargé.
import { THREE, V, cyl, box, plane, canvasTex, clamp, lerp } from './engine.js';
import { std, once, rnd, noise, fbm, barkMat, endMat, flakes } from './real.js';
import { pbrTex, paint } from './mats.js';
import { join, part } from './gear.js';
import { forest, sea, mapleMat } from './nature.js';
import { PAYS, decor, groundMat, put, many, seat, solo, pierres, arbres, bord, chalet, vache, cactus, poteau, chateauEau, gable, matte, stone, st } from './pays.js';
import { hill } from './circuits.js';
import { WIDE } from './parcours.js';

const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8), PI = Math.PI;
// ---------- objets ----------
// longère normande à colombages, toit d'ardoise
function longere() {
  const L = [[box(15, 1.1, 7, 0), '#b8ab96', [0, 0.4, 0]], [box(14.8, 3.2, 6.8, 0), '#efe6d2', [0, 2.4, 0]], [gable(6.8, 3.6, 14.8).rotateY(PI / 2), '#e9dfc9', [0, 4, 0]]]; for (const s of [-1, 1]) L.push([box(15.8, 0.24, 5.4, 0), '#5d6470', [0, 5.55, s * 1.95], [s * 0.81, 0, 0]]);
  for (const f of [-1, 1]) { for (let x = -7; x <= 7; x += 1) L.push([box(0.2, 3.2, 0.08, 0), '#5a3a24', [x, 2.4, f * 3.43]]); for (const y of [1, 2.5, 3.95]) L.push([box(14.8, 0.2, 0.09, 0), '#5a3a24', [0, y, f * 3.43]]); for (const x of [-6.5, -3.5, 3.5, 6.5]) L.push([box(0.16, 1.9, 0.07, 0), '#5a3a24', [x, 1.75, f * 3.43], [0, 0, x > 0 ? 0.6 : -0.6]]); for (const x of [-5, -2, 2, 5]) { L.push([box(1.1, 1.15, 0.12, 0), '#23313b', [x, 3.2, f * 3.42]]); for (const s of [-1, 1]) L.push([box(0.4, 1.2, 0.1, 0), '#2f5f8a', [x + s * 0.8, 3.2, f * 3.47]]); } L.push([box(1.2, 2.3, 0.12, 0), '#2f5f8a', [0, 1.6, f * 3.44]]); }
  L.push([box(0.9, 2.2, 0.9, 0), '#a4553c', [4.5, 7.4, 0]], [box(0.9, 2.2, 0.9, 0), '#a4553c', [-5, 7.4, 0]]); return join(L);
}
// cabane de gardian : murs blancs, toit de roseaux
const cabane = () => join([[box(5, 2.3, 9, 0), '#f6f2e8', [0, 1, 0]], [gable(5, 2.7, 9), '#f2ecdf', [0, 2.1, 0]], ...[-1, 1].map(s => [box(4.4, 0.42, 10, 0), '#b79d6c', [s * 1.6, 3.5, 0], [0, 0, -s * 0.83]]), [cyl(0.35, 0.35, 10, 8).rotateX(PI / 2), '#f4efe4', [0, 5, 0]], [box(1, 1.9, 0.1, 0), '#3f7fa8', [0, 1, 4.52]], [box(0.8, 0.8, 0.1, 0), '#2a3a44', [1.7, 1.4, 4.52]], [box(0.8, 0.8, 0.1, 0), '#2a3a44', [-1.7, 1.4, 4.52]]]);
// cabane en rondins
function rondins() {
  const L = [[box(8, 0.8, 6.6, 0), '#8f8a82', [0, 0.1, 0]], [gable(8, 2.9, 6.2), '#7c5230', [0, 3.5, 0]]]; for (let i = 0; i < 9; i++) { const y = 0.7 + i * 0.35; for (const s of [-1, 1]) L.push([cyl(0.19, 0.19, 8.6, 8).rotateZ(PI / 2), i % 2 ? '#8b5c36' : '#7a4f2d', [0, y, s * 3.1]], [cyl(0.19, 0.19, 6.8, 8).rotateX(PI / 2), i % 2 ? '#80542f' : '#8b5c36', [s * 3.9, y + 0.17, 0]]); }
  for (const s of [-1, 1]) L.push([box(5.6, 0.24, 8.2, 0), '#3d5a45', [s * 2.35, 4.85, 0], [0, 0, -s * 0.63]]); for (const f of [-1, 1]) for (const x of [-2.4, 2.4]) L.push([box(1.3, 1.1, 0.1, 0), '#ffdc92', [x, 2.2, f * 3.3]], [box(1.5, 0.12, 0.14, 0), '#4b2f1c', [x, 2.82, f * 3.3]]); L.push([box(1.2, 2.1, 0.12, 0), '#a8321f', [0, 1.5, 3.31]], [box(1, 3.4, 1, 0), '#8a857c', [2.6, 5.6, -1]]); return join(L);
}
// grange rouge du ranch
function grange() {
  const L = [[box(11, 5, 16, 0), '#a5301f', [0, 2.3, 0]], [gable(11, 2.6, 16), '#a5301f', [0, 4.8, 0]]]; for (const s of [-1, 1]) L.push([box(6.5, 0.25, 17, 0), '#6d7176', [s * 2.95, 6.25, 0], [0, 0, -s * 0.442]]); for (let z = -7.8; z <= 7.8; z += 0.78) for (const s of [-1, 1]) L.push([box(0.05, 5, 0.06, 0), '#7f2214', [s * 5.52, 2.3, z]]);
  for (const f of [-1, 1]) { L.push([box(4, 3.8, 0.1, 0), '#8a2415', [0, 1.8, f * 8.02]]); for (const s of [-1, 1]) L.push([box(0.24, 3.9, 0.14, 0), '#f1ece0', [s * 2, 1.8, f * 8.05]], [box(0.2, 4.9, 0.13, 0), '#f1ece0', [s * 0.98, 1.8, f * 8.05], [0, 0, s * 0.46]]); L.push([box(4.2, 0.24, 0.14, 0), '#f1ece0', [0, 3.75, f * 8.05]], [box(1.5, 1.3, 0.12, 0), '#20262b', [0, 5.6, f * 8.03]]); } return join(L);
}
const eolienne = () => { const L = [[cyl(0.16, 0.16, 0.5, 10).rotateX(PI / 2), '#8c949b', [0, 11.2, 0.4]], [box(0.05, 1.3, 1.7, 0), '#b9402c', [0, 11.2, -1.6]]]; for (const x of [-1, 1]) for (const z of [-1, 1]) L.push([cyl(0.05, 0.07, 11.4, 6), '#7b6a55', [x * 0.75, 5.5, z * 0.75], [z * -0.12, 0, x * 0.12]]); for (let y = 1.5; y < 10; y += 1.7) L.push([box(2.6 - y * 0.2, 0.07, 2.6 - y * 0.2, 0), '#7b6a55', [0, y, 0]]); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; L.push([box(0.36, 1.45, 0.03, 0), '#c5cbd0', [Math.cos(a) * 1.05, 11.2 + Math.sin(a) * 1.05, 0.62], [0.25, 0, a - PI / 2]]); } return join(L); };
const flamant = () => join([[capsule(0.2, 0.34), '#f0a0a4', [0, 1.05, 0], [PI / 2 - 0.25, 0, 0]], [cyl(0.02, 0.02, 0.95, 5), '#e58b8b', [0.06, 0.45, 0.04]], [cyl(0.02, 0.02, 0.95, 5), '#e58b8b', [-0.06, 0.45, -0.02]], [cyl(0.035, 0.05, 0.5, 6), '#f4b0b2', [0, 1.35, -0.33], [-0.4, 0, 0]], [cyl(0.03, 0.035, 0.4, 6), '#f4b0b2', [0, 1.75, -0.36], [0.35, 0, 0]], [new THREE.SphereGeometry(0.07, 8, 6), '#f4b0b2', [0, 1.95, -0.32]], [box(0.05, 0.06, 0.16, 0), '#2a2426', [0, 1.88, -0.45], [0.7, 0, 0]]]);
const cheval = (c, m) => join([[capsule(0.33, 0.95), c, [0, 1.15, 0], [PI / 2, 0, 0]], [capsule(0.17, 0.6), c, [0, 1.25, -0.95], [-1.0, 0, 0], [0.8, 1, 1]], [capsule(0.12, 0.34), c, [0, 0.95, -1.45], [-2.3, 0, 0], [0.85, 1, 1]], [box(0.05, 0.6, 0.18, 0), m, [0, 1.45, -0.9], [-1.0, 0, 0]], [capsule(0.06, 0.6), m, [0, 0.95, 0.88], [0.15, 0, 0]], ...[-1, 1].flatMap(s => [-0.55, 0.55].map(z => [cyl(0.075, 0.05, 1, 7), c, [s * 0.2, 0.45, z]]))]);
const drapeau = (c) => join([[cyl(0.03, 0.03, 2.2, 6), '#f2f2ee', [0, 1.1, 0]], [box(0.6, 0.38, 0.03, 0), c, [0.32, 1.95, 0]]]);
const tente = () => join([[box(5, 0.1, 5, 0), '#d9d4c8', [0, 0, 0]], ...[-1, 1].flatMap(x => [-1, 1].map(z => [cyl(0.05, 0.05, 2.6, 6), '#e8e8e4', [x * 2.4, 1.3, z * 2.4]])), [new THREE.CylinderGeometry(0.05, 3.7, 1.7, 4).rotateY(PI / 4), '#fbfaf5', [0, 3.4, 0]], [box(5.1, 0.4, 5.1, 0), '#ffffff', [0, 2.5, 0]]]);

// clôture le long du chemin : poteaux et lisses qui suivent le relief. rails : hauteurs ; par : longueur d'un panneau
function cloture(w, k, d, { col = '#f3f1ea', rails = [0.55, 1.05], r = 0.055, pas = 3, sides = [-1, 1], every = null } = {}) {
  const T = k.T, P = [], R = [], o = new THREE.Object3D(); for (const e of sides) { let a = null; for (let s = 0; s <= T.len; s += pas) { const q = T.at(s, e * d), y = k.y(q.x, q.z), ok = k.T.near(q.x, q.z)[0] > d - 1.2 && (!every || every(s, e)); if (ok) { o.rotation.set(0, Math.atan2(-q.tx, -q.tz), 0); o.position.set(q.x, y + 0.5, q.z); o.scale.set(1, 1, 1); o.updateMatrix(); P.push(o.matrix.clone()); if (a) for (const h of rails) { const dx = q.x - a.x, dy = y - a.y, dz = q.z - a.z, L = Math.hypot(dx, dy, dz); o.position.set((q.x + a.x) / 2, (y + a.y) / 2 + h, (q.z + a.z) / 2); o.rotation.set(-Math.asin(dy / L), Math.atan2(dx, dz), 0, 'YXZ'); o.scale.set(1, 1, L); o.updateMatrix(); R.push(o.matrix.clone()); o.rotation.order = 'XYZ'; } a = { x: q.x, y, z: q.z }; } else a = null; } }
  const m = paint(col, 0.8); put(w, new THREE.BoxGeometry(0.13, 1.5, 0.13), P, m); put(w, new THREE.BoxGeometry(r, r * 2.2, 1), R, m);
}

// ---------- domaines ----------
const ombre = (w, o) => ({ shadow: w.hi, ...o });      // sur une petite carte graphique, seuls les chevaux et les objets proches font de l'ombre
export const PLACES = {
  normandie: {
    world: { fog: [140, 900], haze: '#cfdcea', sun: [0.55, 0.55, 0.4] }, s: '#c2a883', g: '#a6d47c', r: '#b5b0a6', piste: '#c2a27c', dust: '#cdb490', tuft: ['#86b04c', '#c0dc80'], hills: { h: 85, seed: 4, pow: 1.3, pal: { rk: 0.95 } },
    nat: (x, z) => 13 * (hill(x / 120 + 3, z / 120) - 0.4), w: () => [1, 0, 0],
    build(w, k) {
      arbres(w, k, w.hi ? 330 : 210, 120, ombre(w, { pine: 0.06 }), [0.9, 1.7]); put(w, longere(), many(k, 7, 26, 60, 24, (x, z) => seat(k, x, z, -0.7, { ry: rnd(0, 7) })), matte(), true); put(w, vache(), many(k, 24, 17, 42, 15, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.15 }))); put(w, cheval('#6b3f22', '#1c1410'), many(k, 9, 14, 34, 13, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.1 }))); pierres(w, k, 16, '#cfcac0');
      // verger : pommiers en rangs, pommes rouges
      const A = [], F = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const x = 42 + i * 8, z = -105 + j * 8.5; if (k.free(x, z, 13)) { A.push([x, k.y(x, z) - 0.1, z, 0.62]); for (let q = 0; q < 9; q++) { const a = rnd(0, 7), r = rnd(0.9, 1.5), h = rnd(1.5, 3); F.push(new THREE.Matrix4().makeScale(1, 1, 1).setPosition(x + Math.cos(a) * r, k.y(x, z) + h, z + Math.sin(a) * r)); } } } forest(w, A, ombre(w, { pine: 0 })); put(w, new THREE.SphereGeometry(0.11, 7, 5), F, paint('#d42a1c', 0.5)); cloture(w, k, 8.6);
    },
  },
  camargue: {
    world: { fog: [170, 1100], haze: '#f0c49c', sun: [-0.8, 0.36, 0.3], dusk: 0.4, exposure: 1.14 }, s: '#ffeac4', g: '#b8c078', r: '#b0a48c', piste: '#f0d2a0', dust: '#ead3aa', tuft: ['#9a9a58', '#d8cf94'], hills: { h: 60, seed: 9, haze: '#f0c49c', open: [-0.9, 0.9] },
    nat: (x, z) => { const q = st(-212, -262, x); return (3.4 * (hill(x / 50 + 1, z / 50) - 0.2) + 2.2 * Math.max(0, noise(x / 17, z / 17) - 0.45) * 3) * (1 - q) - 9 * q; }, w: (x, y, z) => [0.85 * st(-150, -40, x + 40 * (noise(x / 30, z / 30) - 0.5)) * st(0.35, 0.6, fbm(x / 26, z / 26, 2, 3) + 0.12), 0, 0],
    build(w, k) {
      k.sea = sea(w, { haze: '#f2c7a2', y: -1.5 }); arbres(w, k, w.hi ? 120 : 80, 110, ombre(w, { pine: 0.55 }), [0.7, 1.2], (y, x) => x > -150); put(w, cabane(), many(k, 9, 22, 60, 20, (x, z) => (x > -170 ? seat(k, x, z, -0.4, { ry: rnd(0, 7) }) : new THREE.Matrix4().makeScale(0, 0, 0))), matte(), true); put(w, cheval('#efece4', '#d9d3c4'), many(k, 22, 13, 46, 12, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.05 })));
      const F = []; for (let i = 0; i < 90; i++) { const x = rnd(-238, -221), z = rnd(-150, 90); if (k.y(x, z) > -2.3) F.push(new THREE.Matrix4().makeRotationY(rnd(0, 7)).setPosition(x, Math.max(-1.75, k.y(x, z)), z)); } put(w, flamant(), F); cloture(w, k, 8.4, { col: '#a48a62', rails: [0.95], r: 0.05, pas: 4, every: (s, e) => Math.sin(s / 38 + e) > 0.1 }); pierres(w, k, 14, '#d8c9a4');
    },
  },
  quebec: {
    world: { fog: [110, 800], haze: '#dfd6cf', sun: [0.6, 0.42, 0.42] }, s: '#b08a5e', g: '#b6b85e', r: '#a29c94', piste: '#a87c54', dust: '#c0a07a', tuft: ['#8a8a3a', '#d0a850'], leaves: '#e0742a', hills: { h: 135, seed: 17, haze: '#dfd6cf', pal: { g: [[0.24, 0.13, 0.04], [0.62, 0.34, 0.1]], w: [[0.2, 0.07, 0.03], [0.55, 0.2, 0.06]], wood: 0.1, rk: 0.85 } },
    nat: (x, z) => { const q = st(-212, -262, z); return 22 * (hill(x / 105 + 6, z / 105) - 0.38) * (1 - q) - 13 * q; }, w: (x, y, z, n) => [st(0.3, 0.6, fbm(x / 19, z / 19, 5, 3) + 0.14), st(0.8, 0.66, n), 0],
    build(w, k) {
      k.sea = sea(w, { haze: '#d8d3d2', y: -3.2 }); mapleMat.forEach((m, i) => arbres(w, k, w.hi ? 250 : 112, 95, ombre(w, { pine: i ? 0 : 0.3, mat: m }), [0.95, 1.75], (y) => y > -2)); put(w, rondins(), many(k, 9, 22, 52, 20, (x, z) => seat(k, x, z, -0.4, { ry: rnd(0, 7) })), matte(), true); pierres(w, k, 60, '#b9b2aa'); cloture(w, k, 8.4, { col: '#7d5a3a', rails: [0.5, 0.95], r: 0.07, pas: 3.2, every: (s, e) => Math.sin(s / 45 + e * 2) > 0.35 });
    },
  },
  alpes: {
    ...PAYS.suisse, piste: '#b89a74', tuft: ['#5f9440', '#a5c968'], ads: null,
    build(w, k) {
      arbres(w, k, w.hi ? 480 : 225, 105, ombre(w, { pine: 0.93 }), [0.9, 1.8], (y) => y < 40); put(w, chalet(), many(k, 11, 25, 66, 23, (x, z) => seat(k, x, z, -0.9, { ry: rnd(0, 7) })), matte(), true); put(w, vache(), many(k, 34, 13, 38, 12.5, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.15 }))); pierres(w, k, 60, '#b9c4d6'); cloture(w, k, 8.4, { col: '#8a6a48', rails: [0.55, 1.0], r: 0.06, pas: 3 });
      const C = ['#f3e04a', '#ffffff', '#b45fd0', '#e8584a']; C.forEach((c) => put(w, join([[new THREE.IcosahedronGeometry(0.07, 0), c, [0, 0.3, 0]], [cyl(0.008, 0.008, 0.3, 3), '#4f8a3a', [0, 0.15, 0]]]), many(k, 260, 5.4, 15, 5.2, (x, z) => seat(k, x, z, 0, { s: rnd(0.8, 1.5) }))));
    },
  },
  farwest: {
    ...PAYS.usa, s: '#e08a58', piste: '#d98f62', tuft: ['#a08a4c', '#d4b878'], ads: null, canyon: undefined,
    build(w, k) {
      for (let v = 0; v < 3; v++) put(w, cactus(v), many(k, 40, 12, 85, 11.5, (x, z) => seat(k, x, z, -0.2, { ry: rnd(0, 7), s: rnd(0.8, 1.5) })), matte(), v < 1); pierres(w, k, 110, '#e0905f', 90, [0.4, 2.6]); put(w, poteau(), bord(k, 15, 44, (x, z, a) => seat(k, x, z, -0.2, { ry: a }), 1)); solo(w, k, chateauEau(), 36, -84, { ry: 0.3 }); put(w, grange(), many(k, 4, 26, 52, 24, (x, z) => seat(k, x, z, -0.5, { ry: rnd(0, 7) })), matte(), true); put(w, eolienne(), many(k, 5, 18, 44, 16, (x, z) => seat(k, x, z, -0.3, { ry: rnd(0, 7) })), matte(), true); put(w, cheval('#5a3018', '#17110d'), many(k, 12, 14, 36, 13, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.1 }))); put(w, vache(), many(k, 14, 14, 40, 13, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.15 })));
      cloture(w, k, 8.6, { col: '#8b6a4a', rails: [0.45, 0.8, 1.15], r: 0.06, pas: 3.4, every: (s, e) => Math.sin(s / 52 + e) > -0.2 });
    },
  },
};

// chemin de terre : un ruban de même matière que le terrain, dont les bords se fondent dans l'herbe
function chemin(w, T, p) {
  const O = [-10.5, -8, -6, -5, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5, 6, 8, 10.5], P = [], K = [], N = [], I = [], n = T.N, m = O.length; for (let i = 0; i <= n; i++) { const s = T.S[i % n], b = T.S[(i + 1) % n], sl = (b.y - s.y) / (T.len / n), l = Math.hypot(1, sl); O.forEach((d, j) => { const e = Math.abs(d), x = s.x - s.tz * d, z = s.z + s.tx * d, wv = 0.9 * (noise(i / 6 + (d > 0 ? 50 : 0), 3) - 0.5); P.push(x, s.y - 0.32 * st(6.5, 10.5, e) - 0.05 * st(2, 0, e) + (e > 5 && e < 9 ? 0.05 : 0), z); const g = p.w(x, s.y, z, 1); K.push(g[0], 0, st(5.9 + wv, 4.3 + wv, e)); N.push(-s.tx * sl / l, 1 / l, -s.tz * sl / l); if (i < n && j < m - 1) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const mt = groundMat(w.hi, p, true); mt.side = THREE.DoubleSide; mt.polygonOffset = true; mt.polygonOffsetFactor = -1; mt.polygonOffsetUnits = -1; const o = new THREE.Mesh(g, mt); o.receiveShadow = true; o.frustumCulled = false; o.userData.keep = true; o.renderOrder = 1; w.add(o);
}
// touffes d'herbe au bord du chemin
function herbes(w, k, p) {
  const n = 11, P = [], K = [], N = [], a = new THREE.Color(p.tuft[0]), b = new THREE.Color(p.tuft[1]); for (let i = 0; i < n; i++) { const t = rnd(0, 7), r = rnd(0, 0.16), h = rnd(0.22, 0.52), x = Math.cos(t) * r, z = Math.sin(t) * r, u = rnd(0, 7), l = rnd(0.04, 0.2), c = Math.cos(u) * 0.018, d = Math.sin(u) * 0.018; P.push(x - c, -0.05, z - d, x + c, -0.05, z + d, x + Math.cos(t) * l, h, z + Math.sin(t) * l); for (let q = 0; q < 3; q++) { const m = q === 2 ? b : a.clone().multiplyScalar(0.62); K.push(m.r, m.g, m.b); N.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const L = [], T = k.T, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.userData.own = true; for (let i = 0; i < (w.hi ? 7000 : 3600); i++) { const e = Math.random() < 0.5 ? -1 : 1, d = e * (5.1 + 7.5 * Math.random() ** 1.7), q = T.at(Math.random() * T.len, d); if (p.w(q.x, q.y, q.z, 1)[0] < 0.15 && Math.random() < 0.72) continue; if (Math.abs(d) > 9 && T.near(q.x, q.z)[0] < 5) continue; L.push(new THREE.Matrix4().compose(V(q.x, Math.abs(d) > 9.5 ? k.y(q.x, q.z) : q.y - 0.32 * st(6.5, 10.5, Math.abs(d)), q.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd(0, 7), 0)), V(1, 1, 1).multiplyScalar(rnd(0.7, 1.5)))); }
  // par tronçons, pour ne dessiner que ceux qu'on voit
  const B = new Map(); for (const q of L) { const e = q.elements, c = Math.floor(e[12] / 60) + ',' + Math.floor(e[14] / 60); if (!B.has(c)) B.set(c, []); B.get(c).push(q); } for (const l of B.values()) { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((q, i) => o.setMatrixAt(i, q)); o.computeBoundingSphere(); o.userData.keep = true; w.add(o); }
}

// ---------- obstacles ----------
const stripe = (c) => canvasTex(256, 32, (x, W, H) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f7f5ee' : c; x.fillRect(i * W / 8, 0, W / 8 + 1, H); } });
const brique = once(() => canvasTex(512, 128, (x, W, H) => { x.fillStyle = '#cfc6b6'; x.fillRect(0, 0, W, H); for (let j = 0; j < 5; j++) for (let i = -1; i < 11; i++) { x.fillStyle = `hsl(${10 + Math.random() * 10},${45 + Math.random() * 15}%,${36 + Math.random() * 12}%)`; x.fillRect(i * 50 + (j % 2) * 25 + 2, j * 26 + 2, 46, 22); } }));
const paille = once(() => canvasTex(256, 128, (x, W, H) => { x.fillStyle = '#c9a348'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { x.strokeStyle = `hsl(${40 + Math.random() * 8},${55 + Math.random() * 25}%,${42 + Math.random() * 34}%)`; x.lineWidth = 1.2; const a = Math.random() * W, b = Math.random() * H; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-20, 20), b + rnd(-5, 5)); x.stroke(); } x.fillStyle = '#6d5526'; for (const y of [34, 92]) x.fillRect(0, y, W, 4); }));
const haie = once(() => { const g = new THREE.BoxGeometry(8.4, 0.95, 0.85, 42, 6, 6), p = g.attributes.position, K = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = noise(x * 4, y * 4, z * 4 + 3) - 0.5; p.setXYZ(i, x + q * 0.1, y + q * 0.16, z + q * 0.24); const c = 0.55 + 0.75 * noise(x * 9, y * 9, z * 9); K.push(0.1 * c, 0.23 * c * (0.7 + y * 0.4), 0.05 * c); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; });
const chandelier = (c) => join([[box(0.12, 1.75, 0.12, 0.02), '#f7f5ee', [0, 0.87, 0]], [box(0.12, 1.45, 0.12, 0.02), '#f7f5ee', [0.75, 0.72, 0]], ...[0.35, 0.75, 1.15].map(y => [box(0.8, 0.1, 0.07, 0.01), c, [0.38, y, 0]]), [box(0.95, 0.08, 0.6, 0.02), c, [0.37, 0.05, 0]], [new THREE.SphereGeometry(0.09, 12, 8), c, [0, 1.8, 0]]]);
const roue = () => { const L = [[new THREE.TorusGeometry(0.62, 0.05, 8, 26), '#6b4526'], [cyl(0.1, 0.1, 0.18, 12).rotateX(PI / 2), '#4b2f1a']]; for (let i = 0; i < 5; i++) L.push([box(0.05, 1.2, 0.04, 0), '#7a5230', [0, 0, 0], [0, 0, i * PI / 5]]); return join(L); };
const COL = { normandie: '#c8281e', camargue: '#1f7fb8', quebec: '#c8281e', alpes: '#2f7a3c', farwest: '#c9782a' };
export class Fence {
  constructor(w, T, f, id) {
    const g = this.g = new THREE.Group(), q = T.at(f.s), col = COL[id]; this.f = f; this.bits = []; g.position.set(q.x, q.y, q.z); g.rotation.set(Math.atan(T.slope(f.s)) * 0.9, Math.atan2(-q.tx, -q.tz), 0, 'YXZ'); w.add(g);
    const add = (geo, m, pos, rot, o) => part(geo, m, { parent: g, pos, rot, ...o }), fall = (o) => { this.bits.push({ o, p: o.position.clone(), r: o.rotation.clone(), v: V(), w: V() }); return o; }, bar = (y, z, c = col) => { const m = std({ map: stripe(c), roughness: 0.45 }); m.userData.own = true; return fall(add(cyl(0.055, 0.055, 7.3, 14).rotateZ(PI / 2), m, [0, y, z])); }, wings = (z, c = col) => { for (const s of [-1, 1]) { const o = add(chandelier(c), matte(), [s * 3.72, 0, z]); if (s < 0) o.rotation.y = PI; } }, wood = paint('#8a633c', 0.85);
    switch (f.type) {
      case 'oxer': wings(-0.65); wings(0.65); for (const y of [0.35, 0.72, 1.05]) bar(y, 0.65); bar(1.15, -0.65); break;
      case 'haie': add(haie(), std2('vert'), [0, 0.45, 0]).userData.shared = true; wings(0); bar(1.1, 0); break;
      case 'mur': add(new THREE.BoxGeometry(7.6, 0.85, 0.5), std2('mur', () => ({ map: brique(), roughness: 0.9 })), [0, 0.42, 0]); for (const s of [-1, 1]) add(box(0.7, 1.5, 0.7, 0.03), stone2(), [s * 4.05, 0.75, 0]); for (let i = 0; i < 7; i++) fall(add(box(1.02, 0.2, 0.56, 0.05), stone2(), [-3.24 + i * 1.08, 0.96, 0])); break;
      case 'tronc': { const r = 0.36, L = new THREE.CylinderGeometry(r, r * 1.08, 8.6, 22, 12, true).rotateZ(PI / 2), p = L.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * (noise(p.getX(i) * 1.7, p.getY(i) * 5, p.getZ(i) * 5) - 0.5); p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); } L.computeVertexNormals(); add(L, barkMat(), [0, r + 0.02, 0]).userData.keepMat = true; for (const s of [-1, 1]) add(new THREE.CircleGeometry(r, 20), endMat(), [s * 4.31, r, 0], [0, s * PI / 2, 0]); for (const x of [-2.6, 1.9]) add(cyl(0.05, 0.09, 0.6, 8), barkMat(), [x, 0.7, 0.18], [0.5, 0, x * 0.1]); for (const s of [-1, 1]) add(cyl(0.12, 0.14, 0.9, 10), wood, [s * 3.9, 0.4, 0.42]); break; }
      case 'barriere': { for (const s of [-1, 1]) add(box(0.24, 1.7, 0.24, 0.03), wood, [s * 3.75, 0.85, 0]); const b = new THREE.Group(); b.position.set(0, 0.62, 0); g.add(b); const L = []; for (const y of [-0.45, -0.18, 0.09, 0.4]) L.push([box(7.2, 0.13, 0.06, 0.01), '#f1eee4', [0, y, 0]]); for (const x of [-3.5, -1.75, 0, 1.75, 3.5]) L.push([box(0.12, 1.0, 0.07, 0.01), '#f1eee4', [x, -0.02, 0.05]]); part(join(L), matte(), { parent: b }); this.bits.push({ o: b, p: b.position.clone(), r: b.rotation.clone(), v: V(), w: V() }); break; }
      case 'eau': { const m = new THREE.MeshStandardMaterial({ color: '#2f6f8c', roughness: 0.06, metalness: 0.35 }); m.userData.own = true; const o = add(new THREE.PlaneGeometry(8.6, 2.7), m, [0, 0.045, -0.25], [-PI / 2, 0, 0], { shadow: false }); o.userData.keep = true; for (const z of [-1.65, 1.15]) add(box(8.8, 0.16, 0.22, 0.03), wood, [0, 0.07, z]); const h = add(haie(), std2('vert'), [0, 0.2, 1.35]); h.scale.set(1, 0.5, 0.6); h.userData.shared = true; wings(1.35); bar(0.72, 1.35); break; }
      case 'paille': { const m = std2('paille', () => ({ map: paille(), roughness: 0.95 })); for (let i = 0; i < 6; i++) add(box(1.36, 0.5, 0.75, 0.05), m, [-3.45 + i * 1.38, 0.25, 0]); for (let i = 0; i < 5; i++) fall(add(box(1.36, 0.46, 0.7, 0.05), m, [-2.76 + i * 1.38, 0.73, 0], [0, rnd(-0.05, 0.05), 0])); for (const s of [-1, 1]) add(cyl(0.7, 0.7, 1.2, 24).rotateZ(PI / 2), m, [s * 4.75, 0.7, 0]); break; }
      case 'chariot': { add(join([[box(4.6, 0.12, 1.3, 0.02), '#8b5a32', [0, 0.72, 0]], ...[-0.62, 0.62].flatMap(z => [[box(4.6, 0.3, 0.07, 0.01), '#7a4d2a', [0, 0.95, z]]]), [cyl(0.05, 0.05, 1.7, 8).rotateX(PI / 2), '#4b2f1a', [-1.6, 0.62, 0]], [cyl(0.05, 0.05, 1.7, 8).rotateX(PI / 2), '#4b2f1a', [1.6, 0.62, 0]], [box(2.6, 0.09, 0.09, 0), '#7a4d2a', [3.4, 0.55, 0], [0, 0, -0.18]]]), matte()); for (const x of [-1.6, 1.6]) for (const z of [-0.82, 0.82]) add(roue(), matte(), [x, 0.64, z]); const m = std2('paille', () => ({ map: paille(), roughness: 0.95 })); for (const x of [-1.5, 0, 1.5]) fall(add(box(1.36, 0.34, 0.9, 0.05), m, [x, 0.97, 0])); break; }
      default: wings(0); for (const y of [0.3, 0.68, 1.05]) bar(y, 0); if (id === 'normandie') for (const x of [-3, -1.5, 0, 1.5, 3]) add(box(1.0, 0.24, 0.3, 0.04), wood, [x, 0.12, 0.35]);
    }
    for (const [s, c] of [[-1, '#f7f5ee'], [1, '#d8281e']]) add(drapeau(c), matte(), [s * 4.5, 0, 0], [0, s < 0 ? PI : 0, 0]); this.t = 0;
  }
  // les barres tombent, poussées vers l'avant
  hit(v = 8) { this.t = 0.001; this.bits.forEach((b, i) => { if (this.bits.length > 3 && i % 2 && Math.random() < 0.35) return; b.v.set(rnd(-0.8, 0.8), rnd(1, 2.6), -v * rnd(0.22, 0.42)); b.w.set(rnd(-5, -1), rnd(-0.7, 0.7), rnd(-0.6, 0.6)); b.on = true; }); }
  update(dt) { if (!this.t) return; this.t += dt; for (const b of this.bits) if (b.on) { const o = b.o; b.v.y -= 9.8 * dt; o.position.addScaledVector(b.v, dt); o.rotation.x += b.w.x * dt; o.rotation.y += b.w.y * dt; o.rotation.z += b.w.z * dt; if (o.position.y < 0.09) { o.position.y = 0.09; b.v.y *= -0.28; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.45); o.rotation.z *= 0.8; if (Math.abs(b.v.y) < 0.3) b.on = false; } } if (this.t > 14) this.reset(); }
  reset() { this.t = 0; for (const b of this.bits) { b.on = false; b.o.position.copy(b.p); b.o.rotation.copy(b.r); } }
}
const S2 = {}, std2 = (k, f) => S2[k] ||= std(f ? f() : { vertexColors: true, roughness: 0.95 }), stone2 = () => std2('pierre', () => ({ color: '#d8cfbd', roughness: 0.9, map: pbrTex('cliff_side', 'd', 1) }));

// ---------- tout le décor d'un parcours ----------
export function domaine(w, T, id) {
  const p = PLACES[id], k = decor(w, T, p); chemin(w, T, p); herbes(w, k, p); k.fences = T.fences.map(f => new Fence(w, T, f, id)); k.p = p; if (p.leaves) k.leaves = flakes(w, 200, p.leaves, 0.07);
  // départ : portique en bois, tentes blanches, fanions, spectateurs derrière les barrières
  const a = [], ban = canvasTex(1024, 128, (c, W, H) => { c.fillStyle = COL[id]; c.fillRect(0, 0, W, H); c.strokeStyle = '#f7f5ee'; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = '#fff'; c.font = '900 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DÉPART', W / 2, H / 2 + 6); }), bm = paint('#fff', 0.7, { map: ban });
  part(join([...[-1, 1].flatMap(s => [[box(0.34, 5.2, 0.34, 0.04), '#7a5634', [s * 5.9, 2.6, 0]], [box(0.24, 1.7, 0.24, 0.03), '#7a5634', [s * 5.3, 4.3, 0], [0, 0, s * 0.75]]]), [box(12.6, 0.34, 0.36, 0.04), '#7a5634', [0, 5.2, 0]], [box(9.6, 1.25, 0.1, 0), '#5a3f26', [0, 4.35, 0]]]), matte(), { parent: w.scene, pos: [0, 0, -4] }); for (const s of [-1, 1]) part(plane(9.4, 1.1), bm, { parent: w.scene, pos: [0, 4.35, -4 + s * 0.07], rot: [0, s < 0 ? PI : 0, 0], shadow: false });
  put(w, tente(), [[-22, -14], [-22, -24], [22, -34], [22, -12]].map(([x, z]) => seat(k, x, z, 0)), matte(), true); const FL = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) FL.push(seat(k, s * 8.6, 3 - i * 7, 0, { ry: PI / 2 })); put(w, drapeau(COL[id]), FL);
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 46; i++) { const x = s * (10.2 + r * 1.0 + rnd(-0.2, 0.2)), z = 5 - i * 1.32 + rnd(-0.3, 0.3); if (Math.random() < 0.82) a.push([x, k.y(x, z), z]); } k.at = a; return k;
}
export { WIDE, clamp, lerp };
