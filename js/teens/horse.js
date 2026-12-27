// Cheval réaliste : une forme sculptée par des volumes fondus ensemble (os et muscles), un squelette, une robe peinte point
// par point, des crins, la selle et la bride posées sur la peau. Cinq chevaux, une seule forme. L'avant est vers +z.
import { THREE, V, clamp, lerp, damp, torus, sphere, canvasTex } from './engine.js';
import { std, once } from './real.js';
import { pbrTex } from './mats.js';
import { part } from './gear.js';
import { Person, plainCloth } from './people.js';
import { polygonize, sm, rgb, mc, noise } from '../kids/furry.js';

// ---------- squelette ---------- côté L : x positif
const REST = {
  body: [null, 0, 1.25, 0], croup: ['body', 0, 1.35, -0.35], neck1: ['body', 0, 1.32, 0.45], neck2: ['neck1', 0, 1.58, 0.76], head: ['neck2', 0, 1.9, 1.06],
  tail1: ['croup', 0, 1.49, -0.82], tail2: ['tail1', 0, 1.22, -0.98], tail3: ['tail2', 0, 0.92, -1.02],
};
for (const [s, k] of [['L', 1], ['R', -1]]) Object.assign(REST, {
  ['ear' + s]: ['head', 0.045 * k, 1.985, 1.09], ['fU' + s]: ['body', 0.155 * k, 1.2, 0.44], ['fL' + s]: ['fU' + s, 0.152 * k, 0.545, 0.462], ['fF' + s]: ['fL' + s, 0.152 * k, 0.21, 0.452],
  ['hU' + s]: ['croup', 0.16 * k, 1.28, -0.5], ['hL' + s]: ['hU' + s, 0.18 * k, 0.97, -0.45], ['hC' + s]: ['hL' + s, 0.17 * k, 0.625, -0.8], ['hF' + s]: ['hC' + s, 0.165 * k, 0.22, -0.785],
});
const NAMES = Object.keys(REST), NI = Object.fromEntries(NAMES.map((n, i) => [n, i]));

