// Épées de lumière : une dans chaque main. On renvoie les tirs vers les drones et on tranche ceux qui foncent.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, sphere, plane, torus, canvasTex, damp, clamp, lerp, instanced, place, capsule } from './engine.js';
import { RealWorld, Puff, once, std, noise } from './real.js';
import { pbr, metal, paint, glow, bright, lighten } from './mats.js';
import { part, join, vpaint, vsteel, drone } from './gear.js';
import { cloudBank, hills } from './nature.js';
import { txt, INK } from './hud.js';
import { drawEmoji } from '../draw.js';

const rnd = (a, b) => a + Math.random() * (b - a), LEN = 150, LIVES = 6, HITZ = -1.7, BLADE = 1.05;
const COL = { l: C.orange, r: C.teal };
function segDist(p, a, b) { const x = b.x - a.x, y = b.y - a.y, k = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p.x - a.x - x * k, p.y - a.y - y * k); }

// lueur douce : plus forte au centre qu'au bord
const aura = (col, k, p = 1.6) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col).multiplyScalar(k) }, p: { value: p } }, vertexShader: 'varying vec3 vN, vE; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-q.xyz); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 vN, vE; uniform vec3 c; uniform float p; void main() { gl_FragColor = vec4(c, pow(max(dot(vN, vE), 0.0), p)); }' }); m.userData.own = true; return m; };
// colonne cannelée : base moulurée, fût galbé, chapiteau
const column = once(() => {
  const N = 80, M = 24, P = [], K = [], I = [], prof = [[-0.5, 0.78], [-0.36, 0.78], [-0.34, 0.7], [-0.27, 0.72], [-0.2, 0.66], [-0.14, 0.58], [-0.1, 0.52], [4.55, 0.44], [4.6, 0.47], [4.66, 0.45], [4.72, 0.52], [4.84, 0.66], [4.9, 0.68]]; const ys = []; for (let i = 0; i < prof.length - 1; i++) { const n = i === 6 ? M : 1; for (let k = 0; k < n; k++) ys.push([lerp(prof[i][0], prof[i + 1][0], k / n), lerp(prof[i][1], prof[i + 1][1], k / n) + (i === 6 ? 0.012 * Math.sin(Math.PI * k / n) : 0), i === 6 && k > 0]); } ys.push([...prof.at(-1), false]);
  ys.forEach(([y, r, fl]) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, f = fl ? Math.pow(Math.abs(Math.sin(a * 10)), 0.6) : 1, q = r * (fl ? 0.93 + 0.07 * f : 1), n = noise(Math.cos(a) * 3 + 5, y * 1.6, Math.sin(a) * 3), k = (0.82 + 0.26 * n) * (fl ? 0.66 + 0.34 * f : 0.95) * (0.8 + 0.2 * clamp((y + 0.5) / 1.4, 0, 1)); P.push(Math.cos(a) * q, y + 0.5, Math.sin(a) * q); K.push(0.93 * k, 0.88 * k, 0.8 * k); } }); for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) { const o = j * (N + 1) + i; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
});

const bolt = once(() => { const m = aura('#ff2a14', 1.7, 1.7); m.userData.own = false; return m; });
const shard = once(() => [new THREE.SphereGeometry(0.36, 26, 14, 0, Math.PI), join([[cyl(0.34, 0.34, 0.012, 28), '#23262d', [0, 0, 0], [Math.PI / 2, 0, 0]], [new THREE.TorusGeometry(0.2, 0.03, 8, 24), '#8d939d', [0, 0, -0.01]], [box(0.42, 0.05, 0.03, 0.01), '#d8b13a', [0, 0.05, -0.01]], [box(0.05, 0.34, 0.03, 0.01), '#8d939d', [0.1, 0, -0.01]]])]);

