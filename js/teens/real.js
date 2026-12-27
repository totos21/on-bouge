// Rendu semi-réaliste : ciel et soleil, reflets, neige, forêt, montagnes, corps humain. Tout est calculé, rien n'est téléchargé.
import { World, THREE, V, bend } from './engine.js';

export const once = (f) => { let v; return () => (v ??= f()); };
export const rnd = (a, b) => a + Math.random() * (b - a);
const fr = (x) => x - Math.floor(x), sm = (t) => t * t * (3 - 2 * t), mix = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a, b, x) => sm(cl((x - a) / (b - a)));
const h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), q = (k) => mix(mix(h3(X, Y, k), h3(X + 1, Y, k), u), mix(h3(X, Y + 1, k), h3(X + 1, Y + 1, k), u), v);
  return mix(q(Z), q(Z + 1), w);
}
export const fbm = (x, y, z = 0, n = 5) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };
export const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });

// carte de relief (hauteurs -> pentes) ; le canal alpha garde une nuance de couleur
function reliefTex(n, height, tone, k) {
  const h = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = height(i / n, j / n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], b = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i], q = (j * n + i) * 4; d[q] = cl(0.5 - a * k) * 255; d[q + 1] = cl(0.5 - b * k) * 255; d[q + 2] = 255; d[q + 3] = cl(tone(i / n, j / n, h[j * n + i])) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// bruit qui se répète sans raccord
const tiled = (u, v, f, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { const X = u * f, Y = v * f, x = Math.floor(X), y = Math.floor(Y), p = sm(X - x), q = sm(Y - y), g = (a, b) => h3(((a % f) + f) % f, ((b % f) + f) % f, i * 7.3); s += a * mix(mix(g(x, y), g(x + 1, y), p), mix(g(x, y + 1), g(x + 1, y + 1), p), q); f *= 2; a *= 0.5; } return s; };

// ---------- ciel ----------
const SKY = `
  varying vec2 vUv; uniform vec3 sun; uniform float dusk, night;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
  void main() {
    float a = (vUv.x - 0.5) * 6.2831853, e = (vUv.y - 0.5) * 3.1415927; vec3 d = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)); float y = max(d.y, 0.0), s = max(dot(d, sun), 0.0);
    vec3 c = mix(vec3(0.42, 0.66, 0.98), vec3(0.03, 0.14, 0.5), pow(y, 0.5)); c = mix(c, vec3(0.9, 0.93, 0.97), exp(-y * 20.0) * 0.6);
    c += vec3(1.0, 0.82, 0.55) * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.35);
    if (d.y > 0.0) {
      vec2 p = d.xz / (d.y + 0.13); float w = fbm(p * 0.9 + 3.0), k = smoothstep(0.56, 0.8, fbm(p * vec2(0.75, 1.1) + w * 1.5 + 7.0)), k2 = smoothstep(0.42, 0.95, fbm(p * vec2(0.5, 2.6) + w)) * 0.2;
      float l = fbm(p * 0.75 + w * 1.5 + 7.0 + sun.xz * 0.16); vec3 cc = mix(vec3(1.08, 1.05, 1.0), vec3(0.62, 0.7, 0.83), smoothstep(0.5, 0.85, l)) + vec3(1.0, 0.85, 0.6) * pow(s, 10.0) * 0.5;
      c = mix(c, vec3(0.98, 0.99, 1.02), k2 * smoothstep(0.02, 0.25, d.y)); c = mix(c, cc, k * 0.92 * smoothstep(0.0, 0.16, d.y));
    } else c = mix(vec3(0.82, 0.88, 0.96), vec3(0.6, 0.68, 0.8), min(1.0, -d.y * 2.0));
    if (dusk > 0.0) { float g = pow(s, 3.0); vec3 w = mix(vec3(1.5, 0.8, 0.52), vec3(0.62, 0.5, 0.8), smoothstep(0.02, 0.7, d.y - g * 0.12)); c = mix(c, vec3(dot(c, vec3(0.35, 0.45, 0.2))), dusk * 0.45); c = mix(c, c * w, dusk) + vec3(1.0, 0.42, 0.12) * g * 0.55 * dusk * smoothstep(0.75, 0.0, d.y); }
    if (night > 0.0) {   // nuit : étoiles, lune et aurores boréales
      c = mix(vec3(0.05, 0.1, 0.2), vec3(0.006, 0.014, 0.05), pow(y, 0.4)); vec2 g = vec2(a, e) * 130.0, q = floor(g); float r = h(q), up = step(0.0, d.y);
      c += vec3(0.85, 0.92, 1.0) * smoothstep(0.2, 0.0, length(fract(g) - 0.25 - 0.5 * vec2(h(q + 3.1), h(q + 7.7)))) * smoothstep(0.93, 1.0, r) * 1.6 * up;
      for (int i = 0; i < 3; i++) { float k = float(i), b = 0.13 + k * 0.1 + 0.055 * sin(a * (2.6 + k) + k * 2.1) + 0.12 * (fbm(vec2(a * 2.6 + k * 7.0, k)) - 0.5), t = d.y - b;
        float w = smoothstep(-0.012, 0.022, t) * exp(-max(t, 0.0) * (7.0 - k)) * (0.35 + 1.1 * fbm(vec2(a * 46.0 + k * 9.0, t * 1.6))) * smoothstep(0.3, 0.62, fbm(vec2(a * 1.7 + k * 5.0, 3.0 + k)));
        c += mix(vec3(0.08, 1.0, 0.42), vec3(0.62, 0.2, 0.95), smoothstep(0.03, 0.3, t)) * w * (1.25 - k * 0.25) * up; }
      c += vec3(0.95, 0.97, 1.0) * smoothstep(0.99965, 0.9998, s) * 2.2 + vec3(0.4, 0.5, 0.75) * pow(s, 500.0) * 0.5;
    } else c += vec3(1.0, 0.9, 0.72) * smoothstep(0.99955, 0.9998, s) * 9.0 + vec3(1.0, 0.88, 0.66) * pow(s, 700.0) * 1.6; gl_FragColor = vec4(c, 1.0);
  }`;