// ---------- volumes ---------- e : ellipsoïde ; c : tube conique (mêmes formes que dans furry.js, en plus rapide : il y a beaucoup de points à calculer)
const e = (bone, p, r, rot = [0, 0, 0], k = 0.045) => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).elements, [px, py, pz] = p, [a, b, q] = r.map(v => 1 / v), mr = Math.min(...r);
  return { bone, k, c: p, R: Math.max(...r), d: (x, y, z) => { x -= px; y -= py; z -= pz; const u = (m[0] * x + m[1] * y + m[2] * z) * a, v = (m[4] * x + m[5] * y + m[6] * z) * b, w = (m[8] * x + m[9] * y + m[10] * z) * q, k0 = Math.sqrt(u * u + v * v + w * w); return k0 < 1e-5 ? -mr : k0 * (k0 - 1) / Math.sqrt(u * u * a * a + v * v * b * b + w * w * q * q); } };
};
const c = (bone, a, b, ra, rb, k = 0.03) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz;
  return { bone, k, c: a.map((v, i) => (v + b[i]) / 2), R: Math.sqrt(L) / 2 + Math.max(ra, rb), d: (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; let t = (x * dx + y * dy + z * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= dx * t; y -= dy * t; z -= dz * t; return Math.sqrt(x * x + y * y + z * z) - ra - (rb - ra) * t; } };
};
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - h * h / (4 * k); };
// ---------- volumes ---------- la moitié gauche (x > 0) ; l'autre est son reflet
const BL = [
  // tronc
  e('body', [0, 1.2, -0.04], [0.285, 0.325, 0.62], [0.03, 0, 0], 0.12), e('body', [0, 1.23, 0.34], [0.225, 0.345, 0.33], [0, 0, 0], 0.12), e('body', [0, 1.27, -0.42], [0.25, 0.25, 0.32], [0, 0, 0], 0.12),
  c('body', [0, 1.5, 0.38], [0, 1.46, 0.08], 0.072, 0.075, 0.12), c('body', [0, 1.41, 0.05], [0, 1.42, -0.45], 0.1, 0.11, 0.1),
  e('body', [0.165, 1.3, 0.41], [0.082, 0.27, 0.13], [0.42, 0, -0.12], 0.05), e('body', [0.125, 1.12, 0.565], [0.082, 0.12, 0.085], [0.3, 0, 0], 0.07), e('body', [0.07, 1.06, 0.62], [0.085, 0.14, 0.1], [0, 0, 0], 0.04), e('body', [0, 0.98, 0.42], [0.13, 0.12, 0.2], [0, 0, 0], 0.08),
  // croupe et cuisse
  e('croup', [0, 1.345, -0.55], [0.225, 0.225, 0.34], [0.12, 0, 0], 0.1), e('croup', [0.1, 1.4, -0.52], [0.145, 0.165, 0.28], [0.12, 0, 0], 0.07), e('croup', [0.185, 1.39, -0.38], [0.075, 0.075, 0.09], [0, 0, 0], 0.06), e('croup', [0.12, 1.2, -0.72], [0.115, 0.235, 0.165], [-0.1, 0, 0], 0.06), c('croup', [0, 1.5, -0.7], [0, 1.42, -0.86], 0.055, 0.032, 0.07),
  e('hU', [0.165, 1.12, -0.54], [0.115, 0.26, 0.215], [0.15, 0, 0.05], 0.06), e('hU', [0.185, 0.965, -0.42], [0.078, 0.11, 0.095], [0, 0, 0], 0.06), e('hU', [0.15, 0.98, -0.65], [0.088, 0.2, 0.115], [0.35, 0, 0], 0.05),
  // jambe arrière
  c('hL', [0.185, 0.92, -0.49], [0.172, 0.66, -0.755], 0.084, 0.044, 0.04), e('hL', [0.192, 0.85, -0.555], [0.062, 0.14, 0.082], [0.7, 0, 0], 0.04), c('hL', [0.168, 0.84, -0.7], [0.169, 0.66, -0.857], 0.03, 0.021, 0.035),
  e('hL', [0.169, 0.612, -0.8], [0.043, 0.068, 0.056], [0, 0, 0], 0.03), c('hC', [0.169, 0.6, -0.845], [0.167, 0.5, -0.835], 0.027, 0.022, 0.03),
  c('hC', [0.168, 0.6, -0.805], [0.165, 0.25, -0.78], 0.035, 0.0275, 0.025), c('hC', [0.167, 0.54, -0.838], [0.165, 0.25, -0.815], 0.018, 0.018, 0.014), e('hC', [0.165, 0.217, -0.79], [0.036, 0.04, 0.046], [0, 0, 0], 0.03),
  c('hF', [0.165, 0.195, -0.783], [0.167, 0.105, -0.728], 0.03, 0.034, 0.03), c('hF', [0.167, 0.088, -0.72], [0.17, 0.0, -0.69], 0.042, 0.058, 0.014),
  // jambe avant
  e('fU', [0.17, 1.1, 0.37], [0.07, 0.15, 0.125], [0.3, 0, 0], 0.05), c('fU', [0.155, 1.02, 0.42], [0.152, 0.6, 0.462], 0.078, 0.041, 0.05), e('fU', [0.166, 0.9, 0.455], [0.056, 0.14, 0.068], [0, 0, 0], 0.04), e('fU', [0.152, 0.86, 0.4], [0.045, 0.14, 0.045], [-0.05, 0, 0], 0.03),
  e('fL', [0.152, 0.54, 0.468], [0.043, 0.058, 0.047], [0, 0, 0], 0.028), c('fL', [0.152, 0.51, 0.46], [0.152, 0.24, 0.455], 0.032, 0.0265, 0.025), c('fL', [0.152, 0.52, 0.428], [0.152, 0.24, 0.424], 0.018, 0.018, 0.014), e('fL', [0.152, 0.208, 0.45], [0.036, 0.04, 0.045], [0, 0, 0], 0.03),
  c('fF', [0.152, 0.185, 0.458], [0.153, 0.1, 0.51], 0.03, 0.034, 0.03), c('fF', [0.153, 0.088, 0.517], [0.155, 0.0, 0.545], 0.042, 0.059, 0.014),
  // encolure
  c('neck1', [0, 1.29, 0.44], [0, 1.57, 0.74], 0.172, 0.112, 0.09), c('neck2', [0, 1.57, 0.74], [0, 1.83, 0.99], 0.112, 0.082, 0.05), c('neck1', [0, 1.14, 0.53], [0, 1.45, 0.83], 0.125, 0.078, 0.08), c('neck2', [0, 1.45, 0.83], [0, 1.7, 1.03], 0.078, 0.064, 0.04),
  c('neck1', [0, 1.5, 0.38], [0, 1.78, 0.7], 0.056, 0.047, 0.07), c('neck2', [0, 1.78, 0.7], [0, 1.955, 0.97], 0.047, 0.046, 0.06), c('neck1', [0.085, 1.3, 0.55], [0.05, 1.6, 0.86], 0.06, 0.042, 0.05),
  // tête
  e('head', [0, 1.905, 1.13], [0.082, 0.1, 0.115], [0, 0, 0], 0.05), e('head', [0.046, 1.79, 1.155], [0.043, 0.118, 0.098], [-0.62, 0, 0], 0.045), c('head', [0, 1.875, 1.2], [0, 1.64, 1.44], 0.079, 0.047, 0.04), c('head', [0, 1.92, 1.22], [0, 1.655, 1.495], 0.044, 0.03, 0.035),
  c('head', [0.022, 1.755, 1.19], [0.008, 1.575, 1.41], 0.044, 0.034, 0.04), c('head', [0.074, 1.875, 1.2], [0.05, 1.755, 1.33], 0.013, 0.009, 0.02), e('head', [0.066, 1.905, 1.2], [0.024, 0.024, 0.045], [-0.6, 0, 0], 0.025),
  e('head', [0, 1.59, 1.478], [0.054, 0.056, 0.063], [0, 0, 0], 0.035), e('head', [0.034, 1.607, 1.512], [0.024, 0.034, 0.026], [-0.3, 0, 0], 0.018), e('head', [0, 1.553, 1.484], [0.04, 0.028, 0.043], [0, 0, 0], 0.012), e('head', [0, 1.533, 1.448], [0.035, 0.027, 0.036], [0, 0, 0], 0.014),
  e('ear', [0.052, 2.052, 1.098], [0.03, 0.085, 0.024], [0.12, 0, -0.14], 0.02),
];
const CUT = [e('', [0.043, 1.608, 1.532], [0.0125, 0.021, 0.014], [-0.3, 0, 0.2]), e('', [0.062, 2.06, 1.126], [0.0175, 0.062, 0.018], [0.12, 0, -0.14]), c('', [0.028, 1.572, 1.53], [0.05, 1.583, 1.445], 0.004, 0.003)];
const F = (x, y, z) => {
  x = Math.abs(x); let d = 9; for (const b of BL) { const u = x - b.c[0], v = y - b.c[1], w = z - b.c[2], h = d + b.k + b.R; if (h > 0 && u * u + v * v + w * w > h * h) continue; const q = b.d(x, y, z); if (q < d + b.k) d = smin(d, q, b.k); }
  if (y > 1.5 && z > 1.05) for (const b of CUT) { const q = -b.d(x, y, z); if (q > d - 0.012) d = -smin(-d, -q, 0.012); } return Math.max(d, -y);
};
const N = (x, y, z, h = 0.003) => { const a = F(x + h, y, z) - F(x - h, y, z), b = F(x, y + h, z) - F(x, y - h, z), q = F(x, y, z + h) - F(x, y, z - h), l = Math.hypot(a, b, q) || 1; return [a / l, b / l, q / l]; };
// point de la peau rencontré en revenant vers o depuis l'extérieur, dans la direction d
const hit = (o, d, far = 0.6) => { let t = far; for (let i = 0; i < 60; i++) { const q = F(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (q < 0.0008) break; t -= q * 0.8; if (t < 0) { t = 0; break; } } return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; };
const snap = (p, off = 0) => { for (let i = 0; i < 4; i++) { const n = N(...p), d = F(...p) - off; p = p.map((v, j) => v - n[j] * d); } return p; };
const bone = (b, x) => /^(ear|f.|h.)$/.test(b) ? b + (x >= 0 ? 'L' : 'R') : b;
function weights(p) {
  const w = {}, ax = Math.abs(p[0]); let nd = 9, near = ''; for (const b of BL) { const d = b.d(ax, p[1], p[2]), k = bone(b.bone, p[0]); if (d < nd) { nd = d; near = k; } w[k] = Math.min(w[k] ?? 9, d); }
  const big = /body|croup|neck|[hf]U/.test(near) ? 0.085 : near === 'head' ? 0.05 : 0.022, L = Object.entries(w).map(([k, d]) => [NI[k], Math.max(0, 1 - (d - nd) / big) ** 2]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = L.reduce((s, v) => s + v[1], 0); while (L.length < 4) L.push([0, 0]);
  return [L.map(v => v[0]), L.map(v => v[1] / t), near];
}

// ---------- robes ----------
const K = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rgb(v)]));
const P = K({ bay: '#6b3b1e', bayD: '#3a2012', bayL: '#94653a', blk: '#15110f', skin: '#2a2422', wht: '#e9e4da', gr: '#a9adb1', grL: '#cfd0cf', grD: '#6d7278', grB: '#34383d', pal: '#a97538', palL: '#cda56c', palD: '#7f5426', crm: '#ecdcb8', fri: '#16130f', friL: '#2a2320', chs: '#56301b', chsD: '#371d10', hoof: '#3b332c', hoofL: '#a08c70', pink: '#c99a8c' });
const muz = (p) => sm(1.665, 1.585, p[1] + (p[2] - 1.47) * -0.35) * sm(1.36, 1.42, p[2]), low = (p, a, b) => sm(b, a, p[1]);
const face = (p, n, w, a, b) => (p[2] > 1.1 && p[1] > a && p[1] < b && n[2] + n[1] > 0.55) ? sm(w * 1.25, w * 0.8, Math.abs(p[0] + 0.004)) : 0;
const leg = (near, a) => /^[fh][ULCF]/.test(near) && near.endsWith(a);
const mottle = (p, f, a) => (noise(p[0] * f, p[1] * f, p[2] * f) - 0.5) * a;
// pommelures : petites taches claires et rondes, comme des cellules
const dapple = (p) => { const f = 13, q = [p[0] * f + 40, p[1] * f + 40, p[2] * f + 40]; let m = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = Math.floor(q[0]) + i, b = Math.floor(q[1]) + j, z = Math.floor(q[2]) + k, h = (s) => { const v = Math.sin(a * 127.1 + b * 311.7 + z * 74.7 + s) * 43758.55; return v - Math.floor(v); }; m = Math.min(m, Math.hypot(a + h(0) - q[0], b + h(7) - q[1], z + h(13) - q[2])); } return sm(0.72, 0.2, m); };
export const HORSES = [
  { id: 'eclair', name: 'Éclair', coat: 'pur-sang bai', scale: [0.96, 1.0, 1.0], stats: { vitesse: 5, saut: 3, virages: 3 }, silk: '#d8281e', mane: 0.24, hair: [P.blk, P.blk], tailL: 0.95,
    col: (p, n, near) => { let q = mc(P.bay, P.bayD, sm(1.2, 1.55, p[1]) * 0.45 + mottle(p, 7, 0.25)); q = mc(q, P.bayL, sm(1.15, 0.92, p[1]) * sm(0.7, 0.85, p[1]) * 0.4); q = mc(q, P.blk, Math.max(/^[fh]/.test(near) ? low(p, 0.5, 0.8) : 0, muz(p) * 0.85)); if (leg(near, 'L') && near[0] === 'h') q = mc(q, P.wht, low(p, 0.25, 0.29)); return mc(q, P.wht, face(p, n, 0.021 + 0.02 * sm(1.8, 1.88, p[1]), 1.72, 1.905)); } },
  { id: 'tempete', name: 'Tempête', coat: 'gris pommelé', scale: [1, 1, 1], stats: { vitesse: 4, saut: 4, virages: 3 }, silk: '#1f5fc4', mane: 0.3, hair: [P.grB, P.grL], tailL: 1.0,
    col: (p, n, near) => { const b = sm(0.8, 1.05, p[1]) * sm(1.0, 0.6, p[2]); let q = mc(P.gr, P.grD, 0.55 * b + mottle(p, 6, 0.4)); q = mc(q, P.grL, dapple(p) * b * 0.7 + sm(0.8, 1.2, p[2]) * 0.6 + sm(1.1, 0.9, p[1]) * sm(0.75, 0.9, p[1]) * 0.5); if (/^[fh]/.test(near)) q = mc(q, P.grB, low(p, 0.45, 0.95) * 0.85); return mc(q, P.grB, muz(p) * 0.85); } },
  { id: 'soleil', name: 'Soleil', coat: 'palomino', scale: [1, 0.985, 0.985], stats: { vitesse: 3, saut: 4, virages: 4 }, silk: '#e8a412', mane: 0.34, hair: [P.crm, P.wht], tailL: 1.05,
    col: (p, n, near) => { let q = mc(P.pal, P.palD, sm(1.25, 1.55, p[1]) * 0.35 + mottle(p, 6, 0.35)); q = mc(q, P.palL, sm(1.15, 0.9, p[1]) * 0.55); q = mc(q, P.skin, muz(p) * 0.55); if (/^[fh]/.test(near)) q = mc(q, P.wht, low(p, near[0] === 'h' ? 0.38 : 0.24, near[0] === 'h' ? 0.42 : 0.28)); return mc(q, P.wht, face(p, n, 0.03, 1.6, 1.915)); } },
  { id: 'reglisse', name: 'Réglisse', coat: 'frison noir', scale: [1.08, 1.02, 1.0], stats: { vitesse: 3, saut: 3, virages: 5 }, silk: '#7a2fb0', mane: 0.52, hair: [P.fri, P.friL], tailL: 1.2, feather: true,
    col: (p) => mc(P.fri, P.friL, 0.35 + mottle(p, 5, 0.7)) },
  { id: 'domino', name: 'Domino', coat: 'pie', scale: [1.05, 0.96, 0.96], stats: { vitesse: 3, saut: 5, virages: 3 }, silk: '#159a5a', mane: 0.36, hair: [P.chsD, P.wht], tailL: 1.05, patch: true,
    col: (p, n, near) => { const k = patch(p); let q = mc(P.wht, mc(P.chs, P.chsD, 0.4 + mottle(p, 6, 0.5)), k); if (/^[fh]/.test(near)) q = mc(q, P.wht, low(p, 0.6, 0.68)); if (p[2] > 1.06) q = mc(mc(P.chs, P.chsD, 0.3), P.wht, face(p, n, 0.035, 1.5, 1.93)); return mc(q, P.pink, muz(p) * 0.45); } },
];
const patch = (p) => sm(0.47, 0.5, noise(p[0] * 2.1 + 3.7, p[1] * 2.3 + 1.2, p[2] * 2.2 + 9.4) * 0.8 + noise(p[0] * 5 + 9, p[1] * 5, p[2] * 5) * 0.2);

