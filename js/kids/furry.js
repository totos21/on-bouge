// Fabrique de bébés animaux réalistes : une forme lisse sculptée par des volumes fondus ensemble, un squelette, et une
// vraie fourrure (couches de poils superposées, éclairées par la carte graphique). Aucun fichier à télécharger.
import { THREE } from '../teens/engine.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(0, 1, x - X), v = sm(0, 1, y - Y), w = sm(0, 1, z - Z), h = (i, j, k) => hash(X + i, Y + j, Z + k); return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w); };
export const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => ((v / 255 + 0.055) / 1.055) ** 2.4); };
export const mc = (a, b, k) => a.map((v, i) => mix(v, b[i], cl(k)));

// ---------- volumes ----------
// e : ellipsoïde ; c : tube conique de a à b. flat aplatit le volume dans son épaisseur (oreilles, ailes).
export const e = (bone, p, r, rot = [0, 0, 0], k = 0.045) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)).invert(); return { bone, k, c: p, d: (x, y, z) => { const v = _v.set(x - p[0], y - p[1], z - p[2]).applyQuaternion(q), k0 = Math.hypot(v.x / r[0], v.y / r[1], v.z / r[2]), k1 = Math.hypot(v.x / r[0] ** 2, v.y / r[1] ** 2, v.z / r[2] ** 2); return k0 < 1e-5 ? -Math.min(...r) : k0 * (k0 - 1) / k1; } }; };
const _v = V();
export const c = (bone, a, b, ra, rb, k = 0.03) => { const d = b.map((v, i) => v - a[i]), L = d.reduce((s, v) => s + v * v, 0); return { bone, k, c: a.map((v, i) => (v + b[i]) / 2), d: (x, y, z) => { const t = cl(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - mix(ra, rb, t); } }; };
// disque souple d'épaisseur constante (grandes oreilles)
export const disc = (bone, p, r, th, rot = [0, 0, 0], k = 0.02) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)).invert(); return { bone, k, c: p, d: (x, y, z) => { const v = _v.set(x - p[0], y - p[1], z - p[2]).applyQuaternion(q), a = (Math.hypot(v.x / r[0], v.y / r[1]) - 1) * Math.min(...r); return Math.hypot(Math.max(a, 0), v.z) - th + Math.min(a, 0) * 0.02; } }; };
export const two = (f) => [f(-1, 'L'), f(1, 'R')];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const field = (bl) => (x, y, z) => { let d = 9; for (const b of bl) { const q = b.d(x, y, z); if (q < d + b.k) d = smin(d, q, b.k); } return d; };
// surface lisse à partir du champ (« surface nets »)
export function* polygonize(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [nx, ny, nz] = n, g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += 2) { yield; for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) {      // loin de la surface, inutile de tout calculer
    const d = f(lo[0] + (i + 0.5) * s, lo[1] + (j + 0.5) * s, lo[2] + (k + 0.5) * s), far = Math.abs(d) > s * 3.2;
    for (let c = 0; c < 8; c++) { const a = i + (c & 1), b = j + (c >> 1 & 1), q = k + (c >> 2); if (a < nx && b < ny && q < nz) g[id(a, b, q)] = far ? d : f(lo[0] + a * s, lo[1] + b * s, lo[2] + q * s); }
  } }
  const map = new Int32Array(g.length).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = []; for (let q = 0; q < 8; q++) { v.push(g[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); if (v[q] < 0) m++; }
    if (!m || m === 8) continue; let x = 0, y = 0, z = 0, c = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const b = a | bit; if (b === a || v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + (bit === 1 ? t : 0); y += (a >> 1 & 1) + (bit === 2 ? t : 0); z += (a >> 2) + (bit === 4 ? t : 0); c++; }
    map[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = g[id(i, j, k)] < 0; const quad = (p, q, r, t, fl) => { const w = [p, q, r, t].map(o => map[o]); if (w.includes(-1)) return; fl ? I.push(w[0], w[1], w[2], w[0], w[2], w[3]) : I.push(w[0], w[2], w[1], w[0], w[3], w[2]); };
    if (a !== g[id(i + 1, j, k)] < 0) quad(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), a);
    if (a !== g[id(i, j + 1, k)] < 0) quad(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), a);
    if (a !== g[id(i, j, k + 1)] < 0) quad(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), a);
  }
  return { P, I };
}

