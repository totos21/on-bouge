// Tir sur rails : la caméra avance toute seule dans un port de conteneurs. On vise avec le bras, on tire d'un coup
// de poignet, on s'accroupit pour se protéger et recharger. Cibles : robots et drones, jamais des humains.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, sphere, plane, canvasTex, damp, clamp, lerp, instanced, place } from './engine.js';
import { RealWorld, Puff, once, std } from './real.js';
import { pbr, pbrTex, metal, paint, glow, bright, lighten } from './mats.js';
import { part, join, vpaint, vsteel, Robot, drone } from './gear.js';
import { hills, sea } from './nature.js';
import { txt, bar, INK } from './hud.js';
import { drawEmoji } from '../draw.js';

const rnd = (a, b) => a + Math.random() * (b - a), MAG = 8, LIVES = 5;
// étapes : position de la caméra, regard, vagues d'ennemis [type, x, y, z, délai] (y : dessus de caisse, 0 = sol)
const STOPS = [
  { p: [0, 0], look: [0, -10], time: 42, waves: [[['bot', -2.6, 0, -9], ['bot', 2.8, 0, -10, 0.8]], [['drone', 0, 3.2, -9], ['bot', -4.4, 0, -11, 0.5], ['bot', 4.4, 0, -12, 1]], [['drone', -2.5, 3, -9], ['drone', 2.5, 3.6, -10, 0.6], ['bot', 2.8, 0, -10, 1.2]]] },
  { p: [0, -20], look: [6, -30], time: 48, waves: [[['bot', 4, 2.6, -31], ['bot', 9, 0, -30, 0.6], ['drone', 5, 4.6, -28, 1]], [['bot', 2.4, 0, -30], ['drone', 8, 3.4, -29, 0.4], ['bot', 7, 2.6, -32, 0.9], ['drone', 3, 4.4, -29, 1.5]], [['shield', 6, 0, -29], ['bot', 2.4, 0, -30, 0.8], ['bot', 9, 0, -30, 1.4]]] },
  { p: [10, -36], look: [2, -47], time: 56, waves: [[['shield', 1, 0, -45], ['bot', 5.5, 0, -47, 0.8], ['drone', -1, 3.6, -45, 1.2]], [['drone', 3, 4, -46], ['drone', 0, 3, -44, 0.4], ['drone', 6, 4.6, -47, 0.8], ['shield', 5, 0, -45, 1.4], ['bot', -1.8, 2.6, -48, 1.8]], [['bot', 5.5, 0, -47], ['shield', 2, 0, -44, 0.6], ['drone', -1, 3.6, -45, 1.1], ['drone', 4, 4.4, -46, 1.6]]] },
  { p: [0, -58], look: [0, -72], time: 70, boss: true, waves: [[['boss', 0, 0, -71]]] },
];