// ---------- fabrication ----------
const SHAPES = [], JOBS = [];      // deux finesses : 0 pour voir le cheval de près, 1 pour les adversaires
let TACK = null;
function* build(lod) {
  const { P: pos, I } = yield* polygonize(F, [-0.42, -0.03, -1.0], [0.42, 2.17, 1.62], lod ? 0.033 : 0.021), n = pos.length / 3, nor = [], ao = [], si = [], sw = [], near = [];
  for (let i = 0; i < n; i++) {
    if (i % 80 === 0) yield; let p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; p = snap(p); const m = N(...p, 0.005); pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; nor.push(...m);
    const w = weights(p); si.push(...w[0]); sw.push(...w[1]); near.push(w[2]); const o = (h) => clamp(F(p[0] + m[0] * h, p[1] + m[1] * h, p[2] + m[2] * h) / h, 0, 1); ao.push(0.45 + 0.55 * (o(0.035) * 0.5 + o(0.11) * 0.5));
  }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  TACK ||= tack(); return (SHAPES[lod] = { g, n, ao, near, coats: new Map(), hairs: new Map() });
}
// avance la fabrication pendant ms millisecondes ; vrai quand la forme est prête
export function prepareHorse(ms = 4, lod = 0) { if (SHAPES[lod]) return true; const j = JOBS[lod] ||= build(lod), end = performance.now() + ms; do { if (j.next().done) return true; } while (performance.now() < end); return false; }
function coat(h, lod) {
  const s = SHAPES[lod]; if (s.coats.has(h.id)) return s.coats.get(h.id); const p = s.g.attributes.position, m = s.g.attributes.normal, col = new Float32Array(s.n * 3);
  for (let i = 0; i < s.n; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], n = [m.getX(i), m.getY(i), m.getZ(i)], b = s.near[i]; let k = h.col(q, n, b); if (/^[fh]F/.test(b) && q[1] < 0.09) k = mc(q[1] < 0.08 ? P.hoof : k, P.hoofL, k[0] > 0.4 ? 0.6 : 0); if (q[1] > 1.52 && q[2] > 0.28 && q[2] < 1.12 && Math.abs(q[0]) < 0.05 && n[1] > 0.1) k = mc(k, mc(h.hair[0], h.hair[1], h.patch ? (q[2] > 0.72 ? 0 : 0.9) : 0.45), sm(0.05, 0.028, Math.abs(q[0]))); const ey = Math.hypot(Math.abs(q[0]) - 0.079, q[1] - 1.868, q[2] - 1.222); k = mc(k, P.skin, sm(0.042, 0.028, ey) * 0.8); if (b.startsWith('ear') && n[2] > 0.3) k = mc(k, P.skin, 0.5); for (let j = 0; j < 3; j++) col[i * 3 + j] = k[j] * s.ao[i]; }
  const g = new THREE.BufferGeometry(); g.setIndex(s.g.index); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, s.g.attributes[k]); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.coats.set(h.id, g); return g;
}