export class SaberGame extends TeenGame {
  constructor(app) { super(app, 'saber'); }
  build() {
    const w = this.world = new RealWorld(this.stage, { fov: 60, fog: [30, 170], haze: '#b98a94', sun: [0.62, 0.4, 0.5], shadowSize: 8, exposure: 1.0, dusk: 1 }), P = (g, m, o) => part(g, m, { parent: w.scene, ...o }); w.sun.intensity = 2.8;
    // allée de marbre poli au-dessus des nuages, bordures, tapis central
    const fl = P(plane(9.6, 58), pbr('marble_tiles', { x: 1.5, y: 9, color: bright('#e6e4ee', 1.45), n: 0.5, hi: false, roughness: 0.26 }), { pos: [0, 0, -24], rot: [-Math.PI / 2, 0, 0] }); fl.castShadow = false; fl.userData.keep = true; P(box(11.6, 1.2, 58, 0.05), paint('#a79e94', 0.8), { pos: [0, -0.62, -24] });
    const tp = canvasTex(256, 1024, (c, W, H) => { c.fillStyle = '#5a1226'; c.fillRect(0, 0, W, H); c.fillStyle = '#c79a3a'; for (const x of [10, W - 18]) c.fillRect(x, 0, 8, H); c.strokeStyle = 'rgba(199,154,58,.75)'; c.lineWidth = 4; for (let y = 0; y < H; y += 128) { c.beginPath(); c.moveTo(W / 2, y + 12); c.lineTo(W / 2 + 62, y + 64); c.lineTo(W / 2, y + 116); c.lineTo(W / 2 - 62, y + 64); c.closePath(); c.stroke(); c.beginPath(); c.arc(W / 2, y + 64, 20, 0, 7); c.stroke(); } for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,220,200'},.05)`; c.fillRect(Math.random() * W, Math.random() * H, 2, 5); } }); tp.wrapS = tp.wrapT = THREE.RepeatWrapping; tp.repeat.set(1, 5); P(plane(2.6, 56), paint('#fff', 0.95, { map: tp }), { pos: [0, 0.012, -24], rot: [-Math.PI / 2, 0, 0] }).castShadow = false;
    const cm = std({ vertexColors: true, roughness: 0.5, color: bright('#ffffff', 1.05) }), co = [], bl = []; cm.userData.own = true; for (let z = -3; z > -48; z -= 6) for (const s of [-1, 1]) { co.push(place(s * 4.9, 0, z)); bl.push([box(1.7, 0.24, 1.7, 0.03), '#d8cfc2', [s * 4.9, 0.0, z]], [box(1.56, 0.2, 1.56, 0.03), '#ded5c8', [s * 4.9, 5.48, z]]); } const cg = instanced(column().clone(), cm, co, { parent: w.scene, outline: false }); cg.castShadow = cg.receiveShadow = true;
    for (const s of [-1, 1]) { bl.push([box(1.4, 0.7, 47, 0.04), '#d3cabd', [s * 4.9, 5.93, -24]], [box(1.75, 0.22, 47.4, 0.04), '#e2dace', [s * 4.9, 6.4, -24]]); for (let z = -1.5; z > -47; z -= 1.5) bl.push([box(0.12, 0.42, 0.5, 0.02), '#b9ae9f', [s * 4.17, 5.93, z]]); for (let z = -6; z > -46; z -= 12) { bl.push([cyl(0.16, 0.3, 1.05, 14), '#5b4a34', [s * 3.55, 0.52, z]], [cyl(0.42, 0.2, 0.26, 20), '#8a6a34', [s * 3.55, 1.16, z]]); } } P(join(bl), vpaint());
    // vasques de feu
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; varying float vZ; void main() { vU = uv; vec4 w = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vZ = w.z + w.x; vec4 p = viewMatrix * w; p.xy += position.xy; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vU; varying float vZ; uniform float t; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main() { vec2 p = vU * 2.0 - 1.0; float y = vU.y, w = n(vec2(p.x * 2.0 + vZ, y * 3.0 - t * 2.6)) - 0.5, r = abs(p.x + w * y * 0.9) / (0.62 * (1.0 - y * 0.85) + 0.02), k = smoothstep(1.0, 0.2, r) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.35, y + w * 0.5); gl_FragColor = vec4(mix(vec3(2.6, 0.6, 0.08), vec3(3.0, 2.0, 0.8), k * (1.0 - y)), k); }' }); fm.userData.own = true; this.fire = fm; for (const s of [-1, 1]) for (let z = -6; z > -46; z -= 12) P(plane(0.95, 1.35), fm, { pos: [s * 3.55, 1.85, z], shadow: false });
    // portail : anneau de pierre gravé, tourbillon de lumière
    this.gate = new THREE.Group(); this.gate.position.set(0, 5, -46); w.add(this.gate); const st = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; st.push([box(1.38, 1.15, 1.1, 0.07), i % 2 ? '#c9bfb1' : '#b3a898', [Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0], [0, 0, a + Math.PI / 2]]); } part(join(st), vpaint(), { parent: this.gate, shadow: false }); for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI + 0.13; part(box(0.5, 0.12, 0.05, 0.01), glow('#ffb84a', 4), { parent: this.gate, pos: [Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0.56], rot: [0, 0, a + (i % 3) * 0.7], shadow: false }); }
    const pm = this.portal = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float t; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main() { float r = length(vU), a = atan(vU.y, vU.x) + 2.4 / (r + 0.35) + t * 0.5; vec2 q = vec2(cos(a), sin(a)) * r * 3.0; float k = n(q + t * 0.3) * 0.6 + n(q * 2.3 - t * 0.4) * 0.4; vec3 c = mix(vec3(0.24, 0.1, 0.5), vec3(1.7, 0.85, 0.4), smoothstep(0.3, 0.8, k + 0.35 * (1.0 - r))); c += vec3(2.2, 1.7, 1.1) * pow(max(0.0, 1.0 - r), 3.0); gl_FragColor = vec4(c, smoothstep(1.0, 0.94, r)); }' }); pm.userData.own = true; P(new THREE.CircleGeometry(5.1, 56), pm, { pos: [0, 5, -46.2], shadow: false }); P(sphere(8.5, 24), aura('#ffa860', 0.2, 2.4), { pos: [0, 5, -48], shadow: false, scale: [1, 1, 0.2] });
    // mer de nuages et sommets
    const cl = []; for (let i = 0; i < (w.hi ? 110 : 64); i++) { const z = -rnd(5, 150), x = rnd(-1, 1) * (60 + 0.8 * -z); if (Math.abs(x) < 14 && z > -58) continue; cl.push([x, rnd(-9, -4), z, rnd(11, 26)]); } cl.sort((a, b) => a[2] - b[2]); cloudBank(w, cl); hills(w, { r0: 190, r1: 560, h: 170, base: -34, haze: '#c08f95', seed: 5, center: [0, 0] }); const vm = new THREE.MeshBasicMaterial({ color: '#d9c6cf' }); vm.userData.own = true; P(plane(1400, 1400), vm, { pos: [0, -13, 0], rot: [-Math.PI / 2, 0, 0], shadow: false });
    this.smoke = new Puff(w, 200, '#8a7f86'); lighten(w, [0.34, 0.31, 0.38]);
    this.sw = {}; for (const k of ['l', 'r']) this.sw[k] = this.saber(COL[k]);
    this.foes = []; this.obj = []; this.halves = []; this.lives = LIVES; this.next = 1; this.hurt = 0; this.cut = 0; this.back = 0; this.maxCombo = 0; this.rush = 6; this.safe = 0; this.ang = -1.57;
    w.camera.position.set(0, 1.6, 0); w.camera.lookAt(0, 1.7, -10); w.camera.updateMatrixWorld();
  }
  saber(col) {
    const g = new THREE.Group(); this.world.add(g); const D = '#16181d', S = '#c3c8d0'; part(join([[cyl(0.024, 0.026, 0.25, 26), S, [0, -0.03, 0]], [cyl(0.033, 0.026, 0.035, 26), D, [0, 0.105, 0]], [cyl(0.03, 0.033, 0.03, 26), S, [0, 0.135, 0]], [cyl(0.03, 0.024, 0.03, 26), D, [0, -0.165, 0]], ...[0, 1, 2, 3, 4].map(i => [new THREE.TorusGeometry(0.0265, 0.0048, 8, 26), D, [0, -0.13 + i * 0.024, 0], [Math.PI / 2, 0, 0]]), [box(0.018, 0.05, 0.016, 0.004), D, [0, 0.045, 0.027]], ...[0, 1, 2, 3, 4, 5].map(i => [box(0.006, 0.09, 0.008, 0.002), D, [Math.cos(i * 1.047) * 0.027, 0.04, Math.sin(i * 1.047) * 0.027], [0, -i * 1.047, 0]])]), vsteel(), { parent: g }); part(sphere(0.006, 10), glow(col, 4), { parent: g, pos: [0, 0.075, 0.03], shadow: false });
    const at = { parent: g, pos: [0, 0.12 + BLADE / 2, 0], shadow: false }; part(capsule(0.017, BLADE - 0.15), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).lerp(new THREE.Color('#fff'), 0.6).multiplyScalar(2.2) }), at).material.userData.own = true; part(capsule(0.036, BLADE - 0.15), aura(col, 1.7, 1.3), at); part(capsule(0.085, BLADE - 0.12), aura(col, 0.5, 2.2), at); if (this.world.hi) { const l = new THREE.PointLight(col, 1.6, 4, 1.8); l.position.set(0, 0.7, 0); g.add(l); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 18), 3)); const tm = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.1), transparent: true, opacity: 0.2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }); tm.userData.own = true; const tr = new THREE.Mesh(geo, tm); tr.frustumCulled = false; this.world.add(tr);
    return { g, tr, hist: [], p: V(0, 1, -0.9), d: V(0, 1, 0), on: false, speed: 0, a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, cool: 0, col };
  }
  begin() { this.say('En garde !'); }
  idle(dt) { this.blades(dt); }
  after(dt) { this.blades(dt); this.fly(dt, false); }
  blades(dt) {
    this.fire.uniforms.t.value = this.portal.uniforms.t.value = this.t; this.smoke.update(dt, this.app.H); this.gate.rotation.z += dt * 0.05;
    const { W, H } = this.app, hs = this.app.body.hands(), cam = this.world.camera, seen = {};
    for (const h of hs) { if (h.mouse && this.rig.present) continue; const k = h.mouse ? 'r' : h.side; seen[k] = h; }
    for (const k of ['l', 'r']) {
      const s = this.sw[k], h = seen[k]; s.cool -= dt; s.on = !!h; s.g.visible = s.on; s.tr.visible = s.on; if (!h) { s.hist = []; s.fresh = true; continue; }
      const mx = lerp(W * 0.5, clamp(h.x, 0, W), 0.85), my = clamp(h.y, H * 0.12, H * 0.98), at = this.stage.unproject(this.world, mx, my, 0.95); let dx, dy;
      if (h.mouse) { this.ang = damp(this.ang, -1.57 + clamp(h.vx / 1400, -1.2, 1.2), 9, dt); dx = Math.cos(this.ang); dy = Math.sin(this.ang); }
      else if (h.ex != null) { dx = h.x - h.ex; dy = h.y - h.ey; } else { dx = 0; dy = -1; }
      // la lame prolonge l'avant-bras, et pointe toujours un peu vers l'avant
      const l = Math.hypot(dx, dy) || 1, d = V(dx / l, -dy / l, -0.55).normalize(), kk = s.fresh ? 1 : 1 - Math.exp(-26 * dt); s.fresh = false; s.p.lerp(at, kk); s.d.lerp(d, kk).normalize(); s.g.position.copy(s.p); s.g.quaternion.setFromUnitVectors(V(0, 1, 0), s.d);
      const tip = s.p.clone().addScaledVector(s.d, BLADE + 0.1), base = s.p.clone().addScaledVector(s.d, 0.3), pb = { ...s.b }; s.a = { ...this.pt(s.p) }; s.b = { ...this.pt(tip) }; s.pb = pb; const v = Math.hypot(s.b.x - pb.x, s.b.y - pb.y) / Math.max(dt, 0.008) / H; s.speed = damp(s.speed, v, 18, dt); if (s.speed > 2.4 && s.cool <= 0) { s.cool = 0.35; this.app.sound.saber(); }
      s.hist.unshift([base, tip]); s.hist.length = Math.min(s.hist.length, 9); const pos = s.tr.geometry.attributes.position; let n = 0; for (let i = 0; i + 1 < s.hist.length; i++) { const [a, b] = s.hist[i], [e, f] = s.hist[i + 1]; for (const q of [a, b, f, a, f, e]) pos.setXYZ(n++, q.x, q.y, q.z); } s.tr.geometry.setDrawRange(0, n); pos.needsUpdate = true;
    }
  }
  drone(kind) { const dive = kind === 'dive', d = drone(dive ? '#a81d18' : '#d5d9df', dive ? '#ffb020' : '#ff2a18', { rotors: !dive, spikes: dive }); this.world.add(d.g); return d; }
  level() { return clamp(this.time / LEN, 0, 1); }
  step(dt) {
    const L = this.level(); this.blades(dt); this.safe -= dt; this.hurt = damp(this.hurt, 0, 3.5, dt);
    // drones tireurs, qui restent au fond
    const want = this.time > LEN - 6 ? 0 : L < 0.2 ? 1 : L < 0.55 ? 2 : 3; this.next -= dt; if (this.foes.length < want && this.next <= 0) { this.next = rnd(0.8, 1.8); const d = this.drone('shoot'); Object.assign(d, { x: rnd(-2.6, 2.6), y: rnd(1.7, 3.3), z: -rnd(9, 12), t: 0, fire: rnd(1, 1.8), seed: rnd(0, 9), white: 0 }); this.foes.push(d); }
    for (const f of this.foes) { f.t += dt; const k = clamp(f.t / 0.8, 0, 1); f.g.position.set(f.x + Math.sin(this.t + f.seed) * 0.8, f.y + Math.sin(this.t * 1.7 + f.seed) * 0.25 + (1 - k) * 5, f.z); f.g.rotation.y = Math.sin(this.t * 2 + f.seed) * 0.2; f.fire -= dt; { const q = f.fire < 0.45 ? 1.6 : 1; f.eye.scale.set(q, q, 0.6 * q); } f.blades.forEach(b => (b.rotation.y += dt * 40)); if (f.fire <= 0 && this.obj.length < 5) { f.fire = lerp(2.5, 1.3, L) * rnd(0.8, 1.25); this.shoot(f); } }
    // drones kamikazes
    this.rush -= dt; if (this.rush <= 0 && this.time < LEN - 4) { this.rush = lerp(4.2, 1.8, L) * rnd(0.8, 1.2); const d = this.drone('dive'); this.obj.push({ ...d, m: d.g, type: 'dive', a: V(rnd(-3, 3), rnd(2, 4), -24), to: this.target(), k: 0, dur: lerp(2.8, 1.7, L), r: 0.4 }); }
    this.fly(dt, true); if (this.phase === 'play' && this.time > LEN) this.over(true, 'Temple protégé !', `Tranchés : ${this.cut}. Tirs renvoyés : ${this.back}. Plus longue série : ${this.maxCombo}`);
  }
  // point d'arrivée, à portée des bras
  target() { return V(rnd(-0.95, 0.95), rnd(1.15, 2.25), HITZ); }
  shoot(f) { const m = new THREE.Group(); part(sphere(0.1, 16), glow('#ff8a6a', 4), { parent: m, shadow: false }); part(sphere(0.24, 18), bolt(), { parent: m, shadow: false }); this.world.add(m); const a = f.g.position.clone(); a.z += 0.5; m.position.copy(a); this.obj.push({ m, type: 'shot', from: f, a, to: this.target(), k: 0, dur: lerp(1.7, 1.05, this.level()), r: 0.26 }); this.sfx.laser(); }
  fly(dt, live) {
    const H = this.app.H, cam = this.world.camera;
    for (const o of this.obj) {
      o.k += dt / o.dur; const p = o.m.position;
      if (o.type === 'back') { const to = o.from && this.foes.includes(o.from) ? o.from.g.position : o.to; p.lerpVectors(o.a, to, Math.min(1, o.k)); if (o.k >= 1) { o.done = true; if (this.foes.includes(o.from)) this.kill(o.from); } continue; }
      p.lerpVectors(o.a, o.to, o.k); if (o.type === 'dive') { p.y += Math.sin(o.k * Math.PI) * 0.6; o.m.rotation.z += dt * 5; } else o.m.scale.setScalar(1 + Math.sin(this.t * 35) * 0.1);
      if (live && p.z > HITZ - 1.5) {
        const q = { ...this.pt(p) }, pr = o.r / Math.max(0.4, cam.position.z - p.z) / Math.tan(cam.fov * Math.PI / 360) * H / 2 + H * 0.035;
        for (const k of ['l', 'r']) { const s = this.sw[k]; if (!s.on || s.speed < (o.type === 'dive' ? 0.7 : 0.35)) continue; if (Math.min(segDist(q, s.a, s.b), segDist(q, s.b, s.pb || s.b)) < pr) { this.strike(o, s, p); break; } }
      }
      if (!o.done && o.k > 1.25) { o.done = true; if (live && this.safe <= 0) { this.lives--; this.safe = 0.8; this.combo = 0; this.hurt = 1; this.world.shake(0.2); this.sfx.hurt(); this.hype('oh'); this.word('AÏE !', { x: this.app.W / 2, y: this.app.H * 0.45 }, { color: '#fff', burst: C.red, size: 0.1 }); if (this.lives <= 0) this.over(false, 'Touché !', `Tranchés : ${this.cut}. Tirs renvoyés : ${this.back}`); } }
    }
    this.obj = this.obj.filter(o => { if (o.done) this.world.scene.remove(o.m); return !o.done; });
    for (const h of this.halves) { h.t += dt; h.v.y -= 9 * dt; h.m.position.addScaledVector(h.v, dt); h.m.rotation.x += h.w * dt; h.m.rotation.z += h.w * 0.6 * dt; if (h.t > 1.1) this.world.scene.remove(h.m); } this.halves = this.halves.filter(h => h.t <= 1.1);
  }
  strike(o, s, p) {
    this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo); const mul = 1 + Math.min(4, Math.floor(this.combo / 6)); this.world.shake(0.05);
    if (o.type === 'shot') { o.type = 'back'; o.a = p.clone(); o.to = V(p.x * 6, 5, -20); o.k = 0; o.dur = 0.45; this.back++; this.points(30 * mul, p); this.app.sound.zap(); this.world.bits.burst(p, { n: 9, colors: [s.col, C.white], speed: 3.4, size: 0.013, life: 0.4 }); }
    else {
      o.done = true; this.cut++; this.points(60 * mul); this.word(this.cut % 3 ? 'TCHAK !' : 'ZIP !', p, { color: '#fff', burst: s.col, size: 0.075 }); this.sfx.punch(0.8); this.app.sound.zap(0.7); this.world.bits.burst(p, { n: 26, colors: ['#ffb04a', '#ffffff', '#ff7a2a'], speed: 4.5, size: 0.016 });
      // deux moitiés, séparées le long de la lame
      const a = Math.atan2(s.d.y, s.d.x); for (const q of [0, Math.PI]) { const m = new THREE.Group(); part(shard()[0], paint('#a81d18', 0.35, { side: THREE.DoubleSide }), { parent: m, shadow: false }); part(shard()[1], vsteel(), { parent: m, shadow: false }); part(new THREE.TorusGeometry(0.345, 0.012, 6, 30), glow(s.col, 5), { parent: m, shadow: false }); m.rotation.set(-Math.PI / 2 + q, 0, a); m.position.copy(p); this.world.add(m); const n = q ? 1 : -1; this.halves.push({ m, t: 0, v: V(-Math.sin(a) * 2.2 * n, Math.cos(a) * 2.2 * n + 1.5, -1.5), w: rnd(3, 7) * n }); }
    }
    if (this.combo % 6 === 0) this.hype(this.combo % 12 ? 'he' : 'ouais');
    if (this.combo % 6 === 0 && mul <= 5) this.word(`Série de ${this.combo}`, { x: this.app.W / 2, y: this.app.H * 0.26 }, { size: 0.06 });
  }
  kill(f) { this.foes = this.foes.filter(x => x !== f); this.points(100, f.g.position); this.sfx.boom(); this.smoke.burst(f.g.position, 10, 1.6, { size: 1, life: 1, a: 0.5, g: -0.5 }); this.world.bits.burst(f.g.position, { n: 34, speed: 6, size: 0.04, colors: ['#ffb04a', '#ffffff', '#8d939d', '#ff5a1e'] }); this.world.scene.remove(f.g); }
  hud(c, W, H, u) {
    if (this.hurt > 0.02) { c.fillStyle = `rgba(255,40,30,${this.hurt * 0.4})`; c.fillRect(0, 0, W, H); } this.drawScore(c, W, u); this.drawTime(c, W, u, LEN - this.time); for (let i = 0; i < LIVES; i++) drawEmoji(c, i < this.lives ? '❤️' : '🖤', 16 + u * 2.1 + i * u * 0.9, 16 + u * 0.65, u * 0.75); if (this.combo > 2) txt(c, 'x' + (1 + Math.min(4, Math.floor(this.combo / 6))) + '  série ' + this.combo, W - 24, 16 + u * 1.8, u * 0.6, { align: 'right', color: C.yellow });
    // où le prochain objet va arriver
    for (const o of this.obj) if (o.type !== 'back' && o.k > 0.25) { const q = this.pt(o.to), k = clamp((o.k - 0.25) / 0.75, 0, 1); c.lineWidth = 5; c.strokeStyle = o.type === 'dive' ? C.yellow : '#fff'; c.globalAlpha = 0.85; c.beginPath(); c.arc(q.x, q.y, H * (0.17 - 0.11 * k), 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (!this.sw.l.on && !this.sw.r.on) txt(c, this.rig.mouseMode ? 'Bouge la souris pour manier l’épée' : 'Montre tes mains à la caméra', W / 2, H * 0.9, H * 0.035, { body: true });
  }
}
