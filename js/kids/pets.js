// Les bébés animaux : un petit animal vient voir l'enfant, qui le caresse. Quand son cœur est plein, il repart content et
// un autre arrive. Si l'enfant saute, l'animal s'enfuit (c'est rigolo, on ne perd rien) et un autre vient.
import { KidScene3D } from './ar.js';
import { gameById } from '../games.js';
import { THREE, V, clamp, damp } from '../teens/engine.js';
import { Furry, SPECIES, prepare } from './furry.js';
import { drawEmoji } from '../draw.js';
import { rand } from '../fx.js';

const DIST = 2.4, SIZE = 1.18, LOVE = 5;          // distance de l'animal, taille, secondes de caresses pour remplir le cœur
const CRY = {
  miaou: (s, k) => s.tone({ type: 'sawtooth', f0: 620 * k, f1: 420 * k, dur: 0.55, vol: 0.13, attack: 0.12, vibrato: 18, vibratoRate: 7, filter: { type: 'bandpass', freq: 1500, q: 1.6 } }),
  ouaf: (s, k) => { for (const a of [0, 0.22]) { s.tone({ type: 'sawtooth', f0: 520 * k, f1: 230 * k, dur: 0.13, vol: 0.2, at: a, filter: { type: 'lowpass', freq: 1500, q: 2 } }); s.noise({ dur: 0.07, vol: 0.12, f0: 900, at: a }); } },
  pouic: (s, k) => { for (const a of [0, 0.12, 0.24]) s.tone({ type: 'sine', f0: 1500 * k, f1: 1900 * k, dur: 0.08, vol: 0.09, at: a }); },
  kai: (s, k) => { for (const a of [0, 0.18, 0.34]) s.tone({ type: 'triangle', f0: 900 * k, f1: 640 * k, dur: 0.13, vol: 0.16, at: a, vibrato: 40, vibratoRate: 22 }); },
  gron: (s, k) => s.tone({ type: 'sawtooth', f0: 210 * k, f1: 290 * k, dur: 0.5, vol: 0.17, attack: 0.08, vibrato: 14, vibratoRate: 16, filter: { type: 'lowpass', freq: 900, q: 2 } }),
  piou: (s, k) => { for (const a of [0, 0.17, 0.34, 0.46]) s.tone({ type: 'sine', f0: 3100 * k, f1: 2300 * k, dur: 0.09, vol: 0.1, at: a }); },
};

export class PetsScene extends KidScene3D {
  constructor(app) { super(app, gameById('pets')); this.duration = 95; this.showHands = false; this.coach = false; }

  start() {
    const w = this.newWorld({ fov: 35, sun: [-3, 5, 5] }); w.sun.castShadow = false; w.fine = (devicePixelRatio || 1) < 1.4 ? 1.4 : 1;
    w.camera.position.set(0, 0.62, DIST); w.camera.lookAt(0, 0.52, 0); w.camera.updateMatrixWorld();
    this.buddies = []; this.host = 'lapine'; this.pet = null; this.hearts = []; this.bag = []; this.side = Math.random() < 0.5 ? -1 : 1; this.jbase = null; this.wait = 0.8; this.purr = 0; this.fled = 0; this.n = 0;
    this.meadow(); this.next = this.draw1(); this.app.say('pets_intro');
  }
  exit() { this.pet?.f.dispose(); this.pet = null; super.exit(); }
  draw1() { if (!this.bag.length) { this.bag = Object.keys(SPECIES).sort(() => Math.random() - 0.5); if (this.bag[0] === this.last) this.bag.push(this.bag.shift()); } return this.last = this.bag.shift(); }