// ---------- crins ---------- des mèches plates, attachées à la peau
const hairTex = once(() => canvasTex(128, 256, (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i < 150; i++) { const a = Math.random() * W, l = H * (0.55 + Math.random() * 0.45), v = 120 + Math.random() * 135; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1 + Math.random() * 2.2; x.beginPath(); x.moveTo(a, 0); x.quadraticCurveTo(a + (Math.random() - 0.5) * 14, l * 0.5, W / 2 + (a - W / 2) * (0.55 + Math.random() * 0.4), l); x.stroke(); } }));
const WIND = { time: { value: 0 } };
const hairMat = once(() => { const m = std({ map: hairTex(), vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.55 }); m.onBeforeCompile = (s) => { s.uniforms.time = WIND.time; s.vertexShader = 'uniform float time; attribute float sway;\n' + s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n{ float q = sway * sway; transformed += q * vec3(sin(time * 5.1 + position.z * 9.0 + position.x * 7.0) * 0.045, abs(sin(time * 4.3 + position.z * 6.0)) * 0.035, -0.03 + sin(time * 6.3 + position.y * 8.0) * 0.03); }'); }; return m; });
function hair(h, lod) {
  const S = SHAPES[lod], less = lod ? 0.45 : 1, fat = lod ? 1.7 : 1; if (S.hairs.has(h.id)) return S.hairs.get(h.id); const A = { p: [], n: [], u: [], c: [], si: [], sw: [], y: [] }, I = []; let seed = 3; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + r() * (b - a);
  const lock = (pts, nrm, w, col, W, sway = 1) => { const b = A.p.length / 3, m = pts.length; pts.forEach((p, i) => { const q = pts[Math.min(m - 1, i + 1)], o = pts[Math.max(0, i - 1)], t = V(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), nn = V(...nrm[i]), s = V().crossVectors(t, nn).normalize(), k = i / (m - 1), ww = w * (1 - 0.45 * k * k), sh = 0.72 + 0.28 * Math.sin(k * 3); for (const e of [-1, 1]) { A.p.push(p[0] + s.x * ww * e / 2, p[1] + s.y * ww * e / 2, p[2] + s.z * ww * e / 2); A.n.push(nn.x + s.x * e * 0.35, nn.y + s.y * e * 0.35 + 0.15, nn.z + s.z * e * 0.35); A.u.push(e / 2 + 0.5, 1 - k); A.c.push(col[0] * sh, col[1] * sh, col[2] * sh); const g = typeof W === 'function' ? W(k) : W; A.si.push(...g[0]); A.sw.push(...g[1]); A.y.push(k * sway); } if (i) { const a = b + i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } }); };
  const tint = (z, k) => mc(h.hair[0], h.hair[1], h.patch ? (z > 0.72 ? 0 : 1) * 0.95 : k);
  // crinière : elle part de la crête et retombe sur le côté droit
  const crest = [[0, 1.555, 0.3], [0, 1.6, 0.44], [0, 1.72, 0.58], [0, 1.835, 0.72], [0, 1.925, 0.86], [0, 1.995, 0.98], [0, 2.0, 1.06]], at = (u) => { const q = u * (crest.length - 1), i = Math.min(crest.length - 2, Math.floor(q)), k = q - i; return crest[i].map((v, j) => lerp(v, crest[i + 1][j], k)); };
  for (let i = 0, M = Math.round(330 * less); i < M; i++) {      // les mèches se soulèvent un peu, partent vers l'arrière et tombent presque toutes du même côté
    const u = 0.04 + 0.96 * (i + r()) / M, s = r() < 0.2 ? 1 : -1, L = h.mane * rr(0.6, 1.15) * (0.65 + 0.35 * Math.sin(u * 3)) * (s > 0 ? 0.45 : 1), root = snap(at(u), -0.008), W = weights(root), up = rr(0.012, 0.05), back = rr(0.25, 0.75), off = rr(0.006, 0.03), n = 6; let p = [root[0] + s * 0.01 + rr(-0.012, 0.012), root[1] + up, root[2] - up * 0.8]; const pts = [root, p], nn = [[s * 0.3, 1, 0.2], [s * 0.5, 1, 0]];
    for (let k = 1; k <= n; k++) { const q = L / n; p = snap([p[0] + s * q * (k < 3 ? 0.62 : 0.12), p[1] - q * (k < 2 ? 0.35 : 0.95), p[2] - q * back * (k < 3 ? 1.1 : 0.5) + rr(-0.006, 0.006)], Math.max(off + 0.004 * k, up * (1 - k * 0.45))); pts.push(p); const m = N(...p); nn.push([m[0], m[1] + 0.25, m[2]]); } lock(pts, nn, rr(0.018, 0.034) * fat, tint(root[2], r() * 0.8), W);
  }
  // toupet entre les oreilles
  const HW = weights([0, 1.95, 1.2]); for (let i = 0; i < 26; i++) { const x = rr(-0.03, 0.03); let p = snap([x, 2.0, 1.12], 0.004); const pts = [p], nn = [N(...p)], L = rr(0.13, 0.2) * (h.mane > 0.4 ? 1.5 : 1); for (let k = 1; k <= 4; k++) { p = snap([p[0] + x * 0.2, p[1] - L / 4 * 0.75, p[2] + L / 4 * 0.75], 0.006 + 0.003 * k); pts.push(p); nn.push(N(...p)); } lock(pts, nn, 0.032, tint(1, r() * 0.8), HW, 0.6); }
  // queue
  const TW = (k) => k < 0.12 ? [[NI.croup, NI.tail1, 0, 0], [0.3, 0.7, 0, 0]] : k < 0.5 ? [[NI.tail1, NI.tail2, 0, 0], [1 - (k - 0.12) / 0.38, (k - 0.12) / 0.38, 0, 0]] : [[NI.tail2, NI.tail3, 0, 0], [1 - (k - 0.5) / 0.5, (k - 0.5) / 0.5, 0, 0]];
  for (let i = 0; i < 190 * less; i++) { const a = r() * 6.283, q = Math.sqrt(r()), L = h.tailL * rr(0.72, 1.05), x = Math.cos(a) * q, z = Math.sin(a) * q, pts = [], nn = []; for (let k = 0; k <= 7; k++) { const t = k / 7, wd = 0.03 + 0.062 * Math.sin(Math.min(1, t * 1.35) * 1.9), y = 1.47 - Math.max(0, t - 0.06) * L * 1.03; pts.push([x * wd, y, -0.845 - 0.17 * Math.sin(Math.min(1, t * 2.4) * 1.57) + z * wd * 0.85]); nn.push([x + 0.01, 0.15, z - 0.2]); } lock(pts, nn, rr(0.03, 0.05) * fat, mc(h.hair[0], h.hair[1], h.patch ? sm(0.3, 0.7, r()) * 0.9 : r() * 0.8), TW, 0.7); }
  // fanons (grands poils au-dessus des sabots)
  if (h.feather) for (const [b, x, z] of [['fFL', 0.152, 0.455], ['fFR', -0.152, 0.455], ['hFL', 0.165, -0.782], ['hFR', -0.165, -0.782]]) for (let i = 0; i < 70 * less; i++) { const a = r() * 6.283, dx = Math.cos(a), dz = Math.sin(a), y0 = rr(0.17, 0.3), W = [[NI[b], NI[b.replace('F', b[0] === 'f' ? 'L' : 'C')], 0, 0], [0.7, 0.3, 0, 0]], pts = [], nn = []; for (let k = 0; k <= 3; k++) { const t = k / 3; pts.push([x + dx * (0.034 + 0.035 * t), y0 - t * 0.15, z + dz * (0.036 + 0.035 * t) + 0.06 * t]); nn.push([dx, 0.2, dz]); } lock(pts, nn, 0.034, mc(h.hair[0], h.hair[1], r()), W, 0.3); }
  const g = new THREE.BufferGeometry(); g.setIndex(I); for (const [k, a, m] of [['position', A.p, 3], ['normal', A.n, 3], ['uv', A.u, 2], ['color', A.c, 3], ['skinWeight', A.sw, 4], ['sway', A.y, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.si, 4)); S.hairs.set(h.id, g); return g;
}

// ---------- selle et bride ----------
const sheet = (nu, nv, f) => { const p = [], uv = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i < nu && j < nv) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } } const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
const around = (z, a, off) => { const p = hit([0, 1.24, z], [Math.sin(a), Math.cos(a), 0]), n = N(...p, 0.01); return p.map((v, i) => v + n[i] * off); };
// bande de cuir qui suit la peau
const strap = (pts, w = 0.02, off = 0.007, n = 24, closed = false) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), L = []; for (let i = 0; i <= n; i++) { const p = cv.getPoint(i / n); L.push(snap([p.x, p.y, p.z], 0)); } return sheet(3, n, (u, v) => { const i = Math.round(v * n), p = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(n, i + 1)], m = N(...p, 0.012), t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = V().crossVectors(V(...m), t), k = (u - 0.5) * w, o = u === 0 || u === 1 ? -0.002 : off; return [p[0] + s.x * k + m[0] * o, p[1] + s.y * k + m[1] * o, p[2] + s.z * k + m[2] * o]; }); };
function tack() {
  const pad = sheet(44, 18, (u, v) => { const z = lerp(-0.27, 0.36, v), q = Math.abs(v - 0.5) * 2, am = 1.95 - 0.16 * q ** 6, a = (u * 2 - 1) * am, ed = Math.max(sm(0.94, 1, Math.abs(u * 2 - 1)), sm(0.92, 1, q)); return around(z, a, lerp(0.02, 0.0, ed)); });
  const seat = sheet(48, 26, (u, v) => { const z = lerp(-0.23, 0.31, v), am = lerp(0.8, 1.98, sm(0.28, 0.5, v)) * lerp(1, 0.82, sm(0.86, 1, v)), s = u * 2 - 1, a = s * am, w = Math.abs(a), top = 0.052 + 0.062 * sm(-0.08, -0.21, z) + 0.042 * sm(0.12, 0.25, z), ed = Math.max(sm(0.93, 1, Math.abs(s)), sm(0, 0.08, v) < 1 ? 1 - sm(0, 0.08, v) : 0, sm(0.93, 1, v)); return around(z, a, lerp(lerp(top, 0.034, sm(0.3, 0.75, w)), 0.018, ed)); });
  const girth = sheet(40, 3, (u, v) => { const a = u * 6.283; return around(0.2 + 0.09 * v, a, v === 0 || v === 1 ? 0 : 0.012); });
  const br = [];
  for (const s of [1, -1]) br.push(strap([[0.03 * s, 2.0, 1.05], [0.085 * s, 1.93, 1.13], [0.09 * s, 1.82, 1.2], [0.066 * s, 1.68, 1.36], [0.05 * s, 1.59, 1.445]]), strap([[0.03 * s, 2.0, 1.05], [0.08 * s, 1.88, 1.06], [0.075 * s, 1.74, 1.08], [0.02 * s, 1.67, 1.13]], 0.015));
  br.push(strap([[0.088, 1.93, 1.14], [0.05, 1.97, 1.2], [0, 1.975, 1.215], [-0.05, 1.97, 1.2], [-0.088, 1.93, 1.14]], 0.022, 0.008)); const nb = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; nb.push(hit([0, 1.735, 1.31], [Math.cos(a), Math.sin(a) * 0.72, Math.sin(a) * 0.69], 0.25)); } br.push(strap(nb, 0.022, 0.008, 40, true));
  return { pad, seat, girth, br };
}
const leather = once(() => std({ color: '#80502c', roughness: 0.45, normalMap: pbrTex('leather_red_02', 'n', 2, 2), side: THREE.DoubleSide })), dark = once(() => std({ color: '#33211a', roughness: 0.5, side: THREE.DoubleSide })), steel = once(() => std({ color: '#c9ced6', metalness: 0.4, roughness: 0.25 }));
const padMat = (col) => { const m = std({ map: canvasTex(256, 128, (x, W, H) => { x.fillStyle = col; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 1.5; for (let i = -H; i < W; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); } x.strokeStyle = '#f4f0e6'; x.lineWidth = 9; x.strokeRect(4, 4, W - 8, H - 8); }), roughness: 0.95, side: THREE.DoubleSide }); m.userData.own = true; return m; };
const eyeGeo = once(() => sphere(0.0265, 20)), eyeMat = once(() => std({ color: '#140a06', roughness: 0.06 })), skinMat = once(() => {
  const m = std({ vertexColors: true, roughness: 0.6 });
  m.onBeforeCompile = (s) => {      // poil ras : un grain très fin dans le sens du corps, et un léger reflet sur les bords
    s.vertexShader = 'varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;');
    s.fragmentShader = 'varying vec3 vR; float hs(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gr = ns(vR * vec3(190.0, 95.0, 55.0)) * 0.6 + ns(vR * vec3(60.0, 38.0, 24.0)) * 0.4; diffuseColor.rgb *= 0.84 + 0.32 * gr;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + (gr - 0.5) * 0.35;')
      .replace('#include <opaque_fragment>', 'float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0); outgoingLight += diffuseColor.rgb * rim * 0.3;\n#include <opaque_fragment>');
  }; return m;
});

