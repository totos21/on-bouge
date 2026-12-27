// Équitation : on choisit son cheval, puis son parcours, et on court contre les quatre autres, vu depuis la selle.
import { TeenGame } from './game.js';
import { THREE, V, C, plane, damp, clamp, lerp, instanced, place, box } from './engine.js';
import { RealWorld, Puff, std, once } from './real.js';
import { lighten, paint } from './mats.js';
import { part } from './gear.js';
import { Crowd } from './people.js';
import { grassMat, hills, forest } from './nature.js';
import { Horse, Rider, HORSES, prepareHorse } from './horse.js';
import { COURSES, course, Parcours, Mount, rival } from './parcours.js';
import { domaine, PLACES } from './domaines.js';
import { txt, panel, bar, HoldButton, cursors, INK } from './hud.js';
import { startBeat } from './beat.js';
import { drawEmoji } from '../draw.js';
import { best } from './list.js';

const TR = new Map(), trace = (id) => { if (!TR.has(id)) TR.set(id, new Parcours(course(id))); return TR.get(id); }, LAPS = 2, PEOPLE = ['pub1', 'pub2', 'pub3', 'pub2', 'pub1'];
const STATS = [['vitesse', 'Vitesse'], ['saut', 'Saut'], ['virages', 'Virages']], JUDGE = { parfait: ['PARFAIT !', 100, C.yellow], bien: ['Bien !', 60, '#fff'], tot: ['Un peu tôt', 40, '#fff'], juste: ['De justesse', 40, '#fff'] };
const shoeGeo = once(() => { const g = new THREE.TorusGeometry(0.42, 0.085, 10, 30, Math.PI * 1.55); g.rotateZ(-Math.PI * 0.275); return g; });
function plan(c, T, x, y, w, lw, col = '#fff') { const b = T.box, k = w / Math.max(b.x1 - b.x0, b.z1 - b.z0), f = (X, Z) => [x + (X - (b.x0 + b.x1) / 2) * k, y + (Z - (b.z0 + b.z1) / 2) * k]; c.lineJoin = 'round'; for (const [l, q] of [[lw * 2.3, INK], [lw, col]]) { c.beginPath(); for (let i = 0; i < T.N; i += 8) c.lineTo(...f(T.S[i].x, T.S[i].z)); c.closePath(); c.lineWidth = l; c.strokeStyle = q; c.stroke(); } for (const j of T.fences) { const q = T.at(j.s), [a, d] = f(q.x, q.z); c.fillStyle = INK; c.beginPath(); c.arc(a, d, lw * 1.1, 0, 7); c.fill(); c.fillStyle = C.orange; c.beginPath(); c.arc(a, d, lw * 0.7, 0, 7); c.fill(); } return f; }

export class RideGame extends TeenGame {
  constructor(app) { super(app, 'equi'); }
  get recId() { return 'equi-' + this.co.id; }
  get heading() { return `${this.co.name}, avec ${this.ho.name}`; }
  enter(params = {}) {
    super.enter(params); const app = this.app, go = (p) => app.go('equi', p); this.bMenu = new HoldButton({ text: 'Parcours', icon: '🏇', fill: '#fff', onPress: () => go({ horse: params.horse }) });
    if (this.stageId === 'race') return; this.phase = 'pick'; this.pickT = 0; startBeat(app.sound, 'menu');
    this.picks = this.stageId === 'horse' ? HORSES.map(h => Object.assign(new HoldButton({ text: h.name, hold: 1.3, onPress: () => { this.sfx.neigh(); go({ horse: h.id }); } }), { ho: h })) : COURSES.map(q => Object.assign(new HoldButton({ text: q.name, hold: 1.3, onPress: () => go({ horse: params.horse, course: q.id }) }), { q })).concat(new HoldButton({ text: 'Changer de cheval', icon: '🐴', fill: C.yellow, onPress: () => go({}) }));
  }
  build(p) { this.co = course(p.course); this.ho = HORSES.find(h => h.id === p.horse) || HORSES[0]; this.stageId = !p.horse ? 'horse' : !p.course ? 'course' : 'race'; this.stageId === 'race' ? this.buildRace() : this.buildPaddock(p.horse); }
  exit() { super.exit(); this.free(); }
  free() { for (const o of this.pack || []) { o.rider?.dispose(); o.h.dispose(); } this.pack = []; }