  // bande d'herbe au premier plan : l'animal marche dedans
  meadow() {
    const w = this.world, own = (m) => { m.userData.own = true; return m; };
    const N = 9000, g = new THREE.InstancedBufferGeometry(), P = [], H = [], I = []; for (let i = 0; i <= 3; i++) { const u = i / 3, k = (1 - u) * 0.0042 + 0.0003; P.push(-k, u, 0, k, u, 0); H.push(u, u); if (i < 3) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const o = new Float32Array(N * 4), q = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const z = i < 2200 ? rand(-0.46, -0.2) : -0.42 + Math.pow(Math.random(), 0.8) * 1.75; o.set([rand(-2.3, 2.3), z, rand(0.04, 0.105) * (z < -0.3 ? 1.25 : 1), rand(0, 6.28)], i * 4); q.set([Math.random(), rand(-1, 1), rand(-1, 1)], i * 3); }
    g.setAttribute('ofs', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('rnd', new THREE.InstancedBufferAttribute(q, 3)); g.instanceCount = N;
    this.grass = own(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: { value: 0 }, foot: { value: V(9, 0, 0) } }, vertexShader: `
      attribute vec4 ofs; attribute vec3 rnd; uniform float time; uniform vec3 foot; varying float vU, vR, vS;
      void main() { float u = position.y, c = cos(ofs.w), s = sin(ofs.w); vec2 b = ofs.xy - foot.xz; float d = exp(-dot(b, b) * 26.0); vec3 p = vec3(ofs.x + position.x * c * 1.6, 0.0, ofs.y + position.x * s);
        vec2 l = rnd.yz * 0.42 + vec2(sin(time * 1.4 + ofs.x * 5.0 + ofs.y * 3.0) * 0.16, 0.0) + normalize(b + 0.001) * d * 0.8; p.xz += l * u * u * ofs.z; p.y = u * ofs.z * (1.0 - 0.35 * d); vU = u; vR = rnd.x; vS = d; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying float vU, vR, vS; void main() { vec3 a = mix(vec3(0.018, 0.06, 0.012), mix(vec3(0.12, 0.34, 0.035), vec3(0.3, 0.44, 0.06), vR), vU); gl_FragColor = vec4(a * (1.0 - 0.45 * vS * (1.0 - vU)) * 1.15, 1.0);
      #include <colorspace_fragment>
      }` }));
    const m = new THREE.Mesh(g, this.grass); m.frustumCulled = false; w.add(m);
    const soil = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.7), own(new THREE.MeshBasicMaterial({ color: '#2c4a18' }))); soil.rotation.x = -Math.PI / 2; soil.position.set(0, 0, 0.46); w.add(soil);
    // pâquerettes
    const fl = new THREE.Group(), pe = own(new THREE.MeshLambertMaterial({ color: '#fffdf5', side: THREE.DoubleSide })), he = own(new THREE.MeshLambertMaterial({ color: '#f5b921' })), pg = new THREE.CircleGeometry(0.0075, 8), hg = new THREE.SphereGeometry(0.0062, 10, 8); pg.scale(0.55, 1, 1).translate(0, 0.012, 0);
    for (let i = 0; i < 16; i++) { const d = new THREE.Group(); for (let k = 0; k < 11; k++) { const e = new THREE.Mesh(pg, pe); e.rotation.z = k * 0.571; d.add(e); } const e = new THREE.Mesh(hg, he); e.scale.z = 0.6; d.add(e); d.position.set(rand(-1.4, 1.4), rand(0.075, 0.11), rand(-0.2, 0.9)); d.rotation.set(rand(-0.9, -0.3), rand(-0.5, 0.5), 0); fl.add(d); } w.add(fl);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(5,12,2,.75)'); gr.addColorStop(1, 'rgba(5,12,2,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.sh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), own(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }))); this.sh.rotation.x = -Math.PI / 2; this.sh.visible = false; w.add(this.sh);
  }
  half() { return DIST * Math.tan(35 * Math.PI / 360) * this.app.W / this.app.H; }
  // à portée de main, à côté de l'enfant
  spot(side) { const { W, H } = this.app, b = this.app.body, sm = b.shoulderMid(), sw = b.present ? b.sw : H * 0.15; return this.at(clamp((sm?.x ?? W / 2) + side * sw * 1.65, W * 0.17, W * 0.83), H / 2, DIST).x; }
  arrive() {
    const id = this.next; this.next = null; const f = new Furry(id); this.side *= -1; f.g.scale.setScalar(SIZE * (SPECIES[id].scale || 1)); this.world.add(f.g);
    this.pet = { f, id, side: this.side, x: this.side * (this.half() + 0.55), z: 0, ry: -this.side * Math.PI / 2, st: 'in', t: 0, love: 0, touch: 0, to: this.spot(this.side), sp: 0, idle: 0 }; this.n++;
    this.app.say('pets_' + id); this.cry(1.1);
  }
  cry(k = 1) { const S = SPECIES[this.pet.id]; CRY[S.voice](this.app.sound, k * rand(0.94, 1.06)); this.pet.mouth = 0.4; }

  step(dt) {
    const app = this.app, { W, H } = app, P = this.pet; this.grass.uniforms.time.value = this.t;
    if (this.next === null) this.next = this.draw1(); const ready = prepare(this.next, P ? 3 : 12);
    // finesse des poils selon la taille à l'écran (sinon l'image grésille)
    if (P) P.f.mat.uniforms.dens.value = clamp(this.size(SIZE, DIST) * (this.stage.pr || 1) / 2.9, 170, 330);
    const jump = this.jumped();
    if (!P) { this.wait -= dt; if (this.wait <= 0 && ready && !this.ending) this.arrive(); this.sh.visible = false; this.fly(dt); return; }
    P.t += dt; P.mouth = Math.max(0, (P.mouth || 0) - dt); const f = P.f;
    if (jump && (P.st === 'stay' || P.st === 'in' && P.t > 1)) { P.st = 'flee'; P.t = 0; P.dir = Math.sign(P.x) || P.side; this.cry(1.35); app.sound.boing(); app.say('pets_flee', { key: 'flee', gap: 3 }); this.fled++; }
    // caresses : une main posée sur l'animal
    const head = f.headAt(V()), body = f.bodyAt(V()), qh = { ...this.px(head) }, qb = { ...this.px(body) }, rh = this.size(0.17 * SIZE, DIST), rb = this.size(0.2 * SIZE, DIST); let hand = null;
    if (P.st === 'stay') for (const h of app.body.hands()) { const d = Math.min(Math.hypot(h.x - qh.x, h.y - qh.y) / (rh + h.r * 0.5), Math.hypot(h.x - qb.x, h.y - qb.y) / (rb + h.r * 0.4)); if (d < 1 && (!hand || d < hand.d)) hand = { d, h }; }
    P.touch = damp(P.touch, hand ? (P.act > 0.55 ? 1 : 0.3) : 0, hand ? 7 : 3, dt);
    if (hand) {
      // il faut vraiment bouger la main : un bras qui pend à côté de l'animal ne compte pas
      const h = hand.h; P.act = damp(P.act || 0, h.speed / app.body.sw, 5, dt); const mv = P.act > 0.55; if (mv) { P.love = Math.min(1, P.love + dt / LOVE); P.idle = 0; } else P.idle += dt; const at = this.at(h.x, h.y, DIST - 0.12); f.touch(at, clamp(h.vx / 500, -1, 1), clamp(-h.vy / 500, -1, 1));
      P.hx = h.x; this.purr -= dt; if (this.purr <= 0) { this.purr = 0.52; app.sound.tone({ type: 'sawtooth', f0: 27, f1: 24, dur: 0.5, vol: 0.32, attack: 0.1, filter: { type: 'lowpass', freq: 190, q: 1 } }); if (Math.random() < 0.14) this.cry(1); }
      if (Math.random() < dt * (mv ? 5 : 0.3)) this.hearts.push({ x: h.x + rand(-20, 20), y: h.y - 20, vy: -H * rand(0.12, 0.22), s: H * rand(0.03, 0.055), t: 0, ph: rand(0, 6) });
      if (P.love >= 1) { P.st = 'happy'; P.t = 0; this.score++; app.sound.sparkle(); this.cry(1.2); app.say('pets_happy', { key: 'happy', gap: 2 }); app.fx.burst(qh.x, qh.y, { n: 34, colors: ['#FF5F8A', '#FFB3CB', '#FFD23F', '#fff'], speed: 480, size: 9, gravity: 220, shape: 'star' }); for (let i = 0; i < 12; i++) this.hearts.push({ x: qh.x + rand(-rh, rh), y: qh.y + rand(-rh, rh), vy: -H * rand(0.15, 0.35), s: H * rand(0.04, 0.08), t: -rand(0, 0.5), ph: rand(0, 6) }); }
    } else { f.touch(null); P.act = 0; P.idle += dt; }
    { if (P.st === 'stay' && P.idle > 7) { P.idle = 0; this.cry(1); app.say('pets_call', { key: 'call', gap: 9, interrupt: false }); } }
    if (P.st === 'stay' && P.t > 22 && P.love < 0.05) { P.st = 'out'; P.t = 0; P.dir = P.side; }      // pas de caresse : il laisse la place à un autre
    // déplacements
    let want = 0, face = -clamp(P.x * 0.25, -0.4, 0.4) - P.side * 0.42, speed = 0, dir = 0;
    if (P.st === 'in') { const d = P.to - P.x; dir = Math.sign(d); speed = Math.min(0.75, 0.2 + Math.abs(d) * 1.4); if (Math.abs(d) < 0.03) { P.st = 'stay'; P.t = 0; speed = 0; this.cry(1); } }
    else if (P.st === 'stay') { P.follow = (P.follow || 0) + dt; if (P.follow > 1.5 && !hand) { P.follow = 0; const s = this.spot(P.side); if (Math.abs(s - P.x) > 0.42) { P.to = s; P.st = 'in'; P.t = 0; } } }
    else if (P.st === 'happy') { if (P.t > 2.2) { P.st = 'out'; P.t = 0; P.dir = P.side; } }
    else { dir = P.dir; speed = P.st === 'flee' ? (P.t < 0.32 ? 0 : 2.3) : 0.8; if (Math.abs(P.x) > this.half() + 0.6) { f.dispose(); this.pet = null; this.wait = 0.4; this.fly(dt); return; } }
    P.sp = damp(P.sp, speed, 9, dt); if (dir) { P.x += dir * P.sp * dt; if (P.sp > 0.12 || P.st === 'flee') face = dir * Math.PI / 2 * 0.86; } want = face;
    P.ry = damp(P.ry, want, P.st === 'flee' ? 12 : 5, dt); const hop = P.st === 'flee' && P.t < 0.32 ? Math.sin(P.t / 0.32 * Math.PI) * 0.16 : 0;
    f.g.position.set(P.x, hop, P.z); f.g.rotation.y = P.ry; this.sh.visible = true; this.sh.position.set(P.x, 0.012, P.z - 0.02); this.sh.rotation.z = P.ry; this.grass.uniforms.foot.value.set(P.x, 0, P.z);
    // regard : vers la main si elle est proche, sinon vers l'enfant à l'écran
    const near = hand ? hand.h : null, sm = app.body.shoulderMid(), tx = near ? near.x : sm ? sm.x : W / 2, ty = near ? near.y : H * 0.35; let look = null; if (P.st !== 'flee' && P.st !== 'out') look = { x: clamp((tx - qh.x) / W * 2 - P.ry * 0.75, -0.75, 0.75), y: clamp((qh.y - ty) / H * 0.7, -0.15, 0.3) };
    f.update(dt, { speed: P.sp * 1.5, look, pet: P.touch, joy: P.st === 'happy' ? 1 : 0, lean: hand ? clamp((hand.h.x - qh.x) / rh, -1, 1) * -P.touch : 0, open: P.mouth > 0 ? 1 : 0 });
    P.top = { x: qh.x, y: qh.y - rh * 1.5 }; this.fly(dt); this.world.update(dt);
  }
  fly(dt) { for (const h of this.hearts) { h.t += dt; if (h.t > 0) { h.y += h.vy * dt; h.x += Math.sin(h.t * 4 + h.ph) * 30 * dt; } } this.hearts = this.hearts.filter(h => h.t < 1.4); }

  render(ctx) {
    const { W, H } = this.app, P = this.pet;
    for (const h of this.app.body.hands()) { const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.fill(); if (!P || P.touch < 0.3) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.6, 0, 7); ctx.stroke(); } }
    for (const h of this.hearts) if (h.t > 0) drawEmoji(ctx, '❤️', h.x, h.y, h.s, Math.sin(h.t * 5 + h.ph) * 0.25, Math.min(1, (1.4 - h.t) * 2));
    // cœur qui se remplit au-dessus de l'animal
    if (P?.top && (P.st === 'stay' || P.st === 'happy')) {
      const s = H * 0.075 * (1 + P.touch * 0.1 * Math.sin(this.t * 9)), x = clamp(P.top.x, s, W - s), y = Math.max(H * 0.19, P.top.y), path = () => { ctx.beginPath(); ctx.moveTo(0, s * 0.42); ctx.bezierCurveTo(-s * 0.75, -s * 0.08, -s * 0.4, -s * 0.62, 0, -s * 0.24); ctx.bezierCurveTo(s * 0.4, -s * 0.62, s * 0.75, -s * 0.08, 0, s * 0.42); ctx.closePath(); };
      ctx.save(); ctx.translate(x, y); path(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#FF4D7A'; const k = P.st === 'happy' ? 1 : P.love; ctx.fillRect(-s, s * 0.45 - s * k, s * 2, s); ctx.restore(); ctx.lineWidth = s * 0.09; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
      if (P.st === 'stay' && P.love < 0.02 && P.t > 1.5) { const a = this.t * 2.4; drawEmoji(ctx, '🖐️', P.top.x + Math.sin(a) * s * 0.9, P.top.y + s * 1.5, s * 0.95, Math.sin(a) * 0.2, 0.9); }
    }
  }
}
