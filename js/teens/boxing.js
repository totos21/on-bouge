// Boxe : trois partenaires d'entraînement à la suite, casqués et gantés, sans blessure. Coups droits, esquive en se penchant, garde à deux mains.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, sphere, plane, canvasTex, damp, clamp } from './engine.js';
import { RoomWorld, lighten, pbr, metal, paint, glow, pbrTex } from './mats.js';
import { Person, Crowd, jersey, shorts, plainCloth } from './people.js';
import { glove, part } from './gear.js';
import { bar, txt, INK } from './hud.js';

const FOES = [
  { name: 'Sacha', id: 'sacha', color: '#1F63C8', trim: '#ffffff', hp: 140, dmg: 9, wind: 0.95, gap: [1.3, 2.2], big: 0.15, bulk: 1 },
  { name: 'Malik', id: 'malik', color: '#E0A10A', trim: '#14161c', hp: 220, dmg: 12, wind: 0.75, gap: [0.9, 1.7], big: 0.3, bulk: 1.08 },
  { name: 'Viktor', id: 'viktor', color: '#7A1FB8', trim: '#E8C060', hp: 310, dmg: 15, wind: 0.6, gap: [0.65, 1.3], big: 0.42, bulk: 1.28 },
];
const LEN = 180;
const rnd = (a, b) => a + Math.random() * (b - a);

