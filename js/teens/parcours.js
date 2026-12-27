// Équitation : les cinq parcours et la conduite du cheval. Aucune dépendance à la 3D ni à l'écran : testé par tests/parcours.test.mjs.
// Un point = [x, z, hauteur] en mètres ; départ en (0, 0), vers les z négatifs. fences : les obstacles qu'on y rencontre, à tour de rôle.
import { Track } from './circuits.js';
export const WIDE = 4.6;      // demi-largeur du chemin
export const COURSES = [
  { id: 'normandie', name: 'Normandie', sub: 'Le domaine des pommiers', level: 'Large et facile, pour commencer', icon: '🍎', color: '#6fae3c', fences: ['barres', 'haie', 'tronc', 'barriere', 'oxer', 'mur'],
    pts: [[0, 0, 0], [0, -95, 0], [28, -165, 2], [95, -192, 6], [162, -152, 9], [168, -72, 6], [124, -12, 3], [152, 52, 2], [120, 120, 5], [46, 136, 3], [4, 78, 0]] },
  { id: 'camargue', name: 'Camargue', sub: 'La plage au soleil couchant', level: 'Très rapide, au bord de la mer', icon: '🌅', color: '#ff9a3c', fences: ['tronc', 'barres', 'eau', 'paille', 'oxer'],
    pts: [[0, 0, 0], [0, -112, 0], [-36, -196, 1], [-116, -222, 1], [-182, -164, 1], [-196, -74, 1.4], [-192, 24, 1.4], [-160, 108, 1], [-82, 132, 1], [-14, 82, 0]] },
  { id: 'quebec', name: 'Québec', sub: 'La forêt aux érables', level: 'Ça tourne entre les arbres', icon: '🍁', color: '#d8481f', fences: ['tronc', 'haie', 'eau', 'barriere', 'barres'],
    pts: [[0, 0, 0], [0, -92, 0], [-30, -160, 3], [-98, -182, 8], [-156, -134, 12], [-222, -148, 15], [-262, -84, 13], [-220, -16, 9], [-240, 62, 7], [-178, 118, 4], [-98, 96, 3], [-44, 134, 2], [0, 82, 0]] },
  { id: 'alpes', name: 'Alpes', sub: 'Les alpages', level: 'Montées et descentes', icon: '🏔️', color: '#3f8fd8', fences: ['barriere', 'mur', 'tronc', 'eau', 'oxer'],
    pts: [[0, 0, 0], [0, -92, 0], [36, -156, 7], [108, -168, 15], [150, -104, 21], [222, -98, 26], [258, -30, 24], [212, 38, 17], [232, 114, 11], [154, 156, 7], [76, 114, 4], [18, 124, 1], [-8, 62, 0]] },
  { id: 'farwest', name: 'Far West', sub: 'Le ranch des canyons', level: 'De gros obstacles', icon: '🌵', color: '#c9672e', fences: ['paille', 'barriere', 'chariot', 'tronc', 'barres', 'paille'],
    pts: [[0, 0, 0], [0, -108, 0], [-28, -190, 3], [-102, -232, 6], [-184, -200, 7], [-206, -116, 5], [-156, -52, 4], [-190, 24, 6], [-154, 100, 5], [-72, 126, 3], [-14, 78, 0]] },
];
export const course = (id) => COURSES.find(c => c.id === id) || COURSES[0];
// h : hauteur à franchir, w : épaisseur
export const FENCE = { barres: { h: 1.05, w: 0.3 }, oxer: { h: 1.15, w: 1.3 }, haie: { h: 1.1, w: 0.9 }, mur: { h: 1.05, w: 0.6 }, tronc: { h: 0.75, w: 0.8 }, barriere: { h: 1.1, w: 0.2 }, eau: { h: 0.6, w: 2.6 }, paille: { h: 0.95, w: 1.0 }, chariot: { h: 1.2, w: 1.5 } };