// ---------- fourrure ----------
const LAYERS = 22;
const furMat = () => new THREE.ShaderMaterial({
  alphaToCoverage: true,
  uniforms: { time: { value: 0 }, hand: { value: V(0, -9, 0) }, hv: { value: V() }, dens: { value: 310 }, hr: { value: 0.12 }, mud: { value: 0 }, mudc: { value: V(0.075, 0.036, 0.014) }, skin: { value: 0 } },
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    attribute float shell; attribute vec3 tint; attribute float flen; attribute float ao; attribute vec3 comb;
    uniform float time, hr; uniform vec3 hand, hv;
    varying vec3 vR, vN, vC, vP; varying float vH, vA, vL;
    void main() {
      #include <skinbase_vertex>
      vec3 objectNormal = normal; vec3 cb = comb;
      #include <skinnormal_vertex>
      #ifdef USE_SKINNING
        cb = (skinMatrix * vec4(cb, 0.0)).xyz;
      #endif
      vec3 transformed = position;
      #include <skinning_vertex>
      vec3 n = normalize(objectNormal); float h = shell;
      vec3 w = (modelMatrix * vec4(transformed, 1.0)).xyz; float push = exp(-dot(w - hand, w - hand) / (hr * hr));
      vec3 o = n * h * (1.0 - 0.5 * push) + cb * h * h * 0.85 + vec3(0.0, -0.22, 0.0) * h * h + hv * push * h * h;
      o.x += sin(time * 1.7 + w.x * 9.0 + w.y * 7.0) * 0.05 * h * h;
      vec4 mv = modelViewMatrix * vec4(transformed + o * flen, 1.0);
      vR = position; vN = normalMatrix * n; vC = tint; vH = h; vA = ao; vL = flen; vP = mv.xyz; gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float dens, mud, skin; uniform vec3 mudc; varying vec3 vR, vN, vC, vP; varying float vH, vA, vL;
    float h1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    void main() {
      if (vH > 0.0 && vL < 0.002) discard;   // peau nue : pas de poils
      vec3 q = vR * dens + 1.5 * sin(vR.yzx * dens * 0.21 + 1.3 * sin(vR.zxy * dens * 0.13)), c = floor(q), f = fract(q) - 0.5; float r1 = h1(c), r2 = h1(c + 17.0), r3 = h1(c + 41.0);
      float a = 1.0;
      if (vH > 0.02) { float top = 0.5 + 0.5 * r1, d = length(f - (vec3(r2, r3, r1) - 0.5) * 0.42), w = 0.62 * (1.0 - vH / top); a = smoothstep(w, w * 0.55, d); if (vH > top || a < 0.12) discard; }
      vec3 N = normalize(normalize(vN) + (vec3(r1, r2, r3) - 0.5) * mix(0.2, 0.55, vH) * (1.0 - 0.85 * skin)), E = normalize(-vP), L = normalize(vec3(-0.45, 0.8, 0.65)), L2 = normalize(vec3(0.8, 0.25, 0.4));
      float dl = clamp(dot(N, L) * 0.6 + 0.4, 0.0, 1.0), d2 = clamp(dot(N, L2) * 0.5 + 0.5, 0.0, 1.0), rim = pow(1.0 - clamp(dot(normalize(vN), E), 0.0, 1.0), 2.5);
      float deep = mix(0.5, 1.0, pow(vH, 0.55)); deep = mix(1.0, deep, clamp(vL * 60.0, 0.0, 1.0));
      vec3 col = vC * (1.0 + (r2 - 0.5) * mix(0.08, 0.26, vH)) * mix(1.0, 1.12, vH);
      // peau plissée (éléphant, rhinocéros, hippopotame)
      if (skin > 0.0) { vec3 s = vR * 58.0; s += 1.6 * sin(s.yzx * 0.37 + 1.4 * sin(s.zxy * 0.23)); float k = 1.0 - abs(sin(s.y * 1.25 + 0.6 * sin(s.x * 0.8) + 0.5 * sin(s.z))), k2 = 1.0 - abs(sin(s.x * 0.8 + s.z * 0.9 + sin(s.y * 0.5))), cr = pow(k, 6.0) * 0.8 + pow(k2, 9.0) * 0.5; col *= 1.0 - 0.2 * skin * cr; N = normalize(N + vec3(0.0, 0.22 * skin * cr * sign(cos(s.y * 1.25)), 0.0)); }
      float bo = 0.0; if (mud > 0.01) { vec3 g = vR * 21.0; float v = 0.5 + 0.25 * (sin(g.x + 1.7 * sin(g.y * 0.9 + g.z)) + sin(g.z * 1.2 + 1.9 * sin(g.x * 0.8 + 2.0))) + (0.16 - vR.y) * 1.6; bo = smoothstep(0.62, 0.8, v + (mud - 1.0) * 1.25 + 0.34) * step(0.05, mud); col = mix(col, mudc * (0.7 + 0.6 * r1), bo * 0.96); }
      vec3 lit = col * (vec3(1.0, 0.94, 0.84) * dl * dl * 1.05 + vec3(0.86, 0.88, 0.92) * (0.44 + 0.12 * N.y) + vec3(0.9, 0.75, 0.6) * d2 * 0.22) * deep * mix(0.6, 1.0, vA);
      lit += (col * 0.6 + 0.08 * (1.0 - bo)) * rim * vH * 0.55 + vec3(1.0, 0.95, 0.85) * pow(clamp(dot(N, normalize(L + E)), 0.0, 1.0), 22.0) * 0.07 * vH;
      gl_FragColor = vec4(lit, a);
      #include <colorspace_fragment>
    }`,
});
// œil humide : iris fibreux, grande pupille de bébé, reflets de fenêtre
const eyeMat = (iris, pupil) => new THREE.ShaderMaterial({
  uniforms: { ic: { value: new THREE.Color(iris) }, pu: { value: pupil } },
  vertexShader: 'varying vec3 vO, vN, vP; void main() { vO = normalize(position); vN = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); vP = m.xyz; gl_Position = projectionMatrix * m; }',
  fragmentShader: `uniform vec3 ic; uniform float pu; varying vec3 vO, vN, vP;
    void main() { float t = acos(clamp(vO.z, -1.0, 1.0)), an = atan(vO.y, vO.x); vec3 N = normalize(vN), E = normalize(-vP);
      float fib = 0.8 + 0.2 * sin(an * 38.0 + sin(t * 30.0)); vec3 c = ic * fib * mix(1.35, 0.5, smoothstep(pu, 1.1, t)) * (0.75 - 0.45 * vO.y);
      c = mix(vec3(0.006, 0.004, 0.004), c, smoothstep(pu - 0.05, pu + 0.06, t)); c = mix(c, vec3(0.012, 0.007, 0.005), smoothstep(0.98, 1.12, t));
      vec3 R = reflect(-E, N); float sky = smoothstep(0.1, 0.9, R.y); c += vec3(0.55, 0.7, 0.9) * sky * 0.13;
      c += vec3(1.0) * smoothstep(0.955, 0.975, dot(N, normalize(vec3(-0.34, 0.42, 0.84)))) + vec3(0.6) * smoothstep(0.985, 0.993, dot(N, normalize(vec3(0.36, -0.3, 0.88))));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});
const wet = (col, sh = 60, sp = '#888888') => new THREE.MeshPhongMaterial({ color: col, shininess: sh, specular: sp });

// ---------- quadrupèdes : une même recette, des proportions différentes ----------
export function quad(o) {
  const { bw = 0.105, bh = 0.11, bl = 0.19, leg = 0.17, lw = 0.034, hr = 0.12, hy = 0.42, hz = 0.2, sn = 0.045, sw = 0.042, sd = -0.035, puff = 0.05, paw = 1 } = o, y = leg + bh * 0.62;
  return [e('body', [0, y, -0.05], [bw, bh, bl]), e('body', [0, y + 0.005, 0.085], [bw * 0.92, bh, bh * 0.95]),
    ...two((s) => e('body', [s * bw * 0.56, y - 0.03, -0.155], [bw * 0.62, bh * 0.95, 0.088])),
    ...two((s, n) => c('f' + n, [s * bw * 0.55, y - 0.02, 0.11], [s * bw * 0.56, 0.035, 0.115], lw * 1.25, lw)), ...two((s, n) => e('f' + n, [s * bw * 0.57, 0.026 * paw, 0.135], [lw * 1.15 * paw, 0.027 * paw, 0.05 * paw], [0, 0, 0], 0.02)),
    ...two((s, n) => c('b' + n, [s * bw * 0.68, y - 0.05, -0.17], [s * bw * 0.68, 0.035, -0.175], lw * 1.45, lw * 0.95)), ...two((s, n) => e('b' + n, [s * bw * 0.7, 0.026 * paw, -0.145], [lw * 1.15 * paw, 0.027 * paw, 0.055 * paw], [0, 0, 0], 0.02)),
    c('head', [0, y + 0.02, 0.1], [0, hy - 0.03, hz - 0.02], bw * 0.78, hr * 0.7, 0.05),
    e('head', [0, hy, hz], [hr * 1.04, hr * 0.94, hr * 0.92]), ...two((s) => e('head', [s * hr * 0.42, hy - hr * 0.33, hz + hr * 0.45], [puff, puff * 0.9, puff * 0.9])),
    ...two((s) => e('head', [s * sw * 0.42, hy + sd, hz + hr * 0.78 + sn * 0.55], [sw * 0.78, sw * 0.7, sn], [0, 0, 0], 0.022)), e('head', [0, hy + sd - sw * 0.62, hz + hr * 0.7 + sn * 0.4], [sw * 0.6, sw * 0.42, sn * 0.9], [0, 0, 0], 0.02)];
}
export const tail = (pts, r) => pts.slice(1).map((p, i) => c(i < pts.length / 2 - 0.6 ? 'tail1' : 'tail2', pts[i], p, r[i], r[i + 1], 0.03));
export const lastP = (o) => ({ hr: 0.12, hy: 0.42, hz: 0.2, sn: 0.045, sw: 0.042, sd: -0.035, ...o });

const cat = { bw: 0.1, hr: 0.118, hy: 0.4, sn: 0.022, sw: 0.036, sd: -0.036, puff: 0.046 };
const dog = { bw: 0.118, bh: 0.12, leg: 0.16, lw: 0.042, hr: 0.122, hy: 0.42, sn: 0.05, sw: 0.05, sd: -0.032, puff: 0.05, paw: 1.18 };
const bun = { bw: 0.115, bh: 0.125, bl: 0.17, leg: 0.085, lw: 0.031, hr: 0.1, hy: 0.33, hz: 0.18, sn: 0.03, sw: 0.034, sd: -0.026, puff: 0.044 };
const fox = { bw: 0.095, leg: 0.17, hr: 0.112, hy: 0.4, sn: 0.062, sw: 0.034, sd: -0.04, puff: 0.05 };
const pan = { bw: 0.14, bh: 0.142, bl: 0.18, leg: 0.12, lw: 0.054, hr: 0.142, hy: 0.42, sn: 0.036, sw: 0.05, sd: -0.045, puff: 0.062, paw: 1.25 };

export const O = { or: rgb('#D98B45'), dor: rgb('#9C4F1E'), cream: rgb('#FBEBD3'), white: rgb('#FFFDF8'), pink: rgb('#EFA79C'), gold: rgb('#E3B06A'), gd: rgb('#B97B3A'), bk: rgb('#15110F'), brown: rgb('#94714F'), bd: rgb('#5E4530'), fox: rgb('#D4621F'), fd: rgb('#A8430F'), yel: rgb('#FFD24A'), yd: rgb('#E0A020'),
  ours: rgb('#8A5630'), od: rgb('#5C3519'), tan: rgb('#D2A26C'), lion: rgb('#DDAE68'), ld: rgb('#A8712F'), faon: rgb('#BE7A40'), fb: rgb('#7F4A22'), wool: rgb('#FBF3E2'), ws: rgb('#D9C9AC'), skin: rgb('#F0D3C0'), pig: rgb('#F6BDB0'), pd: rgb('#DD8D7E'), hoof: rgb('#4A342A'), roux: rgb('#B8571F'), rd: rgb('#7E3410'), cap: rgb('#8A6426'), gris: rgb('#A9B1B8'), gf: rgb('#7F8890') };
const cub = { bw: 0.13, bh: 0.134, bl: 0.18, leg: 0.125, lw: 0.05, hr: 0.132, hy: 0.42, sn: 0.052, sw: 0.05, sd: -0.04, puff: 0.054, paw: 1.25 };
const leo = { bw: 0.115, bh: 0.115, leg: 0.16, lw: 0.044, hr: 0.127, hy: 0.41, sn: 0.036, sw: 0.047, sd: -0.038, puff: 0.05, paw: 1.3 };
const bam = { bw: 0.088, bh: 0.098, bl: 0.175, leg: 0.235, lw: 0.021, hr: 0.09, hy: 0.5, hz: 0.235, sn: 0.05, sw: 0.031, sd: -0.03, puff: 0.032, paw: 0.8 };
const lamb = { bw: 0.12, bh: 0.125, bl: 0.185, leg: 0.15, lw: 0.027, hr: 0.098, hy: 0.42, hz: 0.225, sn: 0.046, sw: 0.04, sd: -0.032, puff: 0.036, paw: 0.85 };
const pig = { bw: 0.12, bh: 0.12, bl: 0.195, leg: 0.1, lw: 0.033, hr: 0.114, hy: 0.345, hz: 0.2, sn: 0.052, sw: 0.046, sd: -0.022, puff: 0.048, paw: 0.8 };
const her = { bw: 0.115, bh: 0.1, bl: 0.15, leg: 0.05, lw: 0.024, hr: 0.074, hy: 0.165, hz: 0.165, sn: 0.05, sw: 0.022, sd: -0.018, puff: 0.03, paw: 0.8 };
const squ = { bw: 0.09, bh: 0.105, bl: 0.14, leg: 0.085, lw: 0.026, hr: 0.09, hy: 0.335, hz: 0.165, sn: 0.03, sw: 0.029, sd: -0.022, puff: 0.042 };
export const legs = (b) => b[1] === 'L' || b[1] === 'R';
export const face = (p, h) => [p[0] / h.hr, (p[1] - h.hy) / h.hr, (p[2] - h.hz) / h.hr];      // repère centré sur la tête, rayon = 1
export const muzzle = (p, h) => sm(1.5, 0.95, Math.hypot(p[0] / (h.sw * 1.5), (p[1] - h.hy - h.sd + 0.008) / (h.sw * 1.25))) * sm(0.55, 0.8, (p[2] - h.hz) / h.hr);

export const SPECIES = {
  chaton: {
    P: lastP(cat), voice: 'miaou', gait: 'walk', eye: ['#5E9A5A', 0.6, 0.0255, 0.049, 0.01], nose: ['#D98078', 0.0105, 0.75], whisk: 1, tongue: 0,
    bl: (h) => [...quad(cat), ...two((s, n) => c('ear' + n, [s * 0.066, h.hy + 0.075, h.hz - 0.01], [s * 0.094, h.hy + 0.175, h.hz - 0.012], 0.041, 0.004, 0.02)), ...tail([[0, 0.24, -0.23], [0, 0.29, -0.31], [0, 0.4, -0.35], [0, 0.5, -0.32]], [0.026, 0.024, 0.022, 0.012])],
    len: (p, b) => (b.startsWith('ear') ? 0.012 : b === 'head' ? 0.02 : b[1] === 'L' || b[1] === 'R' ? 0.014 : 0.03),
    col: (p, n, b, h) => {
      const f = face(p, h), w = noise(p[0] * 14, p[1] * 14, p[2] * 14) * 0.7; let k = O.or, s = b === 'head' ? Math.sin(f[0] * 13) * sm(0.15, 0.6, f[1]) : b.startsWith('tail') ? Math.sin(p[1] * 95) : b[0] === 'f' || b[0] === 'b' && b !== 'body' ? Math.sin(p[1] * 90 + w) : Math.sin(p[2] * 62 + w * 4 + Math.abs(p[0]) * 14);
      if (b === 'head' && Math.abs(f[0]) > 0.55) s = Math.max(s, Math.sin(f[1] * 11 - Math.abs(f[0]) * 4)); k = mc(k, O.dor, sm(0.25, 0.8, s) * 0.75); const pale = Math.max(sm(0.1, -0.75, n[1]) * (b === 'body' || b === 'head' ? 1 : 0), muzzle(p, h), b === 'body' ? sm(0.6, 0.95, n[2]) : 0, p[1] < 0.06 ? 1 : 0); k = mc(k, O.cream, pale);
      if (b.startsWith('ear')) k = mc(k, O.pink, sm(0.45, 0.8, n[2]) * 0.85); return k; },
  },
  chiot: {
    P: lastP(dog), voice: 'ouaf', gait: 'walk', eye: ['#5A3315', 0.7, 0.0225, 0.05, 0.02], nose: ['#17110F', 0.018, 0.72], whisk: 0, tongue: 1,
    bl: (h) => [...quad(dog), ...two((s, n) => e('ear' + n, [s * 0.128, h.hy + 0.005, h.hz - 0.005], [0.022, 0.082, 0.052], [0, 0, s * 0.2], 0.03)), ...tail([[0, 0.26, -0.23], [0, 0.32, -0.3], [0, 0.4, -0.33]], [0.034, 0.03, 0.014])],
    len: (p, b) => (b.startsWith('ear') ? 0.028 : b === 'head' ? 0.02 : b.startsWith('tail') ? 0.04 : p[1] < 0.07 ? 0.014 : 0.036),
    col: (p, n, b, h) => { const w = noise(p[0] * 11, p[1] * 11, p[2] * 11), f = face(p, h); let k = mc(O.gold, O.gd, w * 0.35); if (b.startsWith('ear')) k = mc(k, O.gd, 0.75); if (b === 'head') k = mc(k, O.gd, sm(0.35, 0.9, f[1]) * 0.3); return mc(k, O.cream, Math.max(sm(0.2, -0.8, n[1]) * 0.8, muzzle(p, h) * 0.85, b === 'body' ? sm(0.5, 1, n[2]) * 0.7 : 0, p[1] < 0.05 ? 0.7 : 0)); },
  },
  lapin: {
    P: lastP(bun), voice: 'pouic', gait: 'hop', eye: ['#3A2010', 0.85, 0.022, 0.069, 0.012], nose: ['#D79287', 0.0085, 0.8], whisk: 1, tongue: 0,
    bl: (h) => [...quad(bun), ...two((s, n) => c('ear' + n, [s * 0.035, h.hy + 0.07, h.hz - 0.03], [s * 0.062, h.hy + 0.25, h.hz - 0.065], 0.026, 0.015, 0.02)), ...two((s, n) => e('ear' + n, [s * 0.05, h.hy + 0.17, h.hz - 0.045], [0.033, 0.085, 0.013], [-0.2, 0, -s * 0.15], 0.02)), e('body', [0, 0.17, -0.16], [0.112, 0.125, 0.105]), e('tail1', [0, 0.17, -0.275], [0.038, 0.038, 0.034])],
    len: (p, b) => (b.startsWith('ear') ? 0.01 : b === 'head' ? 0.02 : b === 'tail1' ? 0.04 : p[1] < 0.05 ? 0.014 : 0.034),
    col: (p, n, b, h) => { const w = noise(p[0] * 40, p[1] * 40, p[2] * 40); let k = mc(O.brown, O.bd, w * 0.6 + sm(0.3, 1, n[1]) * 0.2); if (b.startsWith('ear')) return mc(k, O.pink, sm(0.5, 0.85, n[2]) * 0.8); if (b === 'tail1') return O.white; const f = face(p, h); if (b === 'head') k = mc(k, O.cream, sm(0.34, 0.2, Math.hypot(Math.abs(f[0]) - 0.62, f[1] - 0.12)) * 0.6); return mc(k, O.white, Math.max(sm(0, -0.7, n[1]) * 0.95, muzzle(p, h) * 0.8, b === 'body' ? sm(0.75, 1, n[2]) * 0.7 : 0)); },
  },
  renardeau: {
    P: lastP(fox), voice: 'kai', gait: 'walk', eye: ['#B06A1C', 0.5, 0.0205, 0.047, 0.012], nose: ['#17110F', 0.0135, 0.7], whisk: 1, tongue: 0,
    bl: (h) => [...quad(fox), ...two((s, n) => c('ear' + n, [s * 0.066, h.hy + 0.07, h.hz - 0.02], [s * 0.1, h.hy + 0.2, h.hz - 0.02], 0.043, 0.004, 0.02)), ...tail([[0, 0.25, -0.22], [0, 0.24, -0.32], [0, 0.25, -0.43], [0, 0.3, -0.53]], [0.03, 0.052, 0.056, 0.016])],
    len: (p, b) => (b.startsWith('ear') ? 0.013 : b === 'head' ? 0.022 : b.startsWith('tail') ? 0.05 : p[1] < 0.12 ? 0.014 : 0.034),
    col: (p, n, b, h) => { const w = noise(p[0] * 12, p[1] * 12, p[2] * 12), f = face(p, h); let k = mc(O.fox, O.fd, w * 0.55); if (b.startsWith('ear')) return n[2] > 0.35 ? mc(k, O.cream, 0.8) : mc(k, O.bk, sm(h.hy + 0.1, h.hy + 0.15, p[1])); if (b.startsWith('tail')) return mc(k, O.white, sm(-0.43, -0.47, p[2])); if (b !== 'body' && b !== 'head') return mc(k, O.bk, sm(0.15, 0.09, p[1])); const cheek = b === 'head' ? sm(-0.02, -0.3, f[1] - Math.abs(f[0]) * 0.32 + 0.08) * sm(-0.2, 0.3, f[2]) : 0; return mc(k, O.white, Math.max(cheek, sm(-0.1, -0.8, n[1]), b === 'body' ? sm(0.7, 0.95, n[2]) : 0)); },
  },
  panda: {
    P: lastP(pan), voice: 'gron', gait: 'walk', eye: ['#33200F', 0.75, 0.0185, 0.056, 0.002], nose: ['#17110F', 0.0165, 0.75], whisk: 0, tongue: 0,
    bl: (h) => [...quad(pan), ...two((s, n) => e('ear' + n, [s * 0.108, h.hy + 0.115, h.hz - 0.02], [0.046, 0.046, 0.024], [0, 0, 0], 0.02)), e('tail1', [0, 0.23, -0.24], [0.035, 0.035, 0.03])],
    len: (p, b) => (b.startsWith('ear') ? 0.022 : b === 'head' ? 0.026 : p[1] < 0.06 ? 0.018 : 0.04),
    col: (p, n, b, h) => { const f = face(p, h), w = mc(O.white, O.cream, noise(p[0] * 9, p[1] * 9, p[2] * 9) * 0.5); let k = 0; if (b.startsWith('ear') || b[1] === 'L' || b[1] === 'R') k = 1; if (b === 'body') k = Math.max(sm(0.035, 0.06, p[2]) * sm(0.17, 0.145, p[2] - (p[1] - 0.2) * 0.2), sm(0.13, 0.1, p[1])); if (b === 'head' && f[2] > 0) { const x = Math.abs(f[0]) - 0.45, y = f[1] - 0.0; k = sm(0.3, 0.22, Math.hypot(x * 1.15 + y * 0.45, y * 0.95 - x * 0.35)); } return mc(w, O.bk, k); },
  },
  poussin: {
    P: { hr: 0.1, hy: 0.31, hz: 0.07, sn: 0.03, sw: 0.03, sd: -0.02 }, voice: 'piou', gait: 'hop', eye: ['#1A0E08', 0.95, 0.0145, 0.064, 0.012], beak: 1, scale: 0.92,
    bl: () => [e('body', [0, 0.17, -0.02], [0.125, 0.115, 0.14]), e('body', [0, 0.16, 0.03], [0.11, 0.1, 0.1]), e('head', [0, 0.31, 0.07], [0.1, 0.096, 0.098], [0, 0, 0], 0.07), ...two((s, n) => e('ear' + n, [s * 0.122, 0.18, -0.03], [0.022, 0.05, 0.085], [0.45, 0, 0], 0.02)), e('tail1', [0, 0.2, -0.15], [0.04, 0.03, 0.045], [0.5, 0, 0])],
    len: (p, b) => (b === 'head' ? 0.026 : 0.036),
    col: (p, n, b, h) => mc(mc(O.yel, O.yd, noise(p[0] * 13, p[1] * 13, p[2] * 13) * 0.35 + (b.startsWith('ear') ? 0.25 : 0)), O.cream, sm(-0.1, -0.9, n[1]) * 0.6),
  },
  ourson: {
    P: lastP(cub), voice: 'gron', gait: 'walk', eye: ['#4A2710', 0.7, 0.0195, 0.052, 0.008], nose: ['#17110F', 0.0185, 0.72], whisk: 0, tongue: 0,
    bl: (h) => [...quad(cub), ...two((s, n) => e('ear' + n, [s * 0.1, h.hy + 0.108, h.hz - 0.02], [0.043, 0.043, 0.024], [0, 0, 0], 0.02)), e('tail1', [0, 0.24, -0.235], [0.032, 0.032, 0.028])],
    len: (p, b) => (b.startsWith('ear') ? 0.022 : b === 'head' ? 0.024 : p[1] < 0.06 ? 0.018 : 0.044),
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 10, p[1] * 10, p[2] * 10); let k = mc(O.ours, O.od, w * 0.55 + (legs(b) ? 0.35 : 0) + sm(0.2, 0.9, n[1]) * 0.15); if (b.startsWith('ear')) k = mc(k, O.tan, sm(0.5, 0.85, n[2]) * 0.55); return mc(k, O.tan, Math.max(muzzle(p, h) * 0.95, b === 'head' ? sm(0.2, 0.1, Math.hypot(Math.abs(f[0]) - 0.4, f[1] - 0.42)) * 0.4 : 0)); },
  },
  lionceau: {
    P: lastP(leo), voice: 'rou', gait: 'walk', eye: ['#C08A2C', 0.55, 0.0235, 0.051, 0.01], nose: ['#8A4A3C', 0.015, 0.75], whisk: 1, tongue: 0,
    bl: (h) => [...quad(leo), ...two((s, n) => e('ear' + n, [s * 0.096, h.hy + 0.1, h.hz - 0.025], [0.042, 0.042, 0.022], [0, 0, 0], 0.02)), ...tail([[0, 0.25, -0.23], [0, 0.27, -0.33], [0, 0.35, -0.4], [0, 0.44, -0.41]], [0.024, 0.018, 0.016, 0.026])],
    len: (p, b) => (b.startsWith('ear') ? 0.016 : b === 'head' ? 0.021 : b === 'tail2' ? 0.03 : p[1] < 0.07 ? 0.014 : 0.026),
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 12, p[1] * 12, p[2] * 12), sp = noise(p[0] * 34 + 9, p[1] * 34, p[2] * 34); let k = mc(O.lion, O.ld, w * 0.4 + sm(0.3, 1, n[1]) * 0.22 + (b === 'body' || legs(b) ? sm(0.62, 0.8, sp) * 0.35 : 0)); if (b.startsWith('ear')) return n[2] > 0.3 ? mc(k, O.cream, 0.55) : mc(k, O.bd, 0.75); if (b === 'tail2') k = mc(k, O.bd, sm(0.39, 0.43, p[1])); if (b === 'head') k = mc(k, O.ld, sm(0.35, 0.8, f[1]) * sm(0.55, 0.8, sp + 0.15) * 0.6); return mc(k, O.cream, Math.max(sm(0.1, -0.75, n[1]) * 0.9, muzzle(p, h), b === 'head' ? sm(0.24, 0.12, Math.hypot(Math.abs(f[0]) - 0.4, f[1] - 0.36)) * 0.6 : 0, b === 'body' ? sm(0.6, 0.95, n[2]) * 0.7 : 0)); },
  },
  faon: {
    P: lastP(bam), voice: 'mii', gait: 'walk', eye: ['#2E1808', 0.9, 0.0205, 0.05, 0.014], nose: ['#17110F', 0.0145, 0.75], whisk: 0, tongue: 0, scale: 0.94,
    bl: (h) => [...quad(bam), ...two((s, n) => e('ear' + n, [s * 0.112, h.hy + 0.085, h.hz - 0.045], [0.066, 0.03, 0.013], [0.15, 0, s * 0.62], 0.02)), e('tail1', [0, 0.33, -0.23], [0.024, 0.042, 0.026], [0.5, 0, 0])],
    len: (p, b) => (b.startsWith('ear') ? 0.012 : b === 'head' ? 0.012 : b === 'tail1' ? 0.036 : legs(b) ? 0.009 : 0.018),
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 12, p[1] * 12, p[2] * 12); let k = mc(O.faon, O.fb, w * 0.35 + sm(0.5, 1, n[1]) * 0.3); if (b.startsWith('ear')) return n[2] > 0.25 ? mc(k, O.cream, 0.75) : k; if (b === 'tail1') return mc(k, O.white, sm(0.2, -0.3, n[1] + n[2] * 0.6)); if (p[1] < 0.03) return O.bk;
      if (b === 'body' || b[0] === 'b') { const u = Math.atan2(p[0], p[1] - 0.2) * 4.4, v = p[2] * 27 + Math.floor(u + 0.5) * 0.5, d = Math.hypot(u - Math.round(u), v - Math.round(v)); k = mc(k, O.white, sm(0.3, 0.2, d) * sm(-0.35, 0, n[1]) * sm(0.16, 0.1, p[2]) * 0.95); }
      return mc(k, O.cream, Math.max(sm(-0.2, -0.8, n[1]), muzzle(p, h) * 0.7, b === 'head' ? sm(0.42, 0.25, Math.hypot(Math.abs(f[0]) - 0.52, f[1] - 0.1)) * 0.5 : 0, legs(b) ? sm(0.4, 0.9, Math.abs(n[0])) * sm(0, 0.6, -Math.sign(p[0]) * n[0]) * 0.6 : 0, b === 'body' ? sm(0.75, 1, n[2]) * 0.5 : 0)); },
  },
  agneau: {
    P: lastP(lamb), voice: 'bee', gait: 'walk', eye: ['#5A3C1C', 0.7, 0.019, 0.05, 0.014], nose: ['#D08C80', 0.0125, 0.7], whisk: 0, tongue: 0, wool: 1,
    bl: (h) => [...quad(lamb), ...two((s, n) => e('ear' + n, [s * 0.128, h.hy + 0.02, h.hz - 0.03], [0.06, 0.024, 0.016], [0, 0, -s * 0.3], 0.02)), e('head', [0, h.hy + 0.085, h.hz - 0.03], [0.07, 0.05, 0.066], [0, 0, 0], 0.03), ...tail([[0, 0.25, -0.23], [0, 0.2, -0.27], [0, 0.13, -0.28]], [0.03, 0.028, 0.02])],
    len: (p, b, h) => (b.startsWith('ear') ? 0.01 : b === 'head' ? (p[1] > 0.47 && p[2] < 0.27 ? 0.03 : 0.009) : legs(b) && p[1] < 0.13 ? 0.009 : 0.036),
    col: (p, n, b) => { const c = noise(p[0] * 34, p[1] * 34, p[2] * 34); if (b.startsWith('ear')) return mc(O.skin, O.pink, sm(0.4, 0.8, n[2]) * 0.6); if (p[1] < 0.028) return O.hoof; const bare = b === 'head' ? !(p[1] > 0.47 && p[2] < 0.27) : legs(b) && p[1] < 0.13; return bare ? mc(O.wool, O.skin, 0.45) : mc(O.wool, O.ws, sm(0.62, 0.25, c) * 0.75); },
  },
  porcelet: {
    P: lastP(pig), voice: 'groin', gait: 'walk', eye: ['#4A2E1A', 0.75, 0.0165, 0.051, 0.018], nose: ['#E58F84', 0.03, 0.85], flat: 0.42, whisk: 0, tongue: 0,
    bl: (h) => [...quad(pig), ...two((s, n) => e('ear' + n, [s * 0.086, h.hy + 0.1, h.hz + 0.012], [0.036, 0.055, 0.012], [0.75, 0, -s * 0.5], 0.02)), ...tail([[0, 0.2, -0.24], [0.022, 0.23, -0.268], [0, 0.262, -0.278], [-0.02, 0.24, -0.295], [0, 0.215, -0.31]], [0.012, 0.01, 0.009, 0.008, 0.005])],
    len: () => 0.007,
    col: (p, n, b, h) => { const w = noise(p[0] * 9, p[1] * 9, p[2] * 9), f = face(p, h); if (p[1] < 0.026) return O.hoof; let k = mc(O.pig, O.pd, w * 0.35 + (b.startsWith('ear') ? 0.4 : 0) + (p[1] < 0.07 ? 0.3 : 0)); if (b === 'head') k = mc(k, O.pd, sm(0.34, 0.1, Math.hypot(Math.abs(f[0]) - 0.66, f[1] + 0.25)) * 0.55); return mc(k, O.cream, sm(0.2, 1, n[1]) * 0.35); },
  },
  ecureuil: {
    P: lastP(squ), voice: 'tchik', gait: 'hop', eye: ['#1E0F07', 0.95, 0.0205, 0.052, 0.014], nose: ['#3A221A', 0.0085, 0.75], whisk: 1, tongue: 0,
    bl: (h) => [...quad(squ), ...two((s, n) => c('ear' + n, [s * 0.046, h.hy + 0.055, h.hz - 0.02], [s * 0.064, h.hy + 0.15, h.hz - 0.03], 0.025, 0.004, 0.02)), ...tail([[0, 0.15, -0.18], [0, 0.22, -0.28], [0, 0.35, -0.33], [0, 0.47, -0.3], [0, 0.53, -0.22], [0, 0.5, -0.155]], [0.026, 0.045, 0.056, 0.056, 0.042, 0.018])],
    len: (p, b, h) => (b.startsWith('ear') ? (p[1] > h.hy + 0.11 ? 0.04 : 0.012) : b === 'head' ? 0.016 : b.startsWith('tail') ? 0.056 : p[1] < 0.05 ? 0.01 : 0.026),
    col: (p, n, b, h) => { const w = noise(p[0] * 14, p[1] * 14, p[2] * 14); let k = mc(O.roux, O.rd, w * 0.5 + (b.startsWith('tail') ? 0.2 : 0)); if (b.startsWith('ear')) return mc(k, O.rd, sm(h.hy + 0.08, h.hy + 0.14, p[1])); return mc(k, O.white, Math.max(sm(0, -0.7, n[1]) * (b.startsWith('tail') ? 0 : 1), muzzle(p, h) * 0.8, b === 'body' ? sm(0.55, 0.9, n[2]) : 0)); },
  },
  caneton: {
    P: { hr: 0.088, hy: 0.325, hz: 0.09, sn: 0.03, sw: 0.03, sd: -0.02 }, voice: 'coin', gait: 'walk', eye: ['#1A0E08', 0.95, 0.0145, 0.058, 0.014], beak: '#EFA13A', bill: 1, scale: 0.95,
    bl: () => [e('body', [0, 0.15, -0.04], [0.112, 0.098, 0.165]), e('body', [0, 0.16, 0.05], [0.095, 0.095, 0.09]), c('head', [0, 0.2, 0.06], [0, 0.3, 0.085], 0.062, 0.062, 0.05), e('head', [0, 0.325, 0.09], [0.088, 0.084, 0.09], [0, 0, 0], 0.05), ...two((s, n) => e('ear' + n, [s * 0.108, 0.17, -0.05], [0.022, 0.046, 0.088], [0.3, 0, 0], 0.02)), e('tail1', [0, 0.2, -0.2], [0.045, 0.026, 0.05], [0.6, 0, 0])],
    len: (p, b) => (b === 'head' ? 0.02 : 0.03),
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 13, p[1] * 13, p[2] * 13); let k = mc(O.yel, O.yd, w * 0.35); const top = b === 'head' ? sm(0.42, 0.62, f[1] - f[2] * 0.12 - Math.abs(f[0]) * 0.1) + sm(0.12, 0.05, Math.abs(f[1] - 0.14)) * sm(0.55, 0.75, Math.abs(f[0])) * 0.7 : sm(0.35, 0.8, n[1]) + (b.startsWith('ear') ? 0.35 : 0); return mc(mc(k, O.cap, cl(top) * 0.85), O.cream, sm(-0.1, -0.9, n[1]) * 0.5); },
  },
  herisson: {
    P: lastP(her), voice: 'pouic', gait: 'walk', eye: ['#160B06', 0.95, 0.0155, 0.036, 0.012], nose: ['#17110F', 0.0135, 0.9], whisk: 0, tongue: 0, scale: 1.12, dens: 0.5,
    bl: (h) => [...quad(her), e('body', [0, 0.14, -0.045], [0.128, 0.112, 0.155]), ...two((s, n) => e('ear' + n, [s * 0.06, h.hy + 0.052, h.hz - 0.015], [0.024, 0.026, 0.012], [0, 0, 0], 0.015))],
    len: (p, b, h) => { const dos = sm(0.0, 0.045, p[1] - 0.1 - Math.max(0, p[2] - 0.1) * 0.62) * sm(0.205, 0.165, p[2]); return b.startsWith('ear') ? 0.008 : mix(0.012, 0.062, dos * (legs(b) ? 0 : 1)); },
    col: (p, n, b, h) => { const dos = sm(0.0, 0.03, p[1] - 0.1 - Math.max(0, p[2] - 0.1) * 0.62) * sm(0.205, 0.175, p[2]) * (legs(b) || b.startsWith('ear') ? 0 : 1), w = noise(p[0] * 52, p[1] * 52, p[2] * 52); return mc(mc(O.tan, O.cream, 0.35 + muzzle(p, h) * 0.3 - (legs(b) ? 0.3 : 0)), mc(O.od, O.cream, 0.12 + 0.36 * sm(0.3, 0.75, w)), dos); },
  },
  manchot: {
    P: { hr: 0.086, hy: 0.385, hz: 0.035, sn: 0.03, sw: 0.03, sd: -0.02 }, voice: 'piou', pitch: 0.72, gait: 'walk', eye: ['#140C08', 0.95, 0.0135, 0.05, 0.012], beak: '#3A3634', scale: 1,
    bl: () => [e('body', [0, 0.17, -0.01], [0.122, 0.15, 0.115]), e('body', [0, 0.25, 0], [0.095, 0.1, 0.09]), e('head', [0, 0.385, 0.035], [0.086, 0.082, 0.084], [0, 0, 0], 0.05), ...two((s, n) => e('ear' + n, [s * 0.126, 0.2, 0.0], [0.018, 0.105, 0.042], [0, 0, s * 0.16], 0.015)), e('tail1', [0, 0.07, -0.12], [0.04, 0.022, 0.035], [-0.4, 0, 0])],
    len: (p, b) => (b === 'head' ? 0.014 : b.startsWith('ear') ? 0.02 : 0.034),
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 12, p[1] * 12, p[2] * 12); if (b === 'head') { const m = sm(0.5, 0.38, Math.hypot((Math.abs(f[0]) - 0.45) * 0.95, (f[1] + 0.02) * 0.8)) * sm(-0.15, 0.1, f[2]); return mc(O.bk, O.white, m * (1 - sm(0.16, 0.06, Math.abs(f[0])) * 0.9)); } return mc(mc(O.gris, O.gf, w * 0.5 + (b.startsWith('ear') ? 0.35 : 0)), O.white, sm(0.45, 0.95, n[2]) * (b === 'body' ? 0.55 : 0)); },
  },
};