export class RealWorld extends World {
  // stage : le moteur (js/teens/engine.js) ; sun : direction du soleil
  constructor(stage, { fov = 60, sun = [-0.78, 0.5, -0.3], haze = '#C4D6EC', fog = [60, 330], shadowSize = 20, exposure = 0.92, dusk = 0, night = 0 } = {}) {
    const dir = V(...sun).normalize(); super({ fov, sun: dir.clone().multiplyScalar(38).toArray(), shadowSize });
    this.real = true; this.exposure = exposure; this.dir = dir; const hi = this.hi = stage.hi, s = this.scene, r = stage.r; s.background.dispose(); s.background = null; s.fog = new THREE.Fog(haze, fog[0], fog[1]); this.camera.far = 2600;
    s.children.filter(o => o.isHemisphereLight).forEach(o => { o.color.set('#9CC2FF'); o.groundColor.set('#DCE6F5'); o.intensity = 0.55; }); this.sun.color.set(dusk ? '#FFC08A' : '#FFE9C9'); if (dusk) s.children.filter(o => o.isHemisphereLight).forEach(o => { o.color.set('#a7b0e8'); o.groundColor.set('#c49a80'); o.intensity = 0.75; }); this.sun.intensity = 3.6; if (night) { s.children.filter(o => o.isHemisphereLight).forEach(o => { o.color.set('#7f9be0'); o.groundColor.set('#a9bdf0'); o.intensity = 0.8; }); this.sun.color.set('#c3d4ff'); this.sun.intensity = 1.5; } this.sun.shadow.mapSize.setScalar(hi ? 2048 : 1024); this.sun.shadow.camera.far = 90; this.sun.shadow.radius = 2.2;
    // le ciel est calculé une seule fois dans une image, qui sert aussi aux reflets
    const W = hi ? 4096 : 2048, t = this.skyT = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; t.texture.mapping = THREE.EquirectangularReflectionMapping;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { sun: { value: dir }, dusk: { value: dusk }, night: { value: night } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SKY })), qs = new THREE.Scene(); q.frustumCulled = false; qs.add(q);
    const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(t); r.render(qs, this.camera); r.setRenderTarget(null); const pm = new THREE.PMREMGenerator(r); this.envT = pm.fromEquirectangular(t.texture); pm.dispose(); r.toneMapping = tm; q.geometry.dispose(); q.material.dispose(); s.environment = this.envT.texture; s.environmentIntensity = 0.62;
    const dm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: t.texture } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); }', fragmentShader: `varying vec3 vD; uniform sampler2D t; void main() { vec3 d = normalize(vD); gl_FragColor = vec4(texture2D(t, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5)).rgb, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); dm.userData.own = true; const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), dm); dome.frustumCulled = false; dome.renderOrder = -10; s.add(dome);
  }
  dispose() { super.dispose(); this.skyT.dispose(); this.envT.dispose(); }
}

