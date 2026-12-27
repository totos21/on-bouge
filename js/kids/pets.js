// Les bébés animaux : l'enfant choisit un monde (Europe ou safari), puis un petit animal vient le voir avec une envie, montrée
// par une image : un câlin, un repas, un bain ou la balle ; au safari, un bain de boue, une douche ou des mouches à chasser. Quand il est content, il repart et un autre arrive. Si l'enfant saute, l'animal s'enfuit (c'est rigolo,
// on ne perd rien) et un autre vient. S'il ne se passe rien, l'animal se débrouille tout seul. À la fin : la photo de famille.
import { KidScene3D } from './ar.js';
import { gameById } from '../games.js';
import { THREE, V, clamp, damp } from '../teens/engine.js';
import { Furry, SPECIES, prepare } from './furry.js';
import { Food, Ball, Foam, MEAL } from './toys.js';
import { MONDES, BOUE, INVITES } from './savane.js';
import { MondeButton, SOL, decor, Flaque, splat, mouche, goutte } from './mondes.js';
import { drawEmoji } from '../draw.js';
import { rand } from '../fx.js';

const PI = Math.PI, DIST = 2.4, SIZE = 1.18, LOVE = 5;          // distance de l'animal, taille, secondes de caresses pour remplir le cœur
const CRY = {
  miaou: (s, k) => s.tone({ type: 'sawtooth', f0: 620 * k, f1: 420 * k, dur: 0.55, vol: 0.13, attack: 0.12, vibrato: 18, vibratoRate: 7, filter: { type: 'bandpass', freq: 1500, q: 1.6 } }),
  ouaf: (s, k) => { for (const a of [0, 0.22]) { s.tone({ type: 'sawtooth', f0: 520 * k, f1: 230 * k, dur: 0.13, vol: 0.2, at: a, filter: { type: 'lowpass', freq: 1500, q: 2 } }); s.noise({ dur: 0.07, vol: 0.12, f0: 900, at: a }); } },
  pouic: (s, k) => { for (const a of [0, 0.12, 0.24]) s.tone({ type: 'sine', f0: 1500 * k, f1: 1900 * k, dur: 0.08, vol: 0.09, at: a }); },
  kai: (s, k) => { for (const a of [0, 0.18, 0.34]) s.tone({ type: 'triangle', f0: 900 * k, f1: 640 * k, dur: 0.13, vol: 0.16, at: a, vibrato: 40, vibratoRate: 22 }); },
  gron: (s, k) => s.tone({ type: 'sawtooth', f0: 210 * k, f1: 290 * k, dur: 0.5, vol: 0.17, attack: 0.08, vibrato: 14, vibratoRate: 16, filter: { type: 'lowpass', freq: 900, q: 2 } }),
  piou: (s, k) => { for (const a of [0, 0.17, 0.34, 0.46]) s.tone({ type: 'sine', f0: 3100 * k, f1: 2300 * k, dur: 0.09, vol: 0.1, at: a }); },
};

Object.assign(CRY, {
  bee: (s, k) => s.tone({ type: 'sawtooth', f0: 520 * k, f1: 470 * k, dur: 0.6, vol: 0.13, attack: 0.05, vibrato: 45, vibratoRate: 13, filter: { type: 'bandpass', freq: 1300, q: 1.8 } }),
  mii: (s, k) => s.tone({ type: 'triangle', f0: 980 * k, f1: 760 * k, dur: 0.34, vol: 0.15, attack: 0.06, vibrato: 16, vibratoRate: 9 }),
  groin: (s, k) => { for (const a of [0, 0.17, 0.3]) { s.tone({ type: 'sawtooth', f0: 240 * k, f1: 170 * k, dur: 0.12, vol: 0.15, at: a, vibrato: 40, vibratoRate: 34, filter: { type: 'lowpass', freq: 1100, q: 3 } }); s.noise({ dur: 0.1, vol: 0.08, f0: 700, q: 2, at: a }); } },
  rou: (s, k) => s.tone({ type: 'sawtooth', f0: 330 * k, f1: 210 * k, dur: 0.6, vol: 0.16, attack: 0.1, vibrato: 20, vibratoRate: 19, filter: { type: 'bandpass', freq: 900, q: 1.4 } }),
  tchik: (s, k) => { for (const a of [0, 0.09, 0.18, 0.3]) s.tone({ type: 'square', f0: 2300 * k, f1: 1500 * k, dur: 0.04, vol: 0.06, at: a, filter: { type: 'lowpass', freq: 3500 } }); },
  coin: (s, k) => { for (const a of [0, 0.2, 0.36]) s.tone({ type: 'sawtooth', f0: 640 * k, f1: 520 * k, dur: 0.13, vol: 0.13, at: a, filter: { type: 'bandpass', freq: 1700, q: 2.6 } }); },
  barri: (s, k) => { s.tone({ type: 'sawtooth', f0: 420 * k, f1: 760 * k, dur: 0.22, vol: 0.12, attack: 0.05, vibrato: 30, vibratoRate: 28, filter: { type: 'bandpass', freq: 1300, q: 1.6 } }); s.tone({ type: 'sawtooth', f0: 780 * k, f1: 560 * k, dur: 0.5, vol: 0.13, at: 0.2, attack: 0.04, vibrato: 46, vibratoRate: 24, filter: { type: 'bandpass', freq: 1500, q: 1.4 } }); },
  meu: (s, k) => s.tone({ type: 'sawtooth', f0: 170 * k, f1: 225 * k, dur: 0.7, vol: 0.14, attack: 0.16, vibrato: 6, vibratoRate: 5, filter: { type: 'lowpass', freq: 620, q: 2 } }),
  hii: (s, k) => { for (let i = 0; i < 5; i++) s.tone({ type: 'sawtooth', f0: (980 - i * 90) * k, f1: (760 - i * 80) * k, dur: 0.1, vol: 0.11, at: i * 0.1, vibrato: 50, vibratoRate: 30, filter: { type: 'bandpass', freq: 1500, q: 1.5 } }); },
  couic: (s, k) => { for (const a of [0, 0.24]) s.tone({ type: 'triangle', f0: 620 * k, f1: 1120 * k, dur: 0.2, vol: 0.14, at: a, attack: 0.03, vibrato: 16, vibratoRate: 12 }); },
  ouh: (s, k) => { for (const [a, f] of [[0, 420], [0.17, 470], [0.34, 560], [0.5, 690]]) s.tone({ type: 'triangle', f0: f * k, f1: f * 1.25 * k, dur: 0.12, vol: 0.17, at: a, attack: 0.02 }); },
  cui: (s, k) => { for (const a of [0, 0.2, 0.42]) s.tone({ type: 'sine', f0: 1700 * k, f1: 1150 * k, dur: 0.13, vol: 0.12, at: a, vibrato: 60, vibratoRate: 16 }); },
});
// bruits des soins
const crunch = (s) => { s.noise({ dur: 0.07, vol: 0.3, f0: 1500 + Math.random() * 900, q: 1.5 }); s.noise({ dur: 0.05, vol: 0.22, f0: 900, q: 2, at: 0.06 }); }, gulp = (s) => s.tone({ type: 'sine', f0: 260, f1: 420, dur: 0.12, vol: 0.2 }), scrub = (s) => s.noise({ dur: 0.16, vol: 0.09, type: 'bandpass', f0: 2600, f1: 3600, q: 1.2 }), shutter = (s) => { s.noise({ dur: 0.04, vol: 0.5, type: 'highpass', f0: 2500 }); s.noise({ dur: 0.05, vol: 0.4, type: 'highpass', f0: 1800, at: 0.09 }); };
const squish = (s) => s.noise({ dur: 0.14, vol: 0.2, type: 'lowpass', f0: 700, f1: 260, q: 3 }), pluie = (s) => s.noise({ dur: 0.26, vol: 0.07, type: 'highpass', f0: 2300, q: 0.7 }), bzz = (s) => s.tone({ type: 'sawtooth', f0: 205, f1: 190, dur: 0.4, vol: 0.022, attack: 0.1, vibrato: 14, vibratoRate: 21 });
const WISH = { calin: null, manger: 1, bain: '🛁', balle: '⚽', douche: '🚿' }, DUST = [0.4, 0.235, 0.1], TRIPS = 2, NM = 5, shuffle = (l) => l.sort(() => Math.random() - 0.5);

