// Course de voiture (volant imaginaire) ou pilotage d'avion (manche imaginaire), au choix.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, plane, torus, canvasTex, damp, clamp, lerp, instanced, place } from './engine.js';
import { RealWorld, Puff, std, flakes } from './real.js';
import { pbr, pbrTex, metal, paint, bright, lighten } from './mats.js';
import { part, join, vpaint } from './gear.js';
import { Crowd } from './people.js';
import { grassMat, forest, hills, sea, island, seaStack, balloon, cloudBank, shoalTime } from './nature.js';
import { raceCar, biplane } from './vehicles.js';
import { txt, panel, bar, HoldButton, cursors, INK } from './hud.js';
import { startBeat } from './beat.js';
import { drawEmoji } from '../draw.js';
import { CIRCUITS, circuit, Track, HALF } from './circuits.js';
import { PAYS, decor } from './pays.js';
import { best } from './list.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const HOW = {
  car: [['🖐️', 'Tiens un volant devant toi, à deux mains'], ['🏎️', 'Tourne-le : la voiture accélère toute seule'], ['⚡', 'Flèches jaunes : turbo. Tremplins : ça vole !']],
  plane: [['🖐️', 'Tiens le manche à deux mains'], ['↔️', 'Incline pour tourner'], ['↕️', 'Lève les mains pour monter, baisse-les pour descendre']],
};
// drapeaux dessinés (Windows n'a pas les émojis de drapeaux) : w x h, coin en haut à gauche
const FLAGS = {
  france(c, w, h) { ['#0b3b9c', '#fff', '#e1202c'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 3, 0, w / 3 + 1, h); }); },
  suisse(c, w, h) { c.fillStyle = '#d8121f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; const a = h * 0.2; c.fillRect(w / 2 - a / 2, h * 0.2, a, h * 0.6); c.fillRect(w / 2 - h * 0.3, h / 2 - a / 2, h * 0.6, a); },
  egypte(c, w, h) { ['#d3121e', '#fff', '#111'].forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * h / 3, w, h / 3 + 1); }); c.fillStyle = '#c99a2e'; c.beginPath(); c.moveTo(w * 0.42, h * 0.37); c.lineTo(w * 0.5, h * 0.42); c.lineTo(w * 0.58, h * 0.37); c.lineTo(w * 0.55, h * 0.6); c.lineTo(w * 0.45, h * 0.6); c.fill(); },
  japon(c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8102e'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.3, 0, 7); c.fill(); },
  usa(c, w, h) { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#fff' : '#b8202f'; c.fillRect(0, i * h / 13, w, h / 13 + 0.6); } c.fillStyle = '#27356b'; c.fillRect(0, 0, w * 0.42, h * 7 / 13); c.fillStyle = '#fff'; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w * (0.05 + i * 0.08), h * (0.07 + j * 0.13), h * 0.026, 0, 7); c.fill(); } },
  bresil(c, w, h) { c.fillStyle = '#0a9a43'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd91a'; c.beginPath(); c.moveTo(w / 2, h * 0.1); c.lineTo(w * 0.93, h / 2); c.lineTo(w / 2, h * 0.9); c.lineTo(w * 0.07, h / 2); c.fill(); c.fillStyle = '#1b2f86'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.24, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = h * 0.045; c.beginPath(); c.arc(w * 0.44, h * 0.84, h * 0.42, -1.95, -0.95); c.stroke(); },
};
const flag = (c, id, x, y, w, h) => { c.save(); c.translate(x, y); c.fillStyle = INK; c.fillRect(-4, -4, w + 8, h + 8); c.beginPath(); c.rect(0, 0, w, h); c.clip(); FLAGS[id](c, w, h); c.restore(); };
const TRACES = new Map(), trace = (id) => { if (!TRACES.has(id)) TRACES.set(id, new Track(circuit(id))); return TRACES.get(id); };
// plan du circuit centré en (x, y), dans un carré de côté w ; rend la fonction mètres -> pixels
function plan(c, T, x, y, w, lw, col = '#fff') {
  const b = T.box, k = w / Math.max(b.x1 - b.x0, b.z1 - b.z0), f = (X, Z) => [x + (X - (b.x0 + b.x1) / 2) * k, y + (Z - (b.z0 + b.z1) / 2) * k]; c.lineJoin = 'round';
  for (const [l, q] of [[lw * 2.3, INK], [lw, col]]) { c.beginPath(); for (let i = 0; i < T.N; i += 8) c.lineTo(...f(T.S[i].x, T.S[i].z)); c.closePath(); c.lineWidth = l; c.strokeStyle = q; c.stroke(); }
  for (const j of T.jumps) { const q = T.S[Math.floor(j.u * T.N)], [a, d] = f(q.x, q.z); c.fillStyle = INK; c.beginPath(); c.arc(a, d, lw * 1.5, 0, 7); c.fill(); c.fillStyle = C.orange; c.beginPath(); c.arc(a, d, lw * 1.0, 0, 7); c.fill(); } return f;
}

export class DriveGame extends TeenGame {
  constructor(app) { super(app, 'drive'); }
  get how() { return HOW[this.mode] || []; }
  get recId() { return this.mode === 'plane' ? 'drive-plane' : this.cir.rec || 'drive-' + this.cir.id; }
  get heading() { return this.mode === 'plane' ? 'Avion' : `${this.cir.name} : ${this.cir.sub.replace(/^L[ea] /, (m) => m.toLowerCase())}`; }
  enter(params = {}) {
    super.enter(params);
    if (!params.mode) {
      this.phase = 'pick'; this.pickT = 0;
      this.picks = [['car', 'Course', '🏎️', C.red], ['plane', 'Avion', '✈️', C.teal]].map(([mode, text, icon, fill]) => new HoldButton({ text, icon, fill, onPress: () => this.app.go('drive', { mode }) }));
      startBeat(this.app.sound, 'menu');
    } else if (params.mode === 'car') {
      this.bMenu = new HoldButton({ text: 'Circuits', icon: '🏁', fill: '#fff', onPress: () => this.app.go('drive', { mode: 'car' }) });
      if (!params.circuit) {
        this.phase = 'pick'; this.pickT = 0; this.tour = true;
        this.picks = CIRCUITS.map(q => Object.assign(new HoldButton({ text: q.name, fill: '#fff', hold: 1.3, onPress: () => this.app.go('drive', { mode: 'car', circuit: q.id }) }), { q }));
        this.picks.push(new HoldButton({ text: 'Retour', icon: '🚪', fill: C.yellow, onPress: () => this.app.go('drive') })); startBeat(this.app.sound, 'menu');
      }
    }
  }
  build(p) { this.mode = p.mode || null; this.tour = false; this.cir = circuit(p.circuit); if (this.mode === 'plane') this.buildSky(); else this.buildTrack(); }
  update(dt) {
    if (this.phase !== 'pick') return super.update(dt);
    this.t += dt; this.pickT += dt; this.rig.update(dt, this.app.body, this.app.W, this.app.H); this.idle(dt);
    if (this.pickT > (this.tour ? 2.2 : 0.8)) for (const b of this.picks) { b.update(dt, this.app); if (this.phase !== 'pick') return; }
  }
  onClick(x, y) { if (this.phase === 'pick' && this.picks.some(b => b.click(x, y))) return; super.onClick(x, y); }
  draw(c) {
    super.draw(c);
    if (this.phase !== 'pick') return;
    this.tour ? this.drawTour(c) : this.drawPick(c); cursors(c, this.app, this.t);
  }
  drawPick(c) {
    const { W, H } = this.app, w = Math.min(W * 0.34, H * 0.62), h = H * 0.26;
    panel(c, W * 0.2, H * 0.13, W * 0.6, H * 0.15); txt(c, 'Sur la route ou dans les airs ?', W / 2, H * 0.207, H * 0.06, { color: INK, stroke: null, max: W * 0.54 });
    this.picks.forEach((b, i) => { Object.assign(b, { x: W * (i ? 0.72 : 0.28) - w / 2, y: H * 0.42, w, h }); b.draw(c); });
  }
  // choix du circuit : six cartes avec le drapeau, le plan et le record
  drawTour(c) {
    const { W, H } = this.app, g = Math.min(W * 0.02, H * 0.03), w = Math.min(W * 0.295, H * 0.56), h = H * 0.335, x0 = (W - 3 * w - 2 * g) / 2, y0 = H * 0.15; c.fillStyle = 'rgba(27,20,48,.35)'; c.fillRect(0, 0, W, H); txt(c, 'Choisis ta course', W / 2, H * 0.075, H * 0.075);
    this.picks.forEach((b, i) => {
      if (!b.q) { Object.assign(b, { x: W / 2 - H * 0.15, y: H * 0.89, w: H * 0.3, h: H * 0.085 }); b.draw(c); return; } const x = x0 + (i % 3) * (w + g), y = y0 + Math.floor(i / 3) * (h + g), q = b.q, on = b.over; Object.assign(b, { x, y, w, h });
      panel(c, x, y, w, h, { fill: on ? C.yellow : '#fff', skew: 0.02 }); const fh = h * 0.2; flag(c, q.id, x + w * 0.07, y + h * 0.1, fh * 1.5, fh); txt(c, q.name, x + w * 0.07 + fh * 1.5 + w * 0.04, y + h * 0.2, h * 0.17, { color: INK, stroke: null, align: 'left', max: w * 0.9 - fh * 1.5 - w * 0.06 });
      plan(c, trace(q.id), x + w * 0.76, y + h * 0.6, h * 0.42, Math.max(3, h * 0.018), '#fff'); const tw = w * 0.5, n = best(this.app.store, q.rec || 'drive-' + q.id); txt(c, q.sub, x + w * 0.07, y + h * 0.45, h * 0.095, { color: C.red, stroke: null, align: 'left', max: tw }); this.lines(c, q.level, x + w * 0.07, y + h * 0.59, h * 0.078, tw);
      txt(c, n ? 'Record ' + n : 'Pas encore de record', x + w * 0.07, y + h * 0.86, h * 0.075, { color: INK, stroke: null, align: 'left', body: true, max: tw }); if (b.p > 0) { c.fillStyle = INK; c.fillRect(x + 10, y + h - 20, w - 28, 14); c.fillStyle = C.teal; c.fillRect(x + 13, y + h - 17, (w - 34) * Math.min(1, b.p), 8); }
    });
  }
  lines(c, s, x, y, size, max) { let l = ''; const out = []; c.save(); c.font = `700 ${size}px Arial`; for (const w of s.split(' ')) { if (l && c.measureText(l + ' ' + w).width > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } c.restore(); out.push(l); out.forEach((q, i) => txt(c, q, x, y + i * size * 1.3, size, { color: INK, stroke: null, align: 'left', body: true, max })); }
  begin() { this.sfx.boom(); }
  idle(dt) { this.mode === 'plane' ? this.skyMove(dt, false) : this.carMove(dt, false); }
  after(dt) { this.idle(dt); }
  step(dt) { this.mode === 'plane' ? this.skyMove(dt, true) : this.carMove(dt, true); }
  hud(c, W, H, u) { this.mode === 'plane' ? this.skyHud(c, W, H, u) : this.carHud(c, W, H, u); if (!this.rig.present) txt(c, 'Sans caméra : flèches du clavier ou souris', W / 2, H * 0.94, H * 0.028, { body: true }); else if (!this.rig.wheelOk) txt(c, 'Lève les deux mains devant toi', W / 2, H * 0.9, H * 0.045, { color: C.yellow }); this.wheelHud(c, W, H); }
  wheelHud(c, W, H) {
    const r = H * 0.075, x = W - r * 1.6, y = H - r * 1.6;
    if (this.mode === 'plane') {   // jauge monter / descendre, à côté du manche
      const gx = x - r * 1.75, gh = r * 1.9, p = this.rig.out.pitch; c.fillStyle = INK; c.fillRect(gx - 13, y - gh / 2 - 5, 26, gh + 10); c.fillStyle = '#fff'; c.fillRect(gx - 8, y - gh / 2, 16, gh);
      c.fillStyle = C.teal; c.fillRect(gx - 8, Math.min(y, y - p * gh / 2), 16, Math.abs(p) * gh / 2); c.fillStyle = INK; c.fillRect(gx - 13, y - 2, 26, 4);
    }
    c.save(); c.translate(x, y); c.rotate(this.rig.out.wheel * 0.9); c.lineWidth = r * 0.42; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.lineWidth = r * 0.22; c.strokeStyle = this.rig.wheelOk || !this.rig.present ? C.yellow : '#fff'; c.stroke();
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, 0); c.lineTo(0, r); c.stroke(); c.restore();
  }

  // ==================== VOITURE ====================
  buildTrack() {
    const E = PAYS[this.cir.id], w = this.world = new RealWorld(this.stage, { fov: 62, shadowSize: 17, exposure: 0.9, ...E.world }), P = (g, m, o) => part(g, m, { parent: w.scene, ...o });
    const T = this.T = trace(this.cir.id), n = this.N = T.N; this.len = T.len; this.laps = this.cir.laps; this.S = T.S.map(s => ({ p: V(s.x, s.y, s.z), t: V(s.tx, 0, s.tz), r: V(-s.tz, 0, s.tx), k: s.k, hole: s.hole }));
    this.land = decor(w, T, this.cir.id); if (!this.land) { P(plane(1500, 1500), grassMat(w.hi), { pos: [40, -0.09, 0], rot: [-Math.PI / 2, 0, 0] }).castShadow = false; hills(w, { ...E.hills, center: [45, -20] }); }
    // piste : bitume usé sur la trajectoire, lignes blanches, vibreurs, bas-côtés en gravier
    this.ribbon(-HALF - 4.2, HALF + 4.2, -0.05, 'gravel', () => E.verge || '#ffffff', 5); if (this.land) for (const s of [-1, 1]) this.ribbon(s * (HALF + 4.2), s * (HALF + 7), -0.05, 'gravel', () => E.verge || '#ffffff', 1, 0.9); this.ramps(P); this.ribbon(-HALF - 1.1, -HALF + 0.05, -0.012, 'kerb', (i) => (Math.floor(i / 3) % 2 ? '#c01820' : '#eeeeea')); this.ribbon(HALF - 0.05, HALF + 1.1, -0.012, 'kerb', (i) => (Math.floor(i / 3) % 2 ? '#c01820' : '#eeeeea')); this.ribbon(-HALF, HALF, 0, 'road', () => '#ffffff', 5);
    for (const x of [-HALF + 0.3, HALF - 0.3]) this.ribbon(x - 0.09, x + 0.09, 0.012, 'line', () => '#f2f2ee'); this.ribbon(-0.07, 0.07, 0.012, 'line', (i) => (i % 8 < 4 ? '#f2f2ee' : null));
    // départ : damier, portique en treillis, feux
    const s0 = this.S[0]; const chk = canvasTex(256, 32, (c) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#efefec' : '#15161a'; c.fillRect(i * 8, j * 8, 8, 8); } });
    P(plane(HALF * 2 - 0.8, 1.8), paint('#fff', 0.8, { map: chk }), { pos: [s0.p.x, 0.02, s0.p.z], rot: [-Math.PI / 2, 0, 0], shadow: false }); const gz = [], gl = canvasTex(64, 256, (c) => { c.strokeStyle = '#efefec'; c.lineWidth = 5; c.clearRect(0, 0, 64, 256); c.beginPath(); c.moveTo(4, 60); c.lineTo(4, 4); c.lineTo(60, 4); c.lineTo(60, 60); c.stroke(); }), gm = std({ map: gl, transparent: true, roughness: 0.8 }); gm.userData.own = true; for (let i = 0; i < 6; i++) P(plane(2.6, 7), gm, { pos: [i % 2 ? 3 : -3, 0.016, -2 - (5 - i) * 0 + (i + 1) * 7 - 8], rot: [-Math.PI / 2, 0, 0], shadow: false });
    for (const x of [-9.4, 9.4]) { for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) gz.push([cyl(0.06, 0.06, 8.2, 10), '#c3c8d0', [x + a, 4.1, b]]); for (let y = 0.5; y < 8; y += 0.8) for (const z of [-0.3, 0.3]) gz.push([cyl(0.03, 0.03, 1.0, 6), '#aab0ba', [x, y, z], [0, 0, Math.round(y * 1.25) % 2 ? 0.75 : -0.75]]); gz.push([box(1.5, 0.4, 1.5, 0.04), '#8b8f96', [x, 0.15, 0]]); } P(join(gz), metal('#ffffff', 0.35, { vertexColors: true })); P(box(20, 1.9, 0.7, 0.05), paint('#15171d', 0.4), { pos: [0, 7.1, 0] });
    const ban = canvasTex(1024, 96, (c, W, H) => { c.fillStyle = '#b3121b'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'italic 900 78px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DÉPART', W / 2, H / 2 + 5); for (const x of [0, W - 140]) for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) c.fillRect(x + i * 20, j * 20, 20, 20); }), bm = paint('#fff', 0.5, { map: ban }); P(plane(18.6, 1.7), bm, { pos: [0, 7.1, 0.36], shadow: false }); P(plane(18.6, 1.7), bm, { pos: [0, 7.1, -0.36], rot: [0, Math.PI, 0], shadow: false });
    // glissières de sécurité, panneaux, piles de pneus, repères de virage
    const rp = [], ru = [], ri = [], posts = [], tyres = [], chev = []; for (const s of [-1, 1]) { let prev = null, len = 0; for (let i = 0; i <= n; i++) { const q = this.S[i % n], p = q.p.clone().addScaledVector(q.r, s * (HALF + 4.1)); if (q.hole || this.near(p) < HALF + 3.3) { prev = null; continue; } const o = rp.length / 3; for (const [y, d] of [[0.48, 0], [0.56, -0.05], [0.66, 0.03], [0.76, -0.05], [0.84, 0]]) { const v = p.clone().addScaledVector(q.r, s * d); rp.push(v.x, v.y + y, v.z); ru.push(len, y); } if (prev != null) for (let k = 0; k < 4; k++) ri.push(prev + k, prev + k + 1, o + k, o + k, prev + k + 1, o + k + 1); prev = o; len += 1; if (i % 3 === 0) posts.push(place(p.x + q.r.x * s * 0.1, p.y + 0.42, p.z + q.r.z * s * 0.1)); if (Math.abs(q.k) > 0.016 && Math.sign(q.k) === -s && i % 1 === 0) { for (const e of [0, 0.68]) for (let h = 0; h < 3; h++) tyres.push(place(p.x - q.r.x * s * 0.42 + q.t.x * e, p.y + 0.14 + h * 0.24, p.z - q.r.z * s * 0.42 + q.t.z * e)); if (i % 9 === 0) chev.push([p.clone().addScaledVector(q.r, s * 0.9), Math.atan2(-q.r.x * s, -q.r.z * s), -s]); } } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals(); const rail = P(rg, metal('#c5cad2', 0.42, { side: THREE.DoubleSide }), {}); rail.frustumCulled = false; rail.castShadow = false; instanced(new THREE.BoxGeometry(0.1, 0.9, 0.12), paint('#8f959e', 0.5), posts, { parent: w.scene, outline: false });
    const ty = instanced(new THREE.TorusGeometry(0.24, 0.115, 8, 16).rotateX(Math.PI / 2), paint('#ffffff', 0.85), tyres, { parent: w.scene, outline: false }); tyres.forEach((_, i) => ty.setColorAt(i, new THREE.Color(Math.floor(i / 3) % 8 < 2 ? '#d8d8d4' : '#17181b')));
    const cv = canvasTex(128, 128, (c) => { c.fillStyle = '#b3121b'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f5f5f2'; for (const x of [18, 66]) { c.beginPath(); c.moveTo(x, 14); c.lineTo(x + 24, 14); c.lineTo(x + 48, 64); c.lineTo(x + 24, 114); c.lineTo(x, 114); c.lineTo(x + 24, 64); c.fill(); } }), cm = paint('#fff', 0.55, { map: cv, side: THREE.DoubleSide }); for (const [p, ry, s] of chev) { const g = new THREE.Group(); g.position.copy(p); g.rotation.y = ry; part(plane(1.3, 1.3), cm, { parent: g, pos: [0, 1.65, 0], scale: [s, 1, 1], shadow: false }); part(cyl(0.045, 0.045, 1.1, 8), paint('#8f959e', 0.5), { parent: g, pos: [0, 0.55, -0.05] }); w.add(g); }
    // tribunes, public, stands et drapeaux au départ
    const at = []; for (const s of [-1, 1]) { const L = 58, z0 = -28; for (let r = 0; r < 8; r++) { const x = s * (14.6 + r * 1.1), y = 0.9 + r * 0.55; P(box(1.15, 0.62, L, 0), pbr('brushed_concrete', { x: 20, y: 0.5, color: '#c9ccd2', hi: false }), { pos: [x, y - 0.31, z0], shadow: false }); for (let z = z0 - L / 2 + 0.5; z < z0 + L / 2; z += 0.86) if (Math.random() < 0.82) at.push([x + Math.random() * 0.1, y, z + rnd(-0.12, 0.12)]); } P(box(0.25, 1.1, L, 0), paint('#1c4b9b', 0.5), { pos: [s * 13.7, 0.7, z0], shadow: false }); P(box(11, 0.2, L + 2, 0), paint('#f0f2f5', 0.45), { pos: [s * 19.4, 8.6, z0], rot: [0, 0, s * 0.1], shadow: false }); P(box(0.3, 8.6, L, 0), paint('#5b6675', 0.8), { pos: [s * 23.8, 4.3, z0], shadow: false }); const po = []; for (let z = z0 - L / 2; z <= z0 + L / 2; z += L / 6) po.push(place(s * 22, 4.3, z)); instanced(new THREE.CylinderGeometry(0.12, 0.12, 8.6, 10), paint('#d7dce4', 0.4), po, { parent: w.scene, outline: false }); }
    this.crowd = new Crowd(w, this.stage, at, { light: '#d9d6d2' }); const ads = (E.ads || ['TURBO', 'GRAND PRIX', 'PNEUS PLUS', 'ALLEZ !']).map((t, i) => paint('#fff', 0.5, { map: canvasTex(512, 64, (c, W, H) => { c.fillStyle = ['#0f3f8c', '#15171d', '#c98a10', '#0d6b5c'][i]; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'italic 900 46px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, H / 2 + 3, W * 0.94); }) })); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) P(plane(8, 1), ads[(i + (s > 0 ? 2 : 0)) % 4], { pos: [s * 13.55, 0.72, -3 - i * 8.3], rot: [0, -s * Math.PI / 2, 0], shadow: false });
    // arbres
    if (!this.land) { const tr = []; for (let i = 0; i < (w.hi ? 620 : 360); i++) { const s = this.S[Math.floor(Math.random() * n)], side = Math.random() < 0.5 ? -1 : 1, p = s.p.clone().addScaledVector(s.r, side * rnd(15, 85)); if (this.near(p) < 14.5 || (Math.abs(p.x) < 27 && p.z > -62 && p.z < 6)) continue; tr.push([p.x, -0.1, p.z, rnd(0.85, 1.55)]); } forest(w, tr, { pine: E.trees }); }
    // turbo
    this.pads = []; const pt = canvasTex(128, 128, (c) => { c.fillStyle = '#17181d'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#FFC21A'; for (const y of [10, 66]) { c.beginPath(); c.moveTo(64, y); c.lineTo(118, y + 46); c.lineTo(84, y + 46); c.lineTo(64, y + 28); c.lineTo(44, y + 46); c.lineTo(10, y + 46); c.fill(); } });
    const pm = this.padM = new THREE.MeshBasicMaterial({ map: pt, color: new THREE.Color(1.5, 1.5, 1.5) }); pm.userData.own = true; for (const [u, d] of this.cir.pads) { const g = new THREE.Group(), s = this.at(u * this.len, d); g.position.copy(s.p).y += 0.05; g.rotation.set(Math.atan(T.slope(u * this.len)), s.yaw, 0, 'YXZ'); part(plane(3.2, 5), pm, { parent: g, shadow: false, rot: [-Math.PI / 2, 0, 0] }); w.add(g); this.pads.push({ s: u * this.len, d, cool: 0 }); }
    // voitures
    this.me = { g: this.car('#b80f18', '#f1f1ee', 1), s: 0, d: 3, v: 0, psi: 0, me: true, dist: 0 }; this.foes = [['Zed', '#0f3f9e', 44.5], ['Nova', '#e2a90a', 43.2], ['Kiko', '#0b7f72', 42], ['Brick', '#b8246c', 40.8], ['Momo', '#d95f0c', 39.4]].map(([name, col, v], i) => ({ name, g: this.car(col, '#14161c', i + 2), dist: 8 + (4 - i) * 6, d: i % 2 ? 3 : -3, base: v, v: 0, dT: i % 2 ? 3 : -3, tt: rnd(1, 4) }));
    this.dust = new Puff(w, 260, E.dust || '#ffffff'); this.petals = E.petals ? flakes(w, 260, '#f2a9c2', 0.075) : null; this.flights = 0; this.long = 0; this.camY = null; this.pit = 0; lighten(w, [0.32, 0.37, 0.44]); this.lap = 0; this.turbo = 0; this.bump = 0; this.wheelies = 0; this.camYaw = null; this.finT = null; this.rank = 6; this.me.dist = 0; this.carMove(0.016, false);
  }
  near(p) { return this.T.near(p.x, p.z, 6)[0]; }
  // bande au sol entre a et b (écart au centre) ; color(i) : couleur, ou rien pour un trou ; nx : découpe en largeur
  ribbon(a, b, y, kind, color, nx = 1, drop = 0) {
    const n = this.N, P = [], K = [], N = [], U = [], I = [], k = new THREE.Color(), hi = this.world.hi, L = this.len / n; const sub = kind === 'road' ? 14 : nx;
    for (let i = 0; i < n; i++) { const c = color(i); if (!c || this.S[i].hole || this.S[(i + 1) % n].hole) continue; k.set(c); const o = P.length / 3; for (const j of [0, 1]) { const q = this.S[(i + j) % n]; for (let m = 0; m <= sub; m++) { const d = a + (b - a) * m / sub, v = q.p.clone().addScaledVector(q.r, d), e = kind === 'road' ? 1 - 0.2 * Math.exp(-(((Math.abs(d + q.k * 90) - 0.9) / 0.75) ** 2)) - 0.12 * Math.exp(-(((d + q.k * 90) / 3.2) ** 2)) : 1; P.push(v.x, v.y + y - drop * m / sub, v.z); N.push(0, 1, 0); K.push(k.r * e, k.g * e, k.b * e); U.push(d, (i + j) * L); } } for (let m = 0; m < sub; m++) b > a ? I.push(o + m, o + m + 1, o + sub + 1 + m, o + m + 1, o + sub + 2 + m, o + sub + 1 + m) : I.push(o + m, o + sub + 1 + m, o + m + 1, o + m + 1, o + sub + 1 + m, o + sub + 2 + m); }
    const g = new THREE.BufferGeometry(); for (const [nm, v, s] of [['position', P, 3], ['color', K, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(v, s)); g.setIndex(I);
    const m = kind === 'road' ? pbr('asphalt_track', { x: 0.21, color: bright('#c9ccd4', 5.2), vertexColors: true, hi, n: 0.9 }) : kind === 'gravel' ? pbr('coast_sand_01', { x: 0.33, color: bright('#d8d2c6', 1.7), vertexColors: true, hi: false, n: 1.4 }) : std({ vertexColors: true, roughness: 0.6, normalMap: pbrTex('brushed_concrete', 'n', 0.5) }); if (kind === 'kerb' || kind === 'line') m.userData.own = true; const o = part(g, m, { parent: this.world.scene }); o.castShadow = false; o.frustumCulled = false; return o;
  }
  // tremplins : plan incliné à flèches, flancs rayés ; bords en béton quand il y a un trou à franchir
  ramps(P) {
    const T = this.T, top = canvasTex(256, 256, (c) => { c.fillStyle = '#23262e'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ff7a1a'; for (const y of [18, 146]) { c.beginPath(); c.moveTo(128, y); c.lineTo(226, y + 78); c.lineTo(172, y + 78); c.lineTo(128, y + 42); c.lineTo(84, y + 78); c.lineTo(30, y + 78); c.fill(); } c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 8, 256); c.fillRect(248, 0, 8, 256); }), side = canvasTex(256, 32, (c) => { c.fillStyle = '#ffc21a'; c.fillRect(0, 0, 256, 32); c.fillStyle = '#17181d'; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 32, 32); c.lineTo(i * 32 + 16, 32); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, 0); c.fill(); } }); for (const t of [top, side]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const mt = paint('#fff', 0.6, { map: top }), ms = paint('#fff', 0.6, { map: side, side: THREE.DoubleSide }), W = HALF + 0.2, pan = join;
    for (const j of T.jumps) {
      const A = { p: [], u: [], i: [] }, B = { p: [], u: [], i: [] }, n = 14, q = (s, d, y) => { const o = this.at(s, d).p; return [o.x, y, o.z]; }; for (let i = 0; i <= n; i++) { const s = j.s - j.len + j.len * i / n - (i === n ? 0.02 : 0), y = T.height(s) + 0.03, r = T.road(s) - 0.05; A.p.push(...q(s, -W, y), ...q(s, W, y)); A.u.push(0, i / n * 2.4, 2, i / n * 2.4); for (const e of [-1, 1]) B.p.push(...q(s, e * W, r), ...q(s, e * W, y)); B.u.push(i / 2, 0, i / 2, y - r, i / 2, 0, i / 2, y - r); if (i < n) { const a = i * 2, b = i * 4; A.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); for (const e of [0, 2]) B.i.push(b + e, b + e + 1, b + e + 4, b + e + 1, b + e + 5, b + e + 4); } }
      const o = B.p.length / 3, y1 = T.height(j.s - 0.02) + 0.03, y0 = T.road(j.s - 0.02) - 0.05; B.p.push(...q(j.s, -W, y0), ...q(j.s, W, y0), ...q(j.s, -W, y1), ...q(j.s, W, y1)); B.u.push(0, 0, 7, 0, 0, 1, 7, 1); B.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      for (const [G, m] of [[A, mt], [B, ms]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setIndex(G.i); g.computeVertexNormals(); P(g, m, {}).castShadow = false; }
      if (j.gap) for (const [s, e] of [[j.s, 1], [j.s + j.gap, -1]]) { const a = this.at(s - e * 5.2, 0), y = T.road(s); P(box(HALF * 2 + 8.2, 26, 10, 0), pbr('brushed_concrete', { x: 4, y: 5, color: bright('#d8d4cc', 1.9), hi: false }), { pos: [a.p.x, y - 13.12, a.p.z], rot: [0, a.yaw, 0] }).castShadow = false; }
      // panneau d'annonce, des deux côtés de la route
      const sp = this.at(j.s - j.len - 42, 0), tx = canvasTex(256, 256, (c) => { c.fillStyle = '#ffc21a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#17181d'; c.lineWidth = 12; c.strokeRect(12, 12, 232, 232); c.fillStyle = '#17181d'; c.beginPath(); c.moveTo(36, 176); c.quadraticCurveTo(120, 170, 150, 104); c.lineTo(150, 176); c.fill(); c.beginPath(); c.moveTo(216, 58); c.lineTo(206, 104); c.lineTo(174, 70); c.fill(); c.font = 'italic 900 50px Arial'; c.textAlign = 'center'; c.fillText('SAUT', 128, 226); }), pm = paint('#fff', 0.6, { map: tx, side: THREE.DoubleSide }); for (const e of [-1, 1]) { const g = new THREE.Group(), a = this.at(j.s - j.len - 42, e * (HALF + 5)); g.position.copy(a.p); g.rotation.y = sp.yaw; part(plane(2.6, 2.6), pm, { parent: g, pos: [0, 3.2, 0.06], shadow: false }); part(pan([[cyl(0.07, 0.07, 3.4, 8), '#8f959e', [-0.9, 1.2, 0]], [cyl(0.07, 0.07, 3.4, 8), '#8f959e', [0.9, 1.2, 0]]]), metal('#ffffff', 0.4, { vertexColors: true }), { parent: g }); this.world.add(g); }
    }
  }
  // position sur le circuit : s = distance, d = écart à droite du centre ; p.y = hauteur de la route
  at(s, d) {
    const f = ((s / this.len % 1) + 1) % 1 * this.N, i = Math.floor(f) % this.N, k = f - Math.floor(f), a = this.S[i], b = this.S[(i + 1) % this.N];
    const p = a.p.clone().lerp(b.p, k), t = a.t.clone().lerp(b.t, k).normalize(); p.x += -t.z * d; p.z += t.x * d; return { p, t, yaw: Math.atan2(-t.x, -t.z), k: lerp(a.k, b.k, k) };
  }
  car(col, col2, num) { const g = raceCar(col, col2, num); this.world.add(g); return g; }
  setCar(o, dt, steer = 0) {
    const q = this.at(o.dist, o.d), fly = o.air > 0.05; q.p.y = o.y ?? q.p.y; const tilt = Math.atan(fly ? clamp(o.vy / Math.max(12, o.v), -0.22, 0.3) : this.T.slope(o.dist)); o.tilt = damp(o.tilt ?? tilt, tilt, fly ? 3.5 : 14, dt);
    o.g.position.copy(q.p); o.g.rotation.set(o.tilt, q.yaw - (o.psi || 0), 0, 'YXZ'); const u = o.g.userData; o.dip = damp(o.dip || 0, 0, 7, dt);
    u.b.rotation.z = damp(u.b.rotation.z, steer * 0.1, 8, dt); u.b.position.y = (fly ? 0.05 : Math.sin(this.t * 30 + o.d) * 0.012 * Math.min(1, o.v / 20)) - (o.dip || 0); u.w.forEach((w, i) => { w.rotation.y = i < 2 ? -steer * 0.4 : 0; w.children[0].rotation.x -= o.v * dt / 0.36; });
    return q;
  }
  carMove(dt, live) {
    const m = this.me, cam = this.world.camera, run = live || this.finT != null, ended = this.phase === 'end';
    let steer = live ? this.rig.out.wheel : 0; if (Math.abs(steer) < 0.06) steer = 0;
    const q = this.at(m.dist, m.d), fly = m.air > 0.05, pente = (o) => clamp(-this.T.slope(o.dist) * (this.T.slope(o.dist) > 0 ? 45 : 55), -9, 9); this.turbo = Math.max(0, this.turbo - dt); this.bump = Math.max(0, this.bump - dt);
    if (run) {
      const off = Math.abs(m.d) > HALF - 0.4 && !fly, max = ended ? 12 : (this.turbo > 0 ? 58 : off ? 24 : 43) + (off ? 0 : pente(m));
      if (!fly || ended) m.v = damp(m.v, max, m.v > max ? (off ? 2.2 : 1) : this.turbo > 0 ? 2.5 : 0.75, dt);
      // le circuit tourne un peu tout seul : il faut suivre les virages, sans être parfait
      m.psi += (steer * 1.25 - q.k * m.v * (fly ? 0.35 : 0.62) - m.psi * 2.1) * dt * Math.min(1, m.v / 15); if (ended) m.psi = damp(m.psi, 0, 4, dt);
      m.psi = clamp(m.psi, -0.5, 0.5); m.d += Math.sin(m.psi) * m.v * dt; if (ended) m.d = damp(m.d, 0, 1, dt);
      if (Math.abs(m.d) > HALF + 3) { m.d = Math.sign(m.d) * (HALF + 3); m.psi = -Math.sign(m.d) * 0.12; if (this.bump <= 0) { this.bump = 0.9; m.v *= 0.7; this.world.shake(0.25); this.sfx.hurt(); this.hype('oh'); } }
      if (off && !ended && m.v > 6) { if (Math.random() < dt * 25) this.world.bits.burst(m.g.position.clone().add(V(0, 0.2, 0)), { n: 3, colors: ['#6b5a42', '#8a7a5e', '#4f6b30'], speed: 3.4, size: 0.045 }); if (Math.random() < dt * 45) this.dust.add(m.g.position.clone().add(V(0, 0.25, 0)), V(0, 0.9, 0), { size: 1.1, life: 0.9, a: 0.28, g: -0.2 }); }
      m.dist += Math.cos(m.psi) * m.v * dt; const air = this.T.fly(m, dt);
      if (m.air > 0.12 && !this.up) { this.up = true; if (live) { this.app.sound.whoosh?.(); this.hype('wouh'); } }
      if (!m.air && this.up) this.up = false;
      if (air > 0.25) this.landed(m, air, live);
      if (live) for (const p of this.pads) { p.cool -= dt; const ds = ((m.dist - p.s) % this.len + this.len) % this.len; if (p.cool <= 0 && ds < 4 && !fly && Math.abs(m.d - p.d) < 2.4) { p.cool = 3; this.turbo = 1.7; this.points(50); this.say('Turbo !', C.yellow, 0.9); if ((this.turbos = (this.turbos || 0) + 1) % 4 === 1) this.hype('wouh'); this.app.sound.zap(); } }
    }
    for (const f of this.foes) {
      if (run) {
        const gap = f.dist - m.dist, fq = this.at(f.dist, 0); f.tt -= dt; if (f.tt < 0) { f.tt = rnd(2, 5); f.dT = rnd(-4.8, 4.8); }
        // adversaires devant : ils lèvent un peu le pied ; derrière : ils poussent
        const target = (f.base + pente(f) * 0.85) * (1 - Math.min(0.12, Math.abs(fq.k) * 2.2)) * (gap > 60 ? 0.9 : gap < -60 ? 1.05 : 1); if (!(f.air > 0.05)) f.v = damp(f.v, target, 0.8, dt); f.dist += f.v * dt; const fa = this.T.fly(f, dt); if (fa > 0.3) { f.dip = 0.1; if (Math.abs(gap) < 60) this.dust.burst(f.g.position.clone().add(V(0, 0.2, 0)), 5, 2, { size: 1, life: 0.7, a: 0.3, g: 0 }); } f.d = damp(f.d, f.dT, 0.8, dt);
        const near = f.dist - m.dist;
        if (live && Math.abs(near) < 3.7 && Math.abs(f.d - m.d) < 2 && Math.abs((f.y || 0) - (m.y || 0)) < 1.2) { const s = Math.sign(m.d - f.d) || 1; m.d += s * 5 * dt; f.d -= s * 9 * dt; f.dT = f.d - s * 2; if (near > 0) { m.v = Math.min(m.v, f.v * 0.93); f.v += 3; } if (this.bump <= 0) { this.bump = 0.7; this.world.shake(0.15); this.sfx.block(); this.world.bits.burst(m.g.position.clone().add(V(-s, 0.8, -1)), { n: 12, speed: 6, size: 0.035, colors: ['#ffd27a', '#ffffff', '#ff9a3a'] }); this.word('Bing !', m.g.position.clone().add(V(0, 2, 0)), { color: '#fff', burst: C.orange, size: 0.06 }); } }
      }
      f.dT = clamp(f.dT, -5.4, 5.4); f.d = clamp(f.d, -5.6, 5.6); this.setCar(f, dt);
    }
    const p = this.setCar(m, dt, steer); m.g.userData.f.visible = this.turbo > 0; m.g.userData.f.scale.set(1, 1, 0.8 + Math.random() * 0.6); this.crowd.update(dt, live ? 0.6 : 0.25); this.padM.color.setScalar(1.25 + 0.45 * Math.sin(this.t * 6)); if (this.land?.sea) this.land.sea.material.uniforms.time.value = this.t; if (this.petals) { this.petals.time.value = this.t; this.petals.px.value = (this.app.stage.H || this.app.H) * 1.2; } if (this.world.fly) for (const b of this.world.fly) b.position.y = b.userData.y + Math.sin(this.t * 0.3 + b.userData.p) * 3; this.dust.update(dt, this.app.stage.H || this.app.H);
    if (live) {
      const r = 1 + this.foes.filter(f => f.dist > m.dist).length; if (r < this.rank && this.time > 2) { this.points(100); this.word(r === 1 ? 'En tête !' : `${r}e !`, { x: this.app.W / 2, y: this.app.H * 0.35 }, { size: 0.08 }); this.sfx.good(); this.hype(r === 1 ? 'ovation' : 'ouais'); } this.rank = r;
      const lap = Math.floor(m.dist / this.len);
      if (lap > this.lap) { this.lap = lap; if (lap >= this.laps) { this.finT = this.time; const pts = [1500, 1000, 700, 400, 250, 100][r - 1]; this.points(pts + Math.max(0, this.len * this.laps / 27.4 - this.time) * 10); this.over(r <= 3, r === 1 ? 'Victoire !' : `${r}e place`, `Temps : ${this.clock(this.time)}${r <= 3 ? '' : '. Il faut finir dans les 3 premiers.'}`); } else { this.say(lap === this.laps - 1 ? 'Dernier tour !' : `Tour ${lap + 1}`); this.sfx.bell(1); this.hype(lap === this.laps - 1 ? 'corne' : 'bravo'); } }
    }
    // caméra derrière la voiture
    const yaw = p.yaw - m.psi * 0.5; if (this.camYaw == null) this.camYaw = yaw; let dy = yaw - this.camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.camYaw += dy * (1 - Math.exp(-6 * dt));
    // en côte et en saut, la caméra suit la hauteur avec un peu de retard et regarde où va la route
    if (this.camY == null) this.camY = p.p.y; this.camY = damp(this.camY, p.p.y, m.air > 0.05 ? 5 : 11, dt); this.camY = clamp(this.camY, p.p.y - 1.8, p.p.y + 1.2); const pit = clamp((this.T.road(m.dist + 16) - this.T.road(m.dist - 3)) / 19, -0.3, 0.3); this.pit = damp(this.pit, pit, 5, dt); const at = V(p.p.x, this.camY, p.p.z);
    const bk = V(Math.sin(this.camYaw), 0, Math.cos(this.camYaw)); const intro = this.phase === 'count' ? clamp(1 - this.phaseT / 5, 0, 1) : this.phase === 'pick' ? 1 : 0;
    cam.position.copy(at).addScaledVector(bk, 7.6 + intro * 6).add(V(intro * 5, 3.3 + intro * 3 - this.pit * 6, 0)); if (this.land && !this.S[Math.floor(this.T.wrap(m.dist - 7.6) / this.len * this.N) % this.N].hole) cam.position.y = Math.max(cam.position.y, this.T.height(m.dist - 7.6) + 1.7); cam.lookAt(at.clone().addScaledVector(bk, -7).add(V(0, 1.1 + this.pit * 7, 0))); cam.rotateZ(-steer * 0.03);
    const fov = 60 + m.v * 0.2 + (this.turbo > 0 ? 10 : 0); cam.fov = damp(cam.fov, fov, 5, dt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.world.sunAt(p.p);
  }
  // retour au sol après un saut : poussière, choc, points selon la durée du vol
  landed(m, air, live) {
    const at = m.g.position.clone().add(V(0, 0.2, 0)); m.dip = Math.min(0.16, 0.06 + air * 0.07); this.dust.burst(at, 12, 3, { size: 1.3, life: 0.9, a: 0.4, g: 0 }); this.world.bits.burst(at, { n: 10, colors: ['#ffd27a', '#ffffff', '#ff9a3a'], speed: 5, size: 0.03 }); this.world.shake(Math.min(0.3, air * 0.2)); if (!live) return;
    this.sfx.guard(); this.flights++; this.long = Math.max(this.long, air); this.points(Math.round(air * 100)); this.say(`${air > 1.15 ? 'Saut géant' : air > 0.8 ? 'Beau saut' : 'Hop'} ! ${air.toFixed(1).replace('.', ',')} s`, C.orange, 1); if (air > 0.8) this.hype(air > 1.15 ? 'ovation' : 'ouais');
  }
  clock(s) { return `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`; }
  carHud(c, W, H, u) {
    this.drawScore(c, W, u); txt(c, this.rank === 1 ? '1er' : this.rank + 'e', 16 + u * 1.8, 16 + u * 0.95, u * 1.7, { align: 'left', color: this.rank <= 3 ? C.yellow : '#fff' }); txt(c, `Tour ${Math.min(this.laps, this.lap + 1)} sur ${this.laps}`, W / 2, 16 + u * 0.6, u * 0.8); txt(c, Math.round(this.me.v * 4.2) + ' km/h', W - 24, 16 + u * 1.9, u * 0.62, { align: 'right', color: this.turbo > 0 ? C.orange : '#fff' });
    // mini-plan, à l'échelle du circuit
    const f = plan(c, this.T, W - H * 0.17, H * 0.42, H * 0.24, 5); for (const o of [...this.foes, this.me]) { const p = o.g.position, [x, y] = f(p.x, p.z); c.beginPath(); c.arc(x, y, o.me ? 8 : 5, 0, 7); c.fillStyle = o.me ? C.red : C.teal; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
  }

  // ==================== AVION ====================
  buildSky() {
    const w = this.world = new RealWorld(this.stage, { fov: 60, fog: [260, 900], haze: '#cfe0ee', sun: [-0.45, 0.5, -0.62], shadowSize: 9, exposure: 0.92 }); w.sun.intensity = 3.2;
    this.sea = sea(w, { haze: '#c3d8ea' });
    this.p = V(0, 0, 0); this.v = V(); this.speed = 34; this.left = 32; this.ringN = 0; this.miss = 0; this.serie = 0; this.hitT = 0; this.rings = []; this.props = []; this.nextRing = -70; this.nextProp = 0; this.last = V(0, 0, 0);
    // avion
    const g = this.plane = biplane(w); w.add(g); this.prop = g.userData.prop; this.pilot = g.userData.pilot; this.pilotPose(0.016);
    // nuages
    const cl = []; for (let i = 0; i < (w.hi ? 34 : 18); i++) { const x = rnd(-330, 330), z = -rnd(120, 560), y = rnd(26, 95), s = rnd(16, 34); for (let k = 0; k < 4; k++) cl.push([x + rnd(-1, 1) * s, y + rnd(-0.2, 0.3) * s, z + rnd(-8, 8), s * rnd(0.6, 1.1)]); } cl.sort((a, b) => a[2] - b[2]); this.clouds = cloudBank(w, cl);
    this.ringG = torus(1, 0.085, 56); this.ringMats = [['#e8590c', '#ff5a00'], ['#e0a411', '#ffb000']].map(([c, e]) => { const m = std({ color: c, roughness: 0.25, metalness: 0.35, emissive: e, emissiveIntensity: 0.55 }); m.userData.own = true; return m; }); this.spray = new Puff(w, 300);
    while (this.nextRing > -340) this.addRing(); while (this.nextProp > -420) this.addProp();
    this.skyMove(0.016, false);
  }
  addRing() {
    const n = this.ringN2 = (this.ringN2 || 0) + 1, dif = Math.min(1, n / 45), step = 34 - dif * 5, lim = 9 + dif * 9;
    const x = clamp(this.last.x + rnd(-lim, lim), -30, 30), y = clamp(this.last.y + rnd(-lim * 0.7, lim * 0.7), -14, 17), gold = n % 6 === 0, r = (gold ? 2.9 : 4.6 - dif * 1.3);
    const m = new THREE.Group(), o = part(this.ringG, this.ringMats[gold ? 1 : 0], { parent: m, scale: r }); o.userData.shared = true; o.castShadow = false; m.position.set(x, y, this.nextRing); this.world.add(m); this.rings.push({ m, r, gold, x, y, z: this.nextRing }); this.last.set(x, y, 0); this.nextRing -= step;
  }
  pilotPose(dt) { const o = this.rig.out || { wheel: 0, pitch: 0 }, x = clamp(o.wheel || 0, -1, 1), y = clamp(o.pitch || 0, -1, 1); this.pilot.pose({ dt, hip: [0, 0.2, 0], tilt: [0.06, x * 0.1, x * 0.12], hands: [[-0.14 - x * 0.05, 0.42, 0.34], [0.14 - x * 0.05, 0.42, 0.34]], feet: [[-0.12, -0.2, 0.62], [0.12, -0.2, 0.62]], knees: [[-0.2, 1, 0.4], [0.2, 1, 0.4]], headTilt: [-y * 0.15, x * 0.35, x * 0.1] }); }
  addProp() {
    const z = this.nextProp; this.nextProp -= rnd(13, 24); const k = Math.random(), w = this.world; let g, r = 0, x = rnd(-34, 34), y = 0, danger = false;
    if (k < 0.42) { const s = rnd(14, 34); x = (Math.random() < 0.5 ? -1 : 1) * rnd(34 + s, 190); g = island(w, s); y = -26; }
    else if (k < 0.7 && z < -120) { const h = rnd(18, 40); r = 3.6; danger = true; g = seaStack(w, h); g.userData.top = h - 25; y = -26; }   // pilier de roche à éviter
    else { x = (Math.random() < 0.5 ? -1 : 1) * rnd(24, 80); y = rnd(-8, 28); g = balloon(w); }
    if (danger && this.rings.some(q => Math.abs(q.z - z) < 12 && Math.abs(q.x - x) < 11)) x = x > 0 ? -30 : 30;
    g.position.set(x, y, z); this.world.add(g); this.props.push({ g, z, x, r, danger });
  }
  drop(g) { this.world.scene.remove(g); g.traverse(o => { if (!o.userData.shared) o.geometry?.dispose(); if (o.material?.userData?.own) o.material.dispose(); }); }
  skyMove(dt, live) {
    const o = this.rig.out || { wheel: 0, pitch: 0 }, end = this.phase === 'end', p = this.p; this.hitT = Math.max(0, this.hitT - dt);
    const ix = live ? o.wheel : 0, iy = live ? o.pitch : end && !this.win ? -0.5 : 0; this.v.x = damp(this.v.x, ix * 25, 3.2, dt); this.v.y = damp(this.v.y, iy * 18, 3.2, dt);
    p.x += this.v.x * dt; p.y += this.v.y * dt; if (Math.abs(p.x) > 36) { p.x = Math.sign(p.x) * 36; this.v.x = 0; } p.y = clamp(p.y, -23, 24);
    if (live) { this.speed = damp(this.speed, (34 + Math.min(20, this.time * 0.14)) * (this.hitT > 0 ? 0.6 : 1), 1.2, dt); this.left -= dt; }
    if (this.phase !== 'pick') p.z -= this.speed * dt * (this.phase === 'count' ? 0 : 1);
    for (const r of this.rings) {
       if (r.done || p.z > r.z) continue; r.done = true; if (!live) continue;
      if (Math.hypot(p.x - r.x, p.y - r.y) < r.r + 0.9) {
        this.ringN++; this.serie++; const pts = (r.gold ? 150 : 50) + Math.min(100, this.serie * 5); this.points(pts, r.m.position); this.left = Math.min(45, this.left + (r.gold ? 4 : Math.max(1.1, 2.2 - this.time * 0.008))); this.app.sound.star(); r.hit = 0.001; this.world.bits.burst(r.m.position, { n: 26, speed: 12, size: 0.07, g: 3, colors: ['#ffd24a', '#ffffff', '#ff9a3a'] }); if (r.gold) this.hype('wouh'); if (this.serie % 8 === 0) this.hype('ouais'); if (this.serie % 8 === 0) this.say(`${this.serie} anneaux d’affilée !`);
      } else { this.serie = 0; this.miss++; this.word('Raté', { x: this.app.W / 2, y: this.app.H * 0.36 }, { color: '#fff', size: 0.05 }); }
    }
    for (const r of this.rings) if (r.hit) { r.hit += dt * 4; r.m.scale.setScalar(1 + r.hit * 0.8); r.m.visible = r.hit < 1.4; }
    if (live && this.hitT <= 0) for (const q of this.props) if (q.danger && Math.abs(q.z - p.z) < 3.5 && Math.abs(q.x - p.x) < q.r + 1.6 && p.y < q.g.userData.top) { this.hitT = 1.4; this.left -= 5; this.serie = 0; this.v.x = Math.sign(p.x - q.x || 1) * 30; this.world.shake(0.8); this.sfx.boom(); this.hype('oh'); this.word('CRAC !', this.plane.position, { color: '#fff', burst: C.red, size: 0.1 }); this.word('–5 s', { x: this.app.W / 2, y: this.app.H * 0.2 }, { color: C.red }); break; }
    if (p.y < -21 && live) { this.v.y = 14; for (let i = 0; i < 2; i++) this.spray.add(V(p.x + rnd(-1, 1), -25.6, p.z - 2), V(0, 5, -this.speed * 0.5), { size: 2.2, life: 0.9, spread: 2.4, a: 0.5, g: 7 }); }
    this.rings = this.rings.filter(r => { if (r.z > p.z + 14) { this.drop(r.m); return false; } return true; }); this.props = this.props.filter(q => { if (q.z > p.z + 25) { this.drop(q.g); return false; } return true; });
    while (this.nextRing > p.z - 340) this.addRing(); while (this.nextProp > p.z - 420) this.addProp();
    if (live && this.left <= 0) this.over(this.ringN >= 25, this.ringN >= 25 ? 'Beau vol !' : 'Plus de carburant', `${this.ringN} anneaux traversés`);
    else if (live && this.time > 170) { this.points(this.left * 20); this.over(true, 'Atterrissage parfait !', `${this.ringN} anneaux traversés`); }
    const g = this.plane; g.position.copy(p); g.rotation.set(this.v.y * 0.022, -this.v.x * 0.012, -this.v.x * 0.034 + (this.hitT > 0.6 ? Math.sin(this.t * 40) * 0.15 : 0)); this.prop.rotation.z += dt * 38;
    this.sea.position.set(p.x, -26, p.z - 300); this.sea.material.uniforms.time.value = this.t; shoalTime(this.t); this.clouds.position.z = p.z; this.clouds.position.x = p.x * 0.7; this.pilotPose(dt); this.spray.update(dt, this.app.H);
    const cam = this.world.camera; cam.position.set(p.x * 0.86, p.y * 0.86 + 3, p.z + 12.5); cam.lookAt(p.x * 0.93, p.y * 0.93 + 0.8, p.z - 14); cam.rotateZ(-this.v.x * 0.006); cam.updateMatrixWorld(); this.world.sunAt(p);
  }
  skyHud(c, W, H, u) {
    this.drawScore(c, W, u); this.drawTime(c, W, u, this.left); txt(c, 'carburant', W / 2, 16 + u * 1.75, u * 0.42, { body: true }); drawEmoji(c, '⭕', 16 + u * 2.3, 16 + u * 0.65, u * 0.85); txt(c, String(this.ringN), 16 + u * 3, 16 + u * 0.68, u, { align: 'left' }); if (this.serie > 2) txt(c, 'Série ' + this.serie, W - 24, 16 + u * 1.8, u * 0.6, { align: 'right', color: C.yellow });
    // flèche vers le prochain anneau s'il est loin de l'axe
    const r = this.rings.find(q => !q.done); if (r) { const s = this.pt(r.m.position), a = this.pt(this.plane.position), dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy); if (d > H * 0.12) { c.save(); c.translate(a.x + dx / d * H * 0.17, a.y + dy / d * H * 0.17); c.rotate(Math.atan2(dy, dx)); c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -16); c.lineTo(-4, 0); c.lineTo(-12, 16); c.closePath(); c.fillStyle = C.yellow; c.lineWidth = 9; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore(); } }
  }
}
