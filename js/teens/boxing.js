// Boxe : trois partenaires d'entraînement à la suite, casqués et gantés, sans blessure. On frappe librement des deux mains, en rafale :
// tête ou ventre, garde à deux mains, esquive, jauge de rage, chutes avec compte.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, sphere, plane, canvasTex, damp, clamp } from './engine.js';
import { RoomWorld, lighten, pbr, metal, paint, glow, pbrTex } from './mats.js';
import { Person, markedSkin, Crowd, jersey, shorts, plainCloth } from './people.js';
import { glove, part } from './gear.js';
import { bar, txt, INK } from './hud.js';

// hp : résistance ; ups : fois où il se relève, avec back de sa résistance ; wall : coups encaissés par sa garde avant qu'elle casse ;
// smart : à quel point il couvre l'endroit visé ; more, chain : enchaînements ; big : coups lourds, à esquiver
const FOES = [
  { name: 'Sacha', id: 'sacha', color: '#1F63C8', trim: '#ffffff', hp: 200, ups: 0, back: 0, wall: 5, smart: 0.2, dmg: 8, wind: 0.95, gap: [2, 3.2], big: 0.1, more: 0, chain: 0 },
  { name: 'Malik', id: 'malik', color: '#E0A10A', trim: '#14161c', hp: 260, ups: 1, back: 0.45, wall: 7, smart: 0.5, dmg: 11, wind: 0.8, gap: [1.6, 2.8], big: 0.25, more: 0.35, chain: 1 },
  { name: 'Viktor', id: 'viktor', color: '#7A1FB8', trim: '#E8C060', hp: 300, ups: 2, back: 0.45, wall: 9, smart: 0.75, dmg: 13, wind: 0.68, gap: [1.3, 2.4], big: 0.35, more: 0.5, chain: 2 },
];
const LEN = 180, RAGE = 6;      // durée d'une partie et de la rage, en secondes
const rnd = (a, b) => a + Math.random() * (b - a);