  // ==================== CHOIX ====================
  buildPaddock(one) {
    this.free(); const w = this.world = new RealWorld(this.stage, { fov: 32, fog: [90, 700], haze: '#cfdcea', sun: [-0.5, 0.62, 0.6], shadowSize: 9, exposure: 0.92 }); part(plane(900, 900), grassMat(w.hi), { parent: w.scene, rot: [-Math.PI / 2, 0, 0] }).castShadow = false; hills(w, { r0: 150, r1: 1000, h: 130, seed: 4 });
    const m = paint('#f3f1ea', 0.8); instanced(box(0.13, 1.5, 0.13, 0), m, Array.from({ length: 25 }, (_, i) => place((i - 12) * 2.4, 0.7, -4)), { parent: w.scene, outline: false, shadow: true }); for (const y of [0.55, 0.95, 1.35]) part(box(60, 0.13, 0.06, 0), m, { parent: w.scene, pos: [0, y, -3.95] }); forest(w, Array.from({ length: 60 }, () => [(Math.random() - 0.5) * 120, -0.1, -18 - Math.random() * 60, 0.9 + Math.random() * 0.7]), { pine: 0.05 });
    this.pack = (one ? [this.ho] : HORSES).map((h, i) => { const q = new Horse(h.id); w.add(q.g); q.g.rotation.y = one ? 1.05 : 0.95; q.out = 0; q.at = i; return { h: q }; }); lighten(w, [0.36, 0.42, 0.5]); this.look(0.016);
  }
  look(dt) {
    prepareHorse(2.5, 1); const { W, H } = this.app, a = W / H, cam = this.world.camera, one = this.stageId === 'course', wide = one ? 9.5 : 12.6, D = Math.max(one ? 9 : 10.5, wide / (2 * Math.tan(16 * Math.PI / 180) * a)); cam.position.set(0, 1.9, D); cam.lookAt(0, one ? 1.2 : 0.62, 0); cam.updateMatrixWorld(); const vis = 2 * D * Math.tan(16 * Math.PI / 180) * a;
    this.pack.forEach((o, i) => { const q = o.h, on = !one && this.picks?.[i]?.over; q.out = damp(q.out, on ? 1 : 0, 5, dt); q.g.position.set(one ? 0 : (i - 2) * vis * 0.187, 0, q.out * 1.1); q.g.rotation.y = lerp(0.95, 0.6, q.out); q.update(dt, { v: 0, look: Math.sin(this.t * 0.4 + i * 1.7) * 0.5 - q.out * 0.5 }); }); this.world.sunAt(V());
  }

