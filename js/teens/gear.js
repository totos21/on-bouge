// Objets réalistes partagés : gants de boxe, robots, drones, et assemblage de pièces en une seule forme.
import { THREE, V, box, cyl, sphere, bend, clamp, canvasTex } from './engine.js';
import { std, once, nets, rnd } from './real.js';
import { pbr, pbrTex, metal, paint } from './mats.js';

// réunit des morceaux [forme, couleur, position, rotation, échelle] en une seule forme colorée
export function join(list) {
  const P = [], N = [], K = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const [g, col, p = [0, 0, 0], r = [0, 0, 0], s = 1] of list) { const b = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(M.compose(V(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? V(...s) : V(s, s, s))), n = b.attributes.position.count; for (const v of b.attributes.position.array) P.push(v); for (const v of b.attributes.normal.array) N.push(v); c.set(col); for (let i = 0; i < n; i++) K.push(c.r, c.g, c.b); b.dispose(); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
export const vpaint = once(() => std({ vertexColors: true, roughness: 0.42, metalness: 0.25 })), vsteel = once(() => std({ vertexColors: true, roughness: 0.32, metalness: 0.85 }));
export const part = (geo, mat, { parent, pos, rot, scale, shadow = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scale) Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale); if (parent) parent.add(m); return m; };

// ---------- gant de boxe ---------- vers +y : le poing ; pouce du côté x = s
const gloveGeo = [-1, 1].map((s) => once(() => {
  const el = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d); return (k - 1) * Math.min(...r); }, su = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); };
  const cap = (x, y, z, a, b, r) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = clamp(((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2), 0, 1); return Math.hypot(x - a[0] - u[0] * k, y - a[1] - u[1] * k, z - a[2] - u[2] * k) - r; };
  const g = nets((x, y, z) => { let d = su(el(x, y, z, [0, 0.035, 0.006], [0.079, 0.092, 0.07]), el(x, y, z, [0, 0.055, -0.03], [0.066, 0.06, 0.05]), 0.03); d = su(d, cap(x, y, z, [s * 0.058, -0.035, -0.015], [s * 0.066, 0.045, -0.038], 0.03), 0.012); d = su(d, cap(x, y, z, [0, -0.05, 0], [0, -0.13, 0], 0.052 + Math.max(0, -y - 0.09) * 0.12), 0.024); if (y < -0.075) d += 0.0025 * Math.max(0, Math.cos((y + 0.1) * 190)) - 0.001; return Math.max(d, -y - 0.155); }, [-0.13, -0.175, -0.12], [0.13, 0.15, 0.12], 0.0075), p = g.attributes.position, K = [], U = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = y < -0.082; const v = w ? (y > -0.1 || y < -0.143 ? 0.03 : 0.9) : 1; w ? K.push(v, v, v) : K.push(-1, 0, 0); U.push(Math.atan2(p.getX(i), p.getZ(i)) * 0.3, y * 4); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}));
// col : couleur du cuir ; renvoie un maillage dont material.emissive peut s'allumer
export function glove(col, s) {
  const m = std({ color: '#ffffff', vertexColors: true, roughness: 0.34, normalMap: pbrTex('leather_red_02', 'n', 2.5), normalScale: new THREE.Vector2(0.45, 0.45), emissive: col, emissiveIntensity: 0 }); m.userData.own = true; const c = new THREE.Color(col), g = gloveGeo[s < 0 ? 0 : 1]().clone(), k = g.attributes.color; for (let i = 0; i < k.count; i++) if (k.getX(i) < 0) k.setXYZ(i, c.r, c.g, c.b); return part(g, m);
}