// tôle ondulée photographiée, ramenée en gris pour être peinte de n'importe quelle couleur
const tole = once(() => { const im = pbrTex('container_side', 'd').image, t = canvasTex(512, 512, (c, W, H) => { c.drawImage(im, 0, 0, W, H); const d = c.getImageData(0, 0, W, H), D = d.data; for (let i = 0; i < D.length; i += 4) { const g = clamp((D[i] * 0.3 + D[i + 1] * 0.5 + D[i + 2] * 0.2) * 1.75, 0, 255), rust = clamp((D[i] - D[i + 1] + 14) / 40, 0, 1); D[i] = g; D[i + 1] = g * (1 - rust * 0.35); D[i + 2] = g * (1 - rust * 0.55); } c.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const COLS = [['#9c1f1c', 'MARÉE'], ['#1c4d8f', 'OCÉAN'], ['#0f6f67', 'NORDIK'], ['#c4631a', 'ATLAS'], ['#c69a1d', 'SOLÉA'], ['#6d7480', 'CARGO+']];
const boite = COLS.map(([col, name]) => once(() => {
  const B = (w, h, x, y, z, ry, rx = 0) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 2.4, u.getY(i) * h / 2.45); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); return g; }, side = [B(5.9, 2.5, 0, 1.3, 1.24, 0), B(5.9, 2.5, 0, 1.3, -1.24, Math.PI), B(2.4, 2.5, -2.98, 1.3, 0, -Math.PI / 2), B(2.4, 2.5, 2.98, 1.3, 0, Math.PI / 2), B(5.9, 2.4, 0, 2.57, 0, 0, -Math.PI / 2)], P = [], N = [], U = []; for (const g of side) { const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const F = [], d = new THREE.Color(col).multiplyScalar(0.72), st = '#8f949c'; for (const x of [-2.97, 2.97]) for (const z of [-1.22, 1.22]) { F.push([box(0.13, 2.6, 0.13, 0.015), d, [x, 1.3, z]]); for (const y of [0.07, 2.53]) F.push([box(0.2, 0.15, 0.18, 0.015), d, [x, y, z]]); } for (const y of [0.09, 2.53]) { for (const z of [-1.24, 1.24]) F.push([box(5.95, 0.13, 0.08, 0.01), d, [0, y, z]]); for (const x of [-3, 3]) F.push([box(0.08, 0.13, 2.4, 0.01), d, [x, y, 0]]); } for (const z of [-0.85, -0.35, 0.35, 0.85]) F.push([cyl(0.022, 0.022, 2.4, 8), st, [3.05, 1.3, z]], [box(0.05, 0.05, 0.28, 0.008), st, [3.07, 1.05, z + 0.1]]);
  const lab = canvasTex(1024, 256, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(245,244,238,.9)'; c.font = '900 190px "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, W / 2, H / 2 + 8); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.5})`; c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 9, 1 + Math.random() * 3); } });
  return { g, m: std({ map: tole(), color: col, normalMap: pbrTex('container_side', 'n', 1), normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.55 }), f: join(F), lab: std({ map: lab, transparent: true, roughness: 0.6, normalMap: pbrTex('container_side', 'n', 1), depthWrite: false }) };
}));
// caisse en bois : planches, cadre, clous
const bois = once(() => { const t = canvasTex(512, 256, (c, W, H) => { for (let i = 0; i < 5; i++) { const y = i * H / 5, k = rnd(0.8, 1.15); c.fillStyle = `rgb(${150 * k | 0},${108 * k | 0},${66 * k | 0})`; c.fillRect(0, y, W, H / 5); for (let j = 0; j < 40; j++) { c.strokeStyle = `rgba(70,42,18,${rnd(0.05, 0.3)})`; c.lineWidth = rnd(0.6, 2); const yy = y + rnd(2, H / 5 - 2); c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(W * 0.3, yy + rnd(-6, 6), W * 0.6, yy + rnd(-6, 6), W, yy + rnd(-3, 3)); c.stroke(); } c.fillStyle = 'rgba(20,10,4,.85)'; c.fillRect(0, y, W, 3); } c.fillStyle = 'rgba(120,20,20,.75)'; c.font = '900 54px Arial'; c.textAlign = 'center'; c.fillText('FRAGILE', W / 2, H * 0.58); }); return std({ map: t, roughness: 0.85, normalMap: pbrTex('bark_brown_02', 'n', 1), normalScale: new THREE.Vector2(0.25, 0.25) }); });
const caisse = once(() => [new THREE.BoxGeometry(1.46, 0.8, 0.66), join([...[-1, 1].flatMap(s => [[new THREE.BoxGeometry(1.5, 0.09, 0.04), '#8a6238', [0, s * 0.37, 0.34]], [new THREE.BoxGeometry(0.09, 0.84, 0.04), '#94693d', [s * 0.7, 0, 0.345]], [new THREE.BoxGeometry(0.04, 0.09, 0.7), '#8a6238', [s * 0.735, 0.37, 0]], [new THREE.BoxGeometry(0.04, 0.84, 0.09), '#94693d', [s * 0.74, 0, 0.3]]])])]);

const halo = once(() => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vE; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vE; void main() { gl_FragColor = vec4(1.0, 0.16, 0.05, pow(max(dot(vN, vE), 0.0), 2.2) * 0.75); }' }); return m; });
const rifle = once(() => join([[box(0.075, 0.12, 0.42, 0.018), '#2b2f37'], [cyl(0.02, 0.02, 0.26, 14), '#8d939d', [0, 0.02, 0.32], [Math.PI / 2, 0, 0]], [cyl(0.034, 0.034, 0.06, 14), '#1a1c21', [0, 0.02, 0.42], [Math.PI / 2, 0, 0]], [box(0.05, 0.15, 0.07, 0.012), '#1a1c21', [0, -0.12, 0.02], [-0.2, 0, 0]], [box(0.035, 0.05, 0.2, 0.01), '#1a1c21', [0, 0.09, -0.02]], [box(0.08, 0.03, 0.2, 0.006), '#c62a1c', [0, 0.005, 0.06]]]));

export class RailGame extends TeenGame {
  constructor(app) { super(app, 'rail'); }
  build() {
    const w = this.world = new RealWorld(this.stage, { fov: 55, fog: [45, 330], haze: '#e3b592', sun: [0.72, 0.36, 0.42], shadowSize: 13, exposure: 1.08, dusk: 1 }), P = (g, m, o) => part(g, m, { parent: w.scene, ...o });
    // quai : dalles de béton usées, joints, lignes peintes
    P(plane(120, 150), pbr('concrete_floor', { x: 26, y: 32, color: bright('#8f9fc6', 1.45), n: 1.1, hi: w.hi }), { pos: [0, 0, -45], rot: [-Math.PI / 2, 0, 0] }).castShadow = false; const li = []; for (let z = 10; z > -95; z -= 6) li.push(place(0, 0.006, z, { sx: 60, sz: 0.05 })); for (let x = -30; x <= 30; x += 6) li.push(place(x, 0.006, -42, { sx: 0.05, sz: 110 })); instanced(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paint('#3b3839', 0.95), li, { parent: w.scene, outline: false }); const ye = []; for (const s of STOPS) { ye.push(place(s.p[0], 0.01, s.p[1] - 2.6, { sx: 5, sz: 0.16 })); } for (const x of [-5.2, 5.2]) ye.push(place(x, 0.01, -8, { sx: 0.16, sz: 22 })); instanced(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paint('#c79a1b', 0.8), ye, { parent: w.scene, outline: false });
    // conteneurs
    let ci = 0; const cont = (x, z, ry = 0, y = 0) => { const b = boite[(ci++ * 5 + (y ? 2 : 0)) % 6](), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; w.add(g); part(b.g, b.m, { parent: g }); part(b.f, vpaint(), { parent: g }); for (const s of [-1, 1]) part(plane(3.2, 0.8), b.lab, { parent: g, pos: [-0.6, 1.75, s * 1.262], rot: [0, s < 0 ? Math.PI : 0, 0], shadow: false }); return g; };
    for (const [x, z, r] of [[-8, -6, 1.57], [8, -7, 1.57], [-7.5, -14, 0.2], [7, -15.5, -0.1], [-6.5, -24, 1.57], [4, -33, 0], [11, -34, 0.1], [14.5, -26, 1.57], [16, -40, 1.57], [-2, -49.5, 0], [6, -51, 0.15], [-6, -42, 1.57], [-9, -62, 1.57], [9, -61, 1.57], [-9.5, -70, 1.57], [9.5, -70, 1.57], [-4, -78, 0], [4, -78, 0]]) cont(x, z, r);
    for (const [x, z, r] of [[-8, -6, 1.57], [-7.5, -14, 0.25], [11, -34, 0.1], [16, -40, 1.57], [-9, -62, 1.57], [9.5, -70, 1.6], [-4, -78, 0], [4, -78, 0]]) cont(x, z, r, 2.6);
    // portiques à conteneurs, mer, côte, entrepôts, mâts d'éclairage
    for (const [x, z, ry, k] of [[-30, -62, 0.35, 1], [27, -84, -0.3, 1.05], [-22, -118, 0.1, 1.15], [40, -42, -0.8, 1]]) { const L = [], R = '#a8261c', bm = (a, b, t) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); L.push([new THREE.BoxGeometry(t, d.length(), t), R, A.add(B).multiplyScalar(0.5).toArray(), [q.x, q.y, q.z]]); }; for (const sx of [-5, 5]) for (const sz of [-4, 4]) { bm([sx, 0, sz], [sx, 20, sz], 0.7); L.push([box(2.4, 0.7, 0.9, 0.1), '#2c2f36', [sx, 0.4, sz]]); } for (const sz of [-4, 4]) { bm([-5, 7, sz], [5, 7, sz], 0.6); bm([-5, 19, sz], [5, 19, sz], 0.7); bm([-5, 7, sz], [5, 19, sz], 0.35); } for (const sx of [-5, 5]) { bm([sx, 19, -4], [sx, 19, 4], 0.7); bm([sx, 7, -4], [sx, 7, 4], 0.5); } for (const sz of [-1.6, 1.6]) { bm([-14, 20.4, sz], [26, 20.4, sz], 0.55); bm([-14, 22.2, sz], [26, 22.2, sz], 0.3); for (let i = -14; i < 26; i += 2) bm([i, i % 4 ? 20.4 : 22.2, sz], [i + 2, i % 4 ? 22.2 : 20.4, sz], 0.16); bm([0, 29, 0], [24, 22.2, sz], 0.16); bm([0, 29, 0], [-13, 22.2, sz], 0.16); } bm([-3, 20, 0], [0, 29, 0], 0.5); bm([3, 20, 0], [0, 29, 0], 0.5); L.push([box(5, 2.6, 3.6, 0.1), '#d9d5cc', [-8, 23, 0]], [box(2, 2, 2, 0.2), '#dfe5ea', [14, 18.6, 0]], [box(6, 0.4, 2.4, 0.05), '#c69a1d', [17, 11, 0]]); for (const a of [-1, 1]) for (const c of [-0.9, 0.9]) bm([17 + a * 2.4, 11, c], [17 + a * 0.8, 20, c], 0.05); const g = P(join(L), vpaint(), { pos: [x, 0, z], rot: [0, ry, 0], scale: k }); g.castShadow = false; }
    this.sea = sea(w, { y: -2.5, haze: '#e3b592' }); this.sea.position.set(0, -2.5, -300); hills(w, { r0: 420, r1: 900, h: 110, base: -8, haze: '#e0b097', seed: 8, center: [0, -40] }); for (const [x, z, a, h] of [[-46, -20, 26, 9], [48, -8, 30, 10], [0, 34, 60, 9]]) P(box(z > 0 ? a : 16, h, z > 0 ? 14 : a * 1.6, 0.05), pbr('container_side', { x: 9, y: 2, map: false, color: '#8d8f96', hi: false }), { pos: [x, h / 2, z], shadow: false }); for (const [x, z] of [[-13, -30], [20, -52], [-14, -80], [13, -12]]) { P(cyl(0.12, 0.2, 15, 10), metal('#9aa0aa', 0.4), { pos: [x, 7.5, z] }); P(box(2.6, 0.35, 0.8, 0.05), paint('#3a3f48', 0.5), { pos: [x, 15, z], shadow: false }); P(plane(2.3, 0.6), glow('#ffd9a0', 5), { pos: [x, 14.8, z], rot: [Math.PI / 2, 0, 0], shadow: false }); }
    const bol = []; for (const [x, z] of [[-3.6, -16], [3.4, -19], [-4, -38], [13, -44], [-4.5, -56], [4.5, -56]]) { bol.push([cyl(0.29, 0.29, 0.88, 26), ['#1c4d8f', '#9c1f1c', '#c69a1d'][Math.abs(z) % 3], [x, 0.44, z]]); for (const y of [0.04, 0.3, 0.58, 0.86]) bol.push([new THREE.TorusGeometry(0.292, 0.014, 6, 28), '#3a3d44', [x, y, z], [Math.PI / 2, 0, 0]]); } P(join(bol), vpaint());
    // caisses-abris des ennemis au sol
    for (const s of STOPS) for (const wv of s.waves) for (const [t, x, y, z] of wv) if (t === 'bot' && y === 0) this.crate(x, z + 0.9);
    this.foes = []; this.shots = []; this.cover = new THREE.Group(); w.add(this.cover); const bs = new THREE.Shape(); for (const [i, [x, y]] of [[-0.34, 0], [-0.32, 0.16], [-0.16, 0.36], [-0.11, 0.9], [0.11, 0.9], [0.16, 0.36], [0.32, 0.16], [0.34, 0]].entries()) i ? bs.lineTo(x, y) : bs.moveTo(x, y); const bg = new THREE.ExtrudeGeometry(bs, { depth: 5, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }); bg.translate(0, 0, -2.5); bg.rotateY(Math.PI / 2); part(bg, pbr('brushed_concrete', { x: 0.6, color: bright('#c4ccdc', 1.75) }), { parent: this.cover });
    const hz = canvasTex(1024, 64, (c, W, H) => { c.fillStyle = '#d8a417'; c.fillRect(0, 0, W, H); c.fillStyle = '#16171a'; for (let x = -64; x < W; x += 96) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 48, H); c.lineTo(x + 96, 0); c.lineTo(x + 48, 0); c.fill(); } }); for (const s of [-1, 1]) part(plane(4.9, 0.15), paint('#fff', 0.7, { map: hz }), { parent: this.cover, pos: [0, 0.76, s * 0.146], rot: [s * -0.09, s < 0 ? Math.PI : 0, 0], shadow: false });
    // pistolet laser du joueur
    this.gun = new THREE.Group(); this.gun.scale.setScalar(0.78); w.add(this.gun); const D = '#1c1f25', T = '#3f454f'; part(join([[box(0.075, 0.075, 0.36, 0.016), T, [0, 0.02, -0.02]], [box(0.062, 0.05, 0.28, 0.012), D, [0, -0.032, -0.03]], [cyl(0.021, 0.021, 0.16, 18), '#8d939d', [0, 0.022, -0.26], [Math.PI / 2, 0, 0]], [cyl(0.032, 0.032, 0.05, 18), D, [0, 0.022, -0.315], [Math.PI / 2, 0, 0]], [box(0.056, 0.18, 0.085, 0.02), D, [0, -0.13, 0.1], [0.28, 0, 0]], [new THREE.TorusGeometry(0.036, 0.007, 8, 20), D, [0, -0.075, 0.015], [0, Math.PI / 2, 0]], [box(0.012, 0.045, 0.012, 0.003), '#8d939d', [0, -0.072, 0.02]], [box(0.03, 0.028, 0.14, 0.008), D, [0, 0.074, 0.0]], ...[-3, -2, -1, 0, 1, 2, 3].map(i => [box(0.079, 0.045, 0.008, 0.002), D, [0, 0.03, 0.11 + i * 0.012]])]), vsteel(), { parent: this.gun }); for (const s of [-1, 1]) part(box(0.004, 0.014, 0.2, 0), glow('#19e0ff', 3), { parent: this.gun, pos: [s * 0.039, 0.022, -0.06], shadow: false }); part(sphere(0.011, 12), glow('#ff2a18', 4), { parent: this.gun, pos: [0, 0.092, -0.05], shadow: false });
    const bmM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7ff2ff').multiplyScalar(3), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }); bmM.userData.own = true; this.beam = part(cyl(0.014, 0.014, 1, 8), bmM, { parent: w.scene, shadow: false }); this.beam.visible = false; this.beamT = 0; this.smoke = new Puff(w, 260, '#7a6f6c'); lighten(w, [0.34, 0.31, 0.36]);
    this.i = 0; this.wave = -1; this.pos = V(0, 0, 8); this.look = V(0, 1.5, -10); this.go = 1; this.lives = LIVES; this.ammo = MAG; this.clock = STOPS[0].time; this.low = 0; this.hurt = 0; this.kick = 0; this.shotsN = 0; this.hitsN = 0; this.safe = 0; this.ax = 0; this.ay = 0; this.moving = true; this.placeCover(0); this.camStep(0.016, 0);
  }
  crate(x, z) { this.crates ||= new Set(); const [g, f] = caisse(); part(g, bois(), { parent: this.world.scene, pos: [x, 0.42, z] }); part(f, vpaint(), { parent: this.world.scene, pos: [x, 0.42, z] }); }
  placeCover(i) { const s = STOPS[i], d = V(s.look[0] - s.p[0], 0, s.look[1] - s.p[1]).normalize(); this.cover.position.set(s.p[0], 0, s.p[1]).addScaledVector(d, 1.5); this.cover.rotation.y = Math.atan2(-d.x, -d.z); }
  begin() { this.say('En avant !'); }
  idle(dt) { this.camStep(dt, 0); }
  after(dt) { this.moving = false; this.camStep(dt, 0); this.foes.forEach(f => this.pose(f, dt)); }

  spawn([type, x, y, z, delay = 0]) {
    const w = this.world, f = { type, delay, t: 0, st: 'in', base: V(x, y, z), hp: 1, r: 0.55, white: 0, next: rnd(0.9, 2) + delay, seed: rnd(0, 9), g: new THREE.Group() };
    if (type === 'drone') {
      f.r = 0.62; const d = drone('#c9ced6', '#ff2a18'); f.m = d.own; f.eye = d.eye; f.rot = d.blades; d.g.scale.setScalar(1.12); f.g.add(d.g);
    } else if (type === 'boss') {
      f.hp = f.max = 45; f.r = 1.9; f.next = 2.2; f.fig = new Robot({ body: '#a81d18', trim: '#d9a21c', eye: '#ffb020', bulk: 1.45 }); for (const s of [-1, 1]) part(join([[cyl(0.1, 0.12, 0.44, 22), '#3f454f'], [cyl(0.075, 0.075, 0.2, 20), '#8d939d', [0, 0.3, 0]], [cyl(0.095, 0.095, 0.05, 20), '#23262d', [0, 0.4, 0]], [box(0.16, 0.2, 0.26, 0.03), '#a81d18', [0, -0.12, 0.02]]]), vsteel(), { parent: f.fig.torso, pos: [s * 0.44, 0.66, 0.02], rot: [Math.PI / 2, 0, 0] }); f.g.add(f.fig.g); f.g.scale.setScalar(2.5);
    } else {
      const sh = type === 'shield'; f.fig = new Robot(sh ? { body: '#5b3aa8', trim: '#c9ced6', eye: '#c79bff' } : { body: '#2459a8', trim: '#d5d9df', eye: '#6BE8FF' }); f.g.add(f.fig.g); f.gun = part(rifle().clone(), vsteel(), { parent: f.fig.g });
      if (sh) { f.hp = f.max = 4; f.shield = new THREE.Group(); f.shield.position.set(0, 0.95, 0.58); f.fig.g.add(f.shield); const gm = std({ color: '#ffd873', transparent: true, opacity: 0.34, roughness: 0.08, emissive: '#ffb020', emissiveIntensity: 0.35, depthWrite: false }); gm.userData.own = true; part(box(0.92, 1.18, 0.03, 0.012), gm, { parent: f.shield, shadow: false }); part(join([...[-1, 1].flatMap(s => [[box(0.05, 1.26, 0.06, 0.015), '#3f454f', [s * 0.47, 0, 0]], [box(0.98, 0.05, 0.06, 0.015), '#3f454f', [0, s * 0.61, 0]]]), [box(0.94, 0.09, 0.05, 0.01), '#d9a21c', [0, -0.3, 0.01]], [box(0.2, 0.2, 0.06, 0.02), '#23262d', [0, 0, -0.03]]]), vpaint(), { parent: f.shield }); }
    }
    f.g.visible = false; w.add(f.g); this.foes.push(f); this.pose(f, 0);
  }
  center(f) { return f.type === 'drone' ? f.g.position.clone() : V(0, f.type === 'boss' ? 1.4 : 1.25, 0).multiplyScalar(f.g.scale.x).add(f.g.position); }
  pose(f, dt) {
    const g = f.g, cam = this.world.camera.position, t = this.t + f.seed; f.white = damp(f.white, 0, 12, dt); const k = f.st === 'in' ? clamp(f.t / 0.6, 0, 1) : 1, warn = f.st === 'aim';
    g.rotation.y = Math.atan2(cam.x - f.base.x, cam.z - f.base.z);
    if (f.type === 'drone') { g.position.set(f.base.x + Math.sin(t * 1.3) * 1.3, f.base.y + Math.sin(t * 2.1) * 0.35 + (1 - k) * 6, f.base.z); f.rot.forEach(r => (r.rotation.y += dt * 40)); { const q = warn ? 1.4 + Math.sin(this.t * 30) * 0.35 : 1; f.eye.scale.set(q, q, 0.6 * q); } f.m.emissiveIntensity = f.white * 0.7; if (f.st === 'dead') { f.v = (f.v || 2) - 12 * dt; f.fy = (f.fy || 0) + f.v * dt; g.position.y += f.fy; g.rotation.z += f.t * 6; } return; }
    const boss = f.type === 'boss', hide = f.type === 'bot' && f.base.y === 0 && f.st === 'hide' ? 1 : 0; f.duck = damp(f.duck || 0, hide, 9, dt);
    g.position.copy(f.base); if (boss) g.position.x += Math.sin(this.t * 0.7) * 3; else if (f.type === 'shield') g.position.x += Math.sin(t * 0.9) * 0.8; g.position.y -= (1 - k) * (f.base.y > 0 ? 2 : 1.8) * (boss ? 0 : 1); if (boss) g.position.y += (1 - k) * 12;
    f.fig.mat.emissiveIntensity = f.white * 0.55;
    const aim = warn || f.st === 'shoot' ? 1 : 0; f.aimK = damp(f.aimK || 0, aim, 10, dt); const a = f.aimK, y = 1.02 + a * 0.36;
    f.fig.pose({ hip: [0, 0.92 - f.duck * 0.45, 0], tilt: [0.08 + f.duck * 0.3 - f.white * 0.3, 0, Math.sin(t * 3) * 0.04], hands: boss ? [[-0.5, 0.95 + a * 0.5 + Math.sin(t * 3) * 0.05, 0.2 + a * 0.4], [0.5, 0.95 + a * 0.5 - Math.sin(t * 3) * 0.05, 0.2 + a * 0.4]] : [[-0.05, y - f.duck * 0.4, 0.42], [0.08, y - f.duck * 0.4, 0.3 + a * 0.12]], feet: [[-0.2, 0.05, 0.04], [0.2, 0.05, 0.04]] });
    if (f.gun) { f.gun.position.set(0.0, y + 0.06 - f.duck * 0.4, 0.55); f.gun.rotation.x = (1 - a) * 0.5; }
    f.fig.face(f.st === 'dead' ? 'ko' : f.white > 0.4 ? 'hurt' : aim ? 'angry' : 'ok'); if (f.st === 'dead') { const q = Math.min(1, f.t / 0.5); g.rotation.x = -q * q * 1.5; if (boss) g.position.y -= Math.max(0, f.t - 1) * 2; }
  }
  step(dt) {
    const r = this.rig, o = r.out, S = STOPS[this.i]; this.safe = Math.max(0, this.safe - dt); this.hurt = damp(this.hurt, 0, 3.5, dt); this.kick = damp(this.kick, 0, 14, dt); this.beamT -= dt; this.beam.visible = this.beamT > 0;
    const hidden = o.crouch > 0.45; if (hidden && !this.hid) { if (this.ammo < MAG) this.sfx.reload(); this.ammo = MAG; } this.hid = hidden;
    const a = r.aimNow; if (a) { this.ax = a.x; this.ay = a.y; } if (!hidden) { if (r.ev.trigger) this.fire({ x: this.ax, y: this.ay }); else if (r.ev.fire) this.fire(r.ev.fire); }
    if (this.moving) this.travel(dt); else {
      this.clock -= dt; if (this.clock < 5 && Math.ceil(this.clock) !== this.lastTick) { this.lastTick = Math.ceil(this.clock); this.sfx.beep(false); }
      if (this.clock <= 0) { this.over(false, 'Temps écoulé', this.stats()); return; }
      if (!this.foes.some(f => f.st !== 'dead')) {
        this.wave++; if (this.wave < S.waves.length) S.waves[this.wave].forEach(e => this.spawn(e));
        else if (this.i === STOPS.length - 1) { this.points(Math.ceil(this.clock) * 20 + this.lives * 200); this.over(true, 'Port sauvé !', this.stats()); return; }
        else { this.points(Math.ceil(this.clock) * 10, { x: this.app.W / 2, y: this.app.H * 0.36 }); this.i++; this.wave = -1; this.moving = true; this.go = 0; this.from = this.pos.clone(); this.fromLook = this.look.clone(); this.say('Avance !', C.teal); this.hype('ouais'); }
      }
    }
    for (const f of this.foes) this.think(f, dt); this.foes = this.foes.filter(f => { if (f.st === 'dead' && f.t > (f.type === 'boss' ? 2.5 : 0.75)) { const q = this.center(f); this.world.bits.burst(q, { n: 16, speed: 4, size: 0.035, colors: ['#ffb04a', '#8d939d', '#2b2f37'] }); this.smoke.burst(q, 9, 1.3, { size: 0.9, life: 1.1, a: 0.45, g: -0.6 }); this.world.scene.remove(f.g); f.g.traverse(o => { if (o.material?.userData?.own) o.material.dispose(); }); return false; } return true; });
    this.moveShots(dt, hidden); this.camStep(dt, o.crouch);
  }
  stats() { return `Étape ${this.i + 1} sur ${STOPS.length}. Précision : ${this.shotsN ? Math.round(this.hitsN / this.shotsN * 100) : 0} %`; }
  travel(dt) {
    const S = STOPS[this.i], first = !this.from; this.go = Math.min(1, (first ? (this.go === 1 && !this.started ? 0 : this.go) : this.go) + dt / (first ? 2 : 3.2)); this.started = true;
    const f = this.from || V(0, 0, 8), fl = this.fromLook || V(0, 1.5, -10), k = this.go * this.go * (3 - 2 * this.go); this.pos.lerpVectors(f, V(S.p[0], 0, S.p[1]), k); this.look.lerpVectors(fl, V(S.look[0], 1.5, S.look[1]), k);
    if (this.go > 0.5) this.placeCover(this.i); if (this.go >= 1) { this.moving = false; this.clock = S.time; this.say(S.boss ? 'Le gardien du port !' : 'Tire !', S.boss ? C.red : C.yellow); if (S.boss) { this.sfx.boom(); this.hype('allez'); } }
  }
  think(f, dt) {
    f.t += dt; if (f.st === 'in') { if (f.delay > 0) { f.delay -= dt; f.t = 0; return; } f.g.visible = true; if (f.t > 0.6) { f.st = 'wait'; f.t = 0; } }
    else if (f.st === 'wait' || f.st === 'hide') { f.next -= dt; if (f.st === 'hide' && f.next < 0.4) f.st = 'wait'; if (f.next <= 0) { f.st = 'aim'; f.t = 0; this.sfx.warn(); } }
    else if (f.st === 'aim') { const len = f.type === 'boss' ? 0.9 : 1.15 - this.i * 0.1; if (f.t > len) { f.st = 'shoot'; f.t = 0; f.burst = f.type === 'boss' ? (f.hp < f.max / 2 ? 5 : 3) : 1; f.bt = 0; } }
    else if (f.st === 'shoot') { f.bt -= dt; if (f.burst > 0 && f.bt <= 0) { f.burst--; f.bt = 0.28; this.enemyShot(f); } if (f.burst <= 0 && f.t > 0.4) { f.st = f.type === 'bot' && Math.random() < 0.6 ? 'hide' : 'wait'; f.t = 0; f.next = f.type === 'boss' ? rnd(1.6, 2.5) : rnd(1.5, 3) - this.i * 0.2; } }
    this.pose(f, dt);
  }
  enemyShot(f) { const at = this.center(f), cam = this.world.camera.position; at.addScaledVector(cam.clone().sub(at).normalize(), f.r); const m = part(sphere(0.11, 14), glow('#ff3a18', 5), { parent: this.world.scene, shadow: false }); part(sphere(0.24, 14), halo(), { parent: m, shadow: false }); m.position.copy(at); this.shots.push({ m, t: 0, a: at, dur: at.distanceTo(cam) / (12 + this.i * 1.2), ox: rnd(-0.25, 0.25) }); this.sfx.laser(); }
  moveShots(dt, hidden) {
    const cam = this.world.camera; for (const s of this.shots) {
      s.t += dt; const k = s.t / s.dur, to = V(cam.position.x + s.ox, 1.5, cam.position.z); s.m.position.lerpVectors(s.a, to, k); s.m.scale.setScalar(1 + Math.sin(this.t * 40) * 0.15); if (k < 0.97) continue; s.done = true; this.world.scene.remove(s.m);
      if (hidden) { this.points(15); this.word('Ouf !', { x: this.app.W / 2, y: this.app.H * 0.4 }, { color: C.teal, size: 0.05 }); this.sfx.block(); }
      else if (this.safe <= 0) { this.lives--; this.safe = 1.2; this.hurt = 1; this.world.shake(0.25); this.sfx.hurt(); this.hype('oh'); this.word('AÏE !', { x: this.app.W / 2, y: this.app.H * 0.45 }, { color: '#fff', burst: C.red, size: 0.11 }); if (this.lives <= 0) { this.over(false, 'Touché !', this.stats()); break; } }
    } this.shots = this.shots.filter(s => !s.done);
  }
  fire(a) {
    if (this.ammo <= 0) { this.sfx.empty(); return; } this.ammo--; this.shotsN++; this.kick = 1; this.sfx.shot(); const { W, H } = this.app, sx = (a.x + 1) / 2 * W, sy = (a.y + 1) / 2 * H, cam = this.world.camera; let hit = null, bd = 1e9;
    // tir aidé : la cible la plus proche du viseur, avec une petite marge
    const test = (o, p, r) => { const q = this.pt(p); if (q.z > 1) return; const pr = r / p.distanceTo(cam.position) / Math.tan(cam.fov * Math.PI / 360) * H / 2, d = Math.hypot(q.x - sx, q.y - sy); if (d < pr + H * 0.045 && d - pr < bd) { bd = d - pr; hit = { o, p: p.clone() }; } };
    for (const f of this.foes) if (f.st !== 'dead' && f.st !== 'in' && f.duck !== undefined ? f.duck < 0.6 : f.st !== 'dead' && f.st !== 'in') test(f, this.center(f), f.r); for (const s of this.shots) test(s, s.m.position, 0.25);
    const end = hit ? hit.p : this.stage.unproject(this.world, sx, sy, 30), st = this.gun.position.clone(); this.beam.position.lerpVectors(st, end, 0.5); this.beam.scale.y = st.distanceTo(end); this.beam.quaternion.setFromUnitVectors(V(0, 1, 0), end.clone().sub(st).normalize()); this.beam.visible = true; this.beamT = 0.07;
    if (!hit) { this.combo = 0; return; } this.hitsN++; this.combo++; if (this.combo % 8 === 0) this.hype('he'); const f = hit.o; this.world.bits.burst(hit.p, { n: 10, speed: 4.5, size: 0.022, colors: ['#ffd27a', '#ffffff', '#ff9a3a'], life: 0.45 });
    if (f.m && f.dur) { f.done = true; this.world.scene.remove(f.m); this.shots = this.shots.filter(s => s !== f); this.points(40, hit.p); this.sfx.good(); return; }
    f.hp--; f.white = 1; if (f.shield) { if (f.hp > 1) this.sfx.block(); else if (f.shield.visible) { f.shield.visible = false; this.word('Bouclier brisé', hit.p, { size: 0.045 }); } }
    if (f.hp > 0) { this.points(20); this.sfx.punch(0.5); if (f.type === 'boss' && f.hp === Math.floor(f.max / 2)) { this.say('Il s’énerve !', C.red); this.hype('allez'); } return; }
    f.st = 'dead'; f.t = 0; const pts = { bot: 100, drone: 150, shield: 250, boss: 2000 }[f.type] + Math.min(200, this.combo * 10); this.points(pts); this.word('+' + pts, hit.p, { color: '#fff', burst: C.orange, size: 0.06 }); this.smoke.burst(hit.p, 8, 1.6, { size: 0.8, life: 0.9, a: 0.5, g: -0.5 }); this.sfx.boom(); if (f.type === 'boss') { this.world.shake(0.6); this.world.bits.burst(hit.p, { n: 90, speed: 10, size: 0.07, colors: ['#ffb04a', '#ffffff', '#ff5a1e', '#2b2f37'] }); this.shots.forEach(s => this.world.scene.remove(s.m)); this.shots = []; }
  }
  camStep(dt, crouch) {
    const cam = this.world.camera; this.low = damp(this.low, this.moving ? 0 : crouch > 0.45 ? 1 : crouch * 0.6, 13, dt); const bob = this.moving && this.phase === 'play' ? Math.abs(Math.sin(this.t * 7)) * 0.07 : 0;
    cam.position.set(this.pos.x, 1.6 - this.low * 0.88 + bob, this.pos.z); cam.lookAt(this.look.x, 1.5 - this.low * 0.5, this.look.z); cam.updateMatrixWorld(); this.world.sunAt(V(lerp(this.pos.x, this.look.x, 0.7), 0, lerp(this.pos.z, this.look.z, 0.7)));
    this.smoke.update(dt, this.app.H); this.sea.material.uniforms.time.value = this.t;
    // pistolet : suit la visée
    const aim = this.stage.unproject(this.world, (this.ax + 1) / 2 * this.app.W, (this.ay + 1) / 2 * this.app.H, 12), side = this.rig.aim.side === 'l' ? -1 : 1; this.gx = damp(this.gx ?? 0.24, side * 0.2 + this.ax * 0.14, 12, dt); const q = V(this.gx, -0.25 - this.ay * 0.07 - this.low * 0.1, -0.62 + this.kick * 0.09).applyMatrix4(cam.matrixWorld); this.gun.position.copy(q); this.gun.lookAt(q.clone().multiplyScalar(2).sub(aim)); this.gun.rotateX(this.kick * 0.35);
  }
  hud(c, W, H, u) {
    if (this.hurt > 0.02) { c.fillStyle = `rgba(255,40,30,${this.hurt * 0.4})`; c.fillRect(0, 0, W, H); } this.drawScore(c, W, u); for (let i = 0; i < LIVES; i++) drawEmoji(c, i < this.lives ? '❤️' : '🖤', 16 + u * 2.1 + i * u * 0.95, 16 + u * 0.65, u * 0.8); if (!this.moving) this.drawTime(c, W, u, this.clock);
    // ennemis qui visent : cercle qui se referme
    for (const f of this.foes) if (f.st === 'aim') { const p = this.pt(this.center(f)), k = clamp(f.t / 1.1, 0, 1); c.lineWidth = 6; c.strokeStyle = C.red; c.beginPath(); c.arc(p.x, p.y, H * (0.13 - 0.08 * k), 0, 7); c.stroke(); txt(c, '!', p.x, p.y - H * 0.13, H * 0.07, { color: C.red }); }
    const boss = this.foes.find(f => f.type === 'boss'); if (boss) bar(c, W * 0.3, 16 + u * 1.75, W * 0.4, u * 0.35, boss.hp / boss.max, C.red);
    // munitions
    const bw = u * 0.34, x0 = W - 26 - MAG * bw * 1.35, y0 = H - 26 - u; for (let i = 0; i < MAG; i++) { c.fillStyle = INK; c.fillRect(x0 + i * bw * 1.35 - 3, y0 - 3, bw + 6, u + 6); c.fillStyle = i < this.ammo ? C.yellow : '#5C5580'; c.fillRect(x0 + i * bw * 1.35, y0, bw, u); }
    if (this.rig.trig > 0) txt(c, 'Bouton actif', W - 26, y0 - u * 0.45, u * 0.42, { align: 'right', body: true });
    if (this.hid) txt(c, 'À l’abri', W / 2, H * 0.6, H * 0.07, { color: C.teal }); else if (this.ammo === 0) txt(c, 'Vide ! Baisse-toi pour recharger', W / 2, H * 0.72, H * 0.055, { color: C.yellow }); else if (this.shots.length) txt(c, 'Baisse-toi !', W / 2, H * 0.72, H * 0.065 * (1 + Math.sin(this.t * 20) * 0.05), { color: C.red });
    if (this.rig.present && !this.rig.aim.ok && !this.hid) txt(c, 'Lève le bras vers l’écran pour viser', W / 2, H * 0.84, H * 0.04, { body: true }); if (!this.rig.present) txt(c, 'Sans caméra : souris pour viser et tirer, flèche du bas pour se baisser', W / 2, H * 0.92, H * 0.026, { body: true });
    if (!this.hid) { const x = (this.ax + 1) / 2 * W, y = (this.ay + 1) / 2 * H, r = H * 0.038 * (1 + this.kick * 0.5); for (const [lw, col] of [[11, INK], [5, this.ammo ? C.yellow : C.red]]) { c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * r * 0.6, y + b * r * 0.6); c.lineTo(x + a * r * 1.5, y + b * r * 1.5); } c.stroke(); } }
  }
}