export class BoxingGame extends TeenGame {
  constructor(app) { super(app, 'boxing'); }
  build() {
    const w = this.world = new RoomWorld(this.stage, { fov: 58, key: [1.8, 6.5, 3.2], keyPower: 4.2, shadowSize: 4.6, exposure: 0.92, env: 0.5, back: '#05060a', hemi: ['#8fa6e0', '#5a4a40', 0.55], lamps: [['#fff3dc', 16, 0, 4.8, 0, 4, 4], ['#6f8dff', 6, -5, 3, -2, 1, 4], ['#ff7a5a', 5, 5, 3, -2, 1, 4], ['#ffffff', 5, 0, 3, 5, 5, 1]] }), sc = w.scene, P = (g, m, o) => part(g, m, { parent: sc, ...o });
    w.halfShadow = true; w.maxPx = 0.85e6;      // boxe : la fluidité et la vitesse de lecture des gestes passent avant la finesse
    // ring : toile tendue, jupe, poteaux rembourrés, cordes gainées
    const top = canvasTex(1024, 1024, (c, W) => { c.fillStyle = '#D9DDE2'; c.fillRect(0, 0, W, W); c.strokeStyle = '#A8202A'; c.lineWidth = 46; c.strokeRect(60, 60, W - 120, W - 120); c.strokeStyle = '#1F3E86'; c.lineWidth = 16; c.beginPath(); c.arc(512, 512, 205, 0, 7); c.stroke(); c.fillStyle = '#1F3E86'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 118px Arial'; c.fillText('BOXE', 512, 486); c.font = '700 44px Arial'; c.fillText('CLUB', 512, 570); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(70,66,60,${Math.random() * 0.06})`; c.beginPath(); c.ellipse(Math.random() * W, Math.random() * W, 6 + Math.random() * 40, 3 + Math.random() * 14, Math.random() * 3, 0, 7); c.fill(); } });
    const mat = new THREE.MeshStandardMaterial({ map: top, color: '#b9bcc4', roughness: 0.85, normalMap: pbrTex('fabric_pattern_07', 'n', 16), normalScale: new THREE.Vector2(0.3, 0.3) }); mat.userData.own = true; P(plane(7, 7), mat, { pos: [0, 0.001, -1.2], rot: [-Math.PI / 2, 0, 0] }); P(box(7.06, 0.12, 7.06, 0.04), paint('#1b2a55', 0.7), { pos: [0, -0.07, -1.2] }); P(box(6.9, 0.95, 6.9, 0), paint('#10182f', 0.9), { pos: [0, -0.6, -1.2] }); P(plane(60, 60), pbr('concrete_floor', { x: 14, color: '#565a66' }), { pos: [0, -1.05, 0], rot: [-Math.PI / 2, 0, 0] });
    const pad = [paint('#B01E26', 0.45), paint('#1D4FA0', 0.45)]; [[-3.2, -4.4, 0], [3.2, -4.4, 1], [-3.2, 2, 1], [3.2, 2, 0]].forEach(([x, z, k]) => { P(cyl(0.055, 0.055, 2.5, 18), metal('#b7bcc6', 0.28), { pos: [x * 1.045, 0.25, z + Math.sign(z + 1.2) * 0.14] }); P(box(0.2, 1.25, 0.2, 0.07), pad[k], { pos: [x, 0.95, z] }); });
    [0.42, 0.78, 1.14, 1.5].forEach((y, i) => { const m = [paint('#c5c9d1', 0.5), pad[1], paint('#c5c9d1', 0.5), pad[0]][i], g = () => new THREE.CapsuleGeometry(0.026, 6.3, 4, 12); P(g(), m, { pos: [0, y, -4.4], rot: [0, 0, Math.PI / 2] }); for (const x of [-3.2, 3.2]) P(g(), m, { pos: [x, y, -1.2], rot: [Math.PI / 2, 0, 0] }); }); for (const x of [-1.1, 1.1]) P(box(0.035, 1.12, 0.012, 0.004), paint('#e6e8ec', 0.7), { pos: [x, 0.96, -4.4] });
    // public dans la pénombre, écrans et structure de projecteurs
    const at = []; for (let r = 0; r < 7; r++) for (let a = -1.35 + (r % 2) * 0.03; a < 1.35; a += 0.62 / (6.4 + r)) { if (Math.random() < 0.12) continue; const R = 6.3 + r * 0.95; at.push([Math.sin(a) * R, -1.05 + r * 0.34, -1.2 - Math.cos(a) * R]); } this.crowd = new Crowd(w, this.stage, at, { light: '#6d7290' }); for (let r = 1; r < 7; r++) P(new THREE.CylinderGeometry(5.95 + r * 0.95, 5.95 + r * 0.95, 0.34, 48, 1, true, Math.PI * 0.5, Math.PI), paint('#12141c', 0.95, { side: THREE.DoubleSide }), { pos: [0, -1.22 + r * 0.34, -1.2], shadow: false });
    const scr = canvasTex(1024, 256, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#7a121a'); g.addColorStop(0.5, '#1a1030'); g.addColorStop(1, '#123a86'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 130px "Arial Narrow", Arial'; c.fillText('GRAND GALA', W / 2, H / 2 - 14); c.font = '600 38px Arial'; c.fillStyle = '#F2C84B'; c.fillText('Boxe éducative : trois adversaires', W / 2, H - 42); }), sm = new THREE.MeshBasicMaterial({ map: scr, color: new THREE.Color(0.55, 0.55, 0.55) }); sm.userData.own = true; P(plane(7.4, 1.85), sm, { pos: [0, 3.95, -10.6], shadow: false }); P(box(7.7, 2.1, 0.2, 0.05), paint('#0b0c10', 0.5), { pos: [0, 3.95, -10.75], shadow: false });
    for (const z of [-5.6]) { for (const y of [3.9, 4.25]) P(cyl(0.035, 0.035, 11, 10), metal('#8b909a', 0.4), { pos: [0, y, z], rot: [0, 0, Math.PI / 2], shadow: false }); for (let i = -10; i < 10; i++) P(cyl(0.016, 0.016, 0.5, 6), metal('#8b909a', 0.4), { pos: [i * 0.55 + 0.27, 4.07, z], rot: [0, 0, i % 2 ? 0.78 : -0.78], shadow: false }); }
    for (const [x, c] of [[-4, '#8fb0ff'], [-2, '#fff0d2'], [0, '#fff0d2'], [2, '#fff0d2'], [4, '#ff9a86']]) { P(cyl(0.13, 0.17, 0.34, 20), paint('#101216', 0.5), { pos: [x, 3.72, -5.5], rot: [-0.45, 0, -x * 0.06], shadow: false }); P(new THREE.CircleGeometry(0.14, 24), glow(c, 5), { pos: [x * 0.985, 3.55, -5.41], rot: [Math.PI / 2 - 0.45, 0, 0], shadow: false }); w.beam([x, 3.6, -5.45], [x * 0.35, -0.2, -2], c, 1.15, 0.11); }
    // gants du joueur : le poing part vers l'avant (-z), l'avant-bras s'étire jusqu'au coude, hors de l'image
    this.gloves = {}; const sk = plainCloth('#1c2742');
    for (const [k, s] of [['l', -1], ['r', 1]]) {
      const g = new THREE.Group(); w.add(g); const q = new THREE.Group(); q.rotation.x = -Math.PI / 2; g.add(q); const m = glove('#B3161E', -s); m.scale.setScalar(1.12); m.castShadow = false; q.add(m); m.material.transparent = true;
      const arm = part(cyl(0.05, 0.078, 1, 20).translate(0, -0.5, 0), sk.clone(), { parent: q, pos: [0, -0.15, 0], shadow: false }); arm.material.transparent = true; arm.material.userData.own = true; arm.userData.keep = m.userData.keep = true;
      this.gloves[k] = { g, s, m, arm, pos: V(s * 0.25, -0.3, -0.7), from: V(), to: V(), k: 9, kind: 'jab', op: 1, bump: 0 };
    }
    this.hp = 100; this.idx = 0; this.camX = 0; this.camY = 0; this.combo = 0; this.comboT = 0; this.flash = 0; this.kos = 0; this.maxCombo = 0; this.hits = 0; this.thrown = 0;
    this.rage = 0; this.rageT = 0; this.kick = 0; this.stop = 0; this.fall = null; this.falls = 0; this.fallK = 0; this.orbit = 0; this.lastPop = -9; this.blocked = 0;
    lighten(this.world, [0.2, 0.21, 0.26]);
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.017 : 0.04; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    this.stars = new THREE.Group(); const sg = new THREE.ShapeGeometry(sh); for (let i = 0; i < 5; i++) part(sg, glow('#ffd24a', 1.6), { parent: this.stars, shadow: false }); w.add(this.stars); this.stars.visible = false;
    const halo = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffd98a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), hm = new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }); hm.userData.own = true;
    this.spark = part(plane(0.5, 0.5), hm, { shadow: false }); this.spark.renderOrder = 5; w.add(this.spark); this.flare = 0; this.newFoe();
    this.world.camera.rotation.order = 'YXZ'; this.world.camera.position.set(0, 1.5, 0.6);
  }
  newFoe() {
    const d = FOES[this.idx];
    if (this.foe) { this.world.scene.remove(this.foe.fig.g); this.foe.fig.dispose(); this.foe.skin.dispose(); }
    const lea = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.36, normalMap: pbrTex('leather_red_02', 'n', 3), normalScale: new THREE.Vector2(0.4, 0.4) }); lea.userData.own = true;
    const skin = markedSkin(d.id, !this.world.hi), fig = new Person(d.id, { skin, top: jersey({ base: d.color, trim: d.trim, name: d.name.toUpperCase(), style: 'side', ink: d.trim }), bottom: shorts(d.trim === '#14161c' ? '#14161c' : '#f0f0f0', d.color), guard: lea, shoe: '#ffffff', lite: !this.world.hi });
    const gl = [glove(d.color, 1), glove(d.color, -1)]; gl.forEach((g, i) => { g.position.y = 0.045; g.scale.setScalar(1.1); fig.hand[i].add(g); }); this.world.add(fig.g);
    // yaw, pitch, roll : la tête et le buste encaissent comme des ressorts ; back : recul ; sway : pas de côté
    const S = () => ({ p: 0, v: 0 });
    this.foe = { d, fig, gl, skin, face: V(0, 1.6, -0.85), hp: d.hp, shown: d.hp, ups: d.ups, st: 'enter', t: 0, high: true, guardT: 2, wall: d.wall, next: rnd(...d.gap) + 1.2, x: 0, side: 1, seq: 0, taken: 0, hurt: 0, sit: 0, hz: 0, tl: [0, 0, 0], heat: [0, 0], sp: { yaw: S(), pitch: S(), roll: S(), back: S(), fold: S() }, hands: [V(-0.12, 1.4, 0.3), V(0.12, 1.4, 0.3)] };
  }
  begin() { this.sfx.bell(1); this.say(`${this.foe.d.name} entre sur le ring`); }
  idle(dt) { this.motion(dt); }
  after(dt) { this.motion(dt); }
  // point du ring (repère du joueur) vers la scène : le décor tourne lentement autour des boxeurs
  at(x, y, z) { const c = Math.cos(this.orbit), s = Math.sin(this.orbit), dz = z + 1.1; return V(x * c + dz * s, y, -1.1 - x * s + dz * c); }
  get open() { return ['open', 'stun'].includes(this.foe.st); }

  step(dt) {
    const f = this.foe, r = this.rig;
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (this.rageT > 0 && (this.rageT -= dt) <= 0) { this.rage = 0; if (f.st === 'stun') { this.set('idle'); f.next = 1; } }
    if (this.fall) this.fallen(dt); else this.brain(dt);
    if (this.phase !== 'play') return;
    for (const p of r.ev.punch) this.punch(p);
    if (this.time > LEN && this.phase === 'play' && !this.fall && !['down', 'rise'].includes(f.st)) this.over(this.kos > 0, 'Temps écoulé', this.recap(`Adversaires battus : ${this.kos} sur 3.`));
    this.motion(dt);
  }
  recap(s) { return `${s} ${this.hits} coups portés, plus longue série : ${this.maxCombo}`; }
  set(s) { this.foe.st = s; this.foe.t = 0; }

  // ---------- l'adversaire ----------
  brain(dt) {
    const f = this.foe; f.t += dt; f.taken = Math.max(0, f.taken - dt * 1.2);
    // il protège la tête ou le ventre, et finit par couvrir l'endroit où il est le plus touché
    f.guardT -= dt; f.heat[0] *= Math.exp(-dt * 0.5); f.heat[1] *= Math.exp(-dt * 0.5);
    if (f.guardT <= 0) { f.high = Math.random() < f.d.smart ? f.heat[0] >= f.heat[1] : Math.random() < 0.6; f.guardT = rnd(1.4, 2.8); f.wall = Math.min(f.d.wall, f.wall + 2); }
    if (f.st === 'enter' && f.t > 0.9) this.set('idle');
    else if (f.st === 'idle') { f.next -= dt; if (f.next <= 0) { f.seq = Math.random() < f.d.more ? 1 + Math.floor(Math.random() * f.d.chain) : 0; f.big = Math.random() < f.d.big; f.side = Math.random() < 0.5 ? -1 : 1; this.wind(); } }
    else if (f.st === 'wind' && f.t > f.windLen) { this.set('hit'); this.impact(); }
    else if (f.st === 'hit' && f.t > 0.2) { if (f.seq > 0) { f.seq--; f.side *= -1; f.big = false; this.wind(0.6); } else { this.set('open'); f.openLen = f.dodged ? 1.5 : 0.7; f.dodged = false; } }
    else if (f.st === 'open' && f.t > f.openLen) { this.set('idle'); f.next = rnd(...f.d.gap); }
    else if (f.st === 'down') {
      const n = Math.floor(f.t / 0.75); if (n > f.count) { f.count = n; if (f.ups > 0 ? n < 4 : n < 3) { this.sfx.beep(false); this.say(String(n), '#fff', 0.7); } }
      if (f.ups > 0 && f.t > 3.1) { f.ups--; f.hp = f.d.hp * f.d.back; f.wall = f.d.wall; this.set('rise'); this.say(`${f.d.name} se relève !`); this.hype('he'); }
      else if (f.ups <= 0 && f.t > 2.3) this.knockout();
    } else if (f.st === 'rise' && f.t > 0.8) { this.set('idle'); f.next = 1.2; }
    else if (f.st === 'ko' && f.t > 2) {
      this.idx++;
      if (this.idx >= FOES.length) { this.points(Math.max(0, LEN - this.time) * 10); this.over(true, 'Champion !', this.recap('Les 3 adversaires battus.')); return; }
      this.hp = Math.min(100, this.hp + 40); this.newFoe(); this.say(`${this.foe.d.name} entre sur le ring`); this.sfx.bell(1);
    }
  }
  wind(k = 1) { const f = this.foe; f.windLen = f.d.wind * k * (f.big ? 1.3 : 1); f.taken = 0; this.set('wind'); this.sfx.warn(); }
  impact() {
    const f = this.foe, o = this.rig.out, at = { x: this.app.W * (0.5 + f.side * 0.12), y: this.app.H * 0.5 };
    // esquive : se pencher franchement d'un côté ou de l'autre, ou s'accroupir
    if (Math.abs(o.lean) > 0.42 || o.crouch > 0.45) { this.points(40); f.dodged = true; f.seq = 0; this.addRage(0.1); this.word('Esquivé !', at, { color: C.teal, size: 0.06 }); this.app.sound.whoosh(); }
    else if (o.guard) { this.points(15); this.hp -= f.big ? f.d.dmg * 0.4 : 0.5; this.addRage(0.04); this.blocked = 1; for (const k of ['l', 'r']) this.gloves[k].bump = 1; this.word(f.big ? 'Garde secouée' : 'Bloqué', at, { color: '#fff', size: 0.05 }); this.sfx.block(); this.world.shake(f.big ? 0.14 : 0.06); }
    else {
      this.hp -= f.d.dmg * (f.big ? 1.6 : 1); this.flash = 1; this.combo = 0; this.sfx.hurt(); this.hype('oh'); this.world.shake(f.big ? 0.3 : 0.18);
      this.word(f.big ? 'BAM !' : 'PAF !', at, { color: '#fff', burst: C.red, size: 0.09 });
    }
    if (this.hp <= 0) {
      this.hp = 0; this.falls++; this.rageT = 0; this.rage *= 0.5; this.fall = { t: 0, n: 0, got: 0, need: 8 + this.falls * 4 }; this.set('idle'); f.next = 2; this.sfx.boom(); this.say('Au tapis !', C.red, 1.2);
    }
  }
  // le joueur est au tapis : il se relève en frappant dans le vide
  fallen(dt) {
    const F = this.fall; F.t += dt; const n = Math.floor(F.t / 0.95); if (n > F.n) { F.n = n; if (n < 10) this.sfx.beep(false); }
    if (F.got >= F.need) { this.fall = null; this.hp = Math.max(35, 70 - this.falls * 12); this.say('Debout !', C.green); this.hype('ouais'); this.sfx.beep(true); this.foe.next = 1.6; }
    else if (F.n >= 10) { this.over(false, 'KO !', this.recap(`${this.foe.d.name} a gagné ce combat.`)); this.fallK = 1; }
  }
  floor() {
    const f = this.foe; f.hp = 0; f.count = 0; this.set('down'); this.stop = 0.12; this.kick = 1; this.sfx.boom(); this.hype('ovation'); this.points(200); this.say('Au tapis !', C.yellow, 1);
    if (this.rageT > 0) { this.rageT = 0; this.rage = 0; } this.world.shake(0.25);
  }
  knockout() { const f = this.foe; this.set('ko'); this.kos++; this.points(300 + this.hp * 3); this.say('KO !', C.yellow, 1.8); this.sfx.bell(3); this.hype('ovation', { at: 0.1 }); this.world.bits.burst(this.at(f.x, 1.5, -1), { n: 40, speed: 5, size: 0.03, colors: ['#ffd24a', '#ffffff', f.d.color] }); }
  addRage(n) {
    if (this.rageT > 0 || this.rage >= 1) return; this.rage = Math.min(1, this.rage + n);
    if (this.rage >= 1 && !['down', 'ko', 'rise', 'enter'].includes(this.foe.st)) { this.rageT = RAGE; this.set('stun'); this.say('Déchaîne-toi !', C.orange, 1.6); this.hype('wouh'); this.sfx.boom(); this.kick = 1; }
    else if (this.rage >= 1) this.rage = 0.95;
  }

  // ---------- un coup du joueur ----------
  punch(p) {
    const f = this.foe, g = this.gloves[p.side], s = g.s, kind = p.kind || 'jab';
    if (this.phase !== 'play') return;
    if (['down', 'ko'].includes(f.st) && !this.fall) return;      // on ne frappe pas un adversaire au tapis
    g.k = 0; g.kind = kind; g.low = !!p.low; g.from.copy(g.pos); this.thrown++;
    if (this.fall) { this.fall.got++; this.app.sound.whoosh(); this.sfx.block(); return; }
    if (['enter', 'rise'].includes(f.st)) { this.app.sound.whoosh(); return; }
    const rage = this.rageT > 0, open = this.open || rage, y = p.low ? 1.18 : 1.58, at = this.at(f.x * 0.9 + s * 0.05, y, -0.62);
    const covered = !open && f.st === 'idle' && (p.low ? !f.high : f.high) && kind !== 'upper', part = covered ? (kind === 'hook' ? 0.6 : 0.3) : 1;
    const strong = p.power > 0.78 || kind !== 'jab', dmg = 3 * (0.65 + p.power * 0.6) * (kind === 'jab' ? 1 : 1.45) * part * (open ? 1.35 : 1) * (rage ? 1.35 : 1) * (1 + Math.min(0.35, this.combo * 0.012));
    f.hp -= dmg; this.hits++; this.combo++; this.comboT = 1.6; this.maxCombo = Math.max(this.maxCombo, this.combo); f.heat[p.low ? 1 : 0] += 1; f.taken += covered ? 0.4 : 1;
    this.points((covered ? 5 : 10) * (1 + Math.min(4, Math.floor(this.combo / 10))) * (rage ? 2 : 1)); this.addRage((covered ? 0.012 : 0.022) * (strong ? 1.4 : 1));
    // le corps encaisse, dans le sens du coup
    const z = f.sp, a = (covered ? 0.45 : 1) * (0.7 + p.power * 0.6) * (rage ? 1.2 : 1);
    if (p.low) { z.fold.v += 6.5 * a; z.back.v += 1.5 * a; z.yaw.v += -s * 2 * a; }
    else if (kind === 'hook') { z.yaw.v += -s * 19 * a; z.roll.v += s * 9 * a; z.back.v += 0.7 * a; }
    else if (kind === 'upper') { z.pitch.v += -17 * a; z.back.v += 1.6 * a; }
    else { z.pitch.v += -10 * a; z.yaw.v += -s * 9 * a; z.roll.v += s * 4 * a; z.back.v += 1.3 * a; }
    if (!covered) { f.hurt = 1; if (!p.low) this.mark(s, kind, dmg); }
    this.kick = Math.max(this.kick, strong ? 0.6 : 0.3); if (strong && !covered) this.stop = 0.045;
    if (covered) { this.sfx.guard(); this.world.bits.burst(at, { n: 4, colors: ['#ffffff'], speed: 2, size: 0.01, life: 0.3 }); f.wall -= strong ? 1.5 : 1; if (f.wall <= 0) { f.wall = f.d.wall; this.set('open'); f.openLen = 1.7; this.word('Garde cassée !', this.at(f.x, 1.95, -0.9), { size: 0.06, color: C.yellow }); this.sfx.boom(); this.hype('he'); } }
    else {
      this.sfx.punch(0.65 + p.power * 0.4, p.low, strong); this.world.shake(strong ? 0.09 : 0.05);
      this.world.bits.burst(at, { n: strong ? 14 : 8, colors: rage ? ['#ffd24a', '#ff8a1f', '#ffffff'] : ['#ffffff', '#cfe4ff'], speed: strong ? 4 : 3, size: 0.013, life: 0.45, dir: this.at(-s * 1.4, 0, -1.1).sub(this.at(0, 0, -1.1)).setY(kind === 'upper' ? 2.5 : 0.8) });
      // assez de coups pendant qu'il arme : son attaque est coupée
      if (f.st === 'wind' && !f.big && f.taken >= 3) { this.set('open'); f.openLen = 0.9; f.seq = 0; this.points(50); this.word('Contré !', this.at(f.x, 1.95, -0.9), { size: 0.06, color: C.teal }); }
      if ((strong || rage) && this.t - this.lastPop > (rage ? 0.4 : 0.7)) { this.lastPop = this.t; this.word(['POW !', 'BOUM !', 'CLAC !', 'TCHAC !', 'BIM !'][this.hits % 5], this.at(f.x - s * 0.34, y + 0.12, -0.9), { color: '#fff', burst: rage ? C.red : C.orange, size: 0.055, life: 0.5 }); }
    }
    if (this.combo % 10 === 0) { this.hype(this.combo % 20 ? 'he' : 'ouais'); this.word(`Série de ${this.combo} !`, { x: this.app.W * 0.2, y: this.app.H * 0.32 }, { size: 0.055 }); }
    if (f.hp <= 0) this.floor();
  }

  // Le visage encaisse : grimace immédiate, éclat à l'impact, et une marque qui s'installe du côté touché (sans plaie ni sang)
  mark(s, kind, dmg) {
    const f = this.foe, F = f.fig.face, L = f.skin.userData.lvl.value, side = s < 0 ? 0 : 1, i = kind === 'upper' ? 5 : kind === 'hook' ? 2 + side : [side, 2 + side, side, 4][this.hits % 4];
    F.ouch = 1; F.blink = 1; F.smile = F.effort = 0; L[i] = Math.min(1, L[i] + dmg / f.d.hp * 3.2); this.flare = 1;
  }

  // ---------- mouvement, à chaque image ----------
  motion(dt) {
    const f = this.foe, o = this.rig.out, t = this.t; if (this.phase !== 'play') f.t += dt; if (this.phase === 'count' && f.st === 'enter') f.t = Math.min(f.t, 0.85);
    this.stop = Math.max(0, this.stop - dt); const slow = this.stop > 0 ? dt * 0.12 : dt;      // arrêt très bref à l'impact : le coup pèse
    this.orbit = Math.sin(t * 0.21) * 0.24; this.kick = damp(this.kick, 0, 9, dt); this.flash = damp(this.flash, 0, 4, dt); this.blocked = damp(this.blocked, 0, 6, dt);
    this.moveFoe(slow, t); this.moveCam(dt, o); this.moveGloves(dt, o, t);
    this.crowd.update(dt, ['ko', 'down'].includes(f.st) || this.phase === 'end' || this.rageT > 0 ? 0.9 : this.combo > 8 ? 0.55 : 0.18);
  }
  moveFoe(dt, t) {
    const f = this.foe, z = f.sp, st = f.st, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; f.hurt = damp(f.hurt, 0, 5, dt); f.shown = damp(f.shown, f.hp, 6, dt);
    for (const [k, K, D, lim] of [['yaw', 120, 10, 1], ['pitch', 130, 11, 0.75], ['roll', 120, 10, 0.55], ['back', 60, 11, 0.34], ['fold', 130, 13, 0.6]]) { const q = z[k]; for (let i = 0; i < n; i++) { q.v += (-K * q.p - D * q.v) * h; q.p += q.v * h; } if (Math.abs(q.p) > lim) { q.p = Math.sign(q.p) * lim; q.v *= 0.3; } }
    const down = st === 'down' || st === 'ko', e = st === 'enter' ? clamp(f.t / 0.8, 0, 1) : 1, stun = st === 'stun', i = f.side === 1 ? 1 : 0, hop = down ? 0 : 1;
    f.x = damp(f.x, down ? 0 : stun ? Math.sin(t * 1.7) * 0.1 : Math.sin(t * 0.8) * 0.2 + Math.sin(t * 1.9) * 0.08, 5, dt); f.sit = damp(f.sit, down ? 1 : 0, down ? 6 : 5, dt); const q = f.sit, mx = (a, b) => a + (b - a) * q;
    // garde : gants devant le visage, ou descendus devant le ventre
    const T = f.high ? [V(-0.135, 1.41, 0.31), V(0.135, 1.39, 0.34)] : [V(-0.13, 1.2, 0.33), V(0.12, 1.24, 0.36)]; let tilt = [f.high ? 0.12 : 0.24, 0.1, 0], step = 0, rate = 14;
    if (st === 'wind') { const k = clamp(f.t / (f.windLen * 0.45), 0, 1), k3 = clamp((f.t - f.windLen + 0.07) / 0.07, 0, 1); T[i].set(f.side * (0.34 + 0.16 * k), 1.36 + (f.big ? 0.22 * k : 0), -0.16 * k + 0.5 * k3); tilt = [0.02, f.side * -0.5 * k, 0]; }
    else if (st === 'hit') { T[i].set(f.side * 0.05, 1.5, 0.74); tilt = [0.3, f.side * 0.5, 0]; step = 0.34; rate = 40; }
    else if (st === 'open') { T[0].set(-0.3, 1.06, 0.24); T[1].set(0.3, 1.02, 0.22); tilt = [0.2, 0, Math.sin(t * 5) * 0.06]; }
    else if (stun) { T[0].set(-0.32, 0.98 + Math.sin(t * 4) * 0.05, 0.16); T[1].set(0.34, 0.94, 0.14); tilt = [0.12 + Math.sin(t * 3.1) * 0.09, Math.sin(t * 2.3) * 0.15, Math.sin(t * 2.7) * 0.14]; }
    if (this.fall) { T[0].set(-0.3, 1.85, 0.1); T[1].set(0.3, 1.85, 0.1); tilt = [-0.05, 0, 0]; }
    f.hands.forEach((p, k) => p.lerp(T[k], 1 - Math.exp(-rate * dt))); for (const k of [0, 1, 2]) f.tl[k] = damp(f.tl[k], tilt[k], rate + 4, dt); f.hz = damp(f.hz, step, 18, dt);
    const bob = Math.sin(t * 8) * 0.016 * hop, sw = Math.sin(t * 2.6) * 0.04 * (1 - q), b1 = Math.max(0, Math.sin(t * 8)) * 0.03 * (1 - q), b2 = Math.max(0, -Math.sin(t * 8)) * 0.03 * (1 - q), Y = z.yaw.p, P = z.pitch.p, R = z.roll.p, F = z.fold.p, B = z.back.p;
    const lift = (p, k) => { const s = k ? 1 : -1, w = p.clone(); w.x += -Y * 0.1; w.z += P * 0.12 - F * 0.1; w.y += -F * 0.16; return w.lerp(V(s * 0.38, 0.1, -0.82), q).toArray(); };
    f.fig.pose({ dt, hip: [sw, mx(0.86 + bob - Math.abs(F) * 0.05, 0.15), mx(f.hz - F * 0.14, -0.52)], tilt: [mx(f.tl[0] + P * 0.45 + F * 0.75, -0.32 + Math.sin(t * 3) * 0.05), (f.tl[1] + Y * 0.55) * (1 - q), mx(f.tl[2] + R * 0.5 - sw * 1.2, Math.sin(t * 2.2) * 0.1)], hands: f.hands.map(lift), elbows: [[-0.55, -1, -0.15], [0.55, -1, -0.15]], feet: [[mx(-0.17, -0.2), 0.05 + b1, mx(0.2 + f.hz * 0.3 - B * 0.2, 0.32)], [mx(0.2, 0.22), 0.05 + b2, mx(-0.16 - B * 0.35, 0.26)]], knees: [[-0.3, q, 1], [0.45, q, 1]], headTilt: [mx(0.08 + P * 1.05 - F * 0.2, 0.25), Y * 1.0 - f.tl[1] * 0.5, mx(R * 0.9, Math.sin(t * 2.6) * 0.18)] });
    f.fig.mood(down ? 'ko' : f.hurt > 0.3 || st === 'open' || stun ? 'hurt' : st === 'wind' || st === 'hit' ? 'effort' : 'ok');
    // au tapis, des étoiles tournent autour de sa tête
    const g = f.fig.g; g.position.copy(this.at(f.x + (1 - e) * 1.6, 0, -0.88 - B - (this.rageT > 0 ? 0.08 : 0) - (1 - e) * 1.9)); g.rotation.set(0, this.orbit + (1 - e) * -0.5, 0);
    g.updateMatrix(); const hd = f.fig.head; f.face.set(0, 0.045, 0.11).applyQuaternion(hd.quaternion).add(hd.position).applyMatrix4(g.matrix);
    this.stars.visible = q > 0.5; if (this.stars.visible) { this.stars.position.copy(hd.position).applyMatrix4(g.matrix).y += 0.2; this.stars.children.forEach((o, i) => { const a = t * 3.4 + i * Math.PI * 0.4; o.position.set(Math.cos(a) * 0.24, Math.sin(a * 2) * 0.025, Math.sin(a) * 0.24); o.quaternion.copy(this.world.camera.quaternion); o.rotateZ(t * 2 + i); }); }
    this.flare = damp(this.flare, 0, 11, dt); this.spark.visible = this.flare > 0.03; if (this.spark.visible) { this.spark.position.copy(f.face).addScaledVector(V().copy(this.world.camera.position).sub(f.face).normalize(), 0.02); this.spark.quaternion.copy(this.world.camera.quaternion); this.spark.scale.setScalar(0.45 + (1 - this.flare) * 0.6); this.spark.material.opacity = this.flare * 0.42; }
    // signal d'attaque : le gant qui va frapper s'allume
    f.gl.forEach((m, k) => { const on = st === 'wind' && k === i; m.material.emissive.set(f.big ? '#ff1800' : '#ffb000'); m.material.emissiveIntensity = damp(m.material.emissiveIntensity, on ? 1 + Math.sin(t * 30) * 0.25 : 0, 25, dt); m.material.color.setScalar(on ? 0.12 : 1); m.scale.setScalar(on ? 1.24 : 1.1); });
  }
  moveCam(dt, o) {
    const cam = this.world.camera, f = this.foe; this.camX = damp(this.camX, o.lean * 0.42, 14, dt); this.camY = damp(this.camY, -o.crouch * 0.45, 14, dt); this.fallK = damp(this.fallK, this.fall || (this.phase === 'end' && !this.win && this.hp <= 0) ? 1 : 0, 6, dt); const d = this.fallK;
    const kd = f.st === 'down' || f.st === 'ko' ? 1 : 0; this.look = damp(this.look || 0, kd, 4, dt);
    cam.position.copy(this.at(this.camX, 1.6 + this.camY - d * 1.05, 0.52)); cam.rotation.set(-0.1 + d * 0.62 - this.look * 0.34 + this.kick * 0.012, this.orbit - f.x * 0.12 + this.camX * 0.1, -this.camX * 0.2 + d * 0.35); const fov = 58 - this.kick * 2.2 + (this.rageT > 0 ? 3 : 0); if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  }
  // Les gants suivent les vraies mains en continu ; un coup reconnu part aussitôt vers sa cible, puis revient vers la main.
  moveGloves(dt, o, t) {
    const cam = this.world.camera, r = this.rig, f = this.foe, inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(), rage = this.rageT > 0;
    for (const k of ['l', 'r']) {
      const q = this.gloves[k], h = r.h[k], s = q.s; q.bump = damp(q.bump, 0, 9, dt); let x = s * 0.3, y = -0.27 + Math.sin(t * 5 + s) * 0.012, z = -0.72, ext = 0;
      if (r.present && h.ok) { ext = h.ext || 0; x = clamp((h.px ?? h.x) * 0.36 + s * 0.09, -0.75, 0.75); y = clamp(-0.17 - (h.py ?? h.y) * 0.3, -0.5, 0.3); z = -0.7 - ext * 0.45; }
      if (o.guard) { x = x * 0.4 + s * 0.17; y = y * 0.4 - 0.05; z = -0.58 + q.bump * 0.12; }
      if (this.look > 0.3) { x = s * 0.44; y = -0.46; z = -0.7; }      // adversaire au tapis : gants baissés
      const T = V(x, y, z); let out = 0;
      if (q.k < 1.2) {
        q.k += dt / 0.075; const a = clamp(q.k, 0, 1), e = 1 - (1 - a) * (1 - a); if (q.low) q.to.copy(this.at(f.x * 0.9 + s * 0.045, 1.17, -0.56 - Math.min(0.1, f.sp.back.p))).applyMatrix4(inv);
        else { q.to.copy(f.face).applyMatrix4(inv); q.to.x += s * (q.kind === 'hook' ? 0.07 : 0.025); q.to.y -= q.kind === 'upper' ? 0.09 : 0.01; const L = q.to.length(); q.to.multiplyScalar((L - 0.13) / L); } if (this.fall) q.to.set(s * 0.1, 0.12, -1.2);
        q.pos.lerpVectors(q.from, q.to, e); const arc = Math.sin(a * Math.PI) * (a < 1 ? 1 : 0); if (q.kind === 'hook') q.pos.x += s * 0.26 * arc; if (q.kind === 'upper') q.pos.y -= 0.2 * arc; out = e;
      } else { q.pos.lerp(T, 1 - Math.exp(-24 * dt)); out = clamp((-q.pos.z - 0.75) / 0.5, 0, 1); }
      // du coude (hors de l'image) vers le poing
      const el = V(s * (0.36 + (q.kind === 'hook' ? 0.2 * out : 0)), -0.72 + out * 0.2, -0.5 + out * 0.42), dir = q.pos.clone().sub(el), len = dir.length(); dir.divideScalar(len);
      q.g.position.copy(q.pos).applyMatrix4(cam.matrixWorld); q.g.quaternion.setFromUnitVectors(V(0, 0, -1), dir).premultiply(cam.quaternion); q.g.rotateZ(-s * (0.25 + out * 0.5)); q.arm.scale.set(1, Math.max(0.3, len + 0.1), 1);
      // un peu transparents pour voir l'adversaire et sa grimace à travers ; pleins en garde
      q.op = damp(q.op, o.guard ? 1 : out > 0.35 ? 0.6 : 0.72, 14, dt); q.m.material.opacity = q.arm.material.opacity = q.op; q.m.material.emissive.set('#ff5a00'); q.m.material.emissiveIntensity = damp(q.m.material.emissiveIntensity, rage ? 0.55 + Math.sin(t * 14) * 0.2 : 0, 10, dt);
    }
  }

  hud(c, W, H, u) {
    const f = this.foe, bw = W * 0.29, y = 16 + u * 0.75, rage = this.rageT > 0;
    if (this.flash > 0.02) { c.fillStyle = `rgba(255,40,30,${this.flash * 0.4})`; c.fillRect(0, 0, W, H); }
    if (rage) { const g = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62); g.addColorStop(0, 'rgba(255,120,0,0)'); g.addColorStop(1, `rgba(255,110,0,${0.4 + Math.sin(this.t * 12) * 0.1})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const x0 = 16 + u * 1.9, x1 = W - 26 - bw;
    bar(c, x0, y, bw, u * 0.42, this.hp / 100, this.hp < 30 ? C.red : C.green); txt(c, 'Toi', x0, y - u * 0.42, u * 0.45, { align: 'left' });
    bar(c, x1, y, bw, u * 0.42, f.shown / f.d.hp, C.orange, { right: true }); txt(c, f.d.name, x1 + bw, y - u * 0.42, u * 0.45, { align: 'right' });
    this.drawTime(c, W, u, LEN - this.time); txt(c, String(Math.round(this.shown)), W / 2, 16 + u * 1.75, u * 0.62, { color: C.yellow });
    // jauge de rage, en bas
    const rw = W * 0.34, ry = H - u * 0.95; bar(c, (W - rw) / 2, ry, rw, u * 0.4, rage ? this.rageT / RAGE : this.rage, rage ? C.red : C.orange); txt(c, 'Rage', W / 2, ry - u * 0.42, u * 0.42, { color: rage ? C.yellow : '#fff' });
    if (this.combo > 2) { txt(c, String(this.combo), W - 34, H * 0.34, u * (1.7 + Math.max(0, this.comboT - 1.45) * 4), { align: 'right', color: rage ? C.orange : C.yellow }); txt(c, 'coups', W - 34, H * 0.34 + u * 1.15, u * 0.5, { align: 'right' }); }
    if (this.fall) { const F = this.fall; txt(c, String(Math.min(9, F.n + 1)), W / 2, H * 0.36, H * 0.2); txt(c, 'Frappe vite pour te relever !', W / 2, H * 0.55, H * 0.06, { color: C.yellow, max: W * 0.85 }); bar(c, W * 0.3, H * 0.63, W * 0.4, u * 0.5, F.got / F.need, C.green); return; }
    if (f.st === 'wind') { const k = H * 0.13 * (1 + Math.sin(this.t * 22) * 0.06), yy = H * 0.48; if (f.big) { txt(c, '⬅', W * 0.2, yy, k, { color: C.red }); txt(c, '➡', W * 0.8, yy, k, { color: C.red }); txt(c, 'Esquive !', W / 2, H * 0.8, H * 0.06, { color: C.red }); } else txt(c, 'Garde !', W / 2, H * 0.8, H * 0.055, { color: C.yellow }); }
    else if (f.st === 'stun' || f.st === 'open') txt(c, 'Vas-y, frappe !', W / 2, H * 0.8, H * 0.055, { color: C.yellow });
    else if (f.st === 'idle' && this.idx === 0 && this.time < 25 && this.combo > 3) txt(c, f.high ? 'Il couvre sa tête : vise le ventre' : 'Il couvre son ventre : vise la tête', W / 2, H * 0.8, H * 0.04);
  }
}