// ---------- allures ---------- une foulée va de 0 à 1 ; le pied touche le sol de 0 à 0,28
const curve = (T) => (p) => { p = ((p % 1) + 1) % 1; const n = T.length; let i = 0; while (i < n - 1 && T[i + 1][0] <= p) i++; const g = (j) => { const w = Math.floor(j / n), q = T[((j % n) + n) % n]; return [q[0] + w, q[1]]; }, [a, va] = g(i), [b, vb] = g(i + 1), z = g(i - 1), y = g(i + 2), k = (p - a) / (b - a), m0 = (vb - z[1]) / (b - z[0]) * (b - a), m1 = (y[1] - va) / (y[0] - a) * (b - a), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * va + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * vb + (k3 - k2) * m1; };
const G = {
  fU: curve([[0, -0.52], [0.14, -0.02], [0.28, 0.5], [0.42, 0.38], [0.58, -0.2], [0.76, -0.78], [0.9, -0.72]]), fL: curve([[0, 0], [0.14, -0.03], [0.28, 0.08], [0.42, 1.3], [0.56, 1.65], [0.74, 0.8], [0.9, 0.04]]), fF: curve([[0, -0.12], [0.14, -0.55], [0.28, 0.25], [0.42, 1.0], [0.6, 0.8], [0.8, 0.25], [0.92, 0]]),
  hU: curve([[0, -0.56], [0.14, -0.1], [0.28, 0.46], [0.42, 0.42], [0.58, -0.25], [0.76, -0.82], [0.9, -0.72]]), hL: curve([[0, 0.12], [0.14, 0.1], [0.28, -0.22], [0.44, 0.45], [0.6, 0.95], [0.78, 0.6], [0.92, 0.2]]), hC: curve([[0, -0.02], [0.14, -0.12], [0.28, 0.32], [0.44, -0.55], [0.6, -1.2], [0.78, -0.65], [0.92, -0.1]]), hF: curve([[0, -0.1], [0.14, -0.55], [0.28, 0.3], [0.44, 0.9], [0.6, 0.7], [0.8, 0.2], [0.92, 0]]),
};
const PH = { hR: 0, hL: 0.12, fR: 0.33, fL: 0.47 }, WALK = { hR: 0, fR: 0.25, hL: 0.5, fL: 0.75 };

