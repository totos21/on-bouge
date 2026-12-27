// Les décors de la course, pays par pays : terrain, végétation, maisons, monuments. Tout est calculé, rien n'est téléchargé.
import { THREE, V, cyl, box, plane, canvasTex, clamp, instanced, place } from './engine.js';
import { std, once, rnd, fbm, noise, powder } from './real.js';
import { pbrTex, bright, paint } from './mats.js';
import { join, part } from './gear.js';
import { forest, hills, sea, palmGeo, palmMat, cherryMat, balloon } from './nature.js';
import { terrain, hill } from './circuits.js';

const st = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// formes légères : ces objets sont petits à l'écran et répétés des dizaines de fois
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 9), sphere = (r, a = 14) => new THREE.SphereGeometry(r, a, Math.round(a * 0.7));
const matte = once(() => std({ vertexColors: true, roughness: 0.9 })), stone = once(() => std({ vertexColors: true, roughness: 0.95, normalMap: powder(), normalScale: new THREE.Vector2(0.5, 0.5) }));

// ---- réglages d'ambiance ----
// near / far : couleurs du sol (sable ou terre s, herbe g, roche r) ; verge : bas-côtés ; world : ciel et lumière ; nat : relief naturel ; w(x, y, z, pente) : part d'herbe, de roche, de neige
export const PAYS = {
  france: { world: { fog: [130, 900], haze: '#c9d9ea', sun: [0.55, 0.52, 0.4] }, hills: { r0: 320, r1: 1250, h: 260 }, trees: 0.35 },
  suisse: {
    world: { fog: [160, 1000], haze: '#c6d8ec', sun: [0.5, 0.6, 0.45] }, s: '#b9ab92', g: '#9fce7e', r: '#c3c0bb', dust: '#cfc8ba', ads: ['ALPES', 'CHOCOLAT', 'EDELWEISS', 'ALLEZ !'],
    nat: (x, z, d) => 26 * (hill(x / 130 + 3, z / 130) - 0.35) + 12 * st(60, 180, d) * hill(x / 45, z / 45), w: (x, y, z, n) => { const q = fbm(x / 23, z / 23, 1, 3) - 0.45; return [1, st(0.9, 0.78, n + q * 0.2), st(38, 46, y + q * 26) * st(0.72, 0.85, n)]; },
    hills: { h: 470, seed: 8, pow: 1.35, pal: { rk: 0.3, snow: 0.5, r: [[0.1, 0.12, 0.17], [0.5, 0.48, 0.47]] } },
  },
  egypte: {
    world: { fog: [120, 1000], haze: '#ead7b4', sun: [0.5, 0.62, 0.35], exposure: 0.88 }, s: '#f2cf98', r: '#d9b27c', verge: '#e8c892', dust: '#e2c08a', rail: 0, ads: ['LE CAIRE', 'OASIS', 'PHARAON', 'ALLEZ !'],
    nat: (x, z, d) => { const n = noise(x / 78 + 0.3 * noise(x / 40, z / 40), z / 120, 4), m = noise(x / 31, z / 47, 7); return 15 * Math.pow(1 - Math.abs(n * 2 - 1), 1.6) + 3 * Math.pow(1 - Math.abs(m * 2 - 1), 1.5) - 3; }, w: () => [0, 0, 0],
    hills: { h: 120, seed: 5, haze: '#ead7b4', pal: { g: [[0.4, 0.24, 0.12], [0.98, 0.7, 0.38]], w: [[0.36, 0.22, 0.11], [0.92, 0.64, 0.34]], r: [[0.34, 0.2, 0.11], [0.84, 0.56, 0.32]], rk: 0.75 } },
  },
  japon: {
    world: { fog: [140, 950], haze: '#e3dcea', sun: [0.62, 0.42, 0.42] }, s: '#c0ab8e', g: '#93c274', r: '#a8a29a', dust: '#cdbfa8', petals: true, ads: ['SAKURA', 'TOKYO', 'FUJI', 'ALLEZ !'],
    nat: (x, z, d) => 30 * (hill(x / 110 + 9, z / 110) - 0.4) + 9 * st(50, 150, d) * hill(x / 38, z / 38), w: (x, y, z, n) => [1, st(0.8, 0.68, n), 0],
    hills: { h: 210, seed: 12, haze: '#dcd8ea', pal: { g: [[0.07, 0.14, 0.07], [0.3, 0.46, 0.2]], wood: 0.12, rk: 0.8 } },
  },
  usa: {
    world: { fog: [160, 1100], haze: '#e6cdb4', sun: [0.52, 0.5, 0.45] }, s: '#dca67e', r: '#d8966e', verge: '#d39c74', dust: '#c98256', strata: true, ads: ['ROUTE ROUGE', 'CANYON', 'BURGERS', 'ALLEZ !'],
    nat: (x, z, d) => { const n = hill(x / 105 + 2, z / 105 + 7), e = 0.02 * noise(x / 9, z / 9, 2), k = st(50, 120, d); return 5 * hill(x / 40, z / 40) - 2 + k * (17 * st(0.5, 0.53, n + e) + 21 * st(0.585, 0.61, n + e) + 13 * st(0.655, 0.675, n + e)); }, w: (x, y, z, n) => [0, st(0.86, 0.7, n), 0],
    hills: { h: 190, seed: 21, haze: '#e6cdb4', pow: 1.2, pal: { g: [[0.24, 0.11, 0.07], [0.8, 0.42, 0.24]], w: [[0.2, 0.09, 0.06], [0.7, 0.33, 0.18]], r: [[0.22, 0.08, 0.06], [0.82, 0.36, 0.2]], rk: 0.3 } }, canyon: { depth: 34, canyon: 190 },
  },
  bresil: {
    world: { fog: [160, 1050], haze: '#cfe4ee', sun: [-0.5, 0.6, 0.35] }, s: '#f3dcae', g: '#86c25c', r: '#a39a90', verge: '#ecd9b2', dust: '#e6d3a8', ads: ['COPACABANA', 'SAMBA', 'COCO', 'ALLEZ !'],
    nat: (x, z, d) => { const shore = Math.max(st(-42, -110, x), st(285, 345, z)); return (34 * (hill(x / 100 + 1, z / 100 + 3) - 0.38) + 8 * st(50, 150, d) * hill(x / 36, z / 36)) * (1 - shore) * st(-30, 70, x) - 14 * shore; }, w: (x, y, z, n) => [st(1.5, 4.5, y + 3 * (noise(x / 14, z / 14) - 0.5) + 6 * st(40, 90, x)), st(0.78, 0.66, n), 0],
    hills: { h: 330, seed: 15, pow: 1.5, haze: '#cfe4ee', open: [-0.75, 0.66], pal: { g: [[0.05, 0.13, 0.05], [0.27, 0.45, 0.16]], w: [[0.02, 0.07, 0.03], [0.12, 0.27, 0.08]], wood: 0.25, rk: 0.62 } },
  },
};

