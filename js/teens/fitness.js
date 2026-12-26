// Fitness : un coach 3D enchaîne les exercices, chaque mouvement est compté.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, plane, canvasTex, damp, clamp, instanced, place } from './engine.js';
import { RealWorld } from './real.js';
import { lighten, pbr, metal, paint, bright } from './mats.js';
import { Person, plainCloth, jersey } from './people.js';
import { part, join, vpaint } from './gear.js';
import { txt, panel, bar, INK } from './hud.js';

const WORK = 16, REST = 4;
const EX = {
  squat: { name: 'Squats', tip: 'Descends comme sur une chaise', bpm: 0.5, pts: 20 },
  jack: { name: 'Jumping jacks', tip: 'Saute, bras au-dessus de la tête', bpm: 0.85, pts: 12 },
  knee: { name: 'Montées de genoux', tip: 'Un genou, puis l’autre', bpm: 1.7, pts: 7 },
  box: { name: 'Boxe dans le vide', tip: 'Enchaîne les coups droits', bpm: 2, pts: 6 },
};
const PLAN = [['squat', 6], ['jack', 9], ['knee', 18], ['box', 20], ['squat', 8], ['jack', 11], ['knee', 22], ['box', 26]];

export class FitnessGame extends TeenGame {
  constructor(app) { super(app, 'fitness'); }
  build() {
    const w = this.world = new RealWorld(this.stage, { fov: 45, sun: [0.5, 0.62, 0.72], fog: [30, 190], haze: '#cfdcea', shadowSize: 3.4, exposure: 0.92 }), P = (g, m, o) => part(g, m, { parent: w.scene, ...o });
    // toit-terrasse : dalles, tapis de sol en caoutchouc, garde-corps vitré, bacs plantés
    P(box(12, 0.5, 9.5, 0.03), pbr('brushed_concrete', { x: 4, y: 3, color: '#d5d2cc', hi: w.hi }), { pos: [0, -0.262, -0.6] }); const deck = P(plane(11.6, 9.2), pbr('brushed_concrete', { x: 3, y: 2.4, map: false, color: '#aeb2b8', n: 0.8, hi: w.hi }), { pos: [0, -0.01, -0.6], rot: [-Math.PI / 2, 0, 0] }); deck.castShadow = false;
    P(box(6.2, 0.03, 4.4, 0.01), pbr('rubber_tiles', { x: 5, y: 3.6, color: bright('#8f9cb4', 4.5), n: 1, hi: w.hi }), { pos: [0, 0, -0.2] }); const mk = canvasTex(1024, 720, (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = '#18b7a4'; c.lineWidth = 12; c.strokeRect(24, 24, W - 48, H - 48); c.beginPath(); c.arc(W / 2, H / 2 + 26, 170, 0, 7); c.stroke(); c.globalAlpha = 0.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(W / 2 + s * 330, H / 2 - 60); c.lineTo(W / 2 + s * 330, H / 2 + 110); c.stroke(); } }), mm = new THREE.MeshStandardMaterial({ map: mk, transparent: true, roughness: 0.7, depthWrite: false }); mm.userData.own = true; P(plane(6, 4.2), mm, { pos: [0, 0.018, -0.2], rot: [-Math.PI / 2, 0, 0] }).castShadow = false;
    const glass = new THREE.MeshStandardMaterial({ color: '#bfe0ea', transparent: true, opacity: 0.17, roughness: 0.04, depthWrite: false }); glass.userData.own = true; const rail = []; for (let x = -5.6; x <= 5.7; x += 1.6) { P(plane(1.5, 0.92), glass, { pos: [x + 0.8, 0.52, -5.1], shadow: false }); rail.push([box(0.05, 1.06, 0.05, 0.01), '#c4c9d2', [x, 0.52, -5.1]]); } rail.push([box(11.5, 0.05, 0.08, 0.015), '#c4c9d2', [0, 1.05, -5.1]]); for (const s of [-1, 1]) { for (let z = -5.1; z < 3; z += 1.6) { P(plane(1.5, 0.92), glass, { pos: [s * 5.7, 0.52, z + 0.8], rot: [0, -s * Math.PI / 2, 0], shadow: false }); rail.push([box(0.05, 1.06, 0.05, 0.01), '#c4c9d2', [s * 5.7, 0.52, z]]); } rail.push([box(0.08, 0.05, 8.4, 0.015), '#c4c9d2', [s * 5.7, 1.05, -0.9]]); } P(join(rail), metal('#ffffff', 0.32, { vertexColors: true }));
    const leaf = [], tub = []; for (const x of [-4.6, -3.1, 3.1, 4.6]) { tub.push([box(1.2, 0.46, 0.5, 0.03), '#6b6f78', [x, 0.23, -4.6]], [box(1.1, 0.02, 0.4, 0), '#33271c', [x, 0.462, -4.6]]); for (let i = 0; i < 90; i++) { const a = Math.random() * 7, t = 0.35 + Math.random() * 0.75, r = Math.random() * 0.12, g = new THREE.PlaneGeometry(0.035, t * 0.8, 1, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const h = p.getY(k) / (t * 0.8) + 0.5; p.setX(k, p.getX(k) * (1.05 - h)); p.setZ(k, h * h * t * 0.42); p.setY(k, h * t * 0.8); } g.computeVertexNormals(); leaf.push([g, ['#4c7a34', '#6b9a45', '#3c6630', '#86ad58'][i % 4], [x + (Math.random() - 0.5) * 0.95 + Math.cos(a) * r, 0.46, -4.6 + (Math.random() - 0.5) * 0.25], [0, a, 0]]); } } P(join(tub), vpaint()); P(join(leaf), paint('#ffffff', 0.75, { vertexColors: true, side: THREE.DoubleSide }));
    // matériel : haltères, kettlebells, ballon, banc, portique
    const kit = []; for (const [x, z, r, c] of [[-2.55, 0.7, 0.075, '#23262d'], [-2.55, 1.0, 0.065, '#23262d'], [2.6, 0.55, 0.085, '#23262d']]) { for (const s of [-1, 1]) kit.push([new THREE.CylinderGeometry(r, r, 0.1, 6), c, [x + s * 0.12, r + 0.015, z], [0, 0, Math.PI / 2]], [cyl(r * 0.7, r * 0.7, 0.012, 20), '#19a695', [x + s * 0.174, r + 0.015, z], [0, 0, Math.PI / 2]]); kit.push([cyl(0.016, 0.016, 0.2, 14), '#c9ced6', [x, r + 0.015, z], [0, 0, Math.PI / 2]]); }
    for (const [x, z, k, c] of [[2.35, 1.1, 1, '#b3202a'], [2.8, 0.95, 0.85, '#1f56a8'], [-2.2, 1.45, 0.8, '#19a695']]) kit.push([new THREE.SphereGeometry(0.115 * k, 28, 20), c, [x, 0.12 * k + 0.01, z], [0, 0, 0], [1, 0.95, 1]], [new THREE.TorusGeometry(0.068 * k, 0.017 * k, 10, 26), '#2a2d34', [x, 0.255 * k, z]]);
    kit.push([box(1.3, 0.09, 0.34, 0.035), '#1d2027', [-3.9, 0.5, -1.4], [0, 1.1, 0]], [box(0.06, 0.46, 0.3, 0.01), '#9aa0aa', [-4.1, 0.23, -0.98], [0, 1.1, 0]], [box(0.06, 0.46, 0.3, 0.01), '#9aa0aa', [-3.7, 0.23, -1.82], [0, 1.1, 0]]); for (const [x, z] of [[3.3, -3.2], [5.1, -3.2], [3.3, -1.7], [5.1, -1.7]]) kit.push([box(0.08, 2.5, 0.08, 0.012), '#1f7f76', [x, 1.25, z]]); for (const z of [-3.2, -1.7]) kit.push([box(1.88, 0.08, 0.08, 0.012), '#1f7f76', [4.2, 2.46, z]], [cyl(0.018, 0.018, 1.8, 12), '#d5d9e0', [4.2, 2.2, z], [0, 0, Math.PI / 2]]); for (const x of [3.3, 5.1]) kit.push([box(0.08, 0.08, 1.5, 0.012), '#1f7f76', [x, 2.46, -2.45]]); P(join(kit), vpaint()); P(new THREE.SphereGeometry(0.33, 40, 28), paint('#6d5bd0', 0.38), { pos: [-3.3, 0.33, 0.35] });
    // la ville autour : façades vitrées, étages, équipements de toit
    const face = (base, win, dark) => canvasTex(256, 512, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const g = c.createLinearGradient(0, y * 32, 0, y * 32 + 26), k = Math.random(); g.addColorStop(0, k < 0.16 ? dark : win); g.addColorStop(1, dark); c.fillStyle = g; c.fillRect(x * 32 + 4, y * 32 + 5, 24, 22); if (k > 0.8) { c.fillStyle = 'rgba(255,250,235,.4)'; c.fillRect(x * 32 + 4, y * 32 + 5, 24, 8 + Math.random() * 8); } } });
    const FC = [['#c9c1b4', '#a9c4d8', '#4c6478'], ['#8e9aa8', '#b7d3e6', '#3d5468'], ['#b08a70', '#9db6c6', '#3f4f5c'], ['#dcdad4', '#93b1c4', '#41586a'], ['#5d7286', '#c2dcec', '#4a6880']].map(f => paint('#fff', 0.45, { map: face(...f), envMapIntensity: 1.3 })), roof = [], lots = FC.map(() => []), rn = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 150; i++) { const a = -1.7 + rn(i, 1) * 3.4, R = 17 + Math.sqrt(rn(i, 2)) * 90, h = 16 + rn(i, 3) * 20 + (rn(i, 4) > 0.86 ? 16 : 0) + R * 0.06, wd = 5 + rn(i, 5) * 6, x = Math.sin(a) * R, z = -Math.cos(a) * R + 2; lots[i % 5].push(place(x, h / 2 - 26 - (R < 32 ? 5 : 0), z, { ry: Math.round(rn(i, 6) * 3) * 0.5, sx: wd, sy: h, sz: wd * (0.8 + rn(i, 7) * 0.4) })); if (i % 2) roof.push(place(x + 0.8, h - 25.3 - (R < 32 ? 5 : 0), z, { sx: 1.8, sy: 1.5, sz: 1.4 })); }
    lots.forEach((l, i) => { const o = instanced(new THREE.BoxGeometry(1, 1, 1), FC[i], l, { parent: w.scene, outline: false }); o.castShadow = false; }); instanced(new THREE.BoxGeometry(1, 1, 1), paint('#9ea4ad', 0.6), roof, { parent: w.scene, outline: false }); P(plane(500, 500), paint('#7e868e', 0.9), { pos: [0, -26, -100], rot: [-Math.PI / 2, 0, 0], shadow: false });
    // la coach
    this.coach = new Person('maya', { top: jersey({ base: '#0f8f86', trim: '#0b3f4a', style: 'side', name: 'COACH' }), bottom: plainCloth('#1b1e2a', { roughness: 0.6 }), shoe: '#ffffff', lite: !w.hi }); w.add(this.coach.g); lighten(w, [0.36, 0.38, 0.4]);
    this.blk = 0; this.bt = -REST; this.reps = 0; this.total = 0; this.ph = 0; this.heat = 0; this.heatSum = 0; this.heatN = 0; this.goals = 0; this.downed = false; this.open = false; this.lk = { l: false, r: false }; this.lastRep = 0; this.cur = PLAN[0][0]; this.w = 0; this.noLegs = 0;
    w.camera.position.set(0, 1.35, 4.1); w.camera.lookAt(0, 0.98, 0);
  }
  get left() { return Math.ceil(WORK - this.bt); }
  idle(dt) { this.move(dt, 'squat', 0.6); }
  after(dt) { this.move(dt, 'win', 1); }
  begin() { this.announce(); }
  announce() { this.say(EX[PLAN[this.blk][0]].name, C.yellow, 2.4); this.sfx.beep(false); }

  step(dt) {
    const [id, goal] = PLAN[this.blk], e = EX[id];
    const was = this.bt; this.bt += dt; this.cur = id;
    if (was < 0 && this.bt >= 0) { this.sfx.beep(true); this.reps = 0; }
    if (this.bt >= 0) this.detect(id, dt);
    // intensité : mouvements du corps + rythme des répétitions
    const pace = this.t - this.lastRep < 2.2 / e.bpm ? 0.75 : 0.1, mv = this.rig.present ? clamp(this.rig.motion / 5, 0, 1) : pace;
    this.heat = damp(this.heat, this.bt < 0 ? 0.25 : clamp(pace * 0.75 + mv * 0.45, 0, 1), 1.2, dt);
    if (this.bt >= 0) { this.heatSum += this.heat * dt; this.heatN += dt; }
    this.noLegs = this.rig.present && !this.rig.legs && id !== 'box' ? this.noLegs + dt : 0;
    if (this.bt >= WORK) {
      if (this.reps < goal) this.word(`${this.reps} sur ${goal}`, { x: this.app.W / 2, y: this.app.H * 0.4 }, { color: '#fff' });
      this.blk++; this.bt = -REST;
      if (this.blk >= PLAN.length) { const h = Math.round(this.heatSum / this.heatN * 100); this.points(h * 5); this.blk = PLAN.length - 1; this.over(this.goals >= 3, this.goals >= 6 ? 'Quelle forme !' : 'Séance finie', `${this.total} mouvements. Objectifs : ${this.goals} sur ${PLAN.length}. Intensité : ${h} %`); return; }
      this.announce();
    }
    this.move(dt, id, e.bpm);
  }
  detect(id, dt) {
    const r = this.rig, tap = !r.present && r.ev.tap;
    if (tap) return this.rep();
    if (!r.present) return;
    if (id === 'squat') { if (r.crouch > 0.5) this.downed = true; else if (this.downed && r.crouch < 0.22) { this.downed = false; this.rep(); } }
    if (id === 'jack') {
      const wide = r.feetWide == null || r.feetWide > 1.25, close = r.feetWide == null || r.feetWide < 1.25;
      if (r.armsUp && wide) this.open = true; else if (this.open && r.armsDown && close) { this.open = false; this.rep(); }
    }
    if (id === 'knee') for (const k of ['l', 'r']) { if (r.kneeUp[k] && !this.lk[k]) this.rep(); this.lk[k] = r.kneeUp[k]; }
    if (id === 'box') r.ev.punch.forEach(() => this.rep());
  }
  rep() {
    const [id, goal] = PLAN[this.blk]; this.reps++; this.total++; this.lastRep = this.t;
    this.points(EX[id].pts); this.app.sound.tick(1 + Math.min(1, this.reps / goal)); this.pulse = 1;
    if (this.reps === Math.ceil(goal / 2)) this.hype('allez');
    if (this.reps === goal) { this.goals++; this.hype('ouais'); this.points(100); this.word('Objectif ! +100', { x: this.app.W * 0.5, y: this.app.H * 0.32 }, { color: C.yellow, size: 0.08, life: 1.2 }); this.sfx.good(); this.world.bits.burst(V(0, 1.6, 0.3), { n: 36, speed: 4, size: 0.022, colors: [C.yellow, C.pink, C.white, C.teal] }); }
  }
  move(dt, id, bpm) {
    this.ph += dt * bpm; const p = this.ph * Math.PI * 2, s = (1 - Math.cos(p)) / 2, F = this.coach; this.pulse = damp(this.pulse || 0, 0, 6, dt);
    let o;
    if (id === 'squat') o = { hip: [0, 0.93 - s * 0.42, -s * 0.24], tilt: [s * 0.55, 0, 0], hands: [[-0.12 - (1 - s) * 0.14, 0.95 + s * 0.12, 0.2 + s * 0.42], [0.12 + (1 - s) * 0.14, 0.95 + s * 0.12, 0.2 + s * 0.42]], feet: [[-0.23, 0.05, 0.04], [0.23, 0.05, 0.04]] };
    else if (id === 'jack') { const a = s * 2.7 + 0.15, y = Math.abs(Math.sin(p)) * 0.1; o = { hip: [0, 0.91 + y, 0], hands: [[-0.23 - Math.sin(a) * 0.54, 1.44 + y - Math.cos(a) * 0.54, 0.05], [0.23 + Math.sin(a) * 0.54, 1.44 + y - Math.cos(a) * 0.54, 0.05]], feet: [[-0.1 - s * 0.32, 0.05 + y, 0.04], [0.1 + s * 0.32, 0.05 + y, 0.04]] }; }
    else if (id === 'knee') { const q = Math.sin(p / 2), l = Math.max(0, q), r = Math.max(0, -q); o = { hip: [0, 0.93, 0], tilt: [-0.05, 0, 0], hands: [[-0.26, 1.12 + r * 0.3, 0.1 + r * 0.25], [0.26, 1.12 + l * 0.3, 0.1 + l * 0.25]], feet: [[-0.12, 0.05 + l * 0.42, 0.04 + l * 0.16], [0.12, 0.05 + r * 0.42, 0.04 + r * 0.16]] }; }
    else if (id === 'box') { const q = Math.sin(p / 2), l = Math.max(0, q) ** 2, r = Math.max(0, -q) ** 2; o = { hip: [0, 0.89, 0], tilt: [0.1, (l - r) * -0.35, 0], hands: [[-0.14 + l * 0.1, 1.36, 0.28 + l * 0.42], [0.14 - r * 0.1, 1.36, 0.28 + r * 0.42]], feet: [[-0.2, 0.05, 0.14], [0.2, 0.05, -0.1]] }; }
    else { const y = Math.abs(Math.sin(this.t * 6)) * 0.16; o = { hip: [0, 0.92 + y, 0], hands: [[-0.42, 1.85 + y, 0.05], [0.42, 1.85 + y, 0.05]], feet: [[-0.16, 0.05 + y, 0.04], [0.16, 0.05 + y, 0.04]] }; }
    // les poses s'enchaînent en douceur ; les coudes et les genoux gardent un pli naturel
    o.elbows ||= id === 'jack' ? [[-1, -0.3, -0.5], [1, -0.3, -0.5]] : [[-0.7, -0.8, -0.35], [0.7, -0.8, -0.35]]; o.knees ||= id === 'squat' ? [[-0.42, 0, 1], [0.42, 0, 1]] : [[-0.18, 0, 1], [0.18, 0, 1]]; o.headTilt ||= [id === 'squat' ? -s * 0.35 : 0, Math.sin(this.t * 0.5) * 0.12, 0]; o.tilt ||= [0, 0, 0];
    const q = this.ps ||= structuredClone(o), k = 1 - Math.exp(-26 * dt); for (const n of ['hip', 'tilt', 'headTilt']) q[n].forEach((v, i) => { q[n][i] += (o[n][i] - v) * k; }); for (const n of ['hands', 'feet', 'elbows', 'knees']) q[n].forEach((h, j) => h.forEach((v, i) => { h[i] += (o[n][j][i] - v) * k; }));
    F.pose({ ...q, dt }); F.mood(id === 'win' || this.pulse > 0.25 || this.bt < 0 ? 'smile' : 'ok');
    const cam = this.world.camera; cam.position.x = Math.sin(this.t * 0.25) * 0.5; cam.lookAt(0, 0.98, 0); cam.updateMatrixWorld();
  }
  hud(c, W, H, u) {
    const [id, goal] = PLAN[this.blk], e = EX[id], rest = this.bt < 0;
    this.drawScore(c, W, u);
    // progression de la séance : une case par exercice
    const pw = Math.min(W * 0.4, 520) / PLAN.length; PLAN.forEach((_, i) => { c.fillStyle = INK; c.fillRect(W / 2 - pw * PLAN.length / 2 + i * pw, 18, pw - 5, 18); c.fillStyle = i < this.blk ? C.teal : '#fff'; const k = i < this.blk ? 1 : i === this.blk ? clamp(this.bt / WORK, 0, 1) : 0; c.fillRect(W / 2 - pw * PLAN.length / 2 + i * pw + 4, 22, (pw - 13) * k, 10); });
    const x = W * 0.04, y = H * 0.24, w = W * 0.25;
    panel(c, x, y, w, H * 0.44, { skew: 0.04 });
    txt(c, e.name, x + w / 2, y + H * 0.055, H * 0.043, { color: C.red, stroke: null, max: w * 0.86 });
    txt(c, rest ? String(Math.ceil(-this.bt)) : String(this.reps), x + w / 2, y + H * 0.2, H * (0.17 + 0.03 * (this.pulse || 0)), { color: rest ? C.teal : this.reps >= goal ? C.green : C.yellow });
    txt(c, rest ? 'Prépare-toi' : `objectif ${goal}`, x + w / 2, y + H * 0.325, H * 0.034, { color: INK, stroke: null, body: true });
    txt(c, e.tip, x + w / 2, y + H * 0.385, H * 0.026, { color: INK, stroke: null, body: true, max: w * 0.86 });
    if (!rest) txt(c, String(this.left), W / 2, H * 0.12, H * 0.09, { color: this.left <= 3 ? C.red : '#fff' });
    // intensité
    const bx = W * 0.91, by = H * 0.24, bh = H * 0.44, bw = W * 0.032; c.fillStyle = INK; c.fillRect(bx - 5, by - 5, bw + 10, bh + 10); c.fillStyle = '#fff'; c.fillRect(bx, by, bw, bh);
    c.fillStyle = this.heat > 0.7 ? C.red : this.heat > 0.4 ? C.orange : C.yellow; c.fillRect(bx, by + bh * (1 - this.heat), bw, bh * this.heat); txt(c, 'Intensité', bx + bw / 2, by + bh + H * 0.045, H * 0.032); txt(c, Math.round(this.heat * 100) + ' %', bx + bw / 2, by - H * 0.035, H * 0.038);
    if (this.noLegs > 2) txt(c, 'Recule un peu : je ne vois pas tes genoux', W / 2, H * 0.86, H * 0.045, { color: C.yellow });
    if (!this.rig.present) txt(c, 'Sans caméra : Espace ou clic = un mouvement', W / 2, H * 0.92, H * 0.03, { body: true });
  }
}