const bonesOf = (S) => ['body', 'head', 'earL', 'earR', 'fL', 'fR', 'bL', 'bR', 'tail1', 'tail2', ...(S.more || []).map(m => m[0])];
const cache = new Map();
// fabrication par petits bouts, pour ne jamais figer l'image pendant le jeu
function* build(id) {
  const S = SPECIES[id], h = S.P, bl = S.bl(h), f0 = field(bl), f = S.wool ? (x, y, z) => { const d = f0(x, y, z); return d > 0.03 || d < -0.03 || y < 0.14 || z > 0.2 && y < 0.47 || z > 0.25 ? d : d - 0.016 * noise(x * 30, y * 30, z * 30) + 0.006; } : f0, lo = [9, 9, 9], hi = [-9, -9, -9];
  const N = (x, y, z, q = 0.004) => { const v = [f(x + q, y, z) - f(x - q, y, z), f(x, y + q, z) - f(x, y - q, z), f(x, y, z + q) - f(x, y, z - q)], l = Math.hypot(...v) || 1; return v.map(a => a / l); };
  const s = 0.0125; for (let i = 0; i < 3; i++) { lo[i] = (S.box?.[0] || [-0.24, -0.03, -0.62])[i]; hi[i] = (S.box?.[1] || [0.24, 0.72, 0.42])[i]; }
  const { P, I } = yield* polygonize(f, lo, hi, s), n = P.length / 3, A = { normal: [], tint: [], flen: [], ao: [], comb: [], si: [], sw: [] }, names = bonesOf(S);
  // yeux posés sur la surface
  const front = (x, y) => { let z = 0.55; while (z > 0 && f(x, y, z) > 0) z -= 0.002; return z; }, [, , er, ex, ey] = S.eye, E = two((sg) => { const y = h.hy + ey, z = front(sg * ex, y); return V(sg * ex, y, z - er * 0.6); });
  const nz = front(0, h.hy + h.sd + h.sw * 0.35), nose = V(0, h.hy + h.sd + h.sw * 0.42, nz);
  for (let i = 0; i < n; i++) {
    if (i % 60 === 0) yield;
    let p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], nn; for (let k = 0; k < 2; k++) { nn = N(...p); const d = f(...p); p = p.map((v, j) => v - nn[j] * d * 0.9); } P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; A.normal.push(...nn);
    const w = {}; let near = null, nd = 9; for (const b of bl) { const d = b.d(...p); if (d < nd) { nd = d; near = b.bone; } w[b.bone] = Math.min(w[b.bone] ?? 9, d); }
    const ws = Object.entries(w).map(([b, d]) => [names.indexOf(b), Math.max(0, 1 - (d - nd) / 0.035) ** 2]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = ws.reduce((q, v) => q + v[1], 0); while (ws.length < 4) ws.push([0, 0]); A.si.push(...ws.map(v => v[0])); A.sw.push(...ws.map(v => v[1] / t));
    const ed = Math.min(...E.map(v => Math.hypot(p[0] - v.x, p[1] - v.y, p[2] - v.z))) / er, nd2 = Math.hypot(p[0], p[1] - nose.y, p[2] - nose.z);
    let col = S.col(p, nn, near, h); if (!S.beak) { col = mc(col, O.bk, sm(1.42, 1.1, ed) * 0.85);
      // bouche : un trait doux sous le museau
      const my = p[1] - (h.hy + h.sd - h.sw * 0.42 + Math.abs(p[0]) * -0.35 + (p[0] / h.sw) ** 2 * h.sw * 0.55); if (!S.nomouth && p[2] > nz - h.sn * 1.6 && Math.abs(p[0]) < h.sw * 1.05) col = mc(col, O.bk, sm(0.006, 0.002, Math.abs(my)) * 0.6); }
    let L = S.len(p, near, h) * (0.85 + 0.3 * noise(p[0] * 20, p[1] * 20, p[2] * 20)); L *= mix(0.12, 1, sm(1.05, 2.3, ed)) * (S.beak ? 1 : mix(0.2, 1, sm(h.sw * 0.7, h.sw * 2.4, nd2))); if (near.startsWith('ear') && nn[2] > 0.5 && id !== 'chiot' && !S.beak) L *= 0.5;
    A.tint.push(...col); A.flen.push(L); A.ao.push(cl(f(p[0] + nn[0] * 0.07, p[1] + nn[1] * 0.07, p[2] + nn[2] * 0.07) / 0.07) * (0.75 + 0.25 * cl(p[1] * 5)));
    // sens du poil : vers l'arrière et le bas ; sur la tête, il part du nez
    let cb = near === 'head' ? [p[0] - nose.x, p[1] - nose.y, p[2] - nose.z - 0.05] : near.startsWith('ear') ? [0, id === 'chiot' ? -1 : 1, 0] : near.startsWith('tail') ? [0, 0.4, -1] : near === 'body' ? [0, -0.5, -0.8] : [0, -1, -0.2]; const dt = cb[0] * nn[0] + cb[1] * nn[1] + cb[2] * nn[2]; cb = cb.map((v, j) => v - nn[j] * dt); const l = Math.hypot(...cb) || 1; A.comb.push(...cb.map(v => v / l));
  }
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(I); const F = (k, a, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, m));
  F('position', P, 3); F('normal', A.normal, 3); F('tint', A.tint, 3); F('flen', A.flen, 1); F('ao', A.ao, 1); F('comb', A.comb, 3); F('skinWeight', A.sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.si, 4));
  g.setAttribute('shell', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: LAYERS }, (_, i) => i / LAYERS)), 1)); g.instanceCount = LAYERS;
  const r = { g, E, nose, er, verts: n, front }; cache.set(id, r); return r;
}
const jobs = new Map();
// avance la fabrication pendant ms millisecondes ; vrai quand l'animal est prêt
export function prepare(id, ms = 4) {
  if (cache.has(id)) return true;
  if (!jobs.has(id)) jobs.set(id, build(id));
  const j = jobs.get(id), end = performance.now() + ms;
  do { if (j.next().done) { jobs.delete(id); return true; } } while (performance.now() < end);
  return false;
}
function shape(id) { prepare(id, 1e9); return cache.get(id); }