export class PetsScene extends KidScene3D {
  constructor(app) { super(app, gameById('pets')); this.duration = 120; this.showHands = false; this.coach = false; }

  start(params = {}) {
    const w = this.newWorld({ fov: 35, sun: [-3, 5, 5] }); w.sun.castShadow = false; w.fine = (devicePixelRatio || 1) < 1.4 ? 1.4 : 1;
    w.camera.position.set(0, 0.62, DIST); w.camera.lookAt(0, 0.52, 0); w.camera.updateMatrixWorld();
    this.buddies = []; this.host = 'lapine'; this.pet = null; this.hearts = []; this.bag = []; this.side = Math.random() < 0.5 ? -1 : 1; this.jbase = null; this.wait = 0.8; this.purr = 0; this.fled = 0; this.n = 0; this.friends = []; this.seen = []; this.k = 0; this.last = null; this.food = this.ball = this.foam = this.photo = this.shower = this.flies = this.flaque = this.pick = null; this.picture = null; this.late = 0;
    if (MONDES[params.monde]) return this.go(params.monde);
    this.pick = { t: 0, said: 0, b: [new MondeButton('europe', 'Europe', () => this.go('europe')), new MondeButton('safari', 'Safari', () => this.go('safari'))] }; this.app.say('pets_choix');
  }
  // le monde est choisi : on plante le décor, le premier animal se prépare
  go(id) {
    const M = this.M = MONDES[this.monde = id]; if (this.pick) this.app.sound.sparkle(); this.pick = null; this.elapsed = 0; this.wait = 1.2; const e = shuffle([...M.envies]), i = e.indexOf('boue'); if (i > 1) [e[1], e[i]] = [e[i], e[1]]; this.todo = ['calin', ...e];
    this.meadow(); decor(this.world, id, this.half()); this.next = this.draw1(); this.app.say(id === 'safari' ? 'pets_safari' : 'pets_intro');
  }
  // l'enfant pose la main sur un des deux mondes ; s'il ne choisit pas, on part au hasard
  choose(dt) {
    const P = this.pick, { W, H } = this.app, r = Math.min(H * 0.23, W * 0.17); P.t += dt; P.b.forEach((b, i) => { Object.assign(b, { x: W * (i ? 0.77 : 0.23), y: H * 0.47, r }); }); if (P.t > 1) for (const b of P.b) { b.update(dt, this.app); if (!this.pick) return; }
    if (P.t - P.said > 12) { P.said = P.t; if (P.t > 30) return this.go(Math.random() < 0.5 ? 'europe' : 'safari'); this.app.say('pets_choix', { interrupt: false }); }
  }
  click(x, y) { this.pick?.b.some(b => b.click(x, y)); }
  exit() { this.drop(); this.pet?.f.dispose(); this.pet = null; this.photo?.L.forEach(o => o.f.dispose()); this.shells(22); this.photo = null; super.exit(); }
  drop() { this.food?.o.dispose(); this.ball?.o.dispose(); this.foam?.dispose(); this.flaque?.dispose(); this.food = this.ball = this.foam = this.flaque = this.shower = this.flies = null; }
  // épaisseur du pelage : moins de couches quand toute la famille est là
  shells(n) { for (const o of this.photo?.L || []) o.f.layers(n); }
  progress() { return Math.min(1, this.elapsed / this.duration); }
  isDone() { return !!this.photo && this.photo.t > 9.4; }
  // le prochain animal et son envie. La boue est pour ceux qui l'aiment ; le quatrième visiteur est un invité surprise.
  draw1() {
    const wish = this.todo.shift(), boue = wish === 'boue', later = this.todo.includes('boue'); if (!this.todo.length) this.todo = shuffle(['calin', ...this.M.envies]);
    if (!this.bag.length) { this.bag = shuffle([...this.M.animaux]); if (this.bag[0] === this.last) this.bag.push(this.bag.shift()); } this.k++; this.wish = wish; if (this.k === 4 && !boue || this.k === 5 && this.dodge) { this.dodge = false; return this.last = shuffle([...INVITES])[0]; } if (this.k === 4) this.dodge = true;
    let i = boue ? this.bag.findIndex(a => BOUE.includes(a)) : later ? this.bag.findIndex(a => !BOUE.includes(a)) : 0; if (i < 0 && boue) return this.last = shuffle(BOUE.filter(a => a !== this.last))[0]; i = Math.max(0, i); return this.last = this.bag.splice(i, 1)[0];
  }