  // ==================== COURSE ====================
  buildRace() {
    this.free(); const T = this.T = trace(this.co.id), id = this.co.id; this.k = null; const w = this.world = new RealWorld(this.stage, { fov: 68, shadowSize: 15, exposure: 0.9, ...PLACES[id].world });
    w.maxPx = 0.9e6; this.k = domaine(w, T, id); lighten(w, [0.33, 0.38, 0.45]); this.crowd = new Crowd(w, this.stage, this.k.at, { light: this.k.p.world.dusk ? '#e8c0a0' : '#dedbd6' });
    const others = HORSES.filter(h => h !== this.ho), lanes = [0, -1.7, 1.7, -3.3, 3.3]; this.pack = [this.ho, ...others].map((h, i) => { const q = new Horse(h.id, { lod: i ? 1 : 0 }), rider = new Rider(q, i ? PEOPLE[i - 1] : 'pilot', { me: !i }); w.add(q.g); const m = new Mount(T, h.stats, { s: i ? 1.6 + (i % 2) * 1.2 : 0, d: lanes[i] }); if (i) m.ai = { q: 0, d: lanes[i] }; return { h: q, rider, m, info: h, me: !i, skill: [0, 0.8, 0.66, 0.54, 0.42][i], yaw: 0 }; }); this.me = this.pack[0];
    const gm = std({ color: '#ffc83a', metalness: 0.4, roughness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.55 }); gm.userData.own = true; this.shoes = T.shoes.map(o => { const q = T.at(o.s, o.d), m = part(shoeGeo(), gm, { parent: w.scene, pos: [q.x, q.y + 1.25, q.z] }); m.userData.shared = true; m.castShadow = false; return { ...o, m, y: q.y, lap: -1 }; });
    this.dust = new Puff(w, 260, this.k.p.dust || '#d0b890'); this.eye = null; this.rank = 5; this.lap = 0; this.serie = 0; this.perfect = 0; this.finT = null; this.warned = false; this.raise = 0; this.asked = false; this.move(0.016, false);
  }
  begin() { this.sfx.neigh(); }
  idle(dt) { this.stageId === 'race' && this.move(dt, false); }
  step(dt) { this.move(dt, true); }
  after(dt) { this.move(dt, true); }
  move(dt, live) {
    const T = this.T, me = this.me, m = me.m, r = this.rig.out?.rein || { shake: 0, brake: 0, steer: 0 }, end = this.phase === 'end', leap = !!this.rig.ev.leap; this.raise = damp(this.raise, leap ? 1.6 : 0, leap ? 40 : 4, dt);
    for (const o of this.pack) {
      const last = o.m.lap >= LAPS - 1 ? 0.07 : 0, inp = o.me ? (end ? { shake: 0, brake: 0.35, steer: clamp(-m.d * 0.5, -1, 1), leap: m.wait < 0.3 } : { ...r, leap }) : rival(o.m, o.skill + last, dt, o.m.s - m.s); if (!o.me) this.avoid(o, dt);
      for (const e of o.m.step(dt, inp, live)) this.event(o, e);
      const M = o.m, q = T.at(M.s, M.d), sl = Math.atan(T.slope(M.s)) * (M.air ? 0.4 : 1), g = o.h.g, f = M.v > 1 ? M.vd / M.v : 0; g.position.set(q.x, q.y + M.y, q.z); o.yaw = Math.atan2(q.tx - q.tz * f, q.tz + q.tx * f); g.rotation.set(-sl, o.yaw, 0, 'YXZ'); const near = Math.abs(M.s - m.s) < 60; g.visible = o.me || (near && M.s > m.s - 5) || (end && near); if (!g.visible) continue;
      o.h.update(dt, { v: M.v, air: M.air ? 1 : 0, k: M.k, turn: -M.turn, brake: inp.brake }); const c = o.me || Math.abs(M.s - m.s) < 24; o.h.skin.castShadow = c;
      const t = this.t * 19, hands = o.me ? [-1, 1].map(s => [s * r.brake * 0.17 - r.steer * 0.07, r.shake * Math.sin(t) * 0.055 + Math.min(1, this.raise) * 0.24, r.shake * Math.cos(t) * 0.05 - r.brake * 0.16 + Math.min(1, this.raise) * 0.1]) : null; o.rider.update(dt, { hands, up: M.e > 0.55 || !o.me ? 0.6 * o.h.run : 0, air: M.air ? 1 : 0, k: M.k, turn: -M.turn });
      if (o.h.beat && M.v > 2) { if (o.me) this.sfx.hoof(0.55 + 0.45 * M.e); else if (Math.abs(M.s - m.s) < 14) this.sfx.hoof(0.22 * (1 - Math.abs(M.s - m.s) / 14)); if (Math.abs(M.s - m.s) < 40) this.dust.add(V(q.x, q.y + 0.1, q.z), V(-q.tx * 1.5, 0.9, -q.tz * 1.5), { size: 0.55, life: 0.7, spread: 0.6, a: 0.28, g: -0.2 }); }
    }
    if (live && !end) this.rules(dt, r);
    for (const f of this.k.fences) f.update(dt); for (const s of this.shoes) { const d = T.wrap(s.s - m.s); s.m.visible = s.lap !== m.lap && d < 90; if (s.m.visible) { s.m.rotation.y = this.t * 2.6; s.m.position.y = s.y + 1.25 + Math.sin(this.t * 3 + s.s) * 0.1; } }
    if (this.k.sea) this.k.sea.material.uniforms.time.value = this.t; if (this.world.fly) for (const b of this.world.fly) b.position.y = b.userData.y + Math.sin(this.t * 0.3 + b.userData.p) * 3; this.crowd.update(dt, live ? 0.45 : 0.2); this.dust.update(dt, this.app.H); this.view(dt, end);
  }
  // les chevaux ne se traversent pas : chacun garde ou change de file
  avoid(o, dt) { const a = o.m; for (const p of this.pack) { if (p === o) continue; const b = p.m, ds = b.s - a.s, dd = b.d - a.d; if (ds > -1.5 && ds < 7 && Math.abs(dd) < 1.35 && a.v > b.v - 0.5) { const side = dd > 0 ? -1 : 1; a.ai.d = clamp(b.d + side * 1.75, -3.5, 3.5); if (Math.abs(a.ai.d - b.d) < 1.2) a.ai.d = clamp(b.d - side * 1.75, -3.5, 3.5); } if (Math.abs(ds) < 2.4 && Math.abs(dd) < 1.15) a.d = clamp(a.d - (Math.sign(dd) || 1) * dt * 2.4, -4, 4); } }
  event(o, e) {
    const f = this.k.fences.find(q => q.f === e.f); if (e.t === 'hit') f?.hit(o.m.v); if (!o.me) return; const mid = { x: this.app.W / 2, y: this.app.H * 0.34 };
    if (this.phase !== 'play') return;
    if (e.t === 'early') this.word('Attends un peu…', mid, { color: '#fff', size: 0.045 });
    if (e.t === 'jump') { this.sfx.leap(); if (e.q !== 'touche') { const [s, n, col] = JUDGE[e.q]; this.serie++; if (e.q === 'parfait') { this.perfect++; this.app.sound.star(); if (this.perfect % 3 === 0) this.hype('wouh'); } this.points(n + Math.min(60, (this.serie - 1) * 10), null); this.word(s, mid, { color: col, size: e.q === 'parfait' ? 0.08 : 0.055 }); } }
    if (e.t === 'hit') { this.serie = 0; this.sfx.crash(); this.world.shake(0.5); this.hype('oh'); this.word('Touché !', mid, { color: '#fff', burst: C.red, size: 0.07 }); }
    if (e.t === 'land') { this.sfx.hoof(1); this.sfx.hoof(0.8, 0.09); const p = o.h.g.position; for (let i = 0; i < 5; i++) this.dust.add(V(p.x, p.y + 0.1, p.z), V(0, 1.2, 0), { size: 0.8, life: 0.8, spread: 1.6, a: 0.3, g: -0.2 }); if (this.serie && this.serie % 6 === 0) { this.say(`${this.serie} sauts sans faute !`); this.hype('ouais'); } }
  }
  rules(dt, r) {
    const T = this.T, m = this.me.m, rank = 1 + this.pack.filter(o => !o.me && o.m.s > m.s).length; if (rank < this.rank && this.time > 6) this.word(rank === 1 ? 'En tête !' : 'Dépassé !', { x: this.app.W / 2, y: this.app.H * 0.26 }, { size: 0.055 }); this.rank = rank; void r;
    for (const s of this.shoes) if (s.lap !== m.lap && Math.abs(T.wrap(s.s - m.s + 2) - 2) < 0.9 && Math.abs(s.d - m.d) < 1.35) { s.lap = m.lap; m.e = Math.min(1, m.e + 0.07); this.points(25, s.m.position); this.app.sound.coin?.(); this.world.bits.burst(s.m.position, { n: 14, speed: 5, size: 0.05, g: 4, colors: ['#ffd24a', '#ffffff'] }); }
    if (m.lap !== this.lap && m.lap < LAPS) { this.lap = m.lap; this.say('Dernier tour !'); this.hype('allez'); } if (m.wide && !this.wasWide) this.word('Herbe haute !', { x: this.app.W / 2, y: this.app.H * 0.42 }, { color: '#fff', size: 0.045 }); this.wasWide = m.wide;
    if (m.s >= T.len * LAPS) { const b = [500, 350, 200, 100, 50][rank - 1]; this.points(b + Math.max(0, 185 - this.time) * 4); const t = Math.floor(this.time / 60) + ' min ' + String(Math.floor(this.time % 60)).padStart(2, '0'); this.sfx.neigh(); this.endT = 0; this.over(rank <= 3, rank === 1 ? 'Victoire !' : rank <= 3 ? 'Sur le podium !' : `${rank}e place`, `${rank === 1 ? '1er' : rank + 'e'} en ${t}, ${m.clean} sauts sur ${m.done} sans faute`); this.me.rider.reveal(); }
  }
  view(dt, end) {
    const T = this.T, o = this.me, m = o.m, g = o.h.g, cam = this.world.camera, b = o.h.b.body, q = T.at(m.s, m.d), fx = Math.sin(o.yaw), fz = Math.cos(o.yaw);
    if (end) { this.endT = (this.endT || 0) + dt; const a = o.yaw + 2.5 - this.endT * 0.16, R = 5.2, p = g.position; cam.position.set(p.x + Math.sin(a) * R, Math.max(this.k.y(p.x + Math.sin(a) * R, p.z + Math.cos(a) * R) + 0.6, p.y + 1.9), p.z + Math.cos(a) * R); cam.lookAt(p.x, p.y + 1.45, p.z); if (cam.fov !== 48) { cam.fov = 48; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); this.world.sunAt(p); return; }
    const L = T.at(m.s + 13, m.d * 0.55), e = this.eye ||= { y: q.y, ly: L.y, lx: L.x, lz: L.z, roll: 0, p: 0 }; e.y = damp(e.y, q.y, 14, dt); e.ly = damp(e.ly, L.y, 5, dt); e.lx = damp(e.lx, L.x, 7, dt); e.lz = damp(e.lz, L.z, 7, dt); e.roll = damp(e.roll, m.turn * 0.055, 4, dt); e.p = damp(e.p, m.air ? lerp(0.9, -1.5, m.k) : 0, 9, dt);
    // le regard du cavalier : au-dessus de l'encolure, il accompagne le galop sans secouer
    const bob = (b.position.y - 1.25) * 0.55, back = -0.1; const h = o.h.seat.localToWorld(V(0, 2.47, back)), f0 = (h.x - g.position.x) * fx + (h.z - g.position.z) * fz, y0 = h.y - g.position.y; e.f = damp(e.f ?? f0, f0, 16, dt); e.h = damp(e.h ?? y0, y0, 16, dt); cam.position.set(g.position.x + fx * e.f, e.y + m.y + e.h, g.position.z + fz * e.f); cam.lookAt(e.lx, e.ly + 1.02 + m.y * 0.5 + bob * 0.6 + e.p, e.lz); cam.rotateZ(-e.roll); const fov = lerp(66, 75, clamp((m.v - 7) / 10, 0, 1)); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = damp(cam.fov, fov, 3, dt); cam.updateProjectionMatrix(); }
    if (this.world.shakeAmt > 0) { cam.position.y += (Math.random() - 0.5) * this.world.shakeAmt * 0.16; } cam.updateMatrixWorld(); this.world.sunAt(V(g.position.x + fx * 7, q.y, g.position.z + fz * 7));
  }

  // ==================== AFFICHAGE ====================
  update(dt) {
    if (this.phase !== 'pick') return super.update(dt); this.t += dt; this.pickT += dt; this.rig.update(dt, this.app.body, this.app.W, this.app.H); this.look(dt);
    if (this.pickT > 1.6) for (const b of this.picks) { b.update(dt, this.app); if (this.phase !== 'pick' || this.app.scene !== this) return; }
  }
  onClick(x, y) { if (this.phase === 'pick' && this.picks.some(b => b.click(x, y))) return; super.onClick(x, y); }
  draw(c) { super.draw(c); if (this.phase !== 'pick') return; this.stageId === 'horse' ? this.drawHorses(c) : this.drawCourses(c); cursors(c, this.app, this.t); }
  drawHorses(c) {
    const { W, H } = this.app; txt(c, 'Choisis ton cheval', W / 2, H * 0.085, H * 0.085, { max: W * 0.7 }); const w = W * 0.178, h = H * 0.31, y = H * 0.655;
    this.picks.forEach((b, i) => { const x = W / 2 + (i - 2) * W * 0.187 - w / 2, q = b.ho, s = Math.min(h * 0.15, w * 0.16); Object.assign(b, { x, y: H * 0.2, w, h: H * 0.765 }); panel(c, x, y, w, h, { fill: b.over ? C.yellow : '#fff', skew: 0.02 }); txt(c, q.name, x + w / 2, y + h * 0.15, s * 1.25, { color: INK, stroke: null, max: w * 0.86 }); txt(c, q.coat, x + w / 2, y + h * 0.31, s * 0.72, { color: C.red, stroke: null, body: true, max: w * 0.86 });
      STATS.forEach(([k, n], j) => { const yy = y + h * (0.47 + j * 0.155); txt(c, n, x + w * 0.09, yy, s * 0.66, { color: INK, stroke: null, align: 'left', body: true, max: w * 0.38 }); for (let z = 0; z < 5; z++) { c.beginPath(); c.arc(x + w * (0.55 + z * 0.085), yy, w * 0.032, 0, 7); c.fillStyle = z < q.stats[k] ? C.teal : '#d9d5e6'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); } });
      if (b.p > 0) { c.fillStyle = INK; c.fillRect(x + 10, y + h - 20, w - 28, 14); c.fillStyle = C.teal; c.fillRect(x + 13, y + h - 17, (w - 34) * Math.min(1, b.p), 8); } });
    txt(c, 'Garde la main sur un cheval', W / 2, H * 0.16, H * 0.032, { body: true });
  }
  drawCourses(c) {
    const { W, H } = this.app, g = Math.min(W * 0.02, H * 0.03), w = Math.min(W * 0.295, H * 0.56), h = H * 0.335, y0 = H * 0.15; c.fillStyle = 'rgba(27,20,48,.35)'; c.fillRect(0, 0, W, H); txt(c, `Où courir avec ${this.ho.name} ?`, W / 2, H * 0.075, H * 0.075, { max: W * 0.75 });
    this.picks.forEach((b, i) => {
      const row = Math.floor(i / 3), n = 3, x = (W - n * w - (n - 1) * g) / 2 + (i % 3) * (w + g), y = y0 + row * (h + g); Object.assign(b, { x, y, w, h }); if (!b.q) { Object.assign(b, { y: y + h * 0.3, h: h * 0.4 }); b.draw(c); return; } const q = b.q, tw = w * 0.52, m = best(this.app.store, 'equi-' + q.id); panel(c, x, y, w, h, { fill: b.over ? C.yellow : '#fff', skew: 0.02 }); drawEmoji(c, q.icon, x + w * 0.13, y + h * 0.2, h * 0.2);
      txt(c, q.name, x + w * 0.25, y + h * 0.2, h * 0.16, { color: INK, stroke: null, align: 'left', max: w * 0.68 }); plan(c, trace(q.id), x + w * 0.77, y + h * 0.62, h * 0.42, Math.max(3, h * 0.018)); txt(c, q.sub, x + w * 0.07, y + h * 0.45, h * 0.09, { color: C.red, stroke: null, align: 'left', max: tw }); this.lines(c, q.level, x + w * 0.07, y + h * 0.59, h * 0.075, tw); txt(c, m ? 'Record ' + m : 'Pas encore de record', x + w * 0.07, y + h * 0.86, h * 0.072, { color: INK, stroke: null, align: 'left', body: true, max: tw });
      if (b.p > 0) { c.fillStyle = INK; c.fillRect(x + 10, y + h - 20, w - 28, 14); c.fillStyle = C.teal; c.fillRect(x + 13, y + h - 17, (w - 34) * Math.min(1, b.p), 8); }
    });
  }
  lines(c, s, x, y, size, max) { let l = ''; const out = []; c.save(); c.font = `700 ${size}px Arial`; for (const w of s.split(' ')) { if (l && c.measureText(l + ' ' + w).width > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } c.restore(); out.push(l); out.forEach((q, i) => txt(c, q, x, y + i * size * 1.3, size, { color: INK, stroke: null, align: 'left', body: true, max })); }
  hud(c, W, H, u) {
    const m = this.me.m, r = this.rig.out.rein; this.drawScore(c, W, u); txt(c, this.rank === 1 ? '1er' : this.rank + 'e', 16 + u * 1.8, 16 + u * 0.95, u * 1.7, { align: 'left', color: this.rank <= 3 ? C.yellow : '#fff' }); txt(c, `Tour ${Math.min(LAPS, m.lap + 1)} sur ${LAPS}`, W / 2, 16 + u * 0.6, u * 0.8);
    const f = plan(c, this.T, W - H * 0.17, H * 0.32, H * 0.24, 5); for (const o of [...this.pack].reverse()) { const p = o.h.g.position, [x, y] = f(p.x, p.z); c.beginPath(); c.arc(x, y, o.me ? 9 : 6, 0, 7); c.fillStyle = o.info.silk; c.fill(); c.lineWidth = 3; c.strokeStyle = o.me ? '#fff' : INK; c.stroke(); }
    // élan : c'est en secouant les mains qu'on le remplit
    const bw = Math.min(W * 0.26, H * 0.5), bx = W - bw - 28, by = H - u * 0.95; bar(c, bx, by, bw, u * 0.42, m.e, m.e > 0.7 ? C.orange : C.teal); txt(c, Math.round(m.v * 3.6) + ' km/h', bx + bw, by - u * 0.5, u * 0.62, { align: 'right' }); txt(c, 'Élan', bx, by - u * 0.45, u * 0.5, { align: 'left', body: true }); if (r.brake > 0.4) txt(c, 'Frein', bx + bw * 0.42, by - u * 0.45, u * 0.5, { color: C.red });
    // obstacle : un cercle se referme ; quand il devient vert, on lève les mains
    if (!m.jump && m.wait < 2.3 && m.wait > -0.3) {
      const k = clamp(m.wait / 2.3, 0, 1), tol = 0.34 + m.st.saut * 0.045, ok = m.wait <= tol, done = m.asked != null, x = W / 2, y = H * 0.21, R = H * 0.052, R2 = R * (1 + k * 1.1), col = done ? C.teal : ok ? '#5BCB3F' : C.yellow; c.save(); c.globalAlpha = Math.min(1, (2.3 - m.wait) * 4); if (!done) for (const [l, q] of [[13, INK], [7, col]]) { c.beginPath(); c.arc(x, y, R2, 0, 7); c.lineWidth = l; c.strokeStyle = q; c.stroke(); } c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); drawEmoji(c, '🙌', x, y, R * 1.15); c.restore(); if (!done) txt(c, ok ? 'Lève les mains !' : 'Prépare-toi', x, y + R * 2.5, H * (ok ? 0.06 : 0.042), { color: ok ? C.yellow : '#fff' });
    } else if (!m.jump) { const T = this.T, a = T.k(m.s + m.v * 1.5); if (Math.abs(a) > 0.026 && m.v > 13) { txt(c, a > 0 ? 'Virage à droite' : 'Virage à gauche', W / 2, H * 0.24, H * 0.045); } }
    if (!this.rig.present) txt(c, 'Sans caméra : flèches du clavier, espace pour sauter', W / 2, H * 0.94, H * 0.026, { body: true, max: W * 0.5 }); else if (!r.ok) txt(c, 'Tiens les rênes : les deux mains devant toi', W / 2, H * 0.86, H * 0.042, { color: C.yellow, max: W * 0.9 }); else if (m.e < 0.25 && this.time > 5) txt(c, 'Secoue les deux mains pour accélérer', W / 2, H * 0.86, H * 0.042, { color: C.yellow, max: W * 0.9 });
  }
}