// ---------- neige ----------
export const powder = once(() => reliefTex(512, (u, v) => tiled(u, v, 6, 6), (u, v) => 0.55 + tiled(u, v, 5, 3) * 0.5, 9));
const TRACKS = Array.from({ length: 7 }, (_, i) => ({ x: fr(i * 0.381 + 0.1), a: 0.03 + 0.07 * fr(i * 0.77), f: 1 + i % 2, p: i * 1.9, w: 0.011 }));
const piste = once(() => reliefTex(1024, (u, v) => {
  let g = 0.055 * (0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 60)) * (0.65 + 0.7 * tiled(u, v, 9, 2)) + tiled(u, v, 24, 4) * 0.075;
  for (const t of TRACKS) for (const o of [0, t.w * 1.9]) { let d = Math.abs(fr(u - t.x - o - t.a * Math.sin(v * Math.PI * 2 * t.f + t.p) + 0.5) - 0.5); if (d < t.w) { const k = d / t.w; g = mix(g, k < 0.45 ? -0.05 : 0.11, k < 0.45 ? 0.92 : (1 - k) * 1.6); } } return g;
}, (u, v, h) => 0.72 + h * 2.2, 3.2));
// neige du sol : damée au milieu (rainures et traces de skis), poudreuse sur les bords, paillettes près de la caméra
// lamps : distance entre deux lampadaires (pistes de nuit) ; amb : lumière ajoutée dans la version légère
export function snowGround(half, hi = true, { lamps = 0, amb = [0.2, 0.29, 0.44] } = {}) {   // hi = false : éclairage simplifié pour les puces intégrées
  const m = hi ? std({ color: '#F4F8FF', roughness: 0.72 }) : new THREE.MeshLambertMaterial({ color: '#F4F8FF' }); m.userData.own = true; m.customProgramCacheKey = () => `neige ${half} ${hi} ${lamps} ${amb}`;
  m.onBeforeCompile = (s) => {
    s.uniforms.tP = { value: powder() }; s.uniforms.tG = { value: piste() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vNw = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vNw; uniform sampler2D tP, tG; float hs(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
      .replace('#include <color_fragment>', `
      vec4 a1 = texture2D(tP, vW.xz / 5.3), a2 = texture2D(tP, vW.zx / 23.0 + 0.3), g1 = texture2D(tG, vW.xz / 11.0); float edge = ${half.toFixed(1)} + (a2.a - 0.8) * 5.0, pw = smoothstep(edge - 1.2, edge + 0.7, abs(vW.x)), dist = length(vW - cameraPosition);
      vec2 sl = mix((g1.rg - 0.5) * 1.15 + (a1.rg - 0.5) * 0.25, (a1.rg - 0.5) * 0.55 + (a2.rg - 0.5) * 1.1, pw); diffuseColor.rgb *= mix(vec3(0.7, 0.8, 0.95), vec3(1.0), clamp(mix(g1.a * 1.1, a1.a * 0.5 + 0.58, pw), 0.0, 1.0));`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(normalize(vNw) + vec3(sl.x, 0.0, sl.y)), 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `
      { vec2 c = floor(vW.xz * 70.0); float r = hs(c), tw = sin(r * 6283.0 + dot(cameraPosition, vec3(3.1, 5.3, 2.7)) * 2.4); totalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * step(0.965, hs(c + 17.0)) * smoothstep(0.5, 0.2, length(fract(vW.xz * 70.0) - 0.5)) * smoothstep(0.93, 1.0, tw) * smoothstep(20.0, 4.0, dist) * 1.6; ${hi ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * vec3(' + amb.map(v => v.toFixed(3)).join() + ') * (0.75 + 0.25 * vNw.y);'} ${lamps ? `float lz = mod(vW.z + ${(lamps / 2).toFixed(1)}, ${lamps.toFixed(1)}) - ${(lamps / 2).toFixed(1)}, lx = abs(vW.x) - 9.5; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.4) * exp(-(lx * lx / 34.0 + lz * lz / 80.0)) * 0.95;` : ''} }`);
  }; return m;
}
export const snowMat = once(() => std({ color: '#F4F8FF', roughness: 0.7, normalMap: powder(), normalScale: new THREE.Vector2(0.45, 0.45) }));
// paquet de neige posé sur un objet : w (largeur) x d (profondeur), bosselé
export function snowCap(w, d, h, seed = 0) { const g = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const e = Math.sign(x) * Math.pow(Math.abs(x), 0.55); const n = 0.75 + 0.6 * noise(e * w * 1.3 + seed, z * 2 + 5, seed); p.setXYZ(i, e * w / 2 * (0.97 + 0.05 * n), y * h * n, z * d / 2 * (0.8 + 0.3 * n)); } g.computeVertexNormals(); return g; }