  // bande d'herbe au premier plan : l'animal marche dedans
  meadow() {
    const w = this.world, S = SOL[this.monde], col = (c) => ({ value: V(...c) }), own = (m) => { m.userData.own = true; return m; };
    const N = 9000, g = new THREE.InstancedBufferGeometry(), P = [], H = [], I = []; for (let i = 0; i <= 3; i++) { const u = i / 3, k = (1 - u) * 0.0042 + 0.0003; P.push(-k, u, 0, k, u, 0); H.push(u, u); if (i < 3) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const o = new Float32Array(N * 4), q = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const z = i < 2200 ? rand(-0.46, -0.2) : -0.42 + Math.pow(Math.random(), 0.8) * 1.75; o.set([rand(-2.3, 2.3), z, rand(...S.h) * (z < -0.3 ? 1.25 : 1), rand(0, 6.28)], i * 4); q.set([Math.random(), rand(-1, 1), rand(-1, 1)], i * 3); }
    g.setAttribute('ofs', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('rnd', new THREE.InstancedBufferAttribute(q, 3)); g.instanceCount = N;
    this.grass = own(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: { value: 0 }, foot: { value: V(9, 0, 0) }, ca: col(S.a), cb: col(S.b), cc: col(S.c) }, vertexShader: `
      attribute vec4 ofs; attribute vec3 rnd; uniform float time; uniform vec3 foot; varying float vU, vR, vS;
      void main() { float u = position.y, c = cos(ofs.w), s = sin(ofs.w); vec2 b = ofs.xy - foot.xz; float d = exp(-dot(b, b) * 26.0); vec3 p = vec3(ofs.x + position.x * c * 1.6, 0.0, ofs.y + position.x * s);
        vec2 l = rnd.yz * 0.42 + vec2(sin(time * 1.4 + ofs.x * 5.0 + ofs.y * 3.0) * 0.16, 0.0) + normalize(b + 0.001) * d * 0.8; p.xz += l * u * u * ofs.z; p.y = u * ofs.z * (1.0 - 0.35 * d); vU = u; vR = rnd.x; vS = d; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 ca, cb, cc; varying float vU, vR, vS; void main() { vec3 a = mix(ca, mix(cb, cc, vR), vU); gl_FragColor = vec4(a * (1.0 - 0.45 * vS * (1.0 - vU)) * 1.15, 1.0);
      #include <colorspace_fragment>
      }` }));
    const m = new THREE.Mesh(g, this.grass); m.frustumCulled = false; w.add(m);
    const soil = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.7), own(new THREE.MeshBasicMaterial({ color: S.soil }))); soil.rotation.x = -Math.PI / 2; soil.position.set(0, 0, 0.46); w.add(soil);
    // pâquerettes
    const fl = new THREE.Group(), pe = own(new THREE.MeshLambertMaterial({ color: '#fffdf5', side: THREE.DoubleSide })), he = own(new THREE.MeshLambertMaterial({ color: '#f5b921' })), pg = new THREE.CircleGeometry(0.0075, 8), hg = new THREE.SphereGeometry(0.0062, 10, 8); pg.scale(0.55, 1, 1).translate(0, 0.012, 0);
    for (let i = 0; i < (this.monde === 'safari' ? 0 : 16); i++) { const d = new THREE.Group(); for (let k = 0; k < 11; k++) { const e = new THREE.Mesh(pg, pe); e.rotation.z = k * 0.571; d.add(e); } const e = new THREE.Mesh(hg, he); e.scale.z = 0.6; d.add(e); d.position.set(rand(-1.4, 1.4), rand(0.075, 0.11), rand(-0.2, 0.9)); d.rotation.set(rand(-0.9, -0.3), rand(-0.5, 0.5), 0); fl.add(d); } w.add(fl);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(5,12,2,.75)'); gr.addColorStop(1, 'rgba(5,12,2,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.sh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), own(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }))); this.sh.rotation.x = -Math.PI / 2; this.sh.visible = false; w.add(this.sh);
  }
  half() { return DIST * Math.tan(35 * Math.PI / 360) * this.app.W / this.app.H; }
  // à portée de main, à côté de l'enfant
  spot(side) { const { W, H } = this.app, b = this.app.body, sm = b.shoulderMid(), sw = b.present ? b.sw : H * 0.15; return this.at(clamp((sm?.x ?? W / 2) + side * sw * 1.65, W * 0.17, W * 0.83), H / 2, DIST).x; }
  arrive() {
    const id = this.next; this.next = null; const f = new Furry(id); this.side *= -1; f.g.scale.setScalar(SIZE * (SPECIES[id].scale || 1)); this.world.add(f.g);
    const wish = this.wish, U = f.mat.uniforms; this.seen.push(id);
    this.pet = { f, id, wish, trips: 0, eat: 0, side: this.side, x: this.side * (this.half() + 0.55), z: 0, ry: -this.side * Math.PI / 2, st: 'in', t: 0, love: 0, touch: 0, to: this.spot(this.side), sp: 0, idle: 0 }; this.n++;
    this.app.say('pets_' + id); this.cry(1.1);
    U.mudc.value.set(...(wish === 'douche' ? DUST : this.M.mud)); if (wish === 'douche') { U.mud.value = 1; this.shower = { L: [], x: 0, y: 0, on: 0, snd: 0 }; } if (wish === 'boue') { this.flaque = new Flaque(); this.flaque.o.position.set(this.pet.to, 0.06, 0.27); this.world.add(this.flaque.o); } if (wish === 'mouches') this.flies = Array.from({ length: NM }, (_, i) => ({ a: i * 1.9, k: rand(0.8, 1.3), out: 0, x: 0, y: -99, vx: 0, vy: 0, dir: 1 }));
    if (wish === 'bain') { U.mud.value = 1; this.foam = new Foam(f); } if (wish === 'balle') { this.ball = { o: new Ball(0.085), st: 'mouth', p: V(), v: V(), t: 0 }; this.world.add(this.ball.o.g); }
  }
  // l'animal est installé : il montre son envie
  ask() {
    const P = this.pet; if (P.asked) return; P.asked = true; if (P.wish !== 'calin') this.app.say('pets_' + P.wish, { interrupt: false });
    if (P.wish === 'manger') { const h = this.home(); this.food = { o: new Food(MEAL[P.id][0]), st: 'wait', x: h.x, y: h.y, s: 0, t: 0, key: null, lost: 0 }; this.world.add(this.food.o.g); this.app.sound.pop(); }
    if (P.wish === 'balle') this.serve();
  }
  // de l'autre côté de l'enfant, à hauteur de main
  home() { const p = this.px(V(this.spot(-this.pet.side), 0.5, 0)); return { x: p.x, y: this.app.H * 0.47 }; }
  serve() { const b = this.ball; b.st = 'ready'; b.t = 0; b.from = b.p.clone(); const { W } = this.app, sm = this.app.body.shoulderMid(), c = this.at(sm?.x ?? W / 2, this.app.H / 2, DIST).x; b.to = V(clamp(c - this.pet.side * 0.27, -this.half() + 0.2, this.half() - 0.2), 0.36, 0.14); }
  content(x, y, r, line) {
    const P = this.pet, app = this.app, H = app.H; P.st = 'happy'; P.t = 0; P.love = 1; this.score++; if (!this.friends.includes(P.id)) this.friends.push(P.id); app.sound.sparkle(); this.cry(1.2); app.say(line, { key: 'happy', gap: 2 }); app.fx.burst(x, y, { n: 34, colors: ['#FF5F8A', '#FFB3CB', '#FFD23F', '#fff'], speed: 480, size: 9, gravity: 220, shape: 'star' });
    for (let i = 0; i < 12; i++) this.hearts.push({ x: x + rand(-r, r), y: y + rand(-r, r), vy: -H * rand(0.15, 0.35), s: H * rand(0.04, 0.08), t: -rand(0, 0.5), ph: rand(0, 6) });
  }

  // ---------- donner à manger ----------
  feed(dt, qh, rh) {
    const F = this.food, P = this.pet, app = this.app, H = app.H; if (!F) return; F.t += dt; const hands = app.body.hands(), m = this.px(P.f.mouthAt(V())), R = H * 0.1; let on = null; F.s = damp(F.s, 1, 7, dt);
    if (P.st !== 'stay') { F.st = 'wait'; }
    else if (F.st === 'wait') { on = hands.find(h => Math.hypot(h.x - F.x, h.y - F.y) < h.r + R); if (on) { F.st = 'held'; F.key = on.key; F.lost = 0; P.idle = 0; app.sound.pop(); } else if (F.t > 17) F.st = 'auto'; }
    else if (F.st === 'held') { on = hands.find(h => h.key === F.key) || hands.find(h => Math.hypot(h.x - F.x, h.y - F.y) < h.r + R * 1.6); if (on) { F.key = on.key; F.lost = 0; P.idle = 0; } else if ((F.lost += dt) > 1) { F.st = 'wait'; F.t = 6; } }
    let tx, ty; if (F.st === 'held') { tx = on ? on.x : F.x; ty = on ? on.y - H * 0.02 : F.y; } else if (F.st === 'auto') { tx = m.x; ty = m.y; } else { const h = this.home(); tx = h.x; ty = h.y + Math.sin(this.t * 2.4) * H * 0.012; }
    const near = F.st !== 'wait' && Math.hypot(tx - m.x, ty - m.y) < rh * 1.2 + H * 0.07; if (near) { tx = m.x + (tx - m.x) * 0.12; ty = m.y + (ty - m.y) * 0.12; } const k = F.st === 'auto' ? 2.2 : near ? 11 : F.st === 'held' ? 16 : 5; F.x = damp(F.x, tx, k, dt); F.y = damp(F.y, ty, k, dt);
    P.eat = damp(P.eat, near && Math.hypot(F.x - m.x, F.y - m.y) < rh ? 1 : 0, 9, dt);
    if (P.eat > 0.6) { P.idle = 0; P.love = Math.min(1, P.love + dt / 2.8); F.bite = (F.bite || 0) - dt; if (F.bite <= 0) { F.bite = 0.36; F.o.kind === 'biberon' ? gulp(app.sound) : crunch(app.sound); P.mouth = 0.18; app.fx.burst(m.x, m.y, { n: 5, colors: { biberon: ['#fff'], carotte: ['#ff8a1c', '#ffb35c'], poisson: ['#a9cfe2', '#fff'], pomme: ['#fff3d0', '#d3222a'], bambou: ['#8cc84a'], miel: ['#ffb21c'], banane: ['#fff2b8', '#ffd83a'], pasteque: ['#ef3b4a', '#ff8a8a', '#2f8a3a'], acacia: ['#6fae34', '#86c24a'], foin: ['#e6c65a', '#c8c25a'], oeuf: ['#fff6dc', '#ffc93c'] }[F.o.kind] || ['#e8c07a', '#fff0c8'], speed: 170, size: 6, gravity: 700 }); } }
    const ang = this.at(F.x, F.y, DIST - 0.42), g = F.o.g, dir = Math.sign(m.x - F.x) || 1, tilt = clamp((Math.abs(m.x - F.x) / H) * 3, 0, 1); g.position.copy(ang); g.scale.setScalar(1.25 * F.s * (F.o.kind === 'biberon' ? 1 : 1 - P.love * 0.72)); const flat = F.o.kind === 'poisson'; g.rotation.set(0.15, flat ? (dir > 0 ? PI : 0) + Math.sin(this.t * 1.6) * 0.25 : Math.sin(this.t * 1.3) * 0.5, flat ? Math.sin(this.t * 2) * 0.12 : F.st === 'wait' ? Math.sin(this.t * 1.8) * 0.15 : -dir * (P.eat > 0.3 ? 1.15 : 0.5 + 0.3 * tilt));
    if (P.love >= 1 && P.st === 'stay') { F.o.dispose(); this.food = null; P.eat = 0; this.content(qh.x, qh.y, rh, 'pets_miam'); }
  }
  // ---------- jouer à la balle ----------
  play(dt, qh, rh) {
    const b = this.ball, P = this.pet, app = this.app, g = b?.o.g; if (!b) return; b.t += dt; const r = b.o.r;
    if (b.st === 'mouth') { P.f.mouthAt(b.p); b.p.x += Math.sin(P.ry) * r * 0.75; b.p.z += Math.cos(P.ry) * r * 0.75; b.p.y -= r * 0.15; }
    else if (b.st === 'ready') {
      const k = Math.min(1, b.t / 0.6); if (k < 1) { b.p.lerpVectors(b.from, b.to, k); b.p.y += Math.sin(k * PI) * 0.22; } else b.p.set(b.to.x, b.to.y + Math.abs(Math.sin((b.t - 0.6) * 3)) * 0.07, b.to.z); g.rotation.x += dt * 1.5; g.rotation.z += dt * 0.8;
      const q = this.px(b.p), R = this.size(r, DIST - b.p.z); let hit = null; if (k >= 1 && P.st === 'stay') for (const h of app.body.hitters) if ((h.kind === 'hand' || h.kind === 'foot') && Math.hypot(h.x - q.x, h.y - q.y) < R + h.r * 0.9 && (h.mouse || h.speed > app.body.sw * 0.55)) hit = h;
      if (hit || (b.t > 15 && P.st === 'stay')) { const s = hit && Math.abs(hit.vx) > app.body.sw * 0.6 ? Math.sign(hit.vx) : -P.side, h = this.half() - 0.2, x = clamp(b.p.x + s * rand(0.55, 0.8), -h, h); b.st = 'fly'; b.t = 0; b.v.set((x - b.p.x) / 0.95, 1.9, 0); P.st = 'fetch'; P.t = 0; P.idle = 0; app.sound.boing(); app.fx.burst(q.x, q.y, { n: 12, colors: ['#FFD23F', '#fff', '#5CC8FF'], speed: 320, size: 7, gravity: 300, shape: 'star' }); }
    } else { b.v.y -= 5.2 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < r) { b.p.y = r; if (b.v.y < -0.4) app.sound.tone({ type: 'sine', f0: 210, f1: 130, dur: 0.09, vol: 0.2 }); b.v.y *= -0.55; b.v.x *= 0.6; } const h = this.half() - 0.12; if (Math.abs(b.p.x) > h) { b.p.x = clamp(b.p.x, -h, h); b.v.x *= -0.4; } g.rotation.z -= b.v.x / r * dt; }
    g.position.copy(b.p); void qh; void rh;
  }

  // ---------- la douche : la main au-dessus de l'animal fait tomber l'eau ----------
  wash(dt, qb, rb) {
    const S = this.shower, P = this.pet, app = this.app, H = app.H, U = P.f.mat.uniforms; if (!S) return; let src = null; const foot = this.px(V(P.x, 0.02, 0)).y;
    if (P.st === 'stay' && P.asked) { const h = app.body.hands().find(h => Math.abs(h.x - qb.x) < rb * 1.9 + h.r && h.y < qb.y + rb * 0.5); if (h) src = { x: h.x, y: h.y + h.r * 0.3 }; else if (P.t > 17 && P.idle > 5 || S.auto) { S.auto = true; src = { x: qb.x + Math.sin(this.t * 1.3) * rb * 0.5, y: Math.max(H * 0.17, P.top.y - H * 0.13) }; } if (h) S.auto = false; }
    S.on = src ? 1 : 0; if (src) { S.x = src.x; S.y = src.y; P.idle = S.auto ? P.idle : 0; P.love = Math.min(1, P.love + dt / 4.6); P.touch = damp(P.touch, 0.55, 5, dt); S.n = (S.n || 0) + dt * 75; while (S.n > 1) { S.n--; S.L.push({ x: src.x + rand(-1, 1) * H * 0.045, y: src.y, vx: rand(-1, 1) * H * 0.07 + (qb.x - src.x) * 0.9, vy: H * rand(0.25, 0.4), s: H * rand(0.0045, 0.0085), end: rand(Math.min(qb.y, foot - 5), foot) }); } if ((S.snd -= dt) <= 0) { S.snd = 0.17; pluie(app.sound); } if (P.love >= 1) { P.st = 'shake'; P.t = 0; app.sound.whoosh(); } }
    for (const d of S.L) { d.vy += H * 1.9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > d.end) { d.dead = true; if (Math.random() < 0.13) app.fx.burst(d.x, d.y, { n: 2, colors: ['#d8f1ff', '#9fdcff'], speed: 120, size: 4, gravity: 700 }); } } S.L = S.L.filter(d => !d.dead); U.mud.value = P.st === 'happy' || P.st === 'out' || P.st === 'shake' ? 0 : Math.max(0, 1 - P.love * 1.05);
  }
  // ---------- les mouches : la main qui s'approche les fait partir ----------
  buzz(dt, qh, qb, rh, rb) {
    const L = this.flies, P = this.pet, app = this.app, H = app.H; if (!L) return; let n = 0, live = P.st === 'stay' && P.asked; const cx = (qh.x + qb.x) / 2, cy = (qh.y + qb.y) / 2, ry = Math.abs(qb.y - qh.y) / 2 + rh * 0.75; P.fly = (P.fly || 0) + dt;
    for (const f of L) {
      if (f.out) { f.out += dt; f.x += f.vx * dt; f.y += f.vy * dt; n++; continue; } f.a += dt * f.k * 1.5; const tx = cx + Math.cos(f.a) * rb * 1.15 + Math.sin(f.a * 5.3) * rb * 0.16, ty = cy + Math.sin(f.a * 1.37 + 1) * ry + Math.cos(f.a * 6.1) * rb * 0.14; f.dir = Math.sin(f.a) > 0 ? -1 : 1; if (f.y < -90) { f.x = tx; f.y = ty; } f.x = damp(f.x, tx, 7, dt); f.y = damp(f.y, ty, 7, dt);
      if (!live) continue; const h = app.body.hands().find(h => Math.hypot(h.x - f.x, h.y - f.y) < h.r * 0.85 + H * 0.045), alone = !h && P.t > 15 && P.fly > 6; if (h || alone) { P.fly = 0; P.idle = 0; f.out = 0.001; const a = h ? Math.atan2(f.y - h.y - H * 0.05, f.x - h.x) : -PI / 2; f.vx = Math.cos(a) * H * 0.75; f.vy = Math.min(-H * 0.45, Math.sin(a) * H * 0.75); f.dir = Math.sign(f.vx) || 1; app.sound.tone({ type: 'sawtooth', f0: 260, f1: 620, dur: 0.28, vol: 0.05, vibrato: 20, vibratoRate: 24 }); app.sound.pop(); app.fx.burst(f.x, f.y, { n: 8, colors: ['#FFD23F', '#fff'], speed: 240, size: 6, gravity: 100, shape: 'star' }); }
    }
    if (live) { P.love = n / NM; if ((this.purr -= dt) <= 0 && n < NM) { this.purr = 0.55; bzz(app.sound); } if (n >= NM) this.content(qh.x, qh.y, rh, 'pets_mouches_ok'); }
  }

  // ---------- la photo de famille ----------
  pose() {
    let L = this.friends.slice(-5); if (!L.length) L = [...new Set(this.seen)].slice(-3); const sm = this.app.body.shoulderMid(), c = clamp(this.at(sm?.x ?? this.app.W / 2, this.app.H / 2, DIST).x, -0.25, 0.25), h = this.half() - 0.16, n = L.length;
    this.photo = { t: 0, n: 0, L: L.map((id, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2), f = new Furry(id), x = i === 4 ? c : clamp(c + s * (0.4 + k * 0.34), -h + (k ? 0 : 0.3), h - (k ? 0 : 0.3)), z = i === 4 ? 0.42 : k ? 0.12 : 0.26, S = SIZE * 0.6 * (SPECIES[id].scale || 1); f.g.scale.setScalar(S); this.world.add(f.g); f.mat.uniforms.dens.value = 190 * (SPECIES[id].dens || 1); return { f, id, s, x: s * (this.half() + 0.4 + k * 0.3), to: x, z, sp: 0, ry: -s * PI / 2, late: i * 0.22 }; }) };
    void n; this.shells(12); this.sh.visible = false; this.app.say('pets_photo');
  }
  family(dt) {
    const F = this.photo, app = this.app, was = F.t; F.t += dt; const snap = 5.6;
    for (const o of F.L) { const d = o.to - o.x, go = F.t > o.late && Math.abs(d) > 0.02, sp = go ? Math.min(0.95, 0.15 + Math.abs(d) * 2) : 0; o.sp = damp(o.sp, sp, 9, dt); if (go) o.x += Math.sign(d) * Math.min(Math.abs(d), o.sp * dt); o.ry = damp(o.ry, go ? Math.sign(d) * 1.35 : -o.to * 0.3, 6, dt); o.f.g.position.set(o.x, 0, o.z); o.f.g.rotation.y = o.ry; o.f.update(dt, { speed: o.sp * 1.7, look: { x: Math.sin(F.t * 0.9 + o.late * 9) * 0.12, y: 0.05 }, joy: F.t > snap ? 0.9 : 0 }); }
    for (const [i, t] of [3.2, 4, 4.8].entries()) if (was < t && F.t >= t) { app.sound.tick(1 + i * 0.25); F.n = i + 1; }
    if (was < snap && F.t >= snap) { this.shoot(); shutter(app.sound); app.sound.sparkle(); const a = F.L[Math.floor(Math.random() * F.L.length)]; CRY[SPECIES[a.id].voice](app.sound, 1.1); }
    this.world.update(dt); this.fly(dt);
  }
  // l'image reste dans la mémoire de l'ordinateur, le temps de la montrer
  shoot() { const app = this.app, { W, H } = app, k = Math.min(1, 900 / W), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d'); x.scale(k, k); app.drawCamera(x); this.stage.render(this.world, W, H, 1 / 60); x.drawImage(this.stage.canvas, 0, 0, W, H); this.picture = c; }
  cry(k = 1) { const S = SPECIES[this.pet.id]; CRY[S.voice](this.app.sound, k * (S.pitch || 1) * rand(0.94, 1.06)); this.pet.mouth = 0.4; }

  step(dt) {
    if (this.pick) { this.elapsed = 0; return this.choose(dt); }
    const app = this.app, { W, H } = app, P = this.pet; this.grass.uniforms.time.value = this.t; if (this.photo) return this.family(dt);
    const closing = this.elapsed >= this.duration; if (closing) { this.late += dt; if (!P) return this.pose(); if (this.late > 9 && ['stay', 'in', 'fetch', 'bring'].includes(P.st)) { P.st = 'happy'; P.t = 0; } }
    if (this.next === null) this.next = this.draw1(); const ready = prepare(this.next, P ? 3 : 12);
    // finesse des poils selon la taille à l'écran (sinon l'image grésille)
    if (P) P.f.mat.uniforms.dens.value = clamp(this.size(SIZE, DIST) * (this.stage.pr || 1) / 2.9, 170, 330) * (P.f.S.dens || 1);
    const jump = this.jumped();
    if (!P) { this.wait -= dt; if (this.wait <= 0 && ready && !this.ending) this.arrive(); this.sh.visible = false; this.fly(dt); return; }
    P.t += dt; P.mouth = Math.max(0, (P.mouth || 0) - dt); const f = P.f;
    if (jump && !closing && (P.st === 'stay' || P.st === 'fetch' || P.st === 'bring' || P.st === 'in' && P.t > 1)) { P.st = 'flee'; P.t = 0; P.eat = 0; P.dir = Math.sign(P.x) || P.side; this.cry(1.35); app.sound.boing(); app.say('pets_flee', { key: 'flee', gap: 3 }); this.fled++; }
    // caresses : une main posée sur l'animal
    const head = f.headAt(V()), body = f.bodyAt(V()), qh = { ...this.px(head) }, qb = { ...this.px(body) }, rh = this.size(0.17 * SIZE, DIST), rb = this.size(0.2 * SIZE, DIST); let hand = null;
    const mud = P.wish === 'boue', bath = P.wish === 'bain', rub = P.wish === 'calin' || bath || mud; if (P.st === 'stay' && rub) for (const h of app.body.hands()) { const d = Math.min(Math.hypot(h.x - qh.x, h.y - qh.y) / (rh + h.r * 0.5), Math.hypot(h.x - qb.x, h.y - qb.y) / (rb + h.r * 0.4)); if (d < 1 && (!hand || d < hand.d)) hand = { d, h }; }
    P.touch = damp(P.touch, hand ? (P.act > 0.55 ? 1 : 0.3) : 0, hand ? 7 : 3, dt);
    if (hand) {
      // il faut vraiment bouger la main : un bras qui pend à côté de l'animal ne compte pas
      const h = hand.h; P.act = damp(P.act || 0, h.speed / app.body.sw, 5, dt); const mv = P.act > 0.55; if (mv) { P.love = Math.min(1, P.love + dt / LOVE); P.idle = 0; } else P.idle += dt; const at = this.at(h.x, h.y, DIST - 0.12); f.touch(at, clamp(h.vx / 500, -1, 1), clamp(-h.vy / 500, -1, 1));
      P.hx = h.x; this.purr -= dt; if (bath || mud) { if (this.purr <= 0 && mv) { this.purr = 0.2; (mud ? squish : scrub)(app.sound); } } else if (this.purr <= 0) { this.purr = 0.52; app.sound.tone({ type: 'sawtooth', f0: 27, f1: 24, dur: 0.5, vol: 0.32, attack: 0.1, filter: { type: 'lowpass', freq: 190, q: 1 } }); if (Math.random() < 0.14) this.cry(1); }
      if (Math.random() < dt * (mv ? (bath ? 14 : 5) : 0.3)) this.hearts.push({ b: bath, m: mud && Math.random() < 0.75, x: h.x + rand(-20, 20), y: h.y - 20, vy: -H * rand(0.12, 0.22), s: H * rand(0.03, 0.055), t: 0, ph: rand(0, 6) });
      if (P.love >= 1) { if (bath) { P.st = 'shake'; P.t = 0; app.sound.whoosh(); } else this.content(qh.x, qh.y, rh, mud ? 'pets_boueux' : 'pets_happy'); }
    } else { f.touch(null); P.act = 0; P.idle += dt; }
    { if (P.st === 'stay' && P.idle > 7) { P.idle = 0; this.cry(1); app.say(P.wish === 'calin' ? 'pets_call' : 'pets_' + P.wish, { key: 'call', gap: 9, interrupt: false }); } }
    if (this.foam) { const k = P.st === 'shake' ? 1 - P.t / 1.1 : P.st === 'happy' || P.st === 'out' ? 0 : Math.min(1, P.love * 2.4); this.foam.set(clamp(k, 0, 1), this.t); f.mat.uniforms.mud.value = P.st === 'happy' || P.st === 'out' ? 0 : Math.max(0, 1 - P.love * 1.05) * (P.st === 'shake' ? 0 : 1); }
    if (P.st === 'shake') { if (Math.random() < dt * 26) app.fx.burst(qb.x + rand(-rb, rb), qb.y + rand(-rb, rb), { n: 5, colors: ['#ffffff', '#bfe8ff', '#8fd3ff'], speed: 520, size: 7, gravity: 900 }); if (P.t > 1.25) this.content(qh.x, qh.y, rh, 'pets_propre'); }
    if (mud) f.mat.uniforms.mud.value = damp(f.mat.uniforms.mud.value, P.love > 0.02 ? 0.12 + P.love * 0.86 : 0, 4, dt);
    P.top ||= { x: qh.x, y: qh.y - rh * 1.5 }; this.feed(dt, qh, rh); this.play(dt, qh, rh); this.wash(dt, qb, rb); this.buzz(dt, qh, qb, rh, rb);
    if (P.st === 'stay' && rub && P.t > 22 && P.love < 0.05) { P.st = 'out'; P.t = 0; P.dir = P.side; }      // pas de caresse : il laisse la place à un autre
    // déplacements
    let want = 0, face = -clamp(P.x * 0.25, -0.4, 0.4) - P.side * 0.42, speed = 0, dir = 0;
    if (P.st === 'in') { const d = P.to - P.x; dir = Math.sign(d); speed = Math.min(0.75, 0.2 + Math.abs(d) * 1.4); if (Math.abs(d) < 0.03) { P.st = 'stay'; P.t = 0; speed = 0; this.cry(1); this.ask(); } }
    else if (P.st === 'fetch') { const b = this.ball, d = b.p.x - P.x; dir = Math.sign(d); speed = P.t < 0.25 ? 0 : 1.5; if (Math.abs(d) < 0.27 && P.t > 0.8 && b.p.y < 0.4) { b.st = 'mouth'; P.st = 'bring'; P.t = 0; app.sound.pop(); this.cry(1.15); } }
    else if (P.st === 'bring') { const d = P.to - P.x; dir = Math.sign(d); speed = Math.min(1.1, 0.2 + Math.abs(d) * 1.8); if (Math.abs(d) < 0.03) { P.trips++; P.love = P.trips / TRIPS; speed = 0; if (P.trips >= TRIPS) this.content(qh.x, qh.y, rh, 'pets_happy'); else { P.st = 'stay'; P.t = 0; this.serve(); app.say('pets_encore', { interrupt: false }); } } }
    else if (P.st === 'shake') speed = 0;
    else if (P.st === 'stay') { P.follow = (P.follow || 0) + dt; if (P.follow > 1.5 && !hand && P.eat < 0.1) { P.follow = 0; const s = this.spot(P.side); if (Math.abs(s - P.x) > 0.42) { P.to = s; P.st = 'in'; P.t = 0; } } }
    else if (P.st === 'happy') { if (P.t > 2) { P.st = 'out'; P.t = 0; P.dir = P.side; } }
    else { dir = P.dir; speed = P.st === 'flee' ? (P.t < 0.32 ? 0 : 2.3) : 0.8; if (Math.abs(P.x) > this.half() + 0.6) { this.drop(); f.dispose(); this.pet = null; this.wait = 0.4; this.fly(dt); return; } }
    P.sp = damp(P.sp, speed, 9, dt); if (dir) { P.x += dir * P.sp * dt; if (P.sp > 0.12 || P.st === 'flee') face = dir * Math.PI / 2 * 0.86; } want = face;
    P.ry = damp(P.ry, want, P.st === 'flee' ? 12 : 5, dt); const hop = P.st === 'flee' && P.t < 0.32 ? Math.sin(P.t / 0.32 * Math.PI) * 0.16 : 0;
    f.g.position.set(P.x, hop, P.z); f.g.rotation.y = P.ry; this.sh.visible = true; this.sh.position.set(P.x, 0.012, P.z - 0.02); this.sh.rotation.z = P.ry; this.grass.uniforms.foot.value.set(P.x, 0, P.z);
    // regard : vers la main si elle est proche, sinon vers l'enfant à l'écran
    const near = hand ? hand.h : this.food || (this.ball && this.ball.st !== 'mouth' ? this.px(this.ball.p) : null), sm = app.body.shoulderMid(), tx = near ? near.x : sm ? sm.x : W / 2, ty = near ? near.y : H * 0.35; let look = null; if (P.st !== 'flee' && P.st !== 'out') look = { x: clamp((tx - qh.x) / W * 2 - P.ry * 0.75, -0.75, 0.75), y: clamp((qh.y - ty) / H * 0.7, -0.15, 0.3) };
    f.update(dt, { speed: P.sp * 1.5, look, pet: P.touch, joy: P.st === 'happy' ? 1 : 0, lean: hand ? clamp((hand.h.x - qh.x) / rh, -1, 1) * -P.touch : 0, open: P.mouth > 0 ? 1 : 0, eat: P.eat, shake: P.st === 'shake' ? Math.min(1, P.t * 6, (1.25 - P.t) * 5) : 0 });
    P.top = { x: qh.x, y: qh.y - rh * 1.5 }; this.fly(dt); this.world.update(dt);
  }
  fly(dt) { for (const h of this.hearts) { h.t += dt; if (h.t > 0) { h.y += h.vy * dt; h.x += Math.sin(h.t * 4 + h.ph) * 30 * dt; } } this.hearts = this.hearts.filter(h => h.t < 1.4); }

  render(ctx) {
    const { W, H } = this.app, P = this.pet; if (this.pick) { for (const b of this.pick.b) b.draw(ctx, this.t); for (const h of this.app.body.hands()) drawEmoji(ctx, '🖐️', h.x, h.y, h.r * 1.25); return; }
    if (this.monde === 'safari') { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,150,40,.2)'); g.addColorStop(1, 'rgba(255,190,90,.04)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } if (this.photo) return this.album(ctx); const stay = P?.asked && P.st === 'stay', sponge = P?.wish === 'bain' && P.st === 'stay';
    for (const h of this.app.body.hands()) { const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.fill(); if (sponge) drawEmoji(ctx, '🧽', h.x, h.y, h.r * 1.5, Math.sin(this.t * 9) * 0.15 * P.touch); else if (stay && P.wish === 'boue') splat(ctx, h.x, h.y, h.r * 0.85, this.t * 0.4); else if (stay && this.shower) drawEmoji(ctx, '🚿', h.x, h.y - h.r * 0.25, h.r * 1.5); else if (!P || P.touch < 0.3) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.6, 0, 7); ctx.stroke(); } }
    if (this.shower) { const S = this.shower; ctx.fillStyle = 'rgba(150,215,255,.95)'; for (const d of S.L) goutte(ctx, d.x, d.y, d.s); if (S.on && S.auto) { drawEmoji(ctx, '☁️', S.x, S.y - H * 0.02, H * 0.15); } }
    if (this.flies && P?.asked) for (const f of this.flies) if (f.out < 2) mouche(ctx, f.x, f.y, H * 0.04, this.t + f.a, f.dir);
    for (const h of this.hearts) if (h.t > 0 && h.m) { ctx.save(); ctx.globalAlpha = Math.min(1, (1.4 - h.t) * 2); splat(ctx, h.x, h.y, h.s * 0.45, h.ph); ctx.restore(); } else if (h.t > 0 && h.b) { const a = Math.min(1, (1.4 - h.t) * 2); ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(h.x, h.y, h.s * 0.5, 0, 7); ctx.fillStyle = 'rgba(225,245,255,.4)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke(); ctx.beginPath(); ctx.arc(h.x - h.s * 0.17, h.y - h.s * 0.17, h.s * 0.1, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); } else if (h.t > 0) drawEmoji(ctx, '❤️', h.x, h.y, h.s, Math.sin(h.t * 5 + h.ph) * 0.25, Math.min(1, (1.4 - h.t) * 2));
    // cœur qui se remplit au-dessus de l'animal
    if (P?.top && P.wish !== 'calin' && P.asked && ['stay', 'fetch', 'bring', 'shake'].includes(P.st)) this.bubble(ctx, P);
    else if (P?.top && (P.st === 'stay' || P.st === 'happy')) {
      const s = H * 0.075 * (1 + P.touch * 0.1 * Math.sin(this.t * 9)), x = clamp(P.top.x + (P.top.y < H * 0.15 ? P.side * s * 2.3 : 0), s, W - s), y = Math.max(H * 0.19, P.top.y), path = () => { ctx.beginPath(); ctx.moveTo(0, s * 0.42); ctx.bezierCurveTo(-s * 0.75, -s * 0.08, -s * 0.4, -s * 0.62, 0, -s * 0.24); ctx.bezierCurveTo(s * 0.4, -s * 0.62, s * 0.75, -s * 0.08, 0, s * 0.42); ctx.closePath(); };
      ctx.save(); ctx.translate(x, y); path(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#FF4D7A'; const k = P.st === 'happy' ? 1 : P.love; ctx.fillRect(-s, s * 0.45 - s * k, s * 2, s); ctx.restore(); ctx.lineWidth = s * 0.09; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
      if (P.st === 'stay' && P.love < 0.02 && P.t > 1.5) { const a = this.t * 2.4; drawEmoji(ctx, '🖐️', P.top.x + Math.sin(a) * s * 0.9, P.top.y + s * 1.5, s * 0.95, Math.sin(a) * 0.2, 0.9); }
    }
  }
  // l'envie de l'animal dans une bulle ; l'anneau rose se remplit
  bubble(ctx, P) {
    const { W, H } = this.app, r = H * 0.068, x = clamp(P.top.x + P.side * r * (P.top.y - r * 0.5 < H * 0.16 ? 2.7 : 0.6), r * 1.3, W - r * 1.3), y = Math.max(H * 0.2, P.top.y - r * 0.5)   // à côté de la tête quand l'animal est très grand
      , k = clamp(P.love, 0, 1), pic = P.wish === 'manger' ? MEAL[P.id][1] : WISH[P.wish]; ctx.save(); ctx.fillStyle = '#fff'; for (const [a, b, c] of [[-0.75, 1.2, 0.2], [-1.05, 1.62, 0.12]]) { ctx.beginPath(); ctx.arc(x + a * r * P.side, y + b * r, c * r, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, 7); ctx.fill(); ctx.lineWidth = r * 0.15; ctx.strokeStyle = '#ffd6e2'; ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, 7); ctx.stroke(); if (k > 0) { ctx.strokeStyle = '#FF4D7A'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r * 0.95, -PI / 2, -PI / 2 + k * 2 * PI); ctx.stroke(); } ctx.restore(); const z0 = 1 + 0.06 * Math.sin(this.t * 5); if (P.wish === 'boue') splat(ctx, x, y, r * 0.72 * z0); else if (P.wish === 'mouches') mouche(ctx, x, y + r * 0.08, r * 0.78 * z0, this.t); else drawEmoji(ctx, pic, x, y, r * 1.15 * z0);
    // la main montre le geste à faire
    if (P.st !== 'stay' || P.t < 1.2) return; const F = this.food, b = this.ball, s = H * 0.085, u = (this.t * 0.55) % 1, e = Math.min(1, u * 1.35), z = e * e * (3 - 2 * e), a = u > 0.85 ? (1 - u) / 0.15 : 1; if (F && F.st === 'wait' && F.t > 0.8) { const m = this.px(P.f.mouthAt(V())); drawEmoji(ctx, '🖐️', F.x + (m.x - F.x) * z, F.y + s * 0.7 + (m.y - F.y) * z, s, 0, 0.92 * a); } else if (P.wish === 'bain' && P.love < 0.03) { const w = this.t * 3.4; drawEmoji(ctx, '🧽', P.top.x + Math.sin(w) * s, P.top.y + s * 2.6, s * 1.1, Math.sin(w) * 0.2, 0.95); } else if (P.wish === 'boue' && P.love < 0.03) { const w = this.t * 3.4; drawEmoji(ctx, '🖐️', P.top.x + Math.sin(w) * s, P.top.y + s * 2.6, s * 1.1, Math.sin(w) * 0.2, 0.95); } else if (this.shower && !this.shower.on) { const q = this.px(P.f.bodyAt(V())), y0 = q.y + s * 1.3, y1 = Math.max(H * 0.2, P.top.y + s * 0.5); drawEmoji(ctx, '🖐️', P.top.x - P.side * s * 1.7 * (1 - z), y0 + (y1 - y0) * z, s * 1.1, 0, 0.95 * a); } else if (this.flies && P.love < 0.3) { const f = this.flies.find(f => !f.out), w = Math.sin(this.t * 5); if (f) drawEmoji(ctx, '🖐️', f.x + s * (0.75 + w * 0.35), f.y + s * 0.5, s, w * 0.4, 0.9 * a); } else if (b && b.st === 'ready' && b.t > 1.6) { const q = this.px(b.p); drawEmoji(ctx, '🖐️', q.x + P.side * s * (1.7 - 1.1 * z), q.y + s * 0.2, s, 0, 0.92 * a); }
  }
  album(ctx) {
    const { W, H } = this.app, F = this.photo, snap = 5.6, u = F.t - snap; if (u < 0) { if (F.t > 2.4) { const p = 1 + 0.08 * Math.max(0, Math.sin((F.t - 3.2) * 7.85)); drawEmoji(ctx, '📸', W / 2, H * 0.24, H * 0.16 * p); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(W / 2 + (i - 1) * H * 0.075, H * 0.365, H * 0.022, 0, 7); ctx.fillStyle = i < F.n ? '#FFD23F' : 'rgba(255,255,255,.55)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); } } return; }
    const c = this.picture; if (c && u > 0.25) { const k = Math.min(1, (u - 0.25) / 0.55), q = 1 - (1 - k) ** 3, h = H * 0.6, w = Math.min(W * 0.74, h * c.width / c.height), hh = w * c.height / c.width, m = w * 0.035; ctx.save(); ctx.translate(W / 2, H * 0.47 - (1 - q) * H); ctx.rotate(-0.05 + (1 - q) * 0.4); ctx.shadowColor = 'rgba(20,10,40,.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.fillStyle = '#fffdf8'; ctx.fillRect(-w / 2 - m, -hh / 2 - m, w + m * 2, hh + m * 4.2); ctx.shadowColor = 'transparent'; ctx.drawImage(c, -w / 2, -hh / 2, w, hh); drawEmoji(ctx, '💖', 0, hh / 2 + m * 1.6, m * 2.2); drawEmoji(ctx, '🐾', -w * 0.3, hh / 2 + m * 1.6, m * 1.7, -0.3); drawEmoji(ctx, '🐾', w * 0.3, hh / 2 + m * 1.6, m * 1.7, 0.3); ctx.restore(); }
    if (u < 0.4) { ctx.fillStyle = `rgba(255,255,255,${1 - u / 0.4})`; ctx.fillRect(0, 0, W, H); }
  }
}