// ---- sol ---- photos mélangées selon les poids gardés dans la couleur des sommets : herbe, roche, neige, sur fond de terre ou de sable
export function groundMat(hi, p, ruban = false) {      // ruban : le chemin de terre lui-même (pas de rochers)
  const o = { map: pbrTex('coast_sand_01', 'd', 1), vertexColors: true }, m = hi ? std({ ...o, roughness: 0.95 }) : new THREE.MeshLambertMaterial(o), D = { ...(p.g ? { HERBE: 1 } : {}), ...(p.strata ? { STRATES: 1 } : {}), ...(p.piste ? { PISTE: 1 } : {}), ...(ruban ? { RUBAN: 1 } : {}) }; m.userData.own = false; m.defines = { ...(m.defines || {}), ...D };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tP: { value: powder() }, tG: { value: pbrTex('leafy_grass', 'd', 1) }, tR: { value: pbrTex('cliff_side', 'd', 1) }, cS: { value: bright(p.s, p.piste ? 2.4 : 1.75) }, cG: { value: bright(p.g || '#ffffff', 1.35) }, cR: { value: bright(p.r, 2.1) }, cP: { value: bright(p.piste || '#ffffff', 2.5) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D tP, tG, tR; uniform vec3 cS, cG, cR, cP;').replace('#include <color_fragment>', '').replace('#include <map_fragment>', `
      float far = smoothstep(12.0, 90.0, length(vW - cameraPosition)); vec4 P1 = texture2D(tP, vW.xz / 190.0), P2 = texture2D(tP, vW.zx / 41.0 + 0.2); float tache = clamp((P1.a - 0.6) * 2.2 + (P2.a - 0.75) * 0.8, 0.0, 1.0);
      #ifdef RUBAN
      vec3 sol = texture2D(map, vW.xz / 5.0).rgb * cS;
      #else
      vec3 sol = mix(texture2D(map, vW.xz / 3.7).rgb, texture2D(map, vW.zx / 19.0 + 0.3).rgb, 0.35 + 0.45 * far) * cS * mix(vec3(0.86, 0.84, 0.82), vec3(1.12), tache) * (0.9 + 0.25 * P2.r);
      #endif
      #ifdef PISTE
      sol = mix(vec3(dot(sol, vec3(0.3, 0.55, 0.15))) * vec3(1.06, 1.0, 0.9), sol, 0.6);
      #endif
      #ifdef HERBE
      vec3 herbe = mix(texture2D(tG, vW.xz / 3.1).rgb, texture2D(tG, vW.zx / 17.0 + 0.37).rgb, 0.35 + 0.45 * far) * cG * mix(vec3(0.72, 0.9, 0.62), vec3(1.3, 1.14, 0.8), tache); sol = mix(sol, herbe, vColor.r);
      #endif
      #ifdef RUBAN
      vec3 terre = mix(texture2D(map, vW.xz / 2.3).rgb, texture2D(map, vW.zx / 11.0).rgb, 0.4 + 0.3 * far) * cP * (0.72 + 0.42 * P2.a) * (0.82 + 0.36 * texture2D(tP, vW.xz / 1.3).r); terre = mix(vec3(dot(terre, vec3(0.3, 0.55, 0.15))) * vec3(1.05, 1.0, 0.92), terre, 0.62); sol = mix(sol, terre, smoothstep(0.3, 0.7, vColor.b + (texture2D(tP, vW.xz / 5.0).a - 0.76) * 0.9));
      #endif
      #ifndef RUBAN
      vec3 roc = texture2D(tR, vec2(vW.x + vW.z * 0.7, vW.y * 1.15) / 13.0).rgb * cR * (0.75 + 0.5 * P2.a);
      #ifndef STRATES
      roc = mix(vec3(dot(roc, vec3(0.3, 0.55, 0.15))) * vec3(1.02, 1.0, 0.97), roc, 0.22);
      #else
      float b = vW.y * 0.62 + P1.a * 3.0 + P2.r * 0.8; roc *= mix(vec3(0.74, 0.6, 0.56), vec3(1.25, 1.12, 1.0), 0.5 + 0.5 * sin(b * 2.1) * sin(b * 0.73 + 1.0));
      #endif
      sol = mix(sol, roc, smoothstep(0.25, 0.75, vColor.g + (P2.a - 0.78) * 0.7));
      #endif
      #ifndef PISTE
      sol = mix(sol, vec3(0.86, 0.91, 1.0) * (0.86 + 0.2 * P2.a), smoothstep(0.35, 0.65, vColor.b + (P2.a - 0.78) * 0.5));
      #endif
      diffuseColor.rgb *= sol;`)
      .replace('#include <emissivemap_fragment>', hi ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.32, 0.37, 0.42);');
  }; m.customProgramCacheKey = () => 'sol' + hi + JSON.stringify(D) + p.s + (p.piste || ''); return m;
}
// terrain en grille autour du circuit ; rend y(x, z), la hauteur exacte du dessin
export function ground(w, T, p) {
  const b = T.box, M = 235, cs = w.hi ? 4.4 : 5.4, x0 = b.x0 - M, z0 = b.z0 - M, nx = Math.ceil((b.x1 - b.x0 + 2 * M) / cs), nz = Math.ceil((b.z1 - b.z0 + 2 * M) / cs), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, R = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 75, f = terrain(T, p.nat, p.canyon), Y = new Float32Array((nx + 1) * (nz + 1)), P = [], K = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cs, z = z0 + j * cs, r = Math.hypot(x - cx, z - cz); let y = r > R + 155 ? -16 : f(x, z); y = y + (-16 - y) * st(R + 10, R + 150, r); Y[j * (nx + 1) + i] = y; }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const q = j * (nx + 1) + i, x = x0 + i * cs, z = z0 + j * cs, dx = Y[q + (i < nx ? 1 : 0)] - Y[q - (i ? 1 : 0)], dz = Y[q + (j < nz ? nx + 1 : 0)] - Y[q - (j ? nx + 1 : 0)], n = 2 * cs / Math.hypot(dx, dz, 2 * cs); P.push(x, Y[q], z); K.push(...p.w(x, Y[q], z, n)); if (i < nx && j < nz) I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, groundMat(w.hi, p)); o.receiveShadow = true; o.frustumCulled = false; o.userData.keep = true; o.renderOrder = 2; w.add(o); w.R = R; w.mid = [cx, cz];
  return (x, z) => { const u = clamp((x - x0) / cs, 0, nx - 0.001), v = clamp((z - z0) / cs, 0, nz - 0.001), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j, q = j * (nx + 1) + i; return a + c < 1 ? Y[q] + (Y[q + 1] - Y[q]) * a + (Y[q + nx + 1] - Y[q]) * c : Y[q + nx + 2] + (Y[q + nx + 1] - Y[q + nx + 2]) * (1 - a) + (Y[q + 1] - Y[q + nx + 2]) * (1 - c); };
}

// ---- objets ----
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const gable = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
function chalet() {
  const L = [[box(9, 3.4, 8, 0), '#e6e0d4', [0, 0.9, 0]], [box(9.3, 2.9, 8.3, 0), '#7d4b27', [0, 4.0, 0]], [gable(9.3, 3, 8.3), '#8a552d', [0, 5.45, 0]]]; for (const s of [-1, 1]) L.push([box(6.9, 0.26, 10.6, 0), '#5a3a26', [s * 2.75, 6.8, 0], [0, 0, -s * 0.573]]);
  for (let y = 2.8; y < 5.4; y += 0.36) L.push([box(9.36, 0.04, 8.36, 0), '#5c351a', [0, y, 0]]); for (const f of [-1, 1]) { L.push([box(9.3, 0.16, 1.2, 0), '#6b4023', [0, 2.7, f * 4.6]], [box(9.3, 0.13, 0.12, 0), '#4d2d18', [0, 3.6, f * 5.15]]); for (let x = -4.5; x <= 4.5; x += 0.45) L.push([box(0.14, 0.9, 0.06, 0), '#6b4023', [x, 3.2, f * 5.15]]); for (let x = -4; x <= 4; x += 0.5) L.push([box(0.4, 0.24, 0.24, 0), Math.round(x * 2) % 3 ? '#c81e2c' : '#e4577c', [x, 3.72, f * 5.25]]); for (const [x, y] of [[-2.8, 1.2], [0, 1.2], [2.8, 1.2], [-2.8, 4.2], [0, 4.2], [2.8, 4.2], [0, 6.4]]) { L.push([box(1.25, 1.3, 0.08, 0), '#f3efe6', [x, y, f * (y > 2 ? 4.17 : 4.02)]], [box(0.98, 1.04, 0.1, 0), '#22313d', [x, y, f * (y > 2 ? 4.18 : 4.03)]]); if (y > 2 && y < 6) for (const s of [-1, 1]) L.push([box(0.5, 1.3, 0.07, 0), '#2f6b3a', [x + s * 0.92, y, f * 4.19]]); } } L.push([box(0.9, 1.9, 0.9, 0), '#cfc8bc', [2.4, 7.8, 1.5]]); return join(L);
}
const vache = () => join([[capsule(0.42, 0.95), '#8a5a34', [0, 1.05, 0], [Math.PI / 2, 0, 0]], [capsule(0.4, 0.3), '#efe8dc', [0, 1.06, -0.1], [Math.PI / 2, 0, 0], [1.08, 1, 1.05]], [capsule(0.2, 0.42), '#8a5a34', [0, 1.4, -0.95], [-0.8, 0, 0]], [capsule(0.17, 0.3), '#efe8dc', [0, 1.5, -1.35], [-1.9, 0, 0]], ...[-1, 1].flatMap(s => [[cyl(0.03, 0.015, 0.25, 6), '#e8dfc8', [s * 0.17, 1.75, -1.15], [0, 0, -s * 0.6]], [cyl(0.09, 0.07, 1, 8), '#6f4526', [s * 0.24, 0.45, -0.55]], [cyl(0.09, 0.07, 1, 8), '#6f4526', [s * 0.24, 0.45, 0.55]]]), [cyl(0.025, 0.02, 0.8, 5), '#5a381f', [0, 0.95, 0.98], [0.15, 0, 0]]]);
const chameau = () => { const c = '#c1935a'; return join([[capsule(0.5, 0.9), c, [0, 1.75, 0], [Math.PI / 2, 0, 0]], [sphere(0.5, 14), '#b3854e', [0, 2.3, 0.05], [0, 0, 0], [0.75, 0.95, 0.9]], [capsule(0.17, 0.9), c, [0, 1.95, -1.15], [-0.95, 0, 0]], [capsule(0.15, 0.6), c, [0, 2.55, -1.65], [-0.15, 0, 0]], [capsule(0.17, 0.35), c, [0, 2.95, -1.85], [-1.4, 0, 0]], [box(0.95, 0.12, 1, 0.03), '#a3202b', [0, 2.38, 0.05]], [box(1.12, 0.6, 0.7, 0.05), '#1f5b8f', [0, 2.0, 0.05]], ...[-1, 1].flatMap(s => [-0.55, 0.6].map(z => [cyl(0.12, 0.08, 1.7, 8), '#ad8049', [s * 0.27, 0.8, z]]))]); };
// pyramide à assises : vrais gradins de pierre
function pyramide(s, h, n, tip) { const L = []; for (let i = 0; i < n; i++) { const a = s * (1 - i / n), k = 0.82 + 0.3 * Math.random(); L.push([new THREE.BoxGeometry(a, h / n * 1.02, a), new THREE.Color(tip && i > n * 0.82 ? '#f3e6cb' : '#d8b27a').multiplyScalar(k), [0, (i + 0.5) * h / n, 0]]); } return join(L); }
const pyrMat = once(() => { const m = std({ vertexColors: true, roughness: 0.95 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; float hq(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }').replace('#include <color_fragment>', '#include <color_fragment>\n { float u = vQ.x + vQ.z, y = floor(vQ.y / 1.5); vec2 c = vec2(floor(u / 2.3 + y * 0.5), y); diffuseColor.rgb *= 0.8 + 0.32 * hq(c); }'); }; return m; });
const obelisque = () => join([[box(3, 0.9, 3, 0.05), '#cda46e', [0, 0.4, 0]], [new THREE.CylinderGeometry(0.72, 1.15, 13, 4).rotateY(Math.PI / 4), '#d9a878', [0, 7.3, 0]], [new THREE.CylinderGeometry(0, 0.72, 1.3, 4).rotateY(Math.PI / 4), '#f0c83c', [0, 14.4, 0]]]);
function temple() { const L = [[box(40, 1, 15, 0), '#d5ad76', [0, 0.2, 0]]]; for (let i = 0; i < 7; i++) for (const z of [-5, 5]) { const x = -16 + i * 5.33, up = !(i === 5 && z > 0), h = up ? 9 : 4.4; L.push([cyl(1.0, 1.15, h, 18), '#d9b380', [x, 0.7 + h / 2, z]]); for (let y = 2; y < h; y += 2.2) L.push([cyl(1.13, 1.13, 0.16, 18), '#b98a55', [x, 0.7 + y, z]]); if (up) L.push([lathe([[1, 0], [1.05, 0.5], [1.75, 1.3], [1.75, 1.6], [0, 1.6]], 18), i % 2 ? '#c4853f' : '#d9b380', [x, 9.7, z]]); } for (const z of [-5, 5]) L.push([box(z > 0 ? 25 : 35, 1.4, 2.7, 0), '#cfa56c', [z > 0 ? -5 : 0, 12, z]]); for (const x of [-11, -5.6, 0]) L.push([box(2.4, 0.9, 13, 0), '#c89c62', [x, 13.1, 0]]); return join(L); }
const sphinx = () => { const c = '#cfa368', d = '#b98a52'; return join([[box(8, 1, 25, 0.1), d, [0, 0.3, 1]], [box(6, 5.6, 16, 1.4), c, [0, 3.4, 4], [0, 0, 0]], [sphere(1, 20), c, [0, 3.8, 10.5], [0, 0, 0], [3.7, 3.9, 3.6]], ...[-1, 1].flatMap(s => [[box(1.9, 1.9, 12, 0.6), c, [s * 2.1, 1.7, -8]], [box(1.1, 4.6, 2.2, 0.4), d, [s * 1.95, 8.2, -3.1], [0, 0, s * 0.18]]]), [box(4.6, 5.4, 4.4, 1.2), c, [0, 6, -2.6]], [sphere(1, 20), c, [0, 10.1, -3.6], [0, 0, 0], [1.75, 2.15, 1.85]], [box(4.4, 1.6, 3.2, 0.6), d, [0, 11.6, -3.0]], [box(0.5, 0.9, 0.5, 0.15), c, [0, 10.1, -5.4]], ...[-1, 1].map(s => [box(0.6, 0.22, 0.12, 0.04), '#5d4020', [s * 0.72, 10.6, -5.28]]), [box(1.2, 0.16, 0.12, 0.04), '#7a5428', [0, 9.2, -5.22]]]); };
// portique rouge japonais, au-dessus de la route ou au bord ; W : largeur entre les piliers
function torii(W, H) { const r = '#c8321f', L = [[box(W * 1.16, H * 0.055, H * 0.085, 0.05), r, [0, H * 0.79, 0]], [box(W * 0.05, H * 0.13, H * 0.05, 0), r, [0, H * 0.87, 0]]]; for (const s of [-1, 1]) L.push([cyl(H * 0.045, H * 0.052, H * 0.95, 18), r, [s * W / 2, H * 0.47, 0], [0, 0, s * 0.03]], [cyl(H * 0.062, H * 0.068, H * 0.09, 18), '#1b1a1c', [s * W / 2 * 1.02, H * 0.04, 0]]); for (let i = -6; i <= 6; i++) { const x = i / 6, y = 0.045 * x * x * H, a = 0.09 * x * H / W; L.push([box(W * 1.36 / 12, H * 0.06, H * 0.1, 0), r, [x * W * 0.64, H * 0.945 + y, 0], [0, 0, a]], [box(W * 1.44 / 12, H * 0.045, H * 0.14, 0), '#201d20', [x * W * 0.68, H * 0.995 + y, 0], [0, 0, a]]); } return join(L); }
function pagode() { const L = [[box(11, 1.4, 11, 0), '#b9b4aa', [0, 0.3, 0]]]; let y = 1, a = 7.4; for (let i = 0; i < 5; i++) { L.push([box(a, 3, a, 0), '#f1ece0', [0, y + 1.5, 0]]); for (const s of [-1, 1]) for (const x of [-0.5, -0.17, 0.17, 0.5]) L.push([box(0.3, 3, 0.3, 0), '#b8301f', [x * a, y + 1.5, s * a / 2]], [box(0.3, 3, 0.3, 0), '#b8301f', [s * a / 2, y + 1.5, x * a]]); for (const s of [-1, 1]) L.push([box(1.3, 2, 0.1, 0), '#54281c', [0, y + 1.1, s * (a / 2 + 0.04)]], [box(0.1, 2, 1.3, 0), '#54281c', [s * (a / 2 + 0.04), y + 1.1, 0]]); L.push([box(a + 1.5, 0.2, a + 1.5, 0), '#b8301f', [0, y + 3.05, 0]], [new THREE.CylinderGeometry(a * 0.5, (a + 4.6) * 0.707, 0.75, 4).rotateY(Math.PI / 4), '#39414a', [0, y + 3.5, 0]], [new THREE.CylinderGeometry(a * 0.4, a * 0.56, 0.9, 4).rotateY(Math.PI / 4), '#2f363e', [0, y + 4.2, 0]]); y += 4.4; a *= 0.87; } L.push([cyl(0.09, 0.14, 6, 10), '#c79a3a', [0, y + 3, 0]]); for (let i = 0; i < 6; i++) L.push([cyl(0.5 - i * 0.05, 0.5 - i * 0.05, 0.12, 16), '#c79a3a', [0, y + 1.4 + i * 0.6, 0]]); return join(L); }
const lanterne = () => join([[box(1, 0.3, 1, 0.04), '#a8a49c', [0, 0.1, 0]], [cyl(0.17, 0.22, 1.2, 10), '#b3aea5', [0, 0.8, 0]], [box(0.8, 0.18, 0.8, 0.03), '#a8a49c', [0, 1.45, 0]], [box(0.55, 0.5, 0.55, 0.03), '#ffe6a6', [0, 1.78, 0]], [new THREE.CylinderGeometry(0.12, 0.75, 0.42, 4).rotateY(Math.PI / 4), '#97938b', [0, 2.23, 0]], [sphere(0.12, 10), '#97938b', [0, 2.5, 0]]]);
const minka = () => { const L = [[box(10, 3, 7, 0), '#efe7d6', [0, 1.4, 0]]]; for (let x = -5; x <= 5; x += 1.66) for (const s of [-1, 1]) L.push([box(0.2, 3, 0.2, 0), '#4b3526', [x, 1.4, s * 3.5]]); for (const s of [-1, 1]) L.push([box(10.2, 0.2, 0.2, 0), '#4b3526', [0, 2.2, s * 3.5]], [box(13, 0.3, 5.4, 0), '#4a5058', [0, 4.1, s * 2.25], [s * 0.6, 0, 0]]); L.push([gable(8, 2.6, 9.8).rotateY(Math.PI / 2), '#efe7d6', [0, 2.8, 0]], [box(13.2, 0.4, 0.7, 0), '#363b42', [0, 5.65, 0]]); return join(L); };
const cactus = (v) => { const c = ['#4f7a3c', '#5a8443', '#466f3b'][v], L = [[capsule(0.34, 4.2 + v), c, [0, 2.2 + v / 2, 0]]]; const bras = (s, y, h, z = 0) => L.push([capsule(0.22, 0.75), c, [s * 0.7, y, z], [0, 0, Math.PI / 2]], [capsule(0.22, h), c, [s * 1.2, y + h / 2 + 0.12, z]]); bras(1, 2 + v * 0.3, 1.5); if (v !== 1) bras(-1, 2.7, 1.1 + v * 0.3); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; L.push([box(0.05, 4.4 + v, 0.05, 0), '#2f5229', [Math.cos(a) * 0.34, 2.2 + v / 2, Math.sin(a) * 0.34]]); } return join(L); };
const poteau = () => join([[cyl(0.13, 0.19, 9.5, 8), '#5b4130', [0, 4.4, 0]], [box(3.2, 0.18, 0.18, 0), '#5b4130', [0, 8.4, 0]], [box(2.2, 0.16, 0.16, 0), '#5b4130', [0, 7.6, 0]], ...[-1.4, -0.7, 0.7, 1.4].map(x => [cyl(0.06, 0.08, 0.22, 8), '#d8dee2', [x, 8.6, 0]])]);
const chateauEau = () => { const L = [[cyl(3, 3, 4.6, 24), '#b9c2c9', [0, 13, 0]], [lathe([[3.3, 0], [0, 2]], 24), '#9a3a2c', [0, 15.3, 0]], [lathe([[0, -1.1], [3, 0]], 24), '#a7b0b8', [0, 10.7, 0]], [cyl(0.3, 0.3, 11, 10), '#8b949c', [0, 5, 0]], [cyl(3.05, 3.05, 0.9, 24), '#c8402e', [0, 13, 0]]]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; L.push([cyl(0.16, 0.16, 11.6, 8), '#8b949c', [Math.cos(a) * 2.9, 5.2, Math.sin(a) * 2.9], [Math.sin(a) * -0.05, 0, Math.cos(a) * 0.05]]); } for (const y of [3, 7]) for (const r of [0, Math.PI / 2]) for (const s of [-1, 1]) L.push([box(4.3, 0.14, 0.14, 0), '#8b949c', [r ? s * 2.1 : 0, y, r ? 0 : s * 2.1], [0, r, 0]]); return join(L); };
const diner = () => join([[box(16, 3.6, 7, 0.4), '#d7dde2', [0, 1.7, 0]], [box(16.2, 0.5, 7.2, 0.1), '#d2263a', [0, 3.1, 0]], [box(16.2, 0.25, 7.2, 0.1), '#2ab0b8', [0, 2.65, 0]], [box(17, 0.4, 8, 0.1), '#f2f2ee', [0, 3.7, 0]], ...[-6, -3.6, 3.6, 6].map(x => [box(2, 1.3, 7.1, 0), '#24343f', [x, 1.75, 0]]), [box(1.9, 2.5, 7.15, 0), '#1c2a33', [0, 1.3, 0]], [cyl(0.2, 0.2, 9, 10), '#8b949c', [9.8, 4.3, 0]], [box(5, 2.2, 0.5, 0.15), '#d2263a', [9.8, 8.4, 0]], [box(4.4, 1.6, 0.6, 0.1), '#ffd65a', [9.8, 8.4, 0]]]);
// statue bras ouverts, au sommet d'une colline
const statue = () => { const c = '#e9e6de'; return join([[box(6, 5, 6, 0), '#8d877c', [0, 1, 0]], [lathe([[2.4, 0], [1.9, 4], [1.6, 11], [1.75, 15], [1.2, 18], [0.6, 19]], 20), c, [0, 3.5, 0]], [sphere(1.15, 18), c, [0, 23.3, 0], [0, 0, 0], [0.9, 1.15, 0.95]], [box(23, 1.5, 1.4, 0.5), c, [0, 19.4, 0]], ...[-1, 1].flatMap(s => [[box(7, 3, 0.9, 0.4), c, [s * 4, 18.2, 0], [0, 0, s * 0.12]], [sphere(0.75, 12), c, [s * 11.8, 19.4, 0]]])]); };
// grande montagne isolée (mont enneigé, pain de sucre…) : profil [rayon, hauteur], relief creusé, couleur selon la hauteur
function mont(w, prof, x, y, z, col, { rough = 0.16, seed = 1, n = 72, haze = 0, hz = '#ffffff', fog = false } = {}) {
  const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(Math.max(0.01, r), h)), n), p = g.attributes.position, top = prof.at(-1)[1], bot = prof[0][1], K = [], sun = w.dir, H = new THREE.Color(hz); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), h = (p.getY(i) - bot) / (top - bot), q = 1 + rough * (1 - h * 0.6) * (fbm(Math.cos(a) * 3 + seed, Math.sin(a) * 3, h * 2.5, 4) * 2 - 1) * 2; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i <= prof.length - 1; i++) { const q = V(N.getX(i) + N.getX(n * prof.length + i), N.getY(i) + N.getY(n * prof.length + i), N.getZ(i) + N.getZ(n * prof.length + i)).normalize(); N.setXYZ(i, q.x, q.y, q.z); N.setXYZ(n * prof.length + i, q.x, q.y, q.z); }
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), h = (p.getY(i) - bot) / (top - bot), n0 = V().fromBufferAttribute(N, i), l = clamp(n0.dot(sun), 0, 1), c = new THREE.Color(col(h, fbm(Math.cos(a) * 5 + seed, Math.sin(a) * 5, h * 5, 4), n0.y)); if (!fog) { c.multiplyScalar(0.42 + 0.85 * l); c.lerp(H, haze * (1 - h * 0.35)); } K.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const m = fog ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1c2430' }) : new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); m.userData.own = true; const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; w.add(o); return o;
}
const facade = once(() => canvasTex(256, 256, (c, W) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, W); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(i * 64 + 9, j * 64 + 9, 46, 40); c.fillStyle = Math.random() < 0.2 ? '#7c95a6' : '#2b3c49'; c.fillRect(i * 64 + 13, j * 64 + 12, 38, 34); c.fillStyle = '#fff'; c.fillRect(i * 64 + 30, j * 64 + 12, 3, 34); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i * 64, j * 64 + 54, 64, 4); } }));
// immeubles et maisons : list = [x, y, z, largeur, hauteur, profondeur, angle, couleur, sans fenêtres]
function blocs(w, list, cell = 3.2) {
  const P = [], N = [], U = [], K = [], c = new THREE.Color(); for (const [x, y, z, a, h, d, ry, col, uni] of list) { const b = new THREE.BoxGeometry(a, h, d).toNonIndexed(), p = b.attributes.position, n = b.attributes.normal, u = b.attributes.uv, co = Math.cos(ry), si = Math.sin(ry); c.set(col); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), wd = Math.abs(nx) > 0.5 ? d : a; P.push(x + X * co + Z * si, y + h / 2 + p.getY(i), z - X * si + Z * co); N.push(nx * co + nz * si, ny, -nx * si + nz * co); const k = Math.abs(ny) > 0.5 ? 0.8 : 1; if (uni || Math.abs(ny) > 0.5) U.push(0.01, 0.99); else U.push(u.getX(i) * Math.max(1, Math.round(wd / cell)) / 4, u.getY(i) * Math.max(1, Math.round(h / cell)) / 4); K.push(c.r * k, c.g * k, c.b * k); } b.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); const t = facade(); t.wrapS = t.wrapT = THREE.RepeatWrapping; const o = part(g, blocMat(), { parent: w.scene }); o.castShadow = false; o.frustumCulled = false; return o;
}
const blocMat = once(() => std({ map: facade(), vertexColors: true, roughness: 0.8 }));
const cailloux = once(() => [0, 1, 2].map((v) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 0.72 + 0.62 * noise(x * 1.5 + v * 7, y * 1.5 + 3, z * 1.5) + 0.14 * noise(x * 5 + v, y * 5, z * 5 + 9); p.setXYZ(i, x * r, y * r * 0.9 + 0.2, z * r); } g.computeVertexNormals(); return g; }));

// ---- mise en place ---- k : { T, y(x, z), free(x, z, marge), pick(d0, d1, marge) }
const seat = (k, x, z, dy = -0.3, o) => place(x, k.y(x, z) + dy, z, o), many = (k, n, d0, d1, m, f) => { const L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const p = k.pick(d0, d1, m); if (p) L.push(f(...p)); } return L; };
const put = (w, geo, list, mat = matte(), shadow = false) => instanced(geo, mat, list, { parent: w.scene, outline: false, shadow });
const solo = (w, k, geo, x, z, { mat = matte(), ry = 0, dy = -0.4, s = 1 } = {}) => part(geo, mat, { parent: w.scene, pos: [x, k.y(x, z) + dy, z], rot: [0, ry, 0], scale: s });
const pierres = (w, k, n, col, d1 = 70, s = [0.5, 2.4]) => { for (let v = 0; v < 3; v++) { const g = cailloux()[v].clone(), m = std({ color: col, roughness: 0.95, map: pbrTex('cliff_side', 'd', 2) }); m.userData.own = false; put(w, g, many(k, Math.round(n / 3), 15, d1, 14, (x, z) => { const q = rnd(...s) * (Math.random() < 0.15 ? 2 : 1); return seat(k, x, z, -0.1 * q, { ry: rnd(0, 7), sx: q, sy: q * rnd(0.6, 1), sz: q * rnd(0.8, 1.2) }); }), m); } };
const arbres = (w, k, n, d1, o, s = [0.85, 1.55], ok = () => true) => forest(w, many(k, n, 15, d1, 14.5, (x, z) => [x, k.y(x, z) - 0.15, z, rnd(...s)]).filter(p => ok(p[1], p[0], p[2])), o);
// au bord de la route, à distance d du centre, tous les pas ; side : 1, -1 ou 0 (les deux)
const bord = (k, d, pas, f, side = 0, from = 110) => { const L = [], T = k.T; for (let s = from; s < T.len - 60; s += pas) for (const e of side ? [side] : [-1, 1]) { const q = T.S[Math.floor(s / T.len * T.N)]; if (q.hole || T.jumps.some(j => s > j.s - 8 && s < j.s + j.gap + 12)) continue; const x = q.x - q.tz * e * d, z = q.z + q.tx * e * d; if (k.free(x, z, d - 2)) L.push(f(x, z, Math.atan2(-q.tx, -q.tz), e)); } return L; };
const BUILD = {
  suisse(w, k) {
    arbres(w, k, w.hi ? 620 : 380, 105, { pine: 0.92 }, [0.9, 1.8], (y) => y < 47); put(w, chalet(), many(k, 14, 24, 70, 22, (x, z) => seat(k, x, z, -0.9, { ry: rnd(0, 7), s: rnd(0.9, 1.15) })).filter((_, i) => i < 14), matte(), true); put(w, vache(), many(k, 26, 16, 38, 15, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.15 }))); pierres(w, k, 60, '#a9bcdc');
    put(w, join([[cyl(0.05, 0.05, 2.4, 6), '#d8431f', [0, 1.1, 0]], [cyl(0.055, 0.055, 0.5, 6), '#1b1d22', [0, 1.6, 0]]]), bord(k, 12.6, 17, (x, z) => seat(k, x, z, 0))); const f = canvasTex(64, 64, (c) => { c.fillStyle = '#d3121e'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#fff'; c.fillRect(26, 12, 12, 40); c.fillRect(12, 26, 40, 12); }); mats(w, k, f, 1, 1);
  },
  egypte(w, k) {
    for (const [x, z, s] of [[-128, -78, 118], [-150, 62, 92], [-58, 18, 56]]) { const o = solo(w, k, pyramide(s, s * 0.63, Math.round(s * 0.42), s > 100), x, z, { mat: pyrMat(), dy: 0 }); o.position.y = Math.min(k.y(x - s / 2, z - s / 2), k.y(x + s / 2, z + s / 2), k.y(x - s / 2, z + s / 2), k.y(x + s / 2, z - s / 2)) - 2; } solo(w, k, sphinx(), -62, -118, { ry: -1.35, s: 1.25, mat: stone() }); solo(w, k, temple(), -196, 118, { ry: 0.5, mat: stone() });
    put(w, obelisque(), [[-31, -70], [31, -70]].map(([x, z]) => seat(k, x, z)).concat(bord(k, 17, 210, (x, z, a) => seat(k, x, z, -0.3, { ry: a }))), stone(), true);
    const P = []; for (let g = 0; g < 26; g++) { const p = k.pick(18, 60, 17); if (!p) continue; for (let i = 0; i < 4; i++) { const x = p[0] + rnd(-5, 5), z = p[1] + rnd(-5, 5); if (k.free(x, z, 14.5)) P.push([x, k.y(x, z) - 0.2, z, rnd(6, 10.5)]); } } const o = new THREE.Mesh(palmGeo(P), palmMat(w.hi)); o.userData.keep = true; o.frustumCulled = false; w.add(o); put(w, chameau(), many(k, 18, 17, 42, 16, (x, z) => seat(k, x, z, 0, { ry: rnd(0, 7), s: 1.1 }))); pierres(w, k, 70, '#e6c08a', 80, [0.3, 1.5]);
    const V0 = ['#e3c08c', '#d6ae78', '#ecd2a6', '#c99b66'], B = []; for (let i = 0; i < 40; i++) { const x = 62 + rnd(-24, 60), z = 60 + rnd(-90, 70); if (k.free(x, z, 24)) B.push([x, k.y(x, z) - 1, z, rnd(6, 11), rnd(4, 9), rnd(6, 11), rnd(-0.2, 0.2), V0[i % 4]]); } if (B.length) blocs(w, B, 3.4);
  },
  japon(w, k) {
    const t = k.T, over = [0.115, 0.44, 0.73].map(u => { const q = t.S[Math.floor(u * t.N)]; return place(q.x, q.y - 0.5, q.z, { ry: Math.atan2(-q.tx, -q.tz) }); }); put(w, torii(24.4, 11.5), over, matte(), true);
    arbres(w, k, w.hi ? 230 : 150, 34, { pine: 0, mat: cherryMat }, [0.9, 1.45]); arbres(w, k, w.hi ? 380 : 230, 110, { pine: 0.75 }, [0.9, 1.7]); put(w, lanterne(), bord(k, 12.8, 42, (x, z) => seat(k, x, z, 0, { s: 1.25 })));
    put(w, pagode(), many(k, 5, 32, 62, 30, (x, z) => seat(k, x, z, -1, { ry: rnd(0, 1.5), s: rnd(1.05, 1.35) })), matte(), true); put(w, minka(), many(k, 14, 24, 60, 21, (x, z) => seat(k, x, z, -0.7, { ry: rnd(0, 7) })), matte(), true); put(w, torii(5, 5), many(k, 8, 18, 34, 16, (x, z) => seat(k, x, z, -0.2, { ry: rnd(0, 7) }))); pierres(w, k, 50, '#93a5c4');
    mont(w, [[640, 0], [520, 34], [410, 82], [310, 146], [225, 222], [150, 312], [95, 392], [58, 446], [44, 458], [20, 450], [0.1, 446]], w.mid[0] - 210, -30, w.mid[1] - 980, (h, n) => (h + (n - 0.45) * 0.5 > 0.7 ? '#f6f8ff' : h > 0.2 ? '#5e6b8a' : '#58705f'), { rough: 0.05, haze: 0.42, hz: '#d3d6ea', seed: 4, n: 96 }).rotation.y = 2.4;
  },
  usa(w, k) {
    for (let v = 0; v < 3; v++) put(w, cactus(v), many(k, 46, 15, 85, 14.5, (x, z) => seat(k, x, z, -0.2, { ry: rnd(0, 7), s: rnd(0.8, 1.5) })), matte(), v < 1); pierres(w, k, 130, '#e0905f', 90, [0.4, 2.6]); put(w, poteau(), bord(k, 17.5, 44, (x, z, a) => seat(k, x, z, -0.2, { ry: a }), 1)); solo(w, k, chateauEau(), 34, -80, { ry: 0.3 }); solo(w, k, diner(), -36, -82, { ry: 1.2 });
    const T = [['#1f4f9e', 'CAFÉ DU DÉSERT'], ['#c0392b', 'GRAND CANYON'], ['#0f6f62', 'STATION 66 KM'], ['#b8741a', 'MOTEL SOLEIL']].map(([c, s]) => canvasTex(512, 200, (x, W, H) => { x.fillStyle = '#f4ead6'; x.fillRect(0, 0, W, H); x.fillStyle = c; x.fillRect(12, 12, W - 24, H - 24); x.fillStyle = '#f9d66b'; x.beginPath(); x.arc(W * 0.86, H * 0.36, 34, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'italic 900 62px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, H * 0.62, W * 0.88); })); let n = 0;
    bord(k, 18.5, 190, (x, z, a, e) => { const g = new THREE.Group(); g.position.set(x, k.y(x, z), z); g.rotation.y = a - e * 0.35; part(plane(11, 4.3), paint('#fff', 0.7, { map: T[n % 4] }), { parent: g, pos: [0, 6, 0.12], shadow: false }); part(join([[box(11.4, 4.7, 0.2, 0), '#6b5140', [0, 6, 0]], ...[-4, 0, 4].map(q => [box(0.3, 8, 0.3, 0), '#5b4130', [q, 3.6, -0.2]])]), matte(), { parent: g }); w.add(g); n++; }, -1, 150);
    w.fly = [[60, 74, -150], [170, 92, -60], [120, 66, 60], [390, 110, -160]].map(([x, y, z], i) => { const b = balloon(w); b.position.set(x, y, z); b.scale.setScalar(2.1); b.userData.y = y; b.userData.p = i * 2; w.add(b); return b; });
  },
  bresil(w, k) {
    k.sea = sea(w, { haze: '#c9e0ec', y: -3.4 }); const P = []; for (let i = 0; i < 260 && P.length < (w.hi ? 150 : 105); i++) { const p = k.pick(14.5, 42, 14); if (p && k.y(...p) > -2.4 && k.y(...p) < 16) P.push([p[0], k.y(...p) - 0.2, p[1], rnd(6.5, 11.5)]); } const o = new THREE.Mesh(palmGeo(P), palmMat(w.hi)); o.userData.keep = true; o.frustumCulled = false; w.add(o);
    arbres(w, k, w.hi ? 420 : 270, 110, { pine: 0 }, [0.95, 1.8], (y) => y > 5); const C2 = ['#f2b134', '#e4572e', '#4aa3a2', '#f4e3c1', '#c8553d', '#7fb069', '#e98a9a', '#5b8dc9', '#f7f3e8'], B = [], R = [], G = [];
    // maisons colorées à flanc de colline, immeubles le long de la plage
    for (let i = 0; i < 1500 && B.length < 190; i++) { const a = rnd(0, 6.3), r = Math.sqrt(Math.random()) * 62, [cx, cz] = [[100, -190], [232, 75]][i % 2], x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (!k.free(x, z, 20) || B.some(b => Math.hypot(b[0] - x, b[2] - z) < 5.6)) continue; const h = rnd(7.5, 12.5), y = k.y(x, z) - 3, a2 = rnd(4.8, 6.8), d = rnd(4.8, 6.8), ry = rnd(-0.3, 0.3) + i % 2; B.push([x, y, z, a2, h, d, ry, C2[Math.floor(Math.random() * 9)]]); R.push([x, y + h, z, a2 + 0.7, 0.35, d + 0.7, ry, i % 3 ? '#b5573a' : '#d9d2c4', 1]); } blocs(w, [...B, ...R], 2.9);
    for (const q of [...bord(k, 44, 24, (x, z, a, e) => [x, z, a, e], 1, 150)]) { const [x, z, a] = q; if (z > -80 || z < -300 || x > 90 || !k.free(x, z, 34)) continue; G.push([x, k.y(x, z) - 2, z, rnd(12, 16), rnd(20, 44), rnd(12, 15), a, ['#f6f1e6', '#e8dcc6', '#d6e4ea', '#f3d9c4'][G.length % 4]]); } if (G.length) blocs(w, G, 3.4);
    const sugar = (h, n, ny) => (n > 0.5 - 0.22 * h + (ny > 0.55 ? -0.2 : 0.1) ? '#4f7a3a' : '#8f8378'); for (const [x, z, s, q] of [[-330, -250, 1.15, 1], [-430, -120, 0.62, 2], [-250, -430, 0.7, 5], [-120, 470, 0.8, 7]]) mont(w, [[92, -12], [86, 8], [80, 34], [72, 66], [58, 98], [40, 122], [20, 135], [0.1, 139]].map(([a, b]) => [a * s * (q % 2 ? 1 : 1.35), b * s]), x, -4, z, sugar, { fog: true, rough: 0.17, seed: q }); const sx = 100, sz = -65; mont(w, [[74, -10], [60, 12], [42, 34], [24, 52], [10, 60], [0.1, 61]], sx, k.y(sx, sz) - 4, sz, () => '#456e33', { fog: true, rough: 0.12, seed: 9 }); part(statue(), stone(), { parent: w.scene, pos: [sx, k.y(sx, sz) + 55, sz], rot: [0, -1.2, 0], scale: 1.15 });
    put(w, join([[cyl(0.04, 0.05, 2.6, 6), '#e8e2d4', [0, 1.2, 0]], [lathe([[1.7, 0], [0, 0.75]], 12), '#ffffff', [0, 2.3, 0]]]), many(k, 60, 15, 34, 14, (x, z) => (k.y(x, z) < 1.2 && k.y(x, z) > -2.6 ? seat(k, x, z, 0, { ry: rnd(0, 7) }) : null)).filter(Boolean)).material = (() => { const m = std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); m.userData.own = true; return m; })();
  },
};
// drapeaux sur mât près du départ
function mats(w, k, tex, a, b) { const m = std({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }); m.userData.own = true; for (const s of [-1, 1]) for (const z of [12, 20, 28]) { const x = s * 17, y = k.y(x, z); part(cyl(0.05, 0.07, 9, 8), paint('#dfe3e8', 0.4), { parent: w.scene, pos: [x, y + 4.4, z], shadow: false }); part(plane(2.2 * a, 2.2 * b), m, { parent: w.scene, pos: [x + 1.15 * a, y + 7.6, z], shadow: false }); } }

export function decor(w, T, id) {
  const p = PAYS[id] || id; if (!p.nat) return null; const y = ground(w, T, p), k = { T, y, free: (x, z, m = 14) => { if ((Math.abs(x) < 29 && z > -66 && z < 10) || Math.hypot(x - w.mid[0], z - w.mid[1]) > w.R + 70) return false; const [d, i] = T.near(x, z); if (d < m) return false; for (const j of T.jumps) if (j.gap) { const q = T.S[Math.round((j.s + j.gap / 2) / T.len * T.N) % T.N]; if (Math.abs((x - q.x) * q.tx + (z - q.z) * q.tz) < j.gap / 2 + 4 && Math.hypot(x - q.x, z - q.z) < 200) return false; } void i; return true; } };
  k.pick = (d0, d1, m) => { for (let t = 0; t < 12; t++) { const s = T.S[Math.floor(Math.random() * T.N)], d = (Math.random() < 0.5 ? -1 : 1) * (d0 + (d1 - d0) * Math.pow(Math.random(), 1.35)), x = s.x - s.tz * d, z = s.z + s.tx * d; if (k.free(x, z, m)) return [x, z]; } return null; };
  hills(w, { r0: w.R + 25, r1: w.R + 1000, center: w.mid, base: -14, haze: p.world.haze, ...p.hills }); (p.build || BUILD[id])(w, k); return k;
}
void noise;
export { put, many, seat, solo, pierres, arbres, bord, chalet, vache, cactus, poteau, chateauEau, lathe, gable, matte, stone, st };