// poudreuse projetée (points doux) et flocons
export class Puff {
  constructor(world, n = 700, tint = '#ffffff') {
    this.n = n; this.i = 0; this.q = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sa', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 700 }, tint: { value: new THREE.Color(tint) } }, vertexShader: 'attribute vec2 sa; varying float vA; uniform float px; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vA = sa.y; gl_Position = projectionMatrix * p; gl_PointSize = sa.x * px / max(0.3, -p.z); }', fragmentShader: `varying float vA; uniform vec3 tint; void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(tint * mix(vec3(1.5, 1.48, 1.45), vec3(0.5, 0.64, 0.9), smoothstep(-0.35, 0.45, c.y)), vA * (1.0 - d * d) * (1.0 - d * 0.4));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); m.userData.own = true; this.m = m; const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; world.add(o);
  }
  add(at, v, { size = 0.3, life = 0.8, spread = 1, a = 0.5, g = 3 } = {}) { const p = this.q[this.i]; this.i = (this.i + 1) % this.n; Object.assign(p, { x: at.x + rnd(-0.15, 0.15), y: at.y, z: at.z + rnd(-0.15, 0.15), vx: v.x + rnd(-1, 1) * spread, vy: v.y + rnd(-0.6, 1) * spread, vz: v.z + rnd(-1, 1) * spread, l: life * rnd(0.6, 1.2), t: 0, s: size * rnd(0.6, 1.4), a, g }); }
  burst(at, n, sp, o = {}) { for (let i = 0; i < n; i++) this.add(at, V(rnd(-1, 1) * sp, rnd(0.2, 1) * sp, rnd(-1, 1) * sp), { spread: sp * 0.3, ...o }); }
  update(dt, H) {
    const P = this.g.attributes.position, S = this.g.attributes.sa; this.m.uniforms.px.value = H * 0.9; this.q.forEach((p, i) => { if (p.l <= 0) return; p.t += dt; const k = p.t / p.l; if (k >= 1) { p.l = 0; S.setXY(i, 0, 0); return; } const dr = Math.exp(-2.4 * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; P.setXYZ(i, p.x, p.y, p.z); S.setXY(i, p.s * (0.5 + k * 1.6), p.a * (1 - k) * Math.min(1, k * 8)); }); P.needsUpdate = S.needsUpdate = true;
  }
}
export function flakes(world, n = 420, tint = '#ffffff', size = 0.035) {
  const a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, px: { value: 700 }, k: { value: new THREE.Color(tint) }, z: { value: size } }, vertexShader: 'uniform float time, px, z; varying float vA; void main() { vec3 B = vec3(34.0, 16.0, 40.0), p = position * B + vec3(sin(time * 0.7 + position.y * 40.0) + time * 0.8, -time * 1.3, 0.0); p = mod(p - cameraPosition, B) - B * 0.5 + cameraPosition; vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(z * px / max(0.5, -q.z), 1.0, 9.0); vA = smoothstep(0.6, 3.0, -q.z) * smoothstep(20.0, 12.0, -q.z); }', fragmentShader: 'varying float vA; uniform vec3 k; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(k, vA * (1.0 - d) * 0.9); }' }); m.userData.own = true;
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; world.add(o); return m.uniforms;
}

// ---------- montagnes ---------- décor lointain, éclairé une fois pour toutes
export const mountains = once(() => {
  const NA = 460, NR = 90, P = [], K = [], I = [], sun = V(-0.78, 0.5, -0.3).normalize();
  const H = (x, z) => { const X = x / 230 + 11, Z = z / 230 + 5; let s = 0, a = 0.56, f = 1, w = 1; for (let i = 0; i < 7; i++) { let n = 1 - Math.abs(noise(X * f, Z * f, i * 3.1) * 2 - 1); n *= n * w; w = cl(n * 1.8); s += n * a; a *= 0.48; f *= 2.07; } const r = Math.hypot(x, z), side = Math.abs(Math.atan2(x, -z)); return -190 + s * 330 * step(430, 900, r) * (0.72 + 0.4 * step(0.15, 0.9, side)) + 26 * noise(X * 3, Z * 3); };
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const a = (i / NA - 0.5) * Math.PI * 1.5, r = 430 + Math.pow(j / NR, 1.15) * 820, x = Math.sin(a) * r, z = -Math.cos(a) * r, y = H(x, z), e = 3.2, n = V(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); P.push(x, y, z);
    K.push(n.dot(sun), n.y + cl((y + 40) / 900), cl(step(430, 1300, r) * 0.42 + (1 - step(-135, -40, y)) * 0.95));
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const q = j * (NA + 1) + i; I.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return [g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: powder() }, haze: { value: new THREE.Color(0.56, 0.7, 0.92) }, lit: { value: new THREE.Color(1.05, 0.98, 0.9) }, dim: { value: new THREE.Color(0.27, 0.4, 0.68) }, roc: { value: new THREE.Color(0.3, 0.26, 0.235) }, level: { value: 0 } }, vertexShader: 'attribute vec3 color; varying vec3 vK, vP; void main() { vK = color; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vK, vP; uniform sampler2D t; uniform vec3 haze, lit, dim, roc; uniform float level; void main() {
      vec2 u = vec2(vP.x + vP.z * 0.6, vP.y * 1.3); vec4 a = texture2D(t, u / 170.0), b = texture2D(t, u.yx / 61.0 + 0.4); float l = clamp((vK.x + (a.r - 0.5) * 0.9 + (b.g - 0.5) * 0.7) * 1.3, 0.0, 1.0), s = smoothstep(0.48, 0.57, vK.y + level + (a.a - 0.8) * 0.9 + (b.a - 0.8) * 0.5);
      vec3 snow = mix(dim, lit, l), rock = mix(dim * 0.19, roc, l) * (0.55 + b.a * 0.6); gl_FragColor = vec4(mix(mix(rock, snow, s), haze, vK.z), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })];
});