// ---------- robot ---------- mêmes poses que Figure : hip, tilt, hands, feet, elbows, knees
const G = (l) => l, JNT = '#23262d', STEEL = '#8d939d';
const limb = (len, r, col) => join([[cyl(r * 0.42, r * 0.42, len, 12), STEEL], [box(r * 1.75, len * 0.6, r * 1.8, r * 0.4), col, [0, len * 0.06, 0]], [box(r * 1.2, len * 0.34, r * 0.5, r * 0.15), JNT, [0, len * 0.04, -r * 0.85]], [cyl(r * 0.2, r * 0.2, len * 0.8, 8), '#c9ced6', [r * 0.75, 0, -r * 0.6]], [cyl(r * 0.2, r * 0.2, len * 0.8, 8), '#c9ced6', [-r * 0.75, 0, -r * 0.6]]]);
const joint = (r) => join([[sphere(r, 16), JNT], [cyl(r * 0.72, r * 0.72, r * 2.3, 18), STEEL, [0, 0, 0], [0, 0, Math.PI / 2]], [cyl(r * 0.38, r * 0.38, r * 2.5, 6), '#d8b13a', [0, 0, 0], [0, 0, Math.PI / 2]]]);
const between = (m, a, b) => { const d = b.clone().sub(a), l = d.length() || 1; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); };
export class Robot {
  constructor({ body = '#2F6FD0', trim = '#e8ecf2', eye = '#6BE8FF', bulk = 1, hand = null } = {}) {
    const g = this.g = new THREE.Group(), b = bulk; this.L = { up: 0.29, lo: 0.27, th: 0.42, sh: 0.42, sw: 0.24 * b, hw: 0.115 * b }; this.mat = std({ vertexColors: true, roughness: 0.38, metalness: 0.35, emissive: '#ffffff', emissiveIntensity: 0, normalMap: pbrTex('brushed_concrete', 'n', 2), normalScale: new THREE.Vector2(0.15, 0.15) }); this.mat.normalMap = null; this.mat.userData.own = true; this.eyeC = eye; const add = (geo, parent = g) => part(geo, this.mat, { parent });
    this.torso = new THREE.Group(); g.add(this.torso);
    add(join([[box(0.42 * b, 0.27, 0.27 * b, 0.06), body, [0, 0.38, 0.005]], [box(0.3 * b, 0.17, 0.05, 0.02), trim, [0, 0.4, 0.135 * b]], [box(0.26 * b, 0.05, 0.03, 0.01), JNT, [0, 0.285, 0.13 * b]], ...[-1, 1].map(s => [box(0.11 * b, 0.13, 0.3 * b, 0.035), trim, [s * 0.215 * b, 0.45, 0]]), ...[0.06, 0.12, 0.18, 0.24].map(y => [cyl(0.105 * b, 0.112 * b, 0.038, 18), y % 0.12 < 0.01 ? STEEL : JNT, [0, y, 0]]), ...[-1, 1].map(s => [cyl(0.018, 0.018, 0.26, 8), '#c9ced6', [s * 0.11 * b, 0.14, 0.07]]), [box(0.25 * b, 0.25, 0.1, 0.03), JNT, [0, 0.38, -0.165 * b]], ...[-1, 1].map(s => [cyl(0.032, 0.032, 0.2, 14), STEEL, [s * 0.075 * b, 0.4, -0.215 * b]]), [cyl(0.052, 0.062, 0.12, 14), JNT, [0, 0.56, 0]], ...[0.54, 0.575, 0.61].map(y => [new THREE.TorusGeometry(0.056, 0.009, 6, 18), STEEL, [0, y, 0], [Math.PI / 2, 0, 0]])]), this.torso);
    this.core = part(new THREE.CircleGeometry(0.035 * b, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(eye).multiplyScalar(2.4) }), { parent: this.torso, pos: [0, 0.4, 0.161 * b], shadow: false }); this.core.material.userData.own = true;
    this.pelvis = add(join([[box(0.27 * b, 0.13, 0.2 * b, 0.045), body], [cyl(0.075, 0.075, 0.34 * b, 14), STEEL, [0, -0.03, 0], [0, 0, Math.PI / 2]], [box(0.13 * b, 0.13, 0.22 * b, 0.03), JNT, [0, -0.045, 0]]]));
    // tête : casque blindé, visière lumineuse, capteurs
    this.head = new THREE.Group(); g.add(this.head); const hs = 1 + (b - 1) * 0.45; add(join([[box(0.2 * hs, 0.21 * hs, 0.23 * hs, 0.065), body, [0, 0.125 * hs, 0]], [box(0.215 * hs, 0.07 * hs, 0.17 * hs, 0.03), trim, [0, 0.205 * hs, -0.02]], [box(0.15 * hs, 0.06 * hs, 0.05, 0.018), JNT, [0, 0.045 * hs, 0.1 * hs]], ...[-1, 1].map(s => [cyl(0.045 * hs, 0.05 * hs, 0.04, 18), STEEL, [s * 0.11 * hs, 0.12 * hs, 0], [0, 0, Math.PI / 2]]), [cyl(0.005, 0.005, 0.13, 6), JNT, [0.085 * hs, 0.27 * hs, -0.05]], ...[-1, 0, 1].map(i => [box(0.012, 0.045 * hs, 0.02, 0.004), STEEL, [i * 0.03, 0.045 * hs, 0.122 * hs]])]), this.head);
    part(box(0.17 * hs, 0.062 * hs, 0.05, 0.022), paint('#07090c', 0.12), { parent: this.head, pos: [0, 0.135 * hs, 0.1 * hs], shadow: false }); this.eye = part(box(0.135 * hs, 0.022 * hs, 0.02, 0.009), new THREE.MeshBasicMaterial(), { parent: this.head, pos: [0, 0.137 * hs, 0.119 * hs], shadow: false }); this.eye.material.userData.own = true;
    const R = [0.056 * b, 0.05 * b, 0.077 * b, 0.063 * b]; this.arm = [0, 1].map(() => [add(limb(0.29, R[0], body)), add(limb(0.27, R[1], trim)), add(joint(R[0] * 1.15)), add(joint(R[1] * 1.05))]); this.leg = [0, 1].map(() => [add(limb(0.42, R[2], body)), add(limb(0.42, R[3], trim)), add(joint(R[2] * 1.05)), add(joint(R[3] * 1.08))]);
    this.hand = [0, 1].map(() => { if (hand) { const h = hand(); g.add(h); return h; } return add(join([[box(0.085 * b, 0.09 * b, 0.05 * b, 0.018), JNT], ...[-1.5, -0.5, 0.5, 1.5].map(i => [box(0.017 * b, 0.075 * b, 0.03 * b, 0.007), STEEL, [i * 0.021 * b, 0.065 * b, 0.012]]), [box(0.02 * b, 0.06 * b, 0.022, 0.007), STEEL, [0.05 * b, 0.02, 0.025], [0, 0, -0.5]]])); });
    this.foot = [0, 1].map(() => add(join([[box(0.13 * b, 0.05, 0.29 * b, 0.02), JNT, [0, -0.02, 0]], [box(0.11 * b, 0.075, 0.2 * b, 0.03), body, [0, 0.025, 0.02]], [box(0.1 * b, 0.05, 0.08, 0.02), trim, [0, 0.025, 0.11 * b]]]))); this.face('ok');
  }
  face(m) { if (m === this.fm) return; this.fm = m; const c = { angry: '#FF3A22', hurt: '#FFB020', ko: '#20262e' }[m] || this.eyeC; this.eye.material.color.set(c).multiplyScalar(m === 'ko' ? 1 : 3.2); this.core.material.color.set(c).multiplyScalar(m === 'ko' ? 1 : 2.6); this.eye.scale.set(1, m === 'angry' ? 1.35 : m === 'hurt' ? 0.45 : 1, 1); }
  pose({ hip = [0, 0.93, 0], tilt = [0, 0, 0], hands, feet = [[-0.14, 0.05, 0.04], [0.14, 0.05, 0.04]], elbows = [[-1, -0.6, -0.3], [1, -0.6, -0.3]], knees = [[-0.25, 0, 1], [0.25, 0, 1]], headTilt = [0, 0, 0] }) {
    const h = V(...hip), L = this.L; this.pelvis.position.copy(h); this.torso.position.copy(h).y += 0.05; this.torso.rotation.set(...tilt); this.torso.updateMatrix(); const M = this.torso.matrix; this.head.position.copy(V(0, 0.6, 0).applyMatrix4(M)); this.head.rotation.set(tilt[0] * 0.4 + headTilt[0], tilt[1] + headTilt[1], tilt[2] * 0.6 + headTilt[2]);
    [0, 1].forEach(i => {
      const s = i ? 1 : -1, sh = V(s * L.sw * 1.12, 0.46, 0).applyMatrix4(M), hd = V(...hands[i]), el = bend(sh, hd, L.up, L.lo, V(...elbows[i])), [a, b, c, d] = this.arm[i]; between(a, sh, el); between(b, el, hd); c.position.copy(sh); d.position.copy(el); this.hand[i].position.copy(hd); this.hand[i].quaternion.copy(b.quaternion);
      const hp = V(s * L.hw, -0.02, 0).add(h), an = V(...feet[i]); an.y += 0.06; an.z -= 0.04; const kn = bend(hp, an, L.th, L.sh, V(...knees[i])), [e, f, j, k] = this.leg[i]; between(e, hp, kn); between(f, kn, an); j.position.copy(hp); k.position.copy(kn); this.foot[i].position.set(an.x, an.y - 0.06, an.z + 0.04);
    });
  }
}
// ---------- drone ---------- coque, carénages, hélices floues, œil lumineux
export function drone(col, eyeCol, { rotors = true, spikes = false } = {}) {
  const g = new THREE.Group(), m = std({ vertexColors: true, roughness: 0.32, metalness: 0.4, emissive: '#ffffff', emissiveIntensity: 0 }); m.userData.own = true; const L = [[sphere(0.36, 30), col, [0, 0, 0], [0, 0, 0], [1, 0.72, 1]], [new THREE.TorusGeometry(0.355, 0.035, 10, 44), JNT, [0, 0, 0], [Math.PI / 2, 0, 0]], [sphere(0.25, 20), '#e9edf2', [0, 0.12, -0.03], [0, 0, 0], [1, 0.62, 1]], [cyl(0.17, 0.2, 0.1, 24), JNT, [0, 0, 0.3], [Math.PI / 2, 0, 0]], [new THREE.TorusGeometry(0.17, 0.022, 8, 30), STEEL, [0, 0, 0.35]], [cyl(0.05, 0.03, 0.14, 12), STEEL, [0, -0.29, 0.05]], [box(0.2, 0.05, 0.16, 0.02), JNT, [0, -0.24, 0.02]]], blades = [];
  if (rotors) for (const [x, z] of [[-0.56, -0.24], [0.56, -0.24], [-0.56, 0.24], [0.56, 0.24]]) { L.push([box(0.4, 0.035, 0.05, 0.012), STEEL, [x * 0.68, 0.04, z * 0.7], [0, Math.atan2(-z, x), 0]], [new THREE.TorusGeometry(0.19, 0.016, 8, 30), JNT, [x, 0.08, z], [Math.PI / 2, 0, 0]], [cyl(0.03, 0.035, 0.09, 12), JNT, [x, 0.06, z]]); const b = part(new THREE.CircleGeometry(0.17, 24), paint('#aab2bd', 0.5, { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), { parent: g, pos: [x, 0.1, z], rot: [-Math.PI / 2, 0, 0], shadow: false }), k = part(box(0.32, 0.006, 0.028, 0), paint('#15181d', 0.5), { parent: g, pos: [x, 0.1, z], shadow: false }); blades.push(k); void b; }
  if (spikes) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L.push([new THREE.ConeGeometry(0.055, 0.26, 10), STEEL, [Math.cos(a) * 0.46, Math.sin(a) * 0.35, 0], [0, 0, a - Math.PI / 2]], [cyl(0.07, 0.075, 0.05, 12), JNT, [Math.cos(a) * 0.35, Math.sin(a) * 0.26, 0], [0, 0, a - Math.PI / 2]]); }
  part(join(L), m, { parent: g }); const eye = part(sphere(0.12, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(eyeCol).multiplyScalar(3) }), { parent: g, pos: [0, 0, 0.32], scale: [1, 1, 0.6], shadow: false }); eye.material.userData.own = true; return { g, own: m, eye, blades };
}
// ---------- quille ---------- profil réel, deux filets rouges au col
export const pinShape = once(() => {
  const c = new THREE.SplineCurve([[0.0255, 0], [0.036, 0.03], [0.052, 0.07], [0.0605, 0.115], [0.057, 0.155], [0.042, 0.2], [0.028, 0.24], [0.0235, 0.27], [0.027, 0.3], [0.0322, 0.33], [0.029, 0.358], [0.016, 0.376]].map(([x, y]) => new THREE.Vector2(x, y))), pts = [new THREE.Vector2(0, 0), ...c.getPoints(56), new THREE.Vector2(0, 0.38)], g = new THREE.LatheGeometry(pts, 28), p = g.attributes.position, k = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = (y > 0.234 && y < 0.247) || (y > 0.262 && y < 0.275), b = y < 0.012; k.push(...(r ? [0.6, 0.012, 0.02] : b ? [0.25, 0.22, 0.2] : [0.93, 0.92, 0.88])); } g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.computeVertexNormals(); return g;
});
export const pinMat = once(() => std({ vertexColors: true, roughness: 0.16 }));
// boule de bowling : résine marbrée, trois trous
export function bowlBall(r, col = '#0d2f86', col2 = '#3f7be8') {
  const map = canvasTex(512, 256, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { c.strokeStyle = i % 3 ? col2 : '#050c26'; c.globalAlpha = 0.05 + Math.random() * 0.16; c.lineWidth = 2 + Math.random() * 16; let x = Math.random() * W, y = Math.random() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.quadraticCurveTo(x + rnd(-60, 60), y + rnd(-40, 40), x += rnd(-80, 80), y += rnd(-50, 50)); c.stroke(); } c.globalAlpha = 1; });
  const m = std({ map, roughness: 0.07 }); m.userData.own = true; const o = part(sphere(r, 48), m, {}), h = paint('#020308', 0.9); for (const [x, y] of [[-0.022, 0.6], [0.022, 0.6], [0, 0.05]]) { const d = V(x / r, y === 0.6 ? 0.78 : 0.42, 0.62).normalize(), q = part(new THREE.CircleGeometry(0.0135, 18), h, { parent: o, shadow: false }); q.position.copy(d).multiplyScalar(r * 1.004); q.quaternion.setFromUnitVectors(V(0, 0, 1), d); } return o;
}
void G; void metal; void pbr;