export class Parcours extends Track {
  constructor(c) {
    super(c); this.fences = []; const bend = (s, a, b) => { let m = 0; for (let q = -a; q <= b; q += 2) m = Math.max(m, Math.abs(this.k(s + q))); return m; };
    // un obstacle sur chaque portion assez droite, jamais deux trop proches
    for (let s = 66; s < this.len - 34;) { let best = null, m = 1; for (let q = s; q < Math.min(s + 34, this.len - 34); q += 3) { const v = bend(q, 20, 14) + Math.abs(this.slope(q)) * 0.03 + (q - s) * 0.00006; if (v < m) { m = v; best = q; } } if (best != null && m < 0.0185) { const type = c.fences[this.fences.length % c.fences.length]; this.fences.push({ s: best, type, ...FENCE[type], i: this.fences.length }); s = best + 58; } else s += 14; }
    // fers à cheval dorés, entre les obstacles
    this.shoes = []; this.fences.forEach((f, i) => { const n = this.fences[(i + 1) % this.fences.length], gap = this.wrap(n.s - f.s), side = i % 3 - 1; for (let j = 0; j < 3; j++) { const s = f.s + 19 + j * 5; if (gap > 48) this.shoes.push({ s: this.wrap(s), d: side * 2.3 + (j - 1) * 0.5 * (i % 2 ? 1 : -1) }); } });
  }
  k(s) { return this.S[Math.floor(this.wrap(s) / this.len * this.N) % this.N].k; }
  // point du chemin : s le long, d à droite
  at(s, d = 0) { const f = this.wrap(s) / this.len * this.N, i = Math.floor(f) % this.N, k = f - Math.floor(f), a = this.S[i], b = this.S[(i + 1) % this.N], m = (p, q) => p + (q - p) * k; let tx = m(a.tx, b.tx), tz = m(a.tz, b.tz); const l = Math.hypot(tx, tz); tx /= l; tz /= l; return { x: m(a.x, b.x) - tz * d, z: m(a.z, b.z) + tx * d, y: m(a.y, b.y), tx, tz, k: m(a.k, b.k) }; }
}