// ---------- sapins enneigés ----------
const branch = (snow) => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.lineCap = 'round'; const L = (a, b, d, e, w, k) => { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  const G = () => `rgb(${rnd(18, 44) | 0},${rnd(48, 86) | 0},${rnd(34, 52) | 0})`; L(128, 512, 128, 20, 7, '#3b2a1c');
  for (let y = 500; y > 16; y -= 21) for (const s of [-1, 1]) { const u = y / 512, len = 108 * Math.pow(Math.sin(Math.min(1, u * 1.12 + 0.06) * Math.PI * 0.62), 0.8) * rnd(0.75, 1.05), ex = 128 + s * len, ey = y - len * rnd(0.4, 0.85); L(128, y, ex, ey, 2.5, '#33301c'); for (let k = 0.05; k < 1.03; k += 0.035) { const px = mix(128, ex, k), py = mix(y, ey, k); for (const q of [-1, 1]) L(px, py, px + s * rnd(5, 11), py + q * rnd(7, 13), 2.2, G()); } }
  if (snow) { const im = x.getImageData(0, 0, 256, 512), D = im.data; for (let j = 0; j < 512; j++) for (let i = 0; i < 256; i++) { const q = (j * 256 + i) * 4; if (D[q + 3] < 20) continue; const n = fbm(i / 26, j / 30, 3, 4) + 0.1 * noise(i / 3, j / 3, 9) - Math.abs(i - 128) / 900, k = step(0.47, 0.56, n), b = 0.8 + 0.2 * step(0.5, 0.7, n + 0.1 * noise(i / 5, j / 5, 1)); D[q] = mix(D[q], 244 * b, k); D[q + 1] = mix(D[q + 1], 248 * b + 4, k); D[q + 2] = mix(D[q + 2], 255 * Math.min(1, b + 0.08), k); } x.putImageData(im, 0, 0); }
  x.fillStyle = '#4a3626'; x.fillRect(0, 488, 24, 24); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const branchTex = once(() => branch(true)); export const pineTex = once(() => branch(false));
export const treeMat = once(() => { const m = std({ map: branchTex(), alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.9, vertexColors: true }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m; });
export const trees = once(() => [0, 1, 2, 3].map((v) => {
  const P = [], N = [], U = [], K = [], I = [], H = 5.4 + v * 0.35, R = 1.55 - v * 0.12, put = (p, n, u, w, k) => { P.push(p.x, p.y, p.z); const q = n.clone().normalize(); N.push(q.x, q.y, q.z); U.push(u, w); K.push(k, k, k); return P.length / 3 - 1; };
  for (let j = 0; j < 2; j++) for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2, r = j ? 0.02 : 0.17; put(V(Math.cos(a) * r, j ? H * 0.95 : -0.5, Math.sin(a) * r), V(Math.cos(a), 0.1, Math.sin(a)), 0.04, 0.02, 0.9); } for (let i = 0; i < 8; i++) I.push(i, i + 9, i + 1, i + 1, i + 9, i + 10);
  const tiers = 19; for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y = 0.55 + k * (H - 0.75), len = R * Math.pow(1 - k, 0.8) + 0.24, m = k > 0.8 ? 5 : 8; for (let b = 0; b < m; b++) {
      const a = (b + rnd(-0.4, 0.4)) / m * Math.PI * 2 + t * 1.37, d = V(Math.cos(a), 0, Math.sin(a)), roll = rnd(-0.5, 0.5), s = V(-d.z * Math.cos(roll), Math.sin(roll), d.x * Math.cos(roll)), l = len * rnd(0.68, 1.18), w = l * 0.36 + 0.06, up = k > 0.9 ? 0.75 : 0.14 - (1 - k) * 0.12, q = []; const base = P.length / 3;
      for (const [f, dy] of [[0, 0], [0.5, up * 0.5 + 0.03], [1, up - 0.34 * (1 - k * 0.6)]]) { const c = d.clone().multiplyScalar(l * f).add(V(0, y + dy * l, 0)); for (const e of [-1, 1]) put(c.clone().addScaledVector(s, e * w), d.clone().multiplyScalar(0.75).add(V(0, 0.75, 0)), e < 0 ? 0.02 : 0.98, 0.06 + f * 0.92, 0.42 + 0.58 * f); void q; }
      for (let z = 0; z < 2; z++) { const o = base + z * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g;
}));

// ---------- rochers et bois ----------
export const rocks = once(() => [0, 1, 2].map((v) => {
  const g = new THREE.SphereGeometry(1, 44, 30), p = g.attributes.position, n0 = V(); for (let i = 0; i < p.count; i++) { n0.fromBufferAttribute(p, i); const c = Math.max(...[[0.8, 0.5, 0.3], [-0.6, 0.7, 0.4], [0.2, 0.75, -0.7], [-0.8, 0.1, -0.6], [0.5, 0.2, 0.85], [0, 1, 0.1], [0.9, -0.1, -0.5]].map((q, k) => n0.dot(V(q[0], q[1], q[2] + v * 0.35).normalize()) / (0.82 + 0.14 * h3(k, v, 1)))), r = (1 / Math.max(0.62, c)) * (0.9 + 0.22 * (fbm(n0.x * 2.6 + v * 9, n0.y * 2.6, n0.z * 2.6) - 0.5) + 0.08 * noise(n0.x * 13, n0.y * 13, n0.z * 13)); p.setXYZ(i, n0.x * r * 1.02, n0.y * r * 0.95 + 0.25, n0.z * r * 0.95); }
  g.computeVertexNormals(); const n = g.attributes.normal, K = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = step(0.52, 0.7, n.getY(i) + (fbm(x * 4, y * 4, z * 4, 3) - 0.45) * 0.6), q = 0.12 + 0.2 * fbm(x * 5 + v, y * 9, z * 5); K.push(mix(q * 1.05, 0.88, s), mix(q, 0.92, s), mix(q * 0.98, 1, s)); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}));
export const rockMat = once(() => std({ vertexColors: true, roughness: 0.85, normalMap: null }));
export const barkMat = once(() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), b = document.createElement('canvas'); b.width = 512; b.height = 256; const y = b.getContext('2d'); x.fillStyle = '#4b3524'; x.fillRect(0, 0, 512, 256); y.fillStyle = '#777'; y.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { const px = rnd(0, 512), py = rnd(0, 256), w = rnd(14, 70), h = rnd(2, 7), k = rnd(0.5, 1.5); x.fillStyle = `rgba(${96 * k | 0},${70 * k | 0},${48 * k | 0},.6)`; x.fillRect(px, py, w, h); x.fillStyle = 'rgba(18,12,8,.65)'; x.fillRect(px, py + h, w, 1.6); const v = rnd(120, 235) | 0; y.fillStyle = `rgb(${v},${v},${v})`; y.fillRect(px, py, w, h); y.fillStyle = '#111'; y.fillRect(px, py + h, w, 2); }
  const t = new THREE.CanvasTexture(c), u = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, u]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.rotation = Math.PI / 2; q.repeat.set(3, 2); q.anisotropy = 4; } return std({ map: t, bumpMap: u, bumpScale: 3.5, roughness: 0.95 });
});
export const endMat = once(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#b98b58'; x.fillRect(0, 0, 128, 128); for (let r = 60; r > 2; r -= rnd(2.5, 5)) { x.strokeStyle = `rgba(110,72,38,${rnd(0.4, 0.8)})`; x.lineWidth = rnd(0.8, 2); x.beginPath(); x.ellipse(64 + rnd(-1, 1), 64, r, r * 0.97, 0, 0, 7); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return std({ map: t }); });

// ---------- corps humain ---------- une seule peau souple, pliée par un petit squelette ; mêmes poses que Figure (engine.js)
const J = { sw: 0.185, hw: 0.1, up: 0.29, lo: 0.27, th: 0.42, sh: 0.42 };
export function nets(f, lo, hi, s) {   // surface d'une forme donnée par sa distance
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [a, b, c] = n, D = new Float32Array(a * b * c), id = new Int32Array(a * b * c).fill(-1), P = [], I = [], at = (i, j, k) => (k * b + j) * a + i;
  for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) D[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  for (let k = 0; k < c - 1; k++) for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) {
    let m = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, o = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], q = [...o]; q[ax] = 1; const d0 = D[at(i + o[0], j + o[1], k + o[2])], d1 = D[at(i + q[0], j + q[1], k + q[2])]; if (d0 < 0 === d1 < 0) continue; const t = d0 / (d0 - d1); m++; x += o[0] + (ax === 0 ? t : 0); y += o[1] + (ax === 1 ? t : 0); z += o[2] + (ax === 2 ? t : 0); }
    if (m) { id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s); }
  }
  for (let k = 1; k < c - 1; k++) for (let j = 1; j < b - 1; j++) for (let i = 1; i < a - 1; i++) { const d = D[at(i, j, k)] < 0; for (const [q, u, v] of [[at(i + 1, j, k), a, a * b], [at(i, j + 1, k), a * b, 1], [at(i, j, k + 1), 1, a]]) { if (D[q] < 0 === d) continue; const o = at(i, j, k), w = [id[o], id[o - u], id[o - u - v], id[o - v]]; if (w.some(e => e < 0)) continue; d ? I.push(w[0], w[1], w[2], w[0], w[2], w[3]) : I.push(w[0], w[2], w[1], w[0], w[3], w[2]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const S2 = Math.SQRT1_2, BIND = [-1, 1].map(s => { const sh = V(s * J.sw, 1.44, 0), el = sh.clone().add(V(s * J.up * S2, -J.up * S2, 0)), ha = el.clone().add(V(s * J.lo * S2, -J.lo * S2, 0)), hp = V(s * J.hw, 0.91, 0), kn = hp.clone().add(V(s * 0.012, -J.th, 0)), an = kn.clone().add(V(s * 0.012, -J.sh, 0)); return { sh, el, ha, hp, kn, an }; });
const SEG = [[V(0, 0.86, 0), V(0, 1.0, 0)], [V(0, 1.08, 0), V(0, 1.5, 0)], ...BIND.flatMap(b => [[b.sh, b.el], [b.el, b.ha], [b.hp, b.kn], [b.kn, b.an]])];   // os : bassin, buste, puis bras, avant-bras, cuisse, mollet (gauche, droite)
const segD = (x, y, z, a, b) => { const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, k = cl(((x - a.x) * ux + (y - a.y) * uy + (z - a.z) * uz) / (ux * ux + uy * uy + uz * uz)); return [Math.hypot(x - a.x - ux * k, y - a.y - uy * k, z - a.z - uz * k), k]; };
// tenue : { top, top2, pants, glove, puffy } ; puffy : épaisseur des vêtements
export function humanGeo({ top, top2, pants, glove, puffy = 1 }) {
  const R = [], add = (a, b, ra, rb, k = 0.035, fz = 1) => R.push({ a, b, ra, rb, k, fz }), t = 0.012 * puffy;
  add(V(0, 0.93, -0.01), V(0, 1.06, 0), 0.135 + t, 0.128 + t, 0.05, 1.3); add(V(0, 1.12, 0), V(0, 1.34, 0.005), 0.128 + t, 0.158 + t, 0.06, 1.35); add(V(-0.12, 1.42, -0.005), V(0.12, 1.42, -0.005), 0.078 + t, 0.078 + t, 0.05); add(V(0, 1.48, 0), V(0, 1.565, 0.01), 0.075, 0.064 + t * 0.6, 0.03);
  for (const b of BIND) { const s = Math.sign(b.sh.x); add(V(s * 0.068, 0.9, -0.045), V(s * 0.075, 0.86, -0.03), 0.1 + t * 0.5, 0.1 + t * 0.5, 0.05); add(b.hp, b.kn, 0.092 + t, 0.066 + t, 0.045); add(b.kn, b.an.clone().add(V(0, 0.05, 0)), 0.064 + t, 0.06 + t * 1.5, 0.03); add(b.kn.clone().add(V(0, -0.11, -0.025)), b.kn.clone().add(V(0, -0.2, -0.018)), 0.056 + t * 0.6, 0.05 + t * 0.6, 0.04); add(b.sh, b.el, 0.066 + t, 0.05 + t, 0.04); add(b.el, b.ha, 0.049 + t, 0.038 + t, 0.025); const d = b.ha.clone().sub(b.el).normalize(); add(b.ha.clone().addScaledVector(d, 0.015), b.ha.clone().addScaledVector(d, 0.075), 0.045 + t * 0.4, 0.04 + t * 0.4, 0.012); }
  const f = (x, y, z) => { let d = 9; for (const q of R) { const [l, k] = segD(x, y, z * q.fz, q.a, q.b), e = (l - mix(q.ra, q.rb, k)) / (q.fz > 1 ? 1.12 : 1), h = cl(0.5 + 0.5 * (d - e) / q.k); d = mix(d, e, h) - q.k * h * (1 - h); }
    if (Math.abs(d) < 0.05) { let c = 0; for (const b of BIND) for (const p of [b.el, b.kn]) { const g = Math.hypot(x - p.x, y - p.y, z - p.z); c += Math.max(0, 1 - g / 0.17); } c += Math.max(0, 1 - Math.abs(y - 1.07) / 0.1) * (Math.abs(x) < 0.25 ? 0.8 : 0); d += puffy * (0.0045 * (noise(x * 14, y * 22, z * 14) - 0.5) * 2 + cl(c) * 0.0065 * Math.sin(y * 105 + 5 * noise(x * 11, y * 5, z * 11) + x * 26)); } return d; };
  const g = nets(f, [-0.68, 0.04, -0.24], [0.68, 1.68, 0.22], 0.0165), p = g.attributes.position, SI = [], SW = [], K = [], C = [top, top2, pants, glove, '#15171c'].map(c => new THREE.Color(c));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = SEG.map(([a, b], k) => [segD(x, y, z, a, b)[0] - [0.12, 0.13, 0.05, 0.04, 0.075, 0.055, 0.05, 0.04, 0.075, 0.055][k], k]).sort((a, b) => a[0] - b[0]).slice(0, 4), w = d.map(e => Math.pow(Math.max(0, 1 - (e[0] - d[0][0]) / 0.075), 2)), s = w.reduce((a, b) => a + b); SI.push(...d.map(e => e[1])); SW.push(...w.map(e => e / s));
    const b = BIND[x < 0 ? 0 : 1], arm = d[0][1] >= 2 && (d[0][1] - 2) % 4 < 2, k = arm ? segD(x, y, z, b.el, b.ha)[1] : 0; let c = C[0]; if (arm && k > 0.93) c = C[3]; else if (arm && k > 0.86) c = C[4]; else if (!arm && y < 0.905) c = C[2]; else if (!arm && y < 0.925) c = C[4]; else if (y > 1.36 + Math.abs(x) * 0.12 - (arm ? 0.05 : 0) && y < 1.5) c = C[1]; else if (!arm && Math.abs(x) > 0.135 && y < 1.34) c = C[1]; if (!arm && y < 0.9 && Math.abs(Math.abs(x) - 0.178) < 0.012) c = C[0]; const ao = arm ? 1 : 0.82 + 0.18 * step(0.0, 0.07, Math.abs(x)); K.push(c.r * ao, c.g * ao, c.b * ao);
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
const basis = (d, pole) => { const y = d.clone().normalize(), z = pole.clone().addScaledVector(y, -pole.dot(y)).normalize(), x = y.clone().cross(z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
export class Human {
  constructor(geo, mat) {
    this.g = new THREE.Group(); this.torso = new THREE.Group(); this.head = new THREE.Group(); this.hand = [new THREE.Group(), new THREE.Group()]; this.foot = [new THREE.Group(), new THREE.Group()]; this.g.add(this.torso, this.head, ...this.hand, ...this.foot);
    this.bones = SEG.map(([a]) => { const b = new THREE.Bone(); b.position.copy(a); return b; }); this.bones[0].position.set(0, 0.93, 0); this.bones[1].position.set(0, 0.98, 0); const m = this.skin = new THREE.SkinnedMesh(geo, mat); m.add(...this.bones); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.bones)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.g.add(m);
    this.q0 = [0, 0, ...BIND.flatMap((b, i) => { const e = V(i ? 1 : -1, 0.4, -0.6); return [basis(b.el.clone().sub(b.sh), e), basis(b.ha.clone().sub(b.el), e), basis(b.kn.clone().sub(b.hp), V(0, 0, 1)), basis(b.an.clone().sub(b.kn), V(0, 0, 1))]; })].map(q => (q ? q.invert() : null));
  }
  pose({ hip = [0, 0.93, 0], tilt = [0, 0, 0], hands, feet = [[-0.14, 0.05, 0.04], [0.14, 0.05, 0.04]], elbows = [[-1, -0.6, -0.3], [1, -0.6, -0.3]], knees = [[-0.25, 0, 1], [0.25, 0, 1]], headTilt = [0, 0, 0] }) {
    const B = this.bones, h = V(...hip); B[0].position.copy(h); B[0].rotation.set(tilt[0] * 0.55, tilt[1] * 0.4, tilt[2] * 0.5); this.torso.position.copy(h).y += 0.05; this.torso.rotation.set(...tilt); this.torso.updateMatrix(); B[1].position.copy(this.torso.position); B[1].quaternion.copy(this.torso.quaternion);
    this.head.position.copy(V(0, 0.6, 0.005).applyMatrix4(this.torso.matrix)); this.head.rotation.set(tilt[0] * 0.4 + headTilt[0], tilt[1] + headTilt[1], tilt[2] * 0.6 + headTilt[2]); B[0].updateMatrix();
    [0, 1].forEach(i => {
      const s = i ? 1 : -1, sh = V(s * J.sw, 0.46, 0).applyMatrix4(this.torso.matrix), hd = V(...hands[i]), ep = V(...elbows[i]), el = bend(sh, hd, J.up, J.lo, ep), hp = V(s * J.hw, -0.02, 0).applyMatrix4(B[0].matrix), an = V(...feet[i]).add(V(0, 0.06, -0.04)), kp = V(...knees[i]), kn = bend(hp, an, J.th, J.sh, kp), o = 2 + i * 4;
      const set = (k, p, a, b, pole) => { B[k].position.copy(p); B[k].quaternion.copy(basis(b.clone().sub(a), pole)).multiply(this.q0[k]); }; const ed = el.clone().sub(sh.clone().add(hd).multiplyScalar(0.5)), pe = ed.length() > 0.02 ? ed : ep; set(o, sh, sh, el, pe); set(o + 1, el, el, hd, pe); set(o + 2, hp, hp, kn, kp); set(o + 3, kn, kn, an, kp);
      this.hand[i].position.copy(hd); this.hand[i].quaternion.copy(B[o + 1].quaternion); this.foot[i].position.copy(an).y -= 0.06; this.foot[i].position.z += 0.04; this.ank = an;
    });
  }
}
