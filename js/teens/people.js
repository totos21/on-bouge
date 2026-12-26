// Personnages réalistes : corps, visages, cheveux et tenues préparés d'avance (assets3d/gens, base libre MakeHuman CC0).
// Même façon de poser le corps que Figure (engine.js) : pose({ hip, tilt, hands, feet, elbows, knees, headTilt }).
import { THREE, V, bend, canvasTex, clamp } from './engine.js';
import { std, once, rnd } from './real.js';
import { tex, pbrTex } from './mats.js';

const DIR = 'assets3d/gens/', DATA = new Map(), MOODS = ['blink', 'smile', 'effort', 'ouch'];
// ce que chaque personnage a de fixe : peau, coiffure, yeux
const LOOK = {
  leo: { skin: 'sk_m1', hair: 'h_short02', hc: '#8a6647', eye: 'eye_blue', brow: '#6b4a30' }, zed: { skin: 'sk_a', hair: 'h_short04', hc: '#4d4541', eye: 'eye_brown', brow: '#1c1512' },
  nova: { skin: 'sk_f', hair: 'h_ponytail01', hc: '#f0c890', eye: 'eye_blue', brow: '#8a633c' }, kiko: { skin: 'sk_k', hair: 'h_short01', hc: '#8d8d98', eye: 'eye_brown', brow: '#17120f', b: 'eyebrow009' },
  brick: { skin: 'sk_m2', hair: 'h_short04', hc: '#e59a62', eye: 'eye_blue', brow: '#7d4a28' }, momo: { skin: 'sk_fa', hair: 'h_afro01', hc: '#5a4a44', eye: 'eye_brown', brow: '#1c1512' },
  maya: { skin: 'sk_f', hair: 'h_ponytail01', hc: '#8d5a3a', eye: 'eye_brown', brow: '#4b3020' }, sacha: { skin: 'sk_m1', eye: 'eye_blue', brow: '#6b4a30' }, malik: { skin: 'sk_a', eye: 'eye_brown', brow: '#1c1512' }, viktor: { skin: 'sk_m3', eye: 'eye_blue', brow: '#5a4634' },
  pub1: { skin: 'sk_m2', hair: 'h_short01', hc: '#7d6a5c', eye: 'eye_brown', brow: '#2a1d15' }, pub2: { skin: 'sk_f', hair: 'h_bob01', hc: '#b98a5c', eye: 'eye_blue', brow: '#6b4a30' }, pub3: { skin: 'sk_a', hair: 'h_short04', hc: '#4d4541', eye: 'eye_brown', brow: '#1c1512' }, pub4: { skin: 'sk_k', hair: 'h_ponytail01', hc: '#574c49', eye: 'eye_brown', brow: '#17120f' },
  pilot: { skin: 'sk_m1', hair: 'h_short02', hc: '#8a6647', eye: 'eye_blue', brow: '#6b4a30' },
};
async function read(id) {
  const r = await fetch(DIR + id + '.bin'); if (!r.ok) throw new Error('Personnage introuvable : ' + id);
  const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, A = (T, at, len) => new T(b.slice(o + at, o + at + len * T.BYTES_PER_ELEMENT)); H.geo = {};
  for (const p of H.parts) {
    const g = new THREE.BufferGeometry(), q = A(Int16Array, p.p, p.nv * 3), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = q[i] / 16000; g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(A(Int8Array, p.nr, p.nv * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(A(Uint16Array, p.uv, p.nv * 2), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(A(Uint8Array, p.si, p.nv * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(A(Uint8Array, p.sw, p.nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(A(p.nv < 65536 ? Uint16Array : Uint32Array, p.i, p.ni), 1));
    if (Object.keys(p.m).length) { g.morphTargetsRelative = true; g.morphAttributes.position = MOODS.map((k) => { const d = new Float32Array(p.nv * 3); if (p.m[k]) { const [c, i, v] = p.m[k], I = A(Uint16Array, i, c), D = A(Int16Array, v, c * 3); for (let j = 0; j < c; j++) for (let e = 0; e < 3; e++) d[I[j] * 3 + e] = D[j * 3 + e] / 160000; } return new THREE.BufferAttribute(d, 3); }); }
    g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 1.6); H.geo[p.n] = g;
  }
  H.J = Object.fromEntries(H.bones.map((k, i) => [k, V(...H.joints[i])])); H.I = Object.fromEntries(H.bones.map((k, i) => [k, i])); DATA.set(id, H);
}
export const loadPeople = () => Promise.all(Object.keys(LOOK).map(read));
export const peopleTex = () => ['sk_m1', 'sk_m2', 'sk_m3', 'sk_a', 'sk_k', 'sk_f', 'sk_fa', 'h_short01', 'h_short02', 'h_short04', 'h_afro01', 'h_ponytail01', 'h_bob01', 'eye_brown', 'eye_blue', 'b_eyebrow001', 'b_eyebrow009', 'shoes04', 'shoes05'].map(n => 'gens/' + n);

// ---------- matières ----------
const mats = new Map(), keep = (k, f) => { if (!mats.has(k)) mats.set(k, f()); return mats.get(k); };
const skinMat = (n, lite) => keep('s' + n + lite, () => {
  const m = std({ map: tex('gens/' + n), color: '#ffeee2', ...(lite ? {} : { bumpMap: tex('gens/' + n), bumpScale: 1.6 }), roughness: 0.46, envMapIntensity: 0.8 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float e = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.5, 0.16, 0.09) * (0.1 + e * 0.45); }`); };   // la lumière pénètre un peu la peau
  return m;
});
// peau d'un boxeur : elle garde les marques des coups (rougeur, puis bleu et léger gonflement), sans plaie.
// lvl : œil gauche, œil droit, pommette gauche, pommette droite, nez, bouche (gauche = x < 0), de 0 à 1
export function markedSkin(id, lite) {
  const L = LOOK[id], H = DATA.get(id), P = H.geo.eye.attributes.position, c = [V(), V()], n = [0, 0]; for (let i = 0; i < P.count; i++) { const k = P.getX(i) < 0 ? 0 : 1; c[k].x += P.getX(i); c[k].y += P.getY(i); c[k].z += P.getZ(i); n[k]++; } c.forEach((v, k) => v.divideScalar(n[k]));
  const m = std({ map: tex('gens/' + L.skin), color: '#ffeee2', ...(lite ? {} : { bumpMap: tex('gens/' + L.skin), bumpScale: 1.6 }), roughness: 0.46, envMapIntensity: 0.8 }), y = (c[0].y + c[1].y) / 2, z = c[0].z, at = [[c[0].x - 0.004, y - 0.008, 0.026], [c[1].x + 0.004, y - 0.008, 0.026], [c[0].x - 0.014, y - 0.04, 0.03], [c[1].x + 0.014, y - 0.04, 0.03], [0, y - 0.036, 0.02], [0.008, y - 0.074, 0.022]];
  const lvl = m.userData.lvl = { value: [0, 0, 0, 0, 0, 0] }, spot = { value: at.map(a => V(...a)) }, zf = { value: z - 0.045 }; m.userData.own = true;
  m.customProgramCacheKey = () => 'marques'; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lvl, spot, zf }); const f = 'uniform float lvl[6]; uniform vec3 spot[6]; uniform float zf; varying vec3 vB; float mk(int i, vec3 p) { vec2 d = (p.xy - spot[i].xy) / (spot[i].z * 1.25); float e = sin(p.x * 310.0 + float(i)) * sin(p.y * 270.0) * 0.16; return pow(lvl[i], 0.65) * smoothstep(1.25, 0.25, length(d) + e) * step(zf, p.z); }\n';
    s.vertexShader = f + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = position; for (int i = 0; i < 6; i++) transformed += objectNormal * mk(i, position) * (i < 2 ? 0.0015 : 0.004);');
    s.fragmentShader = f + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { float r = 0.0, b = 0.0; for (int i = 0; i < 6; i++) { float k = mk(i, vB); r = max(r, k); if (i < 4) b = max(b, k * smoothstep(0.35, 0.85, lvl[i]) * (i < 2 ? 1.0 : 0.6)); }
      float g = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.1, 0.08) * (0.25 + g * 1.5), min(1.0, r * 1.25) * 0.76); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.05, 0.2) * (0.3 + g * 2.2), b * 0.9); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float e = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.5, 0.16, 0.09) * (0.1 + e * 0.45); }`);
  };
  return m;
}
const hairMat = (n, c) => keep('h' + n + c, () => std({ map: tex('gens/' + n), color: new THREE.Color(c).multiplyScalar(n.includes('ponytail') ? 4.5 : 3.4), roughness: 0.5, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide }));
const eyeMat = (n) => keep('e' + n, () => std({ map: tex('gens/' + n), roughness: 0.12, alphaTest: 0.5, envMapIntensity: 1.3 }));
const browMat = (n, c) => keep('b' + n + c, () => std({ map: tex('gens/' + n), color: c, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, side: THREE.DoubleSide }));
const shoeMat = (n, c) => keep('c' + n + c, () => std({ map: tex('gens/' + n), color: c, roughness: 0.6 }));
export const cloth = (k, o) => keep('t' + k, () => { const { map, ...r } = o; return std({ roughness: 0.82, normalMap: pbrTex('fabric_pattern_07', 'n', 7, 5), normalScale: new THREE.Vector2(0.35, 0.35), ...(map ? { map: map() } : {}), ...r }); });
// maillot : couleur, bandes, numéro devant et derrière. La moitié gauche de l'image habille le devant, la droite le dos.
export function jersey({ base, trim = '#fff', num = '', name = '', style = 'side', ink = '#fff' }) {
  return cloth(['j', base, trim, num, name, style, ink].join(), { map: () => canvasTex(1024, 512, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const x of [256, 768]) {
      const back = x > 512; c.fillStyle = trim; if (style === 'side') for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 150, H); c.lineTo(x + s * 104, H); c.quadraticCurveTo(x + s * 122, H * 0.55, x + s * 100, 0); c.lineTo(x + s * 150, 0); c.fill(); }
      if (style === 'sash' && !back) { c.beginPath(); c.moveTo(x - 150, H * 0.42); c.lineTo(x + 150, H * 0.12); c.lineTo(x + 150, H * 0.27); c.lineTo(x - 150, H * 0.57); c.fill(); }
      if (style === 'chest' && !back) { c.fillRect(x - 180, H * 0.44, 360, 74); }
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (num !== '') { c.font = `900 ${back ? 170 : 118}px "Arial Narrow", Arial`; c.fillText(num, x, H * (back ? 0.56 : style === 'chest' ? 0.74 : style === 'sash' ? 0.7 : 0.6)); } if (name) { c.font = '800 38px Arial'; c.fillText(name, x, H * (back ? 0.3 : 0.4), 220); }
    }
  }) });
}
export const plainCloth = (color, o = {}) => cloth('p' + color + JSON.stringify(o), { color, ...o });
export const shorts = (base, trim) => cloth('s' + base + trim, { map: () => canvasTex(512, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); c.fillStyle = trim; for (const x of [W * 0.25, W * 0.75]) for (const s of [-1, 1]) c.fillRect(x + s * 70 - 7, 0, 14, H); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, 16); }) });