export class Horse {
  constructor(id, { tacked = true, silk, lod = 0 } = {}) {
    prepareHorse(1e9, lod); const h = this.h = HORSES.find(q => q.id === id) || HORSES[0]; this.g = new THREE.Group(); this.m = new THREE.Group(); this.m.scale.set(...h.scale); this.g.add(this.m); this.b = {};
    const bones = NAMES.map(n => { const [p, x, y, z] = REST[n], b = new THREE.Bone(), o = p ? REST[p] : [0, 0, 0, 0]; b.position.set(x - o[1], y - o[2], z - o[3]); (p ? this.b[p] : this.m).add(b); this.b[n] = b; return b; }); this.m.updateMatrixWorld(true); this.sk = new THREE.Skeleton(bones);
    this.skin = new THREE.SkinnedMesh(coat(h, lod), skinMat()); this.hair = new THREE.SkinnedMesh(hair(h, lod), hairMat()); for (const s of [this.skin, this.hair]) { s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.userData.shared = true; this.m.add(s); s.bind(this.sk, new THREE.Matrix4()); } if (lod) this.hair.castShadow = false;
    const on = (n) => { const q = new THREE.Group(), r = REST[n]; q.position.set(-r[1], -r[2], -r[3]); this.b[n].add(q); return q; }; this.seat = on('body'); this.onHead = on('head');
    for (const s of [1, -1]) { const p = hit([0, 1.868, 1.222], [s, 0, 0], 0.2); part(eyeGeo(), eyeMat(), { parent: this.onHead, pos: [p[0] - s * 0.017, p[1], p[2]], shadow: false }).userData.shared = true; }
    if (tacked) { const T = TACK, put = (g, m, to) => { const q = part(g, m, { parent: to }); q.userData.shared = true; return q; }; put(T.pad, padMat(silk || h.silk), this.seat); put(T.seat, leather(), this.seat); put(T.girth, dark(), this.seat); for (const s of T.br) put(s, dark(), this.onHead); const ring = once2('ring', () => torus(0.026, 0.0045, 20)); for (const s of [1, -1]) put(ring, steel(), this.onHead).position.set(s * 0.056, 1.588, 1.44); for (const o of this.onHead.children) if (o.geometry === ring) o.rotation.y = Math.PI / 2; }
    this.ph = Math.random(); this.run = 0; this.air = 0; this.t = Math.random() * 9; this.nod = 0; this.ear = 0; this.turn = 0; this.neckUp = 0;
  }
  // v : vitesse en m/s ; air : 0 au sol, 1 en plein saut ; k : avancement du saut (0 à 1) ; turn : virage ; push : le cheval tend l'encolure
  update(dt, { v = 0, air = 0, k = 0.5, turn = 0, brake = 0, look = 0 } = {}) {
    const b = this.b, R = (n, x, y = 0, z = 0) => b[n].rotation.set(x, y, z); this.t += dt; const run = this.run = damp(this.run, clamp((v - 1.8) / 5, 0, 1), 5, dt), walk = clamp(v / 1.4, 0, 1) * (1 - run), st = lerp(1.7, 5.6, clamp((v - 1) / 14, 0, 1)); this.stride = st; const old = this.ph; this.ph = (this.ph + dt * Math.min(2.6, v / st)) % 1; this.beat = [0, 0.12, 0.33, 0.47].filter(q => (old <= q && this.ph > q) || (old > this.ph && (q > old || q <= this.ph))).length * (v > 0.5 && air < 0.1 ? 1 : 0);
    const A = damp(this.air, air, 14, dt); this.air = A; const p = this.ph, amp = lerp(0.42, 0.72 + 0.28 * clamp((v - 6) / 9, 0, 1), run), mv = Math.max(run, walk), t = this.t;
    for (const s of ['L', 'R']) for (const l of ['f', 'h']) { const q = lerpPh(p - WALK[l + s], p - PH[l + s], run), a = amp * mv, J = l === 'f' ? { U: -0.95 + 0.5 * sm(0.55, 1, k), L: 1.75 * (1 - sm(0.55, 0.95, k)), F: 0.7 * (1 - sm(0.6, 1, k)) } : { U: lerp(0.62, -0.35, sm(0.15, 0.75, k)), L: lerp(-0.18, 0.95, sm(0.2, 0.7, k)), C: lerp(0.3, -1.0, sm(0.2, 0.7, k)), F: 0.6 }; for (const n of l === 'f' ? ['U', 'L', 'F'] : ['U', 'L', 'C', 'F']) { const o = b[l + n + s]; o.rotation.x = lerp(G[l + n](q) * a, J[n], A); } }
    const g = Math.sin((p - 0.12) * 6.283), g2 = Math.sin((p + 0.13) * 6.283), wk = Math.sin(p * 12.566) * walk, body = b.body; this.turn = damp(this.turn, turn, 5, dt);
    body.position.y = 1.25 + g * 0.055 * run * (1 - A) + wk * 0.012; const pitch = (g2 * 0.075 * run * (1 - A)) + A * lerp(-0.34, 0.3, sm(0.1, 0.9, k)); body.rotation.set(pitch, this.turn * 0.12, -this.turn * 0.1 * run);
    R('croup', -g2 * 0.09 * run * (1 - A) - A * 0.12); const ext = run * 0.2 * clamp((v - 5) / 9, 0, 1) + A * 0.28 - brake * 0.3, br = Math.sin(t * 1.5) * 0.012;
    R('neck1', ext * 0.8 - pitch * 0.7 - g * 0.07 * run + wk * 0.05 + br, this.turn * 0.16 + look * 0.35); R('neck2', ext * 0.35 - g * 0.05 * run + wk * 0.03, this.turn * 0.14 + look * 0.35); R('head', -ext * 0.75 + brake * 0.45 + g * 0.05 * run + br * 2, this.turn * 0.12 + look * 0.3, this.turn * 0.05);
    this.ear = damp(this.ear, run * 0.5 * (1 - A) + (Math.sin(t * 0.7) > 0.93 ? 0.6 : 0), 6, dt); R('earL', -this.ear, Math.sin(t * 0.53) > 0.9 ? 0.5 : 0, 0); R('earR', -this.ear * 0.9, Math.sin(t * 0.61 + 2) > 0.9 ? -0.5 : 0, 0);
    const w = Math.sin(t * 1.3) * 0.12 * (1 - run); R('tail1', run * (0.55 + 0.12 * g) + A * 0.3, 0, w); R('tail2', run * (0.35 + 0.18 * Math.sin(p * 6.283 - 1)), 0, w + Math.sin(t * 5) * 0.06 * run); R('tail3', run * (0.15 + 0.25 * Math.sin(p * 6.283 - 2)), 0, w); WIND.time.value = t;
  }
  dispose() { this.sk.dispose(); }
}
const lerpPh = (a, b, k) => { let d = b - a; d -= Math.round(d); return a + d * k; };
const ONCE = {}, once2 = (k, f) => ONCE[k] ||= f();