// ---------- l'animal animé ----------
export class Furry {
  constructor(id) {
    const S = this.S = SPECIES[id], q = this.q = shape(id), h = S.P; this.id = id; this.t = Math.random() * 9; this.own = [];
    const B = this.b = {}, bone = (n, p, par) => { const b = B[n] = new THREE.Bone(); b.userData.w = V(...p); b.position.copy(b.userData.w); if (par) { b.position.sub(B[par].userData.w); B[par].add(b); } b.userData.p = b.position.clone(); return b; };
    const by = S.by ?? (S.beak ? 0.17 : (h.hy + 0.1) / 2), lx = 0.06, W = S.piv || {}, ly = S.beak ? 0.1 : by - 0.04; bone('body', [0, by, -0.02]); bone('head', W.head || [0, mix(by, h.hy, 0.55), mix(0.06, h.hz, 0.4)], 'body');
    for (const [n, s] of [['earL', -1], ['earR', 1]]) { const q = W.ear || (S.beak ? [0.11, 0.21, 0.02] : [0.07, h.hy + 0.075, h.hz - 0.01]); bone(n, [q[0] * s, q[1], q[2]], S.beak ? 'body' : 'head'); }
    for (const [n, x, z] of [['fL', -lx, 0.11], ['fR', lx, 0.11], ['bL', -lx, -0.17], ['bR', lx, -0.17]]) { const q = W[n[0]]; bone(n, q ? [q[0] * Math.sign(x), q[1], q[2]] : [x, ly, z], 'body'); } bone('tail1', W.tail || [0, by + 0.03, -0.22], 'body'); bone('tail2', W.tail2 || [0, by + 0.09, -0.32], 'tail1'); for (const [n, q, par] of S.more || []) bone(n, q, par);
    this.g = new THREE.Group(); this.mat = furMat(); this.own.push(this.mat); if (S.beak) this.mat.uniforms.dens.value = 270; this.mat.uniforms.skin.value = S.skin || 0;
    const m = this.fur = new THREE.SkinnedMesh(q.g, this.mat); m.frustumCulled = false; m.add(B.body); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bonesOf(S).map(n => B[n]))); this.g.add(m);
    const put = (geo, mat, p, par = 'head') => { const o = new THREE.Mesh(geo, mat); o.position.copy(p).sub(B[par].userData.w); B[par].add(o); this.own.push(geo); if (!this.own.includes(mat)) this.own.push(mat); return o; };
    // yeux et paupières
    const em = eyeMat(S.eye[0], S.eye[1]), er = q.er, i = q.g, tint = i.attributes.tint, pos = i.attributes.position; this.eyes = []; this.lids = [];
    q.E.forEach((p, k) => {
      const s = k ? 1 : -1, o = put(new THREE.SphereGeometry(er, 32, 24), em, p); o.rotation.y = s * 0.28; o.userData.ry = s * 0.28; this.eyes.push(o);
      let best = 9, col = [0.1, 0.08, 0.06]; for (let j = 0; j < pos.count; j++) { const d = Math.abs(Math.hypot(pos.getX(j) - p.x, pos.getY(j) - p.y - er * (id === 'panda' ? 1.15 : 1.9), pos.getZ(j) - p.z)); if (d < best) { best = d; col = [tint.getX(j), tint.getY(j), tint.getZ(j)]; } }
      const l = new THREE.Group(), lm = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); lm.color.setRGB(col[0] * 0.8, col[1] * 0.8, col[2] * 0.8, THREE.LinearSRGBColorSpace); l.position.copy(o.position); l.rotation.y = s * 0.28; B.head.add(l); const cap = new THREE.Mesh(new THREE.SphereGeometry(er * 1.05, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lm), rim = new THREE.Mesh(new THREE.TorusGeometry(er * 1.05, er * 0.12, 6, 24), wet('#1a100c', 10)); rim.rotation.x = Math.PI / 2; l.add(cap, rim); this.own.push(cap.geometry, lm, rim.geometry, rim.material); this.lids.push(l);
    });
    if (S.nose) { const [nc, nr, ns] = S.nose, no = put(new THREE.SphereGeometry(nr, 24, 16), wet(nc, 90, '#bbbbbb'), q.nose.clone().add(V(0, 0, nr * 0.1))); no.scale.set(1.25, ns, S.flat || 0.75); this.nose = no; for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(nr * 0.22, 10, 8), wet('#120a08', 5, '#000000')); o.position.set(s * nr * 0.5, -nr * 0.12, nr * 0.92); no.add(o); this.own.push(o.geometry, o.material); } }
    for (const [x, y, r] of S.holes || []) for (const s of [-1, 1]) { const o = put(new THREE.SphereGeometry(r, 12, 10), wet('#1c1210', 20, '#222222'), V(s * x, y, q.front(s * x, y) - r * 0.35)); o.scale.set(1, 0.75, 0.6); }
    if (S.tongue) { const o = this.tongue = put(new THREE.SphereGeometry(0.017, 16, 12), wet('#E8747C', 50), V(0, h.hy + h.sd - h.sw * 0.95, q.nose.z - 0.012)); o.scale.set(1, 1.5, 0.35); }
    if (S.beak) {
      const bm = wet(typeof S.beak === 'string' ? S.beak : '#F0A03C', 30, '#554433'), z = q.front(0, h.hy - 0.005); if (S.bill) for (const [s, dy, r] of [[1, 0.002, 0.1], [-1, -0.008, 0.16]]) { const o = put(new THREE.SphereGeometry(0.03, 24, 14), bm, V(0, h.hy - 0.012 + dy, z + 0.022)); o.scale.set(0.95, s > 0 ? 0.36 : 0.2, 1.45); o.rotation.x = Math.PI / 2 + r - Math.PI / 2; o.userData.bill = 1; if (s < 0) this.jaw = o; else for (const q of [-1, 1]) put(new THREE.SphereGeometry(0.0028, 8, 6), wet('#6a3d12', 5, '#000000'), V(q * 0.01, h.hy + 0.001, z + 0.03)); }
      else for (const [s, dy, ry] of [[1, 0.004, 0.12], [-0.72, -0.007, -0.1]]) { const o = put(new THREE.ConeGeometry(0.021, 0.052, 20), bm, V(0, h.hy - 0.004 + dy, z + 0.028)); o.rotation.x = Math.PI / 2 + ry; o.scale.set(1, 1, 0.55 * Math.abs(s)); if (s < 0) this.jaw = o; }
      for (const n of ['fL', 'fR']) { const s = n === 'fL' ? -1 : 1, LH = S.legH || 0.09, leg = put(new THREE.CylinderGeometry(S.legH ? 0.014 : 0.008, S.legH ? 0.009 : 0.008, LH, 10), bm, V(s * 0.045, LH / 2 + 0.005, 0.01), n); void leg; for (const a of [-0.5, 0, 0.5, Math.PI]) { const o = put(new THREE.CapsuleGeometry(0.006, a > 1 ? 0.018 : 0.036, 4, 8), bm, V(s * 0.045 + Math.sin(a) * 0.022, 0.008, 0.012 + Math.cos(a) * 0.022), n); o.rotation.set(Math.PI / 2, 0, -a); } } }
    if (S.whisk) { const pts = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * h.sw * 0.75, y = h.hy + h.sd + (k - 1.5) * 0.007, z = q.nose.z - h.sn * 0.45; let a = V(x, y, z); for (let j = 1; j <= 6; j++) { const u = j / 6, b = V(x + s * u * 0.105, y + (k - 1.5) * 0.012 * u - u * u * 0.016, z + 0.012 * u - u * u * 0.03); pts.push(a, b); a = b; } } const lg = new THREE.BufferGeometry().setFromPoints(pts), lm = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }), o = new THREE.LineSegments(lg, lm); o.position.copy(B.head.userData.w).negate(); B.head.add(o); this.own.push(lg, lm); }
    this.layers(LAYERS); this.blinkT = 2; this.close = 0; this.look = { x: 0, y: 0 }; this.joy = 0; this.ph = 0; this.hp = V(); this.verts = q.verts;
  }
  // speed : allure (0 = arrêt) ; look : où regarder (radians) ; pet : 0..1 caressé ; joy : 0..1 très content ; open : bouche
  update(dt, { speed = 0, look = null, pet = 0, joy = 0, lean = 0, open = 0, shake = 0, eat = 0 } = {}) {
    const B = this.b, S = this.S, D = (o, k, v, r = 8) => { o[k] += (v - o[k]) * (1 - Math.exp(-r * dt)); }; this.t += dt; const t = this.t; this.mat.uniforms.time.value = t; this.ph += dt * (S.gait === 'hop' ? 9 : 10) * Math.min(1.8, speed); D(this, 'joy', joy, 5);
    const p = this.ph, mv = Math.min(1, speed), J = this.joy; let y = 0, pitch = 0;
    if (S.gait === 'hop') { const q = Math.abs(Math.sin(p / 2)); y = q * 0.09 * mv; pitch = Math.cos(p / 2) * Math.sign(Math.sin(p / 2)) * -0.16 * mv; const l = (q - 0.4) * 0.9 * mv; for (const n of ['fL', 'fR']) D(B[n].rotation, 'x', S.beak ? Math.sin(p / 2 + (n === 'fL' ? 0 : 3.14)) * 0.7 * mv : -l, 20); for (const n of ['bL', 'bR']) D(B[n].rotation, 'x', l * 1.2, 20); }
    else { y = Math.abs(Math.sin(p)) * 0.012 * mv; [['fL', 0], ['bR', 0.5], ['fR', 3.14], ['bL', 3.64]].forEach(([n, o]) => D(B[n].rotation, 'x', Math.sin(p + o) * 0.55 * mv, 20)); }
    y += Math.abs(Math.sin(t * 9)) * 0.05 * J; this.g.children[0].position.y = y;
    const br = Math.sin(t * 2.6) * 0.012; B.body.scale.set(1 + br, 1 + br * 0.7, 1); D(B.body.rotation, 'x', pitch - pet * 0.05, 14); D(B.body.rotation, 'z', lean * 0.12 + Math.sin(p) * 0.03 * mv, 6);
    const lk = look || { x: Math.sin(t * 0.6) * 0.35, y: Math.sin(t * 0.43) * 0.12 }; D(this.look, 'x', lk.x, 5); D(this.look, 'y', lk.y, 5);
    B.head.rotation.set(-this.look.y + Math.sin(t * 5) * 0.03 * pet, this.look.x, lean * 0.42 + Math.sin(t * 0.8) * 0.06 + Math.sin(p) * 0.03 * mv + Math.sin(t * 9) * 0.06 * J);
    this.eyes.forEach(o => o.rotation.set(-this.look.y * 0.3, o.userData.ry + this.look.x * 0.3, 0));
    if (shake) { const q = Math.sin(t * 38) * shake; B.body.rotation.z = q * 0.2; B.head.rotation.z += Math.sin(t * 38 - 0.8) * 0.42 * shake; B.tail1.rotation.y = q * 0.7; }
    if (eat) B.head.rotation.x += (0.06 + Math.abs(Math.sin(t * 11)) * 0.13) * eat;
    // clignement ; yeux mi-clos de bonheur pendant la caresse
    this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = 1.5 + Math.random() * 3.5; D(this, 'close', this.blinkT < 0 ? 1 : pet > 0.35 ? 0.5 + 0.5 * Math.min(1, pet) : 0, this.blinkT < 0 ? 40 : 9); this.lids.forEach(l => { l.rotation.x = -1.45 + this.close * 1.95; });
    const ea = Math.sin(t * 1.9) > 0.93 ? 0.18 : 0; for (const [n, s] of [['earL', -1], ['earR', 1]]) { const r = B[n].rotation; if (S.beak) { D(r, 'z', s * (0.12 * mv + (0.7 + Math.sin(t * 34) * 0.5) * J + (speed > 1 ? 0.6 + Math.sin(t * 40) * 0.5 : 0)), 25); } else { D(r, 'x', -pet * 0.35 - (speed > 1.2 ? 0.5 : 0) + (s > 0 ? ea : 0), 10); D(r, 'z', s * (-pet * 0.18 - Math.sin(p) * 0.05 * mv), 10); } }
    if (S.flap) for (const [n, s] of [['earL', -1], ['earR', 1]]) B[n].rotation.set(0, s * (0.16 * Math.sin(t * 2.1) + 0.2 * Math.max(0, Math.sin(t * 0.7)) * Math.sin(t * 7) + J * 0.5 * Math.sin(t * 10) + pet * 0.15), 0);
    if (B.tr1) { const lift = Math.max(J, open * 0.7), w = Math.sin(t * 1.3), k = (n, x, z) => { D(B[n].rotation, 'x', x, 7); D(B[n].rotation, 'z', z, 7); }; k('tr1', w * 0.1 - lift * 1.15 - eat * 0.25, Math.sin(t * 0.9) * 0.14 + shake * Math.sin(t * 30) * 0.4); k('tr2', w * 0.12 - lift * 0.75 - eat * 0.2 * (1 + Math.sin(t * 9)), Math.sin(t * 0.9 - 0.7) * 0.16); k('tr3', Math.sin(t * 1.3 - 0.8) * 0.2 - lift * 0.6 + 0.15, Math.sin(t * 0.9 - 1.4) * 0.2); }
    if (shake) return; const wag = this.id === 'chiot' ? 1 + pet * 1.5 + J : this.id === 'chaton' ? 0.35 : 0.5; B.tail1.rotation.y = Math.sin(t * (this.id === 'chiot' ? 11 : 2.2)) * 0.45 * wag; B.tail2.rotation.y = Math.sin(t * (this.id === 'chiot' ? 11 : 2.2) - 0.9) * 0.5 * wag; B.tail1.rotation.x = Math.sin(t * 1.3) * 0.08;
    if (this.tongue) { this.tongue.visible = true; this.tongue.scale.y = 1.35 + Math.sin(t * 9) * 0.15 * (1 + J); } if (this.jaw) this.jaw.rotation.x = (this.jaw.userData.bill ? 0.1 : Math.PI / 2 - 0.1) + open * 0.45; if (this.nose) this.nose.scale.x = 1.25 + Math.max(0, Math.sin(t * 7)) * (this.id === 'lapin' ? 0.16 : 0.04);
  }
  // la main qui caresse couche les poils
  touch(p, vx = 0, vy = 0) { const u = this.mat.uniforms; if (p) { u.hand.value.lerp(p, 0.5); u.hv.value.set(vx, vy, -0.2).clampLength(0, 1.1); } else u.hand.value.set(0, -9, 0); }
  headAt(out = V()) { const h = this.S.P, w = this.b.head.userData.w; this.b.head.updateWorldMatrix(true, false); return (this.S.piv?.head ? out.set(0, h.hy - w.y, h.hz - w.z) : out.set(0, 0.05, 0.05)).applyMatrix4(this.b.head.matrixWorld); }
  mouthAt(out = V()) { if (this.S.mouth) { const [n, p] = this.S.mouth, b = this.b[n]; b.updateWorldMatrix(true, false); return out.set(...p).sub(b.userData.w).applyMatrix4(b.matrixWorld); } const h = this.S.P, B = this.b.head; B.updateWorldMatrix(true, false); return out.set(0, h.hy + h.sd - h.sw * 0.5, this.q.nose.z + 0.02).sub(B.userData.w).applyMatrix4(B.matrixWorld); }
  // couches de poils : la peau nue n'en a presque pas besoin
  layers(n) { this.fur.geometry.instanceCount = Math.min(n, this.S.layers || LAYERS); }
  bodyAt(out = V()) { this.b.body.updateWorldMatrix(true, false); return out.set(0, 0.03, -0.03).applyMatrix4(this.b.body.matrixWorld); }
  dispose() { this.g.removeFromParent(); this.own.forEach(o => o.dispose()); this.fur.skeleton.dispose(); }     // la forme reste en mémoire pour la prochaine visite
}
