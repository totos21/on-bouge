// Rendu 3D cartoon : couleurs en aplats, gros contours encre, fond tramé façon comics.
import * as THREE from './three.js';

export const C = {
  ink: '#1B1430', white: '#FFFFFF', red: '#FF4A36', yellow: '#FFD400', teal: '#12C2B0',
  pink: '#FF6FB0', blue: '#2B59FF', orange: '#FF8A1F', green: '#5BCB3F', grey: '#A9B2C8', dark: '#4A4568', skin: '#F2B48A',
};
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// ---------- matières ----------
let _grad = null;
function gradient() {
  if (!_grad) {
    _grad = new THREE.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, THREE.RedFormat);
    _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true;
  }
  return _grad;
}
const matCache = new Map();
export function toon(color, { own = false, glow = 0, map = null, opacity = 1 } = {}) {
  const key = color + '|' + glow + '|' + opacity;
  if (!own && !map && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color: map ? '#ffffff' : color, gradientMap: gradient(), map });
  if (glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = glow; }
  if (opacity < 1) { m.transparent = true; m.opacity = opacity; }
  if (own || map) m.userData.own = true; else matCache.set(key, m);
  return m;
}
export function flat(color, { opacity = 1, add = false, own = false, map = null, side = THREE.FrontSide } = {}) {
  const key = 'flat' + color + opacity + add + side;
  if (!own && !map && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, map, side, transparent: opacity < 1 || add || !!map, opacity, depthWrite: opacity >= 1 && !add });
  if (add) m.blending = THREE.AdditiveBlending;
  if (own || map) m.userData.own = true; else matCache.set(key, m);
  return m;
}
// Contour : la même forme, gonflée et vue de l'intérieur. L'épaisseur reste à peu près constante à l'écran.
const outlineMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { ink: { value: new THREE.Color(C.ink) }, thick: { value: 0.0042 } }]),
  vertexShader: `
    attribute vec3 onormal; uniform float thick;
    #include <fog_pars_vertex>
    void main() {
      vec4 p = vec4(position, 1.0); vec3 n = onormal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #endif
      vec4 mvPosition = modelViewMatrix * p;
      mvPosition.xyz += normalize(normalMatrix * n) * thick * clamp(-mvPosition.z, 0.5, 14.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform vec3 ink;
    #include <fog_pars_fragment>
    void main() { gl_FragColor = vec4(ink, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});
// normales moyennées par position, pour que le contour ne se fende pas aux arêtes
function smoothNormals(geo) {
  if (geo.attributes.onormal) return;
  const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map(), keys = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
    keys.push(k);
    const s = sum.get(k) || [0, 0, 0];
    s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sum.set(k, s);
  }
  const out = new Float32Array(p.count * 3);
  keys.forEach((k, i) => { const s = sum.get(k), l = Math.hypot(...s) || 1; out[i * 3] = s[0] / l; out[i * 3 + 1] = s[1] / l; out[i * 3 + 2] = s[2] / l; });
  geo.setAttribute('onormal', new THREE.BufferAttribute(out, 3));
}
function addOutline(m) {
  smoothNormals(m.geometry);
  const o = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, outlineMat, m.count) : new THREE.Mesh(m.geometry, outlineMat);
  if (m.isInstancedMesh) { o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; }
  o.userData.outline = true; m.add(o);
}

// ---------- formes ----------
// color : une couleur, ou directement une matière. outline / shadow : contour et ombre portée.
export function mesh(geo, color, { outline = true, shadow = true, pos = null, rot = null, parent = null, ...mo } = {}) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : toon(color, mo));
  if (outline) addOutline(m);
  m.castShadow = shadow; m.receiveShadow = shadow;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (parent) parent.add(m);
  return m;
}
export function instanced(geo, color, matrices, { outline = true, shadow = false, parent = null, ...mo } = {}) {
  const m = new THREE.InstancedMesh(geo, color.isMaterial ? color : toon(color, mo), matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow;
  if (outline) addOutline(m);
  if (parent) parent.add(m);
  return m;
}
export function place(x, y, z, { ry = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
  return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(sx, sy, sz));
}
export const sphere = (r, a = 24) => new THREE.SphereGeometry(r, a, Math.round(a * 0.7));
export const cyl = (r1, r2, h, a = 20) => new THREE.CylinderGeometry(r1, r2, h, a);
export const cone = (r, h, a = 16) => new THREE.ConeGeometry(r, h, a);
export const torus = (r, t, a = 40) => new THREE.TorusGeometry(r, t, 12, a);
export const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
export const plane = (w, h) => new THREE.PlaneGeometry(w, h);
export function box(w, h, d, r = 0.05) {
  if (!r) return new THREE.BoxGeometry(w, h, d);
  r = Math.min(r, w / 2, h / 2, d / 2);
  const seg = 5, g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position, nn = g.attributes.normal, half = 0.5 / seg;
  const n = V();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sx = Math.sign(x), sy = Math.sign(y), sz = Math.sign(z);
    n.set(x - sx * half, y - sy * half, z - sz * half).normalize();
    p.setXYZ(i, sx * (w / 2 - r) + n.x * r, sy * (h / 2 - r) + n.y * r, sz * (d / 2 - r) + n.z * r);
    nn.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

// Dessin 2D utilisé comme texture (écrans, affiches, logos)
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Fond : dégradé franc + trame de points
export function comicSky(top, bottom, dots = 'rgba(255,255,255,.22)') {
  return canvasTex(1024, 576, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.75, bottom); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = dots;
    const s = 16;
    for (let j = 0; j * s * 0.5 < h; j++) for (let i = 0; i < w / s + 1; i++) {
      const y = j * s * 0.5, r = s * 0.36 * Math.max(0, y / h - 0.15);
      if (r > 0.3) { c.beginPath(); c.arc(i * s + (j % 2) * s / 2, y, r, 0, 7); c.fill(); }
    }
  });
}

// ---------- la scène d'un jeu ----------
export class World {
  constructor({ top = '#2B59FF', bottom = '#9FE3FF', dots, fog = null, fov = 55, sun = [4, 9, 6], shadowSize = 7 } = {}) {
    this.scene = new THREE.Scene();
    this.scene.background = comicSky(top, bottom, dots);
    if (fog) this.scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    this.camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.05, 900);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b9a8ff', 1.9));
    const s = this.sun = new THREE.DirectionalLight('#fff4dd', 2.3);
    s.position.set(...sun); this.sunOff = V(...sun); s.castShadow = true;
    s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.03;
    Object.assign(s.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 0.5, far: 60 });
    this.scene.add(s, s.target);
    this.bits = new Bits(this.scene);
    this.shakeAmt = 0;
  }
  sunAt(p) { this.sun.target.position.copy(p); this.sun.position.copy(p).add(this.sunOff); }
  add(...o) { this.scene.add(...o); return o[0]; }
  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); }
  update(dt) { this.bits.update(dt); this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.6 * Math.max(0.15, this.shakeAmt * 3)); }
  dispose() {
    this.scene.traverse(o => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) if (m.userData.own) { m.map?.dispose(); m.dispose(); }
      if (o.isInstancedMesh) o.dispose();
    });
    this.scene.background?.dispose?.();
    this.sun.shadow.map?.dispose();
  }
}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true;
    // carte graphique : les puces Intel intégrées reçoivent une version allégée des décors réalistes
    const gl = this.r.getContext(), inf = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(gl.getParameter(inf ? inf.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); this.hi = !/intel|swiftshader|basic render/i.test(this.gpu);
    this.q = 1; this.slow = 0;
    this._v = V();
  }
  show(on) { this.canvas.style.display = on ? 'block' : 'none'; }
  render(world, W, H, dt, realDt = dt) {
    // PC un peu lent : on baisse la finesse de l'image plutôt que la fluidité
    // (au-delà de 0,15 s, c'est la fenêtre qui était en arrière-plan)
    if (realDt < 0.15) this.slow = clamp(this.slow + (realDt > 0.03 ? realDt : -dt * 0.5), 0, 4);
    if (this.slow >= 3 && this.q > 0.55) { this.q -= 0.15; this.slow = 0; }
    let pr = Math.min(1.5, devicePixelRatio || 1) * this.q * (world.fine || 1); if (world.real && !this.hi) pr = Math.min(pr, Math.sqrt((world.maxPx || 1.05e6) / (W * H)));   // décor réaliste sur puce Intel : au plus 1 million de points
         // fine : image calculée plus finement (fourrure)
    if (W !== this.W || H !== this.H || pr !== this.pr) { this.W = W; this.H = H; this.pr = pr; this.r.setPixelRatio(pr); this.r.setSize(W, H, false); }
    const cam = world.camera;
    if (cam.aspect !== W / H) { cam.aspect = W / H; cam.updateProjectionMatrix(); }
    this.r.toneMapping = world.real ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; this.r.toneMappingExposure = world.exposure || 1;
    const a = world.shakeAmt, p = cam.position;
    const ox = (Math.random() - 0.5) * a, oy = (Math.random() - 0.5) * a;
    p.x += ox; p.y += oy;
    // jeux nerveux sur puce Intel : l'ombre est refaite une image sur deux
    const half = world.halfShadow && !this.hi; this.r.shadowMap.autoUpdate = !half; if (half && (this.even = !this.even)) this.r.shadowMap.needsUpdate = true;
    this.r.render(world.scene, cam);
    if (half) this.r.info.render.frame++;      // sinon Three.js croit les squelettes déjà à jour quand l'ombre a été sautée : corps en retard d'une image
    p.x -= ox; p.y -= oy;
  }
  // point 3D -> pixels écran ; z < 1 = devant la caméra
  project(world, p, out = {}) {
    const v = this._v.copy(p).project(world.camera);
    out.x = (v.x + 1) / 2 * innerWidth; out.y = (1 - v.y) / 2 * innerHeight; out.z = v.z;
    return out;
  }
  // pixels écran -> point 3D à une distance donnée de la caméra
  unproject(world, x, y, d) {
    const cam = world.camera, v = V(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(cam.position).normalize();
    const f = cam.getWorldDirection(V());
    return v.multiplyScalar(d / v.dot(f)).add(cam.position);
  }
}

// ---------- éclats ----------
const N = 260;
class Bits {
  constructor(scene) {
    this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), N);
    this.m.material.userData.own = true;
    this.m.frustumCulled = false; this.i = 0;
    this.p = Array.from({ length: N }, () => ({ life: 0, x: V(), v: V(), s: 0, g: 0, age: 0 }));
    const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color('#fff');
    for (let i = 0; i < N; i++) { this.m.setMatrixAt(i, z); this.m.setColorAt(i, c); }
    scene.add(this.m); this._o = new THREE.Object3D(); this._c = new THREE.Color();
  }
  burst(at, { n = 16, colors = [C.yellow, C.white, C.red], speed = 4, size = 0.06, g = 9, life = 0.7, dir = null } = {}) {
    for (let k = 0; k < n; k++) {
      const p = this.p[this.i];
      p.x.copy(at); p.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      if (dir) p.v.add(dir);
      p.age = 0; p.life = life * (0.6 + Math.random() * 0.7); p.s = size * (0.5 + Math.random()); p.g = g;
      this.m.setColorAt(this.i, this._c.set(colors[k % colors.length]));
      this.i = (this.i + 1) % N;
    }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    let any = false;
    this.p.forEach((p, i) => {
      if (p.life <= 0) return;
      any = true; p.age += dt; p.v.y -= p.g * dt; p.x.addScaledVector(p.v, dt);
      const k = 1 - p.age / p.life;
      if (k <= 0) p.life = 0;
      this._o.position.copy(p.x); this._o.rotation.set(p.age * 9, p.age * 7 + i, 0); this._o.scale.setScalar(Math.max(0, p.s * Math.min(1, k * 2)));
      this._o.updateMatrix(); this.m.setMatrixAt(i, this._o.matrix);
    });
    if (any) this.m.instanceMatrix.needsUpdate = true;
  }
}

// ---------- pantin articulé (robot sparring, coach…) ----------
const UP = V(0, 1, 0), _d = V(), _m = V(), _q = new THREE.Quaternion();
function between(m, a, b) { _d.subVectors(b, a); const l = _d.length() || 1; m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.copy(_q.setFromUnitVectors(UP, _d.divideScalar(l))); }
// coude / genou : deux segments de longueur fixe, pliés du côté « pole ». Ramène end à portée si besoin.
export function bend(a, end, l1, l2, pole) {
  _d.subVectors(end, a); let d = _d.length();
  const max = (l1 + l2) * 0.999;
  if (d > max) { _d.multiplyScalar(max / d); d = max; end.copy(a).add(_d); }
  d = Math.max(d, Math.abs(l1 - l2) + 0.01); _d.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _m.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  return a.clone().addScaledVector(_d, x).addScaledVector(_m, h);
}
export class Figure {
  // face vers +z. Dimensions en mètres pour une taille d'environ 1,75 m.
  constructor({ body = C.red, limb = C.dark, hand = C.white, foot = C.white, head = null, handR = 0.085, bulk = 1, shorts = C.ink } = {}) {
    const g = this.g = new THREE.Group();
    const L = this.L = { up: 0.29, lo: 0.27, th: 0.42, sh: 0.42, sw: 0.23 * bulk, hw: 0.11 * bulk };
    this.mat = toon(body, { own: true });
    this.torso = new THREE.Group(); g.add(this.torso);
    mesh(box(0.42 * bulk, 0.5, 0.26 * bulk, 0.11), this.mat, { parent: this.torso, pos: [0, 0.27, 0] });
    mesh(cyl(0.06 * bulk, 0.07 * bulk, 0.16), limb, { parent: this.torso, pos: [0, 0.57, 0] });
    this.pelvis = mesh(box(0.34 * bulk, 0.22, 0.24 * bulk, 0.09), shorts, { parent: g });
    this.head = new THREE.Group(); g.add(this.head);
    if (head) this.head.add(head);
    const cap = (r, l, c) => mesh(capsule(r, l), c, { parent: g });
    this.arm = ['l', 'r'].map(() => [cap(0.06 * bulk, L.up, limb), cap(0.055 * bulk, L.lo, limb)]);
    this.leg = ['l', 'r'].map(() => [cap(0.08 * bulk, L.th, limb), cap(0.065 * bulk, L.sh, limb)]);
    this.hand = ['l', 'r'].map(() => mesh(sphere(handR, 18), hand.isMaterial ? hand : toon(hand, { own: true }), { parent: g }));
    this.foot = ['l', 'r'].map(() => mesh(box(0.13, 0.1, 0.27, 0.05), foot, { parent: g }));
  }
  // hip : hauteur/position du bassin ; tilt : penché (x avant, z côté) ; hands/feet : [gauche(x<0), droite(x>0)] en repère du pantin
  pose({ hip = [0, 0.93, 0], tilt = [0, 0, 0], hands, feet = [[-0.14, 0.05, 0.04], [0.14, 0.05, 0.04]], elbows = [[-1, -0.6, -0.3], [1, -0.6, -0.3]], knees = [[-0.25, 0, 1], [0.25, 0, 1]], headTilt = [0, 0, 0], handsFromChest = false }) {
    const h = V(...hip), L = this.L;
    this.pelvis.position.copy(h);
    this.torso.position.copy(h).y += 0.05; this.torso.rotation.set(...tilt); this.torso.updateMatrix();
    const M = this.torso.matrix;
    const neck = V(0, 0.62, 0).applyMatrix4(M);
    this.head.position.copy(neck); this.head.rotation.set(tilt[0] * 0.4 + headTilt[0], tilt[1] + headTilt[1], tilt[2] * 0.6 + headTilt[2]);
    [0, 1].forEach(i => {
      const s = i ? 1 : -1;
      const sh = V(s * L.sw, 0.46, 0).applyMatrix4(M), hd = V(...hands[i]);
      if (handsFromChest) hd.applyMatrix4(M);
      const el = bend(sh, hd, L.up, L.lo, V(...elbows[i]));
      between(this.arm[i][0], sh, el); between(this.arm[i][1], el, hd); this.hand[i].position.copy(hd);
      const hp = V(s * L.hw, -0.02, 0).add(h), ft = V(...feet[i]), an = ft.clone(); an.y += 0.06; an.z -= 0.04;
      const kn = bend(hp, an, L.th, L.sh, V(...knees[i]));
      between(this.leg[i][0], hp, kn); between(this.leg[i][1], kn, an); this.foot[i].position.set(an.x, an.y - 0.06, an.z + 0.04);
    });
  }
}
// Tête-écran : un visage dessiné, qu'on change selon l'humeur
export class ScreenHead {
  constructor(color, { size = 0.34, screen = '#17304A', eye = '#7CF7FF', antenna = true } = {}) {
    this.g = new THREE.Group(); this.eye = eye; this.screen = screen;
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 128;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = toon(color, { own: true });
    mesh(box(size * 1.1, size, size * 0.9, size * 0.28), this.mat, { parent: this.g, pos: [0, size * 0.4, 0] });
    const face = new THREE.Mesh(plane(size * 0.8, size * 0.62), flat('#fff', { map: this.tex })); face.position.set(0, size * 0.4, size * 0.452); this.g.add(face);
    for (const s of [-1, 1]) mesh(cyl(size * 0.17, size * 0.17, size * 0.14), C.dark, { parent: this.g, pos: [s * size * 0.6, size * 0.4, 0], rot: [0, 0, Math.PI / 2] });
    if (antenna) { mesh(cyl(0.012, 0.012, size * 0.4, 8), C.dark, { parent: this.g, pos: [0, size * 1.05, 0], outline: false }); mesh(sphere(size * 0.11, 12), C.yellow, { parent: this.g, pos: [0, size * 1.3, 0] }); }
    this.set('ok');
  }
  set(mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    const c = this.c.getContext('2d');
    c.fillStyle = this.screen; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = c.fillStyle = mood === 'angry' ? '#FF5A4A' : this.eye; c.lineWidth = 9; c.lineCap = 'round';
    const L = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    if (mood === 'hurt') { L(22, 38, 48, 52, 22, 66); L(106, 38, 80, 52, 106, 66); c.beginPath(); c.arc(64, 98, 12, 0, 7); c.stroke(); }
    else if (mood === 'ko') { for (const x of [36, 92]) { L(x - 13, 38, x + 13, 64); L(x + 13, 38, x - 13, 64); } L(42, 100, 54, 92, 66, 100, 78, 92, 88, 100); }
    else {
      for (const x of [38, 90]) { c.beginPath(); c.ellipse(x, 54, 11, 17, 0, 0, 7); c.fill(); }
      if (mood === 'angry') { c.fillStyle = this.screen; c.beginPath(); c.moveTo(16, 26); c.lineTo(62, 54); c.lineTo(62, 20); c.lineTo(16, 20); c.moveTo(112, 26); c.lineTo(66, 54); c.lineTo(66, 20); c.lineTo(112, 20); c.fill(); L(42, 102, 86, 102); }
      else { c.beginPath(); c.arc(64, 84, 22, 0.3, Math.PI - 0.3); c.stroke(); }
    }
    this.tex.needsUpdate = true;
  }
}
export { THREE };