// ---------- squelette ----------
const Q = () => new THREE.Quaternion(), E = new THREE.Euler(), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), ID = Q();
const basis = (d, pole, out = Q()) => { _y.copy(d).normalize(); _z.copy(pole).addScaledVector(_y, -pole.dot(_y)); if (_z.lengthSq() < 1e-8) _z.set(0.01, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
const euler = (a) => Q().setFromEuler(E.set(a[0], a[1], a[2])), dif = (a, b) => a.clone().sub(b), SIDE = ['R', 'L'];   // i = 0 : côté x < 0
export class Person {
  constructor(id, { top, bottom, guard, shoe = '#ffffff', skin, lite = false } = {}) {
    const H = this.H = DATA.get(id), L = LOOK[id], g = this.g = new THREE.Group(); this.id = id; this.torso = new THREE.Group(); this.head = new THREE.Group(); this.hand = [new THREE.Group(), new THREE.Group()]; this.foot = [new THREE.Group(), new THREE.Group()]; g.add(this.torso, this.head, ...this.hand, ...this.foot);
    this.B = H.bones.map((k) => { const b = new THREE.Bone(); b.position.copy(H.J[k]); g.add(b); return b; }); const sk = this.sk = new THREE.Skeleton(this.B, H.bones.map((k) => new THREE.Matrix4().makeTranslation(-H.J[k].x, -H.J[k].y, -H.J[k].z)));
    const M = { skin: skin || skinMat(L.skin, lite), top: top || plainCloth('#c8d2dc'), bottom: bottom || plainCloth('#20242e'), guard, shoe: shoeMat(id === 'sacha' || id === 'malik' || id === 'viktor' ? 'shoes04' : 'shoes05', shoe), eye: eyeMat(L.eye), brow: browMat('b_' + (L.b || 'eyebrow001'), L.brow), hair: L.hair && hairMat(L.hair, L.hc) };
    this.parts = {}; this.faces = []; for (const p of H.parts) { const m = new THREE.SkinnedMesh(H.geo[p.n], M[p.n]); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = !['eye', 'brow'].includes(p.n) && !(lite && p.n === 'shoe'); m.receiveShadow = p.n !== 'brow'; if (p.n === 'brow') m.renderOrder = 1; g.add(m); this.parts[p.n] = m; if (m.morphTargetInfluences) this.faces.push(m); }
    const J = H.J; this.L = SIDE.map((s) => { const A = J['ua1' + s], B = J['la1' + s], C = J['hand' + s], P = J['ul1' + s], K = J['ll' + s], F = J['foot' + s], pe = dif(B, A.clone().add(C).multiplyScalar(0.5)), z = V(0, 0, 1); return { up: A.distanceTo(B), lo: B.distanceTo(C), th: P.distanceTo(K), sh: K.distanceTo(F), ad: dif(B, A).normalize(), ld: dif(K, P).normalize(), b0: basis(dif(B, A), pe).invert(), b1: basis(dif(C, B), pe).invert(), b2: basis(dif(K, P), z).invert(), b3: basis(dif(F, K), z).invert() }; });
    this.face = { blink: 0, smile: 0, effort: 0, ouch: 0 }; this.want = {}; this.nextBlink = rnd(1, 4); this.clock = rnd(0, 9); this.tp = null; this.tv = V();
  }
  set(b, p, q) { const o = this.B[this.H.I[b]]; o.position.copy(p); o.quaternion.copy(q); return o; }
  // de loin, on ne dessine ni les yeux ni les cils
  far(on) { this.parts.eye.visible = this.parts.brow.visible = !on; }
  // humeur : ok, smile, effort, hurt, ko
  mood(m) { this.want = { ok: { smile: 0.12 }, smile: { smile: 1 }, effort: { effort: 0.9 }, hurt: { ouch: 0.9 }, ko: { ouch: 0.75, blink: 0.2 } }[m] || {}; }
  live(dt) {
    this.clock += dt; if ((this.nextBlink -= dt) < -0.14) this.nextBlink = rnd(1.8, 5); const b = this.nextBlink < 0 ? Math.sin(-this.nextBlink / 0.14 * Math.PI) : 0, k = 1 - Math.exp(-12 * dt);
    MOODS.forEach((n, i) => { this.face[n] += ((this.want[n] || 0) - this.face[n]) * k; const v = clamp(n === 'blink' ? Math.max(this.face.blink, b * (1 - this.face.ouch)) : this.face[n], 0, 1); for (const f of this.faces) f.morphTargetInfluences[i] = v; });
  }
  pose({ hip = [0, 0.93, 0], tilt = [0, 0, 0], hands, feet = [[-0.14, 0.05, 0.04], [0.14, 0.05, 0.04]], elbows = [[-1, -0.6, -0.3], [1, -0.6, -0.3]], knees = [[-0.25, 0, 1], [0.25, 0, 1]], headTilt = [0, 0, 0], roll = [0, 0], dt = 1 / 60 }) {
    this.live(dt); const J = this.H.J, h = V(...hip), br = Math.sin(this.clock * 1.9) * 0.012, Qp = euler([tilt[0] * 0.55, tilt[1] * 0.4, tilt[2] * 0.5]), Qt = euler([tilt[0] - br, tilt[1], tilt[2]]), at = (p, q, a, b) => dif(J[b], J[a]).applyQuaternion(q).add(p);
    this.set('pelvis', h, Qp); const qa = Qp.clone().slerp(Qt, 0.4), qb = Qp.clone().slerp(Qt, 0.75), pa = at(h, Qp, 'pelvis', 'spA'); this.set('spA', pa, qa); const pb = at(pa, qa, 'spA', 'spB'); this.set('spB', pb, qb); const pc = at(pb, qb, 'spB', 'chest'); this.set('chest', pc, Qt);
    this.torso.position.copy(pc); this.torso.quaternion.copy(Qt);
    const Qh = euler([tilt[0] * 0.4 + headTilt[0], tilt[1] * 0.75 + headTilt[1], tilt[2] * 0.6 + headTilt[2]]), qn = Qt.clone().slerp(Qh, 0.5), pn = at(pc, Qt, 'chest', 'neck'), ph = at(pn, qn, 'neck', 'head'); this.set('neck', pn, qn); this.set('head', ph, Qh); this.head.position.copy(ph); this.head.quaternion.copy(Qh); this.tail(ph, Qh, dt);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, K = SIDE[i], L = this.L[i], n = (b) => b + K, hd = V(...hands[i]), ep = V(...elbows[i]), cl = at(pc, Qt, 'chest', n('clav')), s0 = at(cl, Qt, n('clav'), n('ua1')), d = dif(hd, s0).applyQuaternion(Qt.clone().invert()).divideScalar(L.up + L.lo);
      const qc = Qt.clone().multiply(euler([0, -s * clamp(d.z - 0.35, -0.3, 0.7) * 0.42, s * clamp(d.y + 0.15, 0, 1) * 0.42])), sh = at(cl, qc, n('clav'), n('ua1')); this.set(n('clav'), cl, qc);
      const el = bend(sh, hd, L.up, L.lo + 0.07, ep), dl = dif(hd, el).normalize(), wr = el.clone().addScaledVector(dl, L.lo), dir = dif(el, sh).normalize(), ed = dif(el, sh.clone().add(hd).multiplyScalar(0.5)), pe = ed.length() > 0.03 ? ed : ep;
      const qu = basis(dir, pe).multiply(L.b0), sw = Q().setFromUnitVectors(L.ad.clone().applyQuaternion(qc), dir).multiply(qc), ql = basis(dl, pe).multiply(L.b1), qw = Q().setFromAxisAngle(dl, roll[i]).multiply(ql);
      this.set(n('ua1'), sh, sw.slerp(qu, 0.35)); this.set(n('ua2'), sh, qu); this.set(n('la1'), el, ql); this.set(n('la2'), el, ql.clone().slerp(qw, 0.6)); this.set(n('hand'), wr, qw); this.hand[i].position.copy(hd); this.hand[i].quaternion.copy(basis(dl, pe));
      const hp = at(h, Qp, 'pelvis', n('ul1')), an = V(...feet[i]); an.y += J[n('foot')].y - 0.05; an.z -= 0.04; const kp = V(...knees[i]), kn = bend(hp, an, L.th, L.sh, kp), kd = dif(kn, hp).normalize(), q1 = basis(kd, kp).multiply(L.b2), q2 = basis(dif(an, kn), kp).multiply(L.b3), s1 = Q().setFromUnitVectors(L.ld.clone().applyQuaternion(Qp), kd).multiply(Qp);
      this.set(n('ul1'), hp, s1.slerp(q1, 0.4)); this.set(n('ul2'), hp, q1); this.set(n('ll'), kn, q2); const up = clamp((feet[i][1] - 0.06) / 0.28, 0, 0.8), qf = euler([0, s * 0.1, 0]).slerp(q2, up); this.set(n('foot'), an, qf); this.set(n('toe'), at(an, qf, n('foot'), n('toe')), qf); this.foot[i].position.copy(an); this.foot[i].quaternion.copy(qf);
    }
  }
  // queue de cheval : suit la tête avec un peu de retard
  tail(ph, Qh, dt) {
    const J = this.H.J, r = dif(J.tail, J.head).applyQuaternion(Qh).add(ph); if (!this.parts.hair || !LOOK[this.id].hair.includes('pony')) { this.set('tail', r, Qh); return; }
    const w = r.clone().add(this.g.position), rest = w.clone().add(V(0, -0.24, -0.09).applyQuaternion(Qh)); if (!this.tp || this.tp.distanceTo(w) > 0.7) { this.tp = rest.clone(); this.tv.set(0, 0, 0); }
    const gy = Math.cos(this.g.rotation.y) < 0 ? -1 : 1; rest.x = w.x + (rest.x - w.x) * gy; rest.z = w.z + (rest.z - w.z) * gy; this.tv.addScaledVector(dif(rest, this.tp), dt * 90).multiplyScalar(Math.exp(-7 * dt)); this.tp.addScaledVector(this.tv, dt); const d = dif(this.tp, w).normalize(); d.x *= gy; d.z *= gy; const lo = d.clone().applyQuaternion(Qh.clone().invert()); lo.z = Math.min(lo.z, -0.12); d.copy(lo.normalize()).applyQuaternion(Qh); this.set('tail', r, Q().setFromUnitVectors(V(0, -0.24, -0.09).normalize().applyQuaternion(Qh), d).multiply(Qh)); void ID;
  }
  dispose() { this.sk.dispose(); }
}

// ---------- public ---------- de vraies personnes, photographiées une fois en plusieurs poses puis plantées en nombre dans les gradins
let shots = null;
const POSES = [
  { hands: [[-0.26, 0.86, 0.06], [0.26, 0.86, 0.06]] }, { hands: [[-0.06, 1.28, 0.3], [0.07, 1.3, 0.3]], elbows: [[-1, -0.7, 0.1], [1, -0.7, 0.1]] },
  { hands: [[-0.34, 1.92, 0.05], [0.34, 1.95, 0.05]], hip: [0, 0.95, 0] }, { hands: [[-0.2, 0.95, 0.15], [0.36, 1.93, 0.08]], tilt: [0, 0, -0.06] },
];
function shoot(stage) {
  if (shots) return shots; const CW = stage.hi ? 256 : 128, CH = CW * 2, r = stage.r, W = CW * 8, H = CH * 4, t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.55, 0.55, 2.2, 0, 0.1, 10); cam.position.set(0, 0, 5);
  s.add(new THREE.HemisphereLight('#dfe9ff', '#8c7f78', 2.1)); const d = new THREE.DirectionalLight('#fff1dc', 2.6); d.position.set(1.5, 4, 3); s.add(d);
  const kits = [['pub1', '#c23b32'], ['pub2', '#e8e4da'], ['pub3', '#2d5fa8'], ['pub4', '#e0b02c'], ['pub1', '#39424e'], ['pub2', '#2f8a78'], ['pub3', '#ececec'], ['pub4', '#a8487e']], tm = r.toneMapping, ac = r.autoClear, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), pt = r.getRenderTarget(); r.toneMapping = THREE.NoToneMapping; r.setClearColor(0, 0); r.setRenderTarget(t); r.clear(); r.autoClear = false;
  kits.forEach(([id, col], i) => { const p = new Person(id, { top: plainCloth(col), bottom: plainCloth(i % 3 ? '#2c3a55' : '#4a4640') }); p.g.rotation.y = (i % 3 - 1) * 0.25; s.add(p.g); p.mood(i % 4 ? 'smile' : 'ok'); POSES.forEach((o, j) => { for (let k = 0; k < 30; k++) p.live(0.05); p.nextBlink = 3; p.pose(o); t.viewport.set(i * CW, j * CH, CW, CH); t.scissor.set(i * CW, j * CH, CW, CH); t.scissorTest = true; r.setRenderTarget(t); r.render(s, cam); }); s.remove(p.g); p.dispose(); });
  t.scissorTest = false; t.viewport.set(0, 0, W, H); r.setRenderTarget(pt); r.toneMapping = tm; r.autoClear = ac; r.setClearColor(cc, ca); return (shots = t);
}
export class Crowd {
  // at : liste de [x, y, z] (pieds) ; light : couleur de l'éclairage du lieu
  constructor(world, stage, at, { light = '#ffffff', size = 1 } = {}) {
    const t = shoot(stage), g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1.1, 2.2).translate(0, 1.1, 0); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.instanceCount = at.length;
    g.setAttribute('ip', new THREE.InstancedBufferAttribute(new Float32Array(at.flat()), 3)); g.setAttribute('iv', new THREE.InstancedBufferAttribute(new Float32Array(at.flatMap(() => [Math.floor(Math.random() * 8), Math.random(), rnd(0.9, 1.06) * size, rnd(0.72, 1.08)])), 4));
    const f = world.scene.fog, u = this.u = { t: { value: t.texture }, time: { value: 0 }, ex: { value: 0.2 }, lit: { value: new THREE.Color(light) }, fc: { value: f ? f.color : new THREE.Color() }, fr: { value: new THREE.Vector2(f ? f.near : 1e5, f ? f.far : 1e6) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, alphaToCoverage: true, vertexShader: `attribute vec3 ip; attribute vec4 iv; uniform float time, ex; varying vec2 vU; varying float vF, vL; float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
      void main() { float ph = iv.y * 17.0, sl = floor(time * (1.1 + iv.y * 0.7) + ph), r = h(sl + ph * 3.1), row = r < ex ? 1.0 + floor(h(sl * 1.7 + ph) * 2.99) : 0.0; vec3 c = ip; vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - c)); float s = h(ph) < 0.5 ? -1.0 : 1.0; c += rt * position.x * iv.z * s; c.y += position.y * iv.z + (row > 1.5 ? abs(sin(time * 6.0 + ph)) * 0.16 * ex : 0.0);
      vU = vec2((iv.x + uv.x) / 8.0, (row + uv.y) / 4.0); vL = iv.w; vec4 q = viewMatrix * vec4(c, 1.0); vF = -q.z; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying vec2 vU; varying float vF, vL; uniform sampler2D t; uniform vec3 lit, fc; uniform vec2 fr; void main() { vec4 c = texture2D(t, vU); if (c.a < 0.35) discard; gl_FragColor = vec4(mix(c.rgb / c.a * lit * vL, fc, smoothstep(fr.x, fr.y, vF)), smoothstep(0.35, 0.65, c.a));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); m.userData.own = true; const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; world.add(o);
  }
  update(dt, ex) { this.u.time.value += dt; this.u.ex.value += (ex - this.u.ex.value) * Math.min(1, dt * 3); }
}
void once;