// ---------- cavalier ---------- assis sur le cheval h ; me : c'est le joueur, on voit son corps depuis ses yeux
const shellGeo = once(() => { const g = new THREE.SphereGeometry(0.135, 36, 22, 0, 6.2832, 0, 1.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.93, p.getY(i) * 0.98, p.getZ(i) * 1.12); g.computeVertexNormals(); return g; });
const peakGeo = once(() => { const g = new THREE.SphereGeometry(0.15, 24, 8, 0.35, 2.44, 1.38, 0.24), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.86, p.getY(i), p.getZ(i) * 1.35); g.computeVertexNormals(); return g; });
export class Rider {
  constructor(h, id, { me = false, silk = h.h.silk } = {}) {
    this.h = h; const p = this.p = new Person(id, { top: plainCloth(silk), bottom: plainCloth('#e9e4d6'), shoe: '#2a1c14', lite: !me }); h.seat.add(p.g); p.mood('ok'); this.me = me;
    if (p.parts.hair) p.parts.hair.visible = false; const m0 = std({ color: '#17181c', roughness: 0.35 }); m0.userData.own = true; this.hat = [[shellGeo(), 0.004], [peakGeo(), 0.012]].map(([g, z]) => { const o = part(g, m0, { parent: p.head, pos: [0, 0.052, z] }); o.userData.shared = true; return o; });
    if (me) { p.far(true); p.B[p.H.I.head].scale.setScalar(0.001); p.B[p.H.I.neck].scale.setScalar(0.001); this.hat.forEach(o => (o.visible = false)); } else p.far(true);      // sa propre tête ne doit pas cacher la vue
    const J = p.H.J; for (const s of ['R', 'L']) { const a = J['ll' + s], b = J['foot' + s], d = b.clone().sub(a), L = d.length(), q = part(once2('boot', () => new THREE.CylinderGeometry(0.064, 0.047, 1, 16, 1, true)), dark(), { parent: p.B[p.H.I['ll' + s]] }); q.userData.shared = true; q.scale.y = L * 0.86; q.position.copy(d).multiplyScalar(0.56); q.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); }
    this.irons = [-1, 1].map(() => { const g = new THREE.Group(); h.seat.add(g); part(once2('iron', () => new THREE.TorusGeometry(0.054, 0.007, 8, 20)), steel(), { parent: g }).userData.shared = true; return g; });
    // rênes : deux rubans du mors aux mains
    const N = this.N = 12, g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3)); for (let k = 0; k < 2; k++) for (let i = 0; i < N - 1; i++) { const a = (k * N + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); const m = new THREE.MeshLambertMaterial({ color: '#3a251a', side: THREE.DoubleSide }); m.userData.own = true; g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 12).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); this.rein = new THREE.Mesh(g, m); this.rein.frustumCulled = false; h.g.add(this.rein); this.lift = 0; this.hx = [0, 0]; this.w = [V(), V()];
  }
  // hands : décalage voulu des mains [[x, y, z], [x, y, z]] (mètres), up : debout sur les étriers
  update(dt, { hands = null, up = 0, air = 0, k = 0.5, turn = 0 } = {}) {
    const h = this.h, run = h.run, g = Math.sin((h.ph - 0.12) * 6.283), li = this.lift = this.me ? 0 : damp(this.lift, Math.max(up, air), 9, dt), beat = Math.max(0, Math.sin((h.ph + 0.1) * 6.283)) * run * (1 - air), y = 1.625 + li * 0.14 + beat * 0.035, lean = 0.12 + run * 0.22 + li * 0.42, z = -0.03 - li * 0.06;
    const pit = h.b.body.rotation.x, B = (this.me ? [[-0.13, 1.76, 0.66], [0.13, 1.76, 0.66]] : [[-0.115, 1.7, 0.43], [0.115, 1.7, 0.43]]).map((q, i) => { const o = hands ? hands[i] : [0, g * 0.02 * run + air * 0.05, 0.05 * run + air * 0.16]; return [q[0] + o[0], q[1] + o[1], q[2] + o[2]]; });
    this.p.pose({ dt, hip: [0, y, z], tilt: [lean - pit * 0.6, turn * 0.12, -turn * 0.12], hands: B, feet: [[-0.335, 0.9, -0.02], [0.335, 0.9, -0.02]], knees: [[-0.75, 0.25, 1], [0.75, 0.25, 1]], elbows: [[-0.55, -1, -0.45], [0.55, -1, -0.45]], headTilt: [-lean * 0.75 + pit * 0.2, turn * 0.3, 0] }); if (this.me) for (const b of ['head', 'neck']) this.p.B[this.p.H.I[b]].position.copy(this.p.B[this.p.H.I.chest].position);
    this.irons.forEach((o, i) => o.position.set(i ? 0.335 : -0.335, 0.885, 0.0)); this.hands = B;
    // rênes, dans le repère du cheval
    h.g.updateMatrixWorld(true); const a = this.rein.geometry.attributes.position, inv = _m4.copy(h.g.matrixWorld).invert(); for (let s = 0; s < 2; s++) { const A = h.onHead.localToWorld(this.w[0].set(s ? 0.062 : -0.062, 1.585, 1.435)).applyMatrix4(inv), C = h.seat.localToWorld(this.w[1].set(B[s][0], B[s][1] + 0.01, B[s][2] + 0.02)).applyMatrix4(inv), sag = 0.05 + 0.05 * (1 - run); for (let i = 0; i < this.N; i++) { const t = i / (this.N - 1), x = lerp(A.x, C.x, t) + (s ? 1 : -1) * 0.045 * Math.sin(t * 3.14), yy = lerp(A.y, C.y, t) - Math.sin(t * 3.14) * sag, zz = lerp(A.z, C.z, t), o = (s * this.N + i) * 2; a.setXYZ(o, x, yy - 0.009, zz); a.setXYZ(o + 1, x, yy + 0.009, zz); } } a.needsUpdate = true;
  }
  // à l'arrivée, on se voit de l'extérieur
  reveal() { const p = this.p; if (!this.me) return; this.me = false; p.far(false); for (const b of ['head', 'neck']) p.B[p.H.I[b]].scale.setScalar(1); this.hat.forEach(o => (o.visible = true)); p.mood('smile'); }
  dispose() { this.p.dispose(); }
}
const _m4 = new THREE.Matrix4();