const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const V0 = 7.5;      // petit galop : le cheval avance toujours tout seul
// stats de 3 à 5
export const topSpeed = (st) => 15.4 + (st.vitesse - 3) * 0.6;
export class Mount {
  constructor(T, st, { s = 0, d = 0 } = {}) { Object.assign(this, { T, st, s, d, v: 0, e: 0.25, vd: 0, jump: null, asked: null, next: 0, y: 0, k: 0, air: false, wide: false, done: 0, clean: 0, faults: 0, hurt: 0, turn: 0 }); this.find(); }
  get lap() { return Math.floor(this.s / this.T.len); }
  find() { const T = this.T, w = T.wrap(this.s + 0.5), i = T.fences.findIndex(f => f.s > w); this.next = i < 0 ? T.fences[0].s + T.len * (this.lap + 1 + (w < 0.5 ? 1 : 0)) : T.fences[i].s + this.s + 0.5 - w; this.fence = T.fences[i < 0 ? 0 : i]; }
  get dist() { return this.next - this.s; }
  get off() { return 1.7 + this.v * 0.21 + this.fence.w * 0.3; }      // distance idéale d'appel
  get wait() { return (this.dist - this.off) / Math.max(3, this.v); }      // secondes avant l'appel
  // o : shake 0..1, brake 0..1, steer -1..1, leap vrai au moment où les mains se lèvent. Rend la liste de ce qui s'est passé
  step(dt, o, live = true) {
    const T = this.T, ev = [], st = this.st, top = topSpeed(st), jumping = !!this.jump; this.hurt = Math.max(0, this.hurt - dt);
    if (!jumping) this.e = cl(this.e + dt * (o.shake * 0.62 - 0.1 - 0.05 * this.e - o.brake * 1.3), 0, 1);
    this.wide = Math.abs(this.d) > WIDE; let goal = live ? (V0 + (top - V0) * this.e) * (1 - 0.7 * o.brake) * (this.wide ? 0.78 : 1) * (1 - cl(T.slope(this.s), -0.1, 0.25) * 0.7) : 0; if (this.hurt > 0) goal *= 0.55;
    if (!jumping) this.v += (goal - this.v) * (1 - Math.exp(-dt * (goal < this.v ? (o.brake > 0.3 ? 2.6 : 1.3) : 1.1)));
    this.s += this.v * dt; const k = T.k(this.s + this.v * 0.15), grip = 0.62 + st.virages * 0.055;
    // dans un virage pris vite, le cheval s'écarte vers l'extérieur ; il faut tourner ou ralentir
    const want = o.steer * 4.4 * grip * Math.min(1, this.v / 6) - k * this.v * this.v * (1.02 - grip) * 0.95; this.vd += ((jumping ? this.vd * 0.6 : want) - this.vd) * (1 - Math.exp(-dt * 5)); this.d += this.vd * dt; const lim = this.dist < 16 || jumping ? WIDE - 0.9 : WIDE + 1.9; if (Math.abs(this.d) > lim) { this.d += (Math.sign(this.d) * lim - this.d) * Math.min(1, dt * 6); if (this.d * this.vd > 0) this.vd *= 0.8; } this.turn = cl(k * 22 + this.vd * 0.12, -1, 1);
    if (!jumping) {
      const w = this.wait; if (o.leap && this.asked == null) { if (w < 1.4) this.asked = Math.max(0, w); else if (w < 3) ev.push({ t: 'early' }); }
      const go = this.dist <= this.off, late = this.dist <= this.off * 0.5; if ((go && this.asked != null) || late) {
        const a = this.asked, tol = 0.34 + st.saut * 0.045, q = a == null ? 'touche' : w < -0.09 ? 'juste' : a <= tol ? 'parfait' : a <= tol * 2 ? 'bien' : 'tot', L = this.dist + this.fence.w / 2 + 1.5 + this.v * 0.17; this.jump = { q, f: this.fence, at: this.next, k: 0, T: cl(L / Math.max(4, this.v), 0.62, 1.3), H: this.fence.h * (q === 'touche' ? 0.72 : 1) + (q === 'touche' ? 0 : 0.42), v: 0 }; this.jump.v = L / this.jump.T; this.v = Math.max(this.v * 0.97, Math.min(this.jump.v, this.v * 1.1)); this.asked = null; ev.push({ t: 'jump', q, f: this.fence });
      }
    }
    if (this.jump) {
      const j = this.jump; j.k += dt / j.T; this.k = cl(j.k, 0, 1); this.y = 4 * j.H * this.k * (1 - this.k); this.air = true; if (!j.hit && this.s >= j.at - 0.2) { j.hit = true; if (j.q === 'touche') ev.push({ t: 'hit', f: j.f }); }
      if (j.k >= 1) {
        this.jump = null; this.y = 0; this.air = false; this.done++; if (j.q === 'touche') { this.faults++; this.v *= 0.62; this.e *= 0.55; this.hurt = 0.7; } else { this.clean++; this.e = Math.min(1, this.e + { parfait: 0.16, bien: 0.08, juste: 0.03, tot: 0.0 }[j.q] * (0.7 + st.saut * 0.1)); if (j.q === 'parfait') this.v = Math.min(top * 1.05, this.v + 0.9); } ev.push({ t: 'land', q: j.q, f: j.f }); this.s = Math.max(this.s, j.at + 0.3); this.find();
      }
    }
    return ev;
  }
}
// cavaliers adverses : même cheval, mêmes règles ; band : on les ralentit ou les presse un peu selon l'écart avec le joueur
export function rival(m, skill, dt, gap) {
  m.want ??= 0; m.ai ??= { q: 0, d: m.d }; const a = m.ai, T = m.T, e = cl(skill - cl(gap, -45, 45) * 0.0055, 0.25, 1); let steer = cl((a.d - m.d) * 0.7 + m.T.k(m.s + 6) * m.v * 0.35, -1, 1); const tight = Math.abs(T.k(m.s + m.v * 0.9)); const o = { shake: m.e < e ? 0.9 : 0, brake: tight > 0.02 && m.v > 13.5 ? 0.25 : 0, steer, leap: false };
  if (m.asked == null && !m.jump) { a.r ??= Math.random(); const at = a.r < 0.1 ? -1 : a.r < 0.5 ? 0.25 : 0.8; if (at > 0 && m.wait < at) { o.leap = true; } } if (m.jump) a.r = null; void dt; return o;
}