export class BoxingGame extends TeenGame {
  constructor(app) { super(app, 'boxing'); }
  build() {
    const w = this.world = new RoomWorld(this.stage, { fov: 58, key: [1.8, 6.5, 3.2], keyPower: 4.2, shadowSize: 4.6, exposure: 0.92, env: 0.5, back: '#05060a', hemi: ['#8fa6e0', '#5a4a40', 0.55], lamps: [['#fff3dc', 16, 0, 4.8, 0, 4, 4], ['#6f8dff', 6, -5, 3, -2, 1, 4], ['#ff7a5a', 5, 5, 3, -2, 1, 4], ['#ffffff', 5, 0, 3, 5, 5, 1]] }), sc = w.scene, P = (g, m, o) => part(g, m, { parent: sc, ...o });
    // ring : toile tendue, jupe, poteaux rembourrés, cordes gainées
    const top = canvasTex(1024, 1024, (c, W) => { c.fillStyle = '#D9DDE2'; c.fillRect(0, 0, W, W); c.strokeStyle = '#A8202A'; c.lineWidth = 46; c.strokeRect(60, 60, W - 120, W - 120); c.strokeStyle = '#1F3E86'; c.lineWidth = 16; c.beginPath(); c.arc(512, 512, 205, 0, 7); c.stroke(); c.fillStyle = '#1F3E86'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 118px Arial'; c.fillText('BOXE', 512, 486); c.font = '700 44px Arial'; c.fillText('CLUB', 512, 570); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(70,66,60,${Math.random() * 0.06})`; c.beginPath(); c.ellipse(Math.random() * W, Math.random() * W, 6 + Math.random() * 40, 3 + Math.random() * 14, Math.random() * 3, 0, 7); c.fill(); } });
    const mat = new THREE.MeshStandardMaterial({ map: top, color: '#b9bcc4', roughness: 0.85, normalMap: pbrTex('fabric_pattern_07', 'n', 16), normalScale: new THREE.Vector2(0.3, 0.3) }); mat.userData.own = true; P(plane(7, 7), mat, { pos: [0, 0.001, -1.2], rot: [-Math.PI / 2, 0, 0] }); P(box(7.06, 0.12, 7.06, 0.04), paint('#1b2a55', 0.7), { pos: [0, -0.07, -1.2] }); P(box(6.9, 0.95, 6.9, 0), paint('#10182f', 0.9), { pos: [0, -0.6, -1.2] }); P(plane(60, 60), pbr('concrete_floor', { x: 14, color: '#565a66' }), { pos: [0, -1.05, 0], rot: [-Math.PI / 2, 0, 0] });
    const pad = [paint('#B01E26', 0.45), paint('#1D4FA0', 0.45)]; [[-3.2, -4.4, 0], [3.2, -4.4, 1], [-3.2, 2, 1], [3.2, 2, 0]].forEach(([x, z, k]) => { P(cyl(0.055, 0.055, 2.5, 18), metal('#b7bcc6', 0.28), { pos: [x * 1.045, 0.25, z + Math.sign(z + 1.2) * 0.14] }); P(box(0.2, 1.25, 0.2, 0.07), pad[k], { pos: [x, 0.95, z] }); });
    [0.42, 0.78, 1.14, 1.5].forEach((y, i) => { const m = [paint('#c5c9d1', 0.5), pad[1], paint('#c5c9d1', 0.5), pad[0]][i], g = () => new THREE.CapsuleGeometry(0.026, 6.3, 4, 12); P(g(), m, { pos: [0, y, -4.4], rot: [0, 0, Math.PI / 2] }); for (const x of [-3.2, 3.2]) P(g(), m, { pos: [x, y, -1.2], rot: [Math.PI / 2, 0, 0] }); }); for (const x of [-1.1, 1.1]) P(box(0.035, 1.12, 0.012, 0.004), paint('#e6e8ec', 0.7), { pos: [x, 0.96, -4.4] });
    // public dans la pénombre, écrans et structure de projecteurs
    const at = []; for (let r = 0; r < 7; r++) for (let a = -1.35 + (r % 2) * 0.03; a < 1.35; a += 0.62 / (6.4 + r)) { if (Math.random() < 0.12) continue; const R = 6.3 + r * 0.95; at.push([Math.sin(a) * R, -1.05 + r * 0.34, -1.2 - Math.cos(a) * R]); } this.crowd = new Crowd(w, this.stage, at, { light: '#6d7290' }); for (let r = 1; r < 7; r++) P(new THREE.CylinderGeometry(5.95 + r * 0.95, 5.95 + r * 0.95, 0.34, 48, 1, true, Math.PI * 0.5, Math.PI), paint('#12141c', 0.95, { side: THREE.DoubleSide }), { pos: [0, -1.22 + r * 0.34, -1.2], shadow: false });
    const scr = canvasTex(1024, 256, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#7a121a'); g.addColorStop(0.5, '#1a1030'); g.addColorStop(1, '#123a86'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 130px "Arial Narrow", Arial'; c.fillText('GRAND GALA', W / 2, H / 2 - 14); c.font = '600 38px Arial'; c.fillStyle = '#F2C84B'; c.fillText('Boxe éducative : trois reprises', W / 2, H - 42); }), sm = new THREE.MeshBasicMaterial({ map: scr, color: new THREE.Color(0.55, 0.55, 0.55) }); sm.userData.own = true; P(plane(7.4, 1.85), sm, { pos: [0, 3.95, -10.6], shadow: false }); P(box(7.7, 2.1, 0.2, 0.05), paint('#0b0c10', 0.5), { pos: [0, 3.95, -10.75], shadow: false });
    for (const z of [-5.6]) { for (const y of [3.9, 4.25]) P(cyl(0.035, 0.035, 11, 10), metal('#8b909a', 0.4), { pos: [0, y, z], rot: [0, 0, Math.PI / 2], shadow: false }); for (let i = -10; i < 10; i++) P(cyl(0.016, 0.016, 0.5, 6), metal('#8b909a', 0.4), { pos: [i * 0.55 + 0.27, 4.07, z], rot: [0, 0, i % 2 ? 0.78 : -0.78], shadow: false }); }
    for (const [x, c] of [[-4, '#8fb0ff'], [-2, '#fff0d2'], [0, '#fff0d2'], [2, '#fff0d2'], [4, '#ff9a86']]) { P(cyl(0.13, 0.17, 0.34, 20), paint('#101216', 0.5), { pos: [x, 3.72, -5.5], rot: [-0.45, 0, -x * 0.06], shadow: false }); P(new THREE.CircleGeometry(0.14, 24), glow(c, 5), { pos: [x * 0.985, 3.55, -5.41], rot: [Math.PI / 2 - 0.45, 0, 0], shadow: false }); w.beam([x, 3.6, -5.45], [x * 0.35, -0.2, -2], c, 1.15, 0.11); }
    // gants du joueur, vus de l'intérieur
    this.gloves = {}; const sk = plainCloth('#1c2742');
    for (const [k, s] of [['l', -1], ['r', 1]]) { const g = new THREE.Group(); w.add(g); const q = new THREE.Group(); q.rotation.x = -Math.PI / 2; g.add(q); q.add(glove('#B3161E', -s)); part(cyl(0.046, 0.075, 0.6, 22), sk, { parent: q, pos: [0, -0.44, 0], rot: [0, 0, s * 0.03] }); this.gloves[k] = { g, s, pos: V(s * 0.25, 1.2, 0.2), hit: 0, wait: 0 }; }
    this.hp = 100; this.idx = 0; this.camX = 0; this.camY = 0; this.combo = 0; this.comboT = 0; this.flash = 0; this.kos = 0; this.maxCombo = 0;
    lighten(this.world, [0.2, 0.21, 0.26]); this.newFoe();
    this.world.camera.position.set(0, 1.5, 0.9); this.world.camera.lookAt(0, 1.3, -1);
  }
  newFoe() {
    const d = FOES[this.idx];
    if (this.foe) { this.world.scene.remove(this.foe.fig.g); this.foe.fig.dispose(); }
    const lea = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.36, normalMap: pbrTex('leather_red_02', 'n', 3), normalScale: new THREE.Vector2(0.4, 0.4) }); lea.userData.own = true;
    const fig = new Person(d.id, { top: jersey({ base: d.color, trim: d.trim, name: d.name.toUpperCase(), style: 'side', ink: d.trim }), bottom: shorts(d.trim === '#14161c' ? '#14161c' : '#f0f0f0', d.color), guard: lea, shoe: '#ffffff', lite: !this.world.hi });
    const gl = [glove(d.color, 1), glove(d.color, -1)]; gl.forEach((g, i) => { g.position.y = 0.045; g.scale.setScalar(1.1); fig.hand[i].add(g); }); this.world.add(fig.g);
    this.foe = { d, fig, gl, hp: d.hp, st: 'enter', t: 0, guard: -1, guardT: 1.5, next: rnd(...d.gap) + 0.8, x: 0, hurt: 0, hurtSide: 0, stun: 0, hands: [V(-0.2, 1.3, 0.3), V(0.2, 1.3, 0.3)], shown: d.hp, sit: 0, sway: 0 };
  }
  begin() { this.sfx.bell(1); this.say(`${this.foe.d.name} entre sur le ring`); }
  idle(dt) { this.motion(dt); }
  after(dt) { this.motion(dt); }

  step(dt) {
    const f = this.foe, r = this.rig, o = r.out;
    f.t += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    // l'adversaire change de garde : il protège un côté, il faut frapper avec l'autre main
    f.guardT -= dt; if (f.guardT <= 0) { f.guard = Math.random() < 0.22 ? 0 : f.guard === -1 ? 1 : -1; f.guardT = rnd(1.1, 2.4) - this.idx * 0.2; }
    if (f.st === 'enter' && f.t > 0.9) this.set('idle');
    if (f.st === 'idle') {
      f.next -= dt;
      if (f.next <= 0) { f.side = Math.random() < 0.5 ? -1 : 1; f.big = Math.random() < f.d.big; f.left = this.idx > 0 && Math.random() < 0.35 * this.idx ? 1 : 0; this.wind(); }
    } else if (f.st === 'wind' && f.t > f.windLen) { this.set('hit'); this.impact(); }
    else if (f.st === 'hit' && f.t > 0.22) { if (f.left > 0) { f.left--; f.side *= -1; f.big = false; this.wind(0.62); } else this.set('open'); }
    else if (f.st === 'open' && f.t > 1.0 - this.idx * 0.12) { this.set('idle'); f.next = rnd(...f.d.gap); }
    else if (f.st === 'ko' && f.t > 2.6) {
      this.idx++;
      if (this.idx >= FOES.length) { this.points((LEN - this.time) * 10); this.over(true, 'Champion !', `Les 3 adversaires battus. Plus longue série : ${this.maxCombo}`); return; }
      this.hp = Math.min(100, this.hp + 30); this.newFoe(); this.say(`${this.foe.d.name} entre sur le ring`); this.sfx.bell(1);
    }
    for (const p of r.ev.punch) this.punch(p);
    if (this.time > LEN) this.over(this.kos > 0, 'Temps écoulé', `Adversaires battus : ${this.kos} sur 3. Plus longue série : ${this.maxCombo}`);
    this.motion(dt);
  }
  set(s) { this.foe.st = s; this.foe.t = 0; }
  wind(k = 1) { const f = this.foe; f.windLen = f.d.wind * k * (f.big ? 1.25 : 1); this.set('wind'); this.sfx.warn(); }

  impact() {
    const f = this.foe, o = this.rig.out;
    // esquive : se pencher du côté opposé au poing (ou s'accroupir)
    const dodge = o.lean * f.side < -0.42 || o.crouch > 0.5;
    const at = { x: this.app.W * (0.5 + f.side * 0.12), y: this.app.H * 0.55 };
    if (dodge) { this.points(25, null); this.word('Esquivé ! +25', at, { color: C.teal, size: 0.055 }); this.app.sound.whoosh(); f.stun = 0.5; }
    else if (o.guard && !f.big) { this.points(10, null); this.word('Bloqué', at, { color: '#fff', size: 0.05 }); this.sfx.block(); this.world.shake(0.05); this.hp -= 1; }
    else {
      const dmg = f.d.dmg * (f.big ? 1.6 : 1) * (o.guard ? 0.5 : 1);
      this.hp -= dmg; this.flash = 1; this.combo = 0; this.sfx.hurt(); this.hype('oh'); this.world.shake(f.big ? 0.3 : 0.18);
      this.word(f.big ? 'BAM !' : 'PAF !', at, { color: '#fff', burst: C.red, size: 0.1 });
      if (this.hp <= 0) { this.hp = 0; this.over(false, 'KO !', `${f.d.name} a gagné ce combat. Adversaires battus : ${this.kos}`); }
    }
  }
  punch(p) {
    const f = this.foe, g = this.gloves[p.side], s = g.s;
    if (this.phase !== 'play' || g.wait > 0) return;
    g.hit = 1; g.wait = 0.16;
    if (f.st === 'ko' || f.st === 'enter') { this.app.sound.whoosh(); return; }
    const at = V(f.x + s * 0.06, 1.56, -0.85);
    const open = f.st === 'open' || f.st === 'wind' || f.st === 'hit';
    if (!open && f.guard === s) { this.sfx.block(); this.word('Paré', at, { color: '#fff', size: 0.045 }); this.world.bits.burst(at, { n: 5, colors: [C.white], speed: 2, size: 0.012, life: 0.35 }); return; }
    const dmg = (f.st === 'open' ? 9 : 5) * (0.6 + p.power * 0.6) * (1 + Math.min(0.5, this.combo * 0.04));
    f.hp -= dmg; f.hurt = 1; f.hurtSide = s; this.combo++; this.comboT = 1.8; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.points(10 * (1 + Math.floor(this.combo / 5)) * (f.st === 'open' ? 2 : 1));
    this.sfx.punch(0.7 + p.power * 0.4); this.world.shake(0.07);
    this.world.bits.burst(at, { n: 10, colors: ['#ffffff', '#cfe4ff'], speed: 3.2, size: 0.014, life: 0.45 });
    if (this.combo % 5 === 0) this.hype(this.combo % 10 ? 'he' : 'ouais');
    if (this.combo % 5 === 0) this.word(`Série de ${this.combo} !`, { x: this.app.W / 2, y: this.app.H * 0.3 }, { size: 0.065 });
    else if ((f.st === 'open' || p.power > 0.85) && !this.words.some(w => w.burst && w.t < 0.45)) this.word(['POW !', 'BOUM !', 'CLAC !', 'TCHAC !'][this.combo % 4], at, { color: '#fff', burst: C.orange, size: 0.08 });
    if (f.hp <= 0) {
      f.hp = 0; this.set('ko'); this.kos++; this.points(250 + this.hp * 2, V(0, 2, -1)); this.say('KO !', C.yellow, 2); this.sfx.bell(3); this.sfx.boom(); this.hype('ovation'); 
      this.world.bits.burst(V(f.x, 1.4, -1), { n: 40, speed: 5, size: 0.03, colors: ['#ffd24a', '#ffffff', f.d.color] });
    }
  }
  motion(dt) {
    const f = this.foe, r = this.rig, o = r.out, cam = this.world.camera, t = this.t;
    f.t += this.phase === 'play' ? 0 : dt;
    if (this.phase === 'count' && f.st === 'enter') f.t = Math.min(f.t, 0.85);
    // ---- adversaire ----
    f.hurt = damp(f.hurt, 0, 7, dt); f.shown = damp(f.shown, f.hp, 5, dt);
    const bob = Math.sin(t * 7) * 0.02, e = f.st === 'enter' ? clamp(f.t / 0.8, 0, 1) : 1;
    f.x = damp(f.x, f.st === 'ko' ? 0 : Math.sin(t * 0.9) * 0.13, 5, dt);
    const gl = f.guard === -1, gr = f.guard === 1, tgt = [V(-0.2, gl ? 1.62 : 1.24, 0.38), V(0.2, gr ? 1.62 : 1.24, 0.38)];
    if (gl) tgt[0].x = -0.09; if (gr) tgt[1].x = 0.09;
    let tilt = [0.12, 0, 0], hipz = 0, rate = 12;
    const i = f.side === 1 ? 1 : 0;
    if (f.st === 'wind') { const k = clamp(f.t / (f.windLen * 0.5), 0, 1); tgt[i].set(f.side * (0.42 + 0.1 * k), 1.35 + (f.big ? 0.25 : 0), -0.18 * k); tilt = [0.02, f.side * -0.45 * k, 0]; if (f.big) tgt[i].x += Math.sin(t * 60) * 0.015; }
    else if (f.st === 'hit') { tgt[i].set(f.side * 0.06, 1.52, 0.75); tilt = [0.35, f.side * 0.45, 0]; hipz = 0.3; rate = 34; }
    else if (f.st === 'open') { tgt[0].set(-0.32, 0.95, 0.2); tgt[1].set(0.32, 0.95, 0.2); tilt = [0.28 + Math.sin(t * 8) * 0.06, 0, Math.sin(t * 5) * 0.12]; }
    else if (f.st === 'ko') { tgt[0].set(-0.5, 1.2, 0.2); tgt[1].set(0.5, 1.2, 0.2); }
    tilt[0] -= f.hurt * 0.35; tilt[1] += f.hurtSide * f.hurt * 0.4; tilt[2] += f.hurtSide * f.hurt * 0.2;
    f.hands.forEach((h, k) => h.lerp(tgt[k], 1 - Math.exp(-rate * dt)));
    // appuis de boxeur : un pied devant, petits déplacements, poids qui passe d'une jambe à l'autre ; au tapis, il s'assoit, sonné
    const ko = f.st === 'ko'; f.sit = damp(f.sit, ko ? 1 : 0, ko ? 4.5 : 8, dt); const q = f.sit, sw = Math.sin(t * 2.3) * 0.035 * (1 - q), b1 = Math.max(0, Math.sin(t * 7)) * 0.022 * (1 - q), b2 = Math.max(0, -Math.sin(t * 7)) * 0.022 * (1 - q), mx = (a, b) => a + (b - a) * q; f.hz = damp(f.hz || 0, hipz, 16, dt); f.tl ||= [0, 0, 0]; for (const k of [0, 1, 2]) f.tl[k] = damp(f.tl[k], tilt[k], rate + 6, dt);
    f.fig.pose({ dt, hip: [sw + f.hurtSide * -f.hurt * 0.05, mx(0.86 + bob, 0.15), mx(f.hz, -0.52)], tilt: [mx(f.tl[0], -0.32 + Math.sin(t * 3) * 0.05), f.tl[1] + 0.12 * (1 - q), mx(f.tl[2] - sw * 1.2, Math.sin(t * 2.2) * 0.1)], hands: f.hands.map((h, k) => { const s = k ? 1 : -1, e = V(s * 0.38, 0.1, -0.82); return h.clone().lerp(e, q).toArray(); }), elbows: [[-0.55, -1, -0.15], [0.55, -1, -0.15]], feet: [[mx(-0.17, -0.2), 0.05 + b1, mx(0.2 + f.hz * 0.3, 0.32)], [mx(0.2, 0.22), 0.05 + b2, mx(-0.16, 0.26)]], knees: [[-0.3, q, 1], [0.45, q, 1]], headTilt: [mx(0.1, 0.25) - f.hurt * 0.25, f.hurtSide * f.hurt * 0.6 - f.tl[1] * 0.5, mx(0, Math.sin(t * 2.6) * 0.18)] });
    f.fig.mood(ko ? 'ko' : f.hurt > 0.35 || f.st === 'open' ? 'hurt' : f.st === 'wind' || f.st === 'hit' ? 'effort' : 'ok');
    const g = f.fig.g; g.position.set(f.x + (1 - e) * 1.6, 0, -1.15 - f.hurt * 0.12 - (1 - e) * 1.9); g.rotation.set(0, (1 - e) * -0.5, 0);
    // signal d'attaque : le gant qui va frapper s'allume
    const warm = f.st === 'wind'; f.gl.forEach((h, k) => { const on = warm && k === i; h.material.emissive.set(f.big ? '#ff1800' : '#ffb000'); h.material.emissiveIntensity = damp(h.material.emissiveIntensity, on ? 0.62 + Math.sin(t * 30) * 0.22 : 0, 25, dt); h.scale.setScalar(on ? 1.22 + Math.sin(t * 30) * 0.05 : 1.1); });
    // ---- caméra ----
    this.camX = damp(this.camX, o.lean * 0.5, 12, dt); this.camY = damp(this.camY, -o.crouch * 0.5, 12, dt);
    const down = this.phase === 'end' && !this.win && this.hp <= 0 ? Math.min(1, this.phaseT / 0.8) : 0;
    cam.position.set(this.camX, 1.56 + this.camY - down * 1.1, 0.75); cam.rotation.set(-0.12 + down * 0.9, 0, -this.camX * 0.18 + down * 0.5); cam.updateMatrixWorld();
    // ---- gants ----
    for (const k of ['l', 'r']) {
      const q = this.gloves[k], h = r.h[k]; q.wait -= dt; q.hit = Math.max(0, q.hit - dt * 5);
      let x = q.s * 0.34, y = -0.36, z = -0.78;
      if (r.present && h.ok) { x = clamp(h.x * 0.34, -0.8, 0.8); y = clamp(-0.16 - h.y * 0.34, -0.5, 0.36); z = -0.74 - clamp(h.reach, 0, 0.5) * 0.4; }
      if (o.guard) { x = q.s * 0.17; y = -0.12; z = -0.6; }
      const hit = Math.sin(Math.min(1, q.hit * 1.4) * Math.PI / 2); if (q.hit > 0) { x = x * (1 - hit) + q.s * 0.05 * hit; y = y * (1 - hit); z -= hit * 0.6; }
      q.pos.lerp(V(x, y, z), 1 - Math.exp(-(q.hit > 0 ? 40 : 18) * dt));
      q.g.position.copy(q.pos).applyMatrix4(cam.matrixWorld); q.g.quaternion.copy(cam.quaternion); q.g.rotateZ(-q.s * 0.2); q.g.rotateX(0.34 * (1 - hit)); q.g.rotateY(q.s * 0.16 * (1 - hit));
    }
    this.flash = damp(this.flash, 0, 4, dt);
    this.crowd.update(dt, f.st === 'ko' || this.phase === 'end' ? 0.9 : this.combo > 4 ? 0.5 : 0.16);
  }
  hud(c, W, H, u) {
    const f = this.foe, bw = W * 0.29, y = 16 + u * 0.75;
    if (this.flash > 0.02) { c.fillStyle = `rgba(255,40,30,${this.flash * 0.4})`; c.fillRect(0, 0, W, H); }
    const x0 = 16 + u * 1.9, x1 = W - 26 - bw;
    bar(c, x0, y, bw, u * 0.42, this.hp / 100, this.hp < 30 ? C.red : C.green); txt(c, 'Toi', x0, y - u * 0.42, u * 0.45, { align: 'left' });
    bar(c, x1, y, bw, u * 0.42, f.shown / f.d.hp, C.orange, { right: true }); txt(c, f.d.name, x1 + bw, y - u * 0.42, u * 0.45, { align: 'right' });
    this.drawTime(c, W, u, LEN - this.time); txt(c, String(Math.round(this.shown)), W / 2, 16 + u * 1.75, u * 0.62, { color: C.yellow });
    if (this.combo > 1) txt(c, 'x' + this.combo, W - 30, H * 0.3, u * 1.1, { align: 'right', color: C.yellow });
    if (f.st === 'wind') { const s = -f.side; txt(c, s < 0 ? '⬅' : '➡', W * (0.5 + s * 0.3), H * 0.5, H * 0.17 * (1 + Math.sin(this.t * 22) * 0.06), { color: f.big ? C.red : C.yellow }); if (f.big) txt(c, 'Esquive !', W * (0.5 + s * 0.3), H * 0.63, H * 0.05); }
    if (f.st === 'open') txt(c, 'Vas-y, frappe !', W / 2, H * 0.24, H * 0.06, { color: C.yellow });
  }
}
