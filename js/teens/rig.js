// Lecture des gestes : transforme les points du corps en commandes de jeu (coups, esquive, volant, visée, lancer…).
// Aucune dépendance à l'écran ni à la 3D : ce fichier est testé par tests/rig.test.mjs.
// Repère : image miroir (le côté droit du joueur est à droite de l'écran). Unité « S » = une largeur d'épaules.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const L = { nose: 0, sh: [11, 12], el: [13, 14], wr: [15, 16], idx: [19, 20], hip: [23, 24], knee: [25, 26], ank: [27, 28] };

// Réglages de sensibilité, au même endroit pour pouvoir les ajuster facilement
export const TUNE = {
  // coups de poing : trajet minimal (en largeurs d'épaules) parcouru en moins de punchWin secondes
  punchWin: 0.27, punchIn: 0.13, punchPath: 0.3, punchElbow: 0.2, punchUp: 0.55, punchSwing: 0.6, backIn: 0.1, backElbow: 0.14, punchHold: 0.45,
  leanFull: 0.75, tiltFull: 0.5, crouchFull: 0.85,
  flick: 1.0, flickAll: 1.9, flickCool: 0.28, aimX: 1.25, aimY: 0.95, aimLag: 0.13, buttonHold: 30,
  swingVel: 1.0, swingRise: 2.6, wheelFull: 0.75, pitchFull: 0.42, pitchDead: 0.12,
  // avion : la main (ou la moyenne des deux) montre où aller ; trajets complets, en largeurs d'épaules
  flyX: 0.95, flyUp: 1.0, flyDown: 0.6, flyOne: 0.4,
  // cheval : écart des mains qui commence à freiner et qui freine à fond, trajet pour tourner, secousses, mains levées pour sauter
  reinOpen: 1.5, reinWide: 2.15, reinTurn: 0.65, reinShake: 0.055, shakeFrom: 0.45, shakeFull: 2.2, leapAt: -0.28, leapArm: 0.12,
  stepLeg: 0.12, stepArm: 0.16, runFull: 3.6, jumpOn: 0.6, jumpOff: 0.25,
};
const angleAt = (a, b, c) => {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
  const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  return Math.acos(clamp(d / ((Math.hypot(...u) * Math.hypot(...v)) || 1), -1, 1)) * 180 / Math.PI;
};
const mkHand = () => ({ ok: false, x: 0, y: 0, reach: 0, angle: 90, reachVel: 0, angVel: 0, el: 0.7, ext: 0, armed: true, tr: [], hung: -9, hitT: -9, vx: 0, vy: 0, tx: 0, ty: 0, tvy: 0, wvy: 0, fwd: 0, fwdVel: 0, back: -9, lowX: 0, lateral: 0 });

export class Rig {
  constructor() { this.keys = new Set(); this.trig = 0; this.reset(); }   // trig : secondes pendant lesquelles le bouton remplace le coup de poignet
  reset() {
    this.t = 0; this.present = false; this.S = 0; this.baseX = null; this.baseY = null; this.neutralY = 0.45;
    this.lean = 0; this.crouch = 0; this.jump = 0; this.guard = false; this.h = { l: mkHand(), r: mkHand() };
    this.fly = { x: 0, y: 0, ok: false, n: 0 }; this.flyY = 0.45; this.flyK = { x: 0, y: 0 }; this.rein = { ok: false, steer: 0, shake: 0, brake: 0, gap: 0, e: 0, rev: [-9, -9], y: [0, 0], was: false }; this.leapArmed = false;
    this.wheel = 0; this.wheelOk = false; this.pitch = 0; this.legs = false; this.kneeUp = { l: false, r: false }; this.kneeH = { l: 0, r: 0 };
    this.armsUp = false; this.armsDown = true; this.feetWide = 1; this.motion = 0;
    this.aim = { x: 0, y: 0, side: null, ok: false }; this.aimHist = []; this.fireCool = 0; this.flickArmed = true; this.swingCool = 0;
    this.calibrating = false; this.queue = []; this.mouseMode = false;
    this.ev = { punch: [], fire: null, swing: null, tap: false, trigger: false, jump: null, step: null, leap: null };
    this.runT = 0; this.run = 0; this.cad = 0; this.stepAt = -9; this.stepSide = 0; this.stepBy = ''; this.legAt = -9; this.osc = { leg: { m: null, s: 0, beat: 0 }, arm: { m: null, s: 0, beat: 0 }, elb: { m: null, s: 0, beat: 0 }, rl: { m: null, s: 0, beat: 0 }, rr: { m: null, s: 0, beat: 0 } }; this.jumpArmed = true;
  }
  // un pas de course (sur place) : le rythme des pas donne la vitesse, l'amplitude un petit bonus
  stepped(side, amp = 0.8) {
    if (side === this.stepSide) return;
    const gap = this.runT - this.stepAt; this.stepSide = side; this.stepAt = this.runT;
    if (gap < 1) { const c = Math.min(9, 1 / Math.max(0.1, gap)) * clamp(0.7 + amp * 0.4, 0.7, 1.1); this.cad += (c - this.cad) * (this.cad ? 0.4 : 0.7); } else this.cad = 1.5;
    this.queue.push({ t: 'step', side });
  }
  // balancier gauche-droite : rend +1 / -1 quand le mouvement passe franchement de l'autre côté de sa moyenne. beat : nombre de balancements réguliers d'affilée
  swing(o, v, min, dt) {
    if (v == null) { o.m = null; o.beat = 0; o.s = 0; return 0; }
    if (o.m == null) { o.m = v; o.top = 0; o.t = 9; } o.t += dt; o.m += (v - o.m) * Math.min(1, dt / 0.7); const x = v - o.m, th = Math.max(min, 0.38 * o.top); o.top = Math.max(Math.abs(x), o.top * Math.exp(-dt / 0.8));
    const s = x > th ? 1 : x < -th ? -1 : 0; if (!s || s === o.s) { if (o.t > 0.8) o.beat = 0; return 0; }
    if (o.t < 0.09) return 0; o.beat = o.t > 0.12 && o.t < 0.62 ? o.beat + 1 : 0; o.s = s; o.t = 0; return s;
  }
  // vitesse de course 0..1,15 ; elle retombe dès que les pas s'arrêtent
  runTick(dt) {
    this.runT += dt; const age = this.runT - this.stepAt, c = age > 0.75 ? 0 : Math.min(this.cad, 1.25 / Math.max(age, 0.01)); if (age > 0.75) this.cad = 0;
    this.run += (clamp(c / TUNE.runFull, 0, 1.15) - this.run) * Math.min(1, dt * 6);
  }

  // Coup de poing. Vu de face, un bras tendu vers la caméra paraît plié et la profondeur est trop imprécise : on lit donc l'image.
  // Un coup, c'est la main qui file vers l'axe du corps (« inn ») ou le coude qui se lève (« el » diminue) ; le retour fait l'inverse.
  fist(h, side, i, P, S) {
    const a = P[11], b = P[12], w = P[L.wr[i]], e = P[L.el[i]], out = i ? 1 : -1, t = this.t;
    const q = { t, inn: -out * (w.x - (a.x + b.x) / 2) / S, y: (w.y - (a.y + b.y) / 2) / S, el: (e.y - P[L.sh[i]].y) / S };
    const z = h.tr.at(-1); if (z) for (const c of ['inn', 'y', 'el']) q[c] = z[c] + (q[c] - z[c]) * 0.7;      // à peine lissé : retire le tremblement
    if (q.y > 1.15) h.hung = t;                          // bras le long du corps : lever la garde n'est pas un coup
    h.el = q.el; h.ext = clamp((0.62 - q.el) / 0.4, 0, 1); h.px = -out * q.inn; h.py = q.y;
    if (!h.armed) {
      h.top.inn = Math.max(h.top.inn, q.inn); h.top.el = Math.min(h.top.el, q.el);
      if (h.top.inn - q.inn > TUNE.backIn || q.el - h.top.el > TUNE.backElbow || t - h.hitT > TUNE.punchHold) { h.armed = true; h.tr = h.tr.slice(-1); }
    }
    h.tr.push(q); while (h.tr.length && t - h.tr[0].t > TUNE.punchWin) h.tr.shift();
    if (!h.armed || q.y > 1.15 || this.calibrating) return;
    const hung = t - h.hung < 0.45;
    for (let j = h.tr.length - 2; j >= 0; j--) {
      const o = h.tr[j], inn = q.inn - o.inn, up = o.y - q.y, el = o.el - q.el, path = Math.hypot(inn, up), dt = Math.max(0.03, t - o.t);
      const hit = hung ? inn > 0.45 || (el > 0.28 && inn > 0) : (inn > TUNE.punchIn && inn > path * 0.32 && path > TUNE.punchPath && el > -0.12) || (el > TUNE.punchElbow && inn > -0.05) || (up > TUNE.punchUp && t - h.hung > 0.8 && inn > 0.02 && el > -0.1);
      if (!hit) continue;
      const kind = up > 0.5 && o.y > 0.4 ? 'upper' : inn > TUNE.punchSwing && inn > Math.abs(up) * 1.6 ? 'hook' : 'jab';
      h.armed = false; h.hitT = t; h.top = { inn: q.inn, el: q.el };
      this.queue.push({ t: 'punch', side, kind, low: kind !== 'upper' && q.y > 0.3, y: q.y, power: clamp(0.35 + Math.max(path, el * 1.3) / dt / 14, 0.4, 1) }); return;
    }
  }

  // ---- une nouvelle image de la caméra ----
  // pts : 33 points {x,y,v} en pixels (miroir) ; world : 33 points {x,y,z} en mètres (z négatif = vers la caméra)
  // raw : les mêmes points sans lissage, pour les coups de poing (le lissage retarde et écrase les gestes vifs)
  ingest(pts, world, dt, raw = null) {
    dt = clamp(dt, 0.012, 0.25);
    const ok = (i, m = 0.35) => pts[i].v >= m;
    const s = L.sh.map(i => pts[i]);
    if (!ok(11, 0.3) || !ok(12, 0.3)) { this.present = false; return; }
    const mid = { x: (s[0].x + s[1].x) / 2, y: (s[0].y + s[1].y) / 2 };
    const hipsOk = ok(23, 0.4) && ok(24, 0.4);
    const hip = hipsOk ? { x: (pts[23].x + pts[24].x) / 2, y: (pts[23].y + pts[24].y) / 2 } : null;
    // échelle : épaules, ou buste quand le joueur se met de profil
    let S = Math.hypot(s[0].x - s[1].x, s[0].y - s[1].y);
    if (hip) S = Math.max(S, 0.68 * Math.hypot(mid.x - hip.x, mid.y - hip.y));
    S = Math.max(20, S);
    this.S = this.S && this.present ? this.S + (S - this.S) * (this.calibrating ? 0.4 : 0.06) : S;
    S = this.S; this.present = true; this.mid = mid;

    // ---- se pencher, s'accroupir ----
    if (this.baseX == null) { this.baseX = mid.x; this.baseY = mid.y; }
    const follow = (b, v, inTol) => b + (v - b) * Math.min(1, dt / (this.calibrating ? 0.35 : inTol ? 3 : 14));
    this.baseX = follow(this.baseX, mid.x, Math.abs(mid.x - this.baseX) < 0.3 * S);
    this.baseY = follow(this.baseY, mid.y, Math.abs(mid.y - this.baseY) < 0.22 * S);
    const dx = (mid.x - this.baseX) / S / TUNE.leanFull, tilt = hip ? (mid.x - hip.x) / S / TUNE.tiltFull : 0;
    this.lean = clamp(Math.abs(tilt) > Math.abs(dx) ? tilt : dx, -1, 1);
    const dy = (mid.y - this.baseY) / S;
    this.crouch = clamp(dy / TUNE.crouchFull, 0, 1); this.jump = clamp(-dy / 0.5, 0, 1);
    if (this.jumpArmed && this.jump > TUNE.jumpOn && !this.calibrating) { this.jumpArmed = false; this.queue.push({ t: 'jump' }); } else if (this.jump < TUNE.jumpOff) this.jumpArmed = true;

    // ---- chaque bras ----
    let sum = 0;
    ['l', 'r'].forEach((k, i) => {
      const h = this.h[k], w = pts[L.wr[i]], sh = s[i], was = h.ok;
      h.ok = ok(L.wr[i], 0.3);
      if (!h.ok) { h.tr = []; h.armed = true; h.reachVel = h.angVel = h.vx = h.vy = h.tvy = h.wvy = h.fwdVel = 0; h.guard = false; return; }
      const x = (w.x - mid.x) / S, y = (w.y - mid.y) / S;
      const tip = ok(L.idx[i], 0.3) ? pts[L.idx[i]] : w;
      const tx = (tip.x - sh.x) / S, ty = (tip.y - sh.y) / S, flick = (tip.y - w.y) / S;
      const W = world, reach = W ? W[L.sh[i]].z - W[L.wr[i]].z : 0, ang = W ? angleAt(W[L.sh[i]], W[L.el[i]], W[L.wr[i]]) : 90;
      const d = (n, o) => (was ? (n - o) / dt : 0);
      h.reachVel = d(reach, h.reach); h.angVel = d(ang, h.angle); h.vx = d(x, h.x); h.wvy = d(y, h.y); h.tvy = d(ty, h.ty); h.flickVel = d(flick, h.flick ?? flick);
      sum += Math.hypot(h.vx, h.wvy);
      Object.assign(h, { x, y, tx, ty, flick, reach, angle: ang });

      this.fist(h, k, i, raw?.pts || pts, S);
      const nose = pts[0];
      h.guard = y < 0.3 && y > -1.6 && Math.abs(w.x - nose.x) < 0.95 * S && ang < 118 && h.el > 0.36;      // coudes en bas : bras repliés

      // lancer de boule : la main basse part en arrière, puis revient vite vers l'avant
      if (y > 0.75) {
        if (h.lowT == null || this.t - h.lowT > 1.6) { h.lowX = x; }
        h.lowT = this.t;
        if (reach < -0.05) { h.back = this.t; h.lowX = x; }
      }
      const low = h.lowT != null && this.t - h.lowT < 0.45;
      if (this.swingCool <= 0 && low && ang > 115) {
        const fwd = this.t - h.back < 1.4 && reach > 0.02 && h.reachVel > TUNE.swingVel, rise = y < 1.05 && h.wvy < -TUNE.swingRise;
        if (fwd || rise) {
          this.swingCool = 1.5;
          this.queue.push({ t: 'swing', side: k, power: clamp(Math.max(h.reachVel / 3.2, -h.wvy / 7), 0.3, 1), dir: clamp((x - h.lowX) / 0.8, -1, 1), spin: clamp(h.vx / 5, -1, 1) });
        }
      }
    });
    this.motion += (sum / 2 - this.motion) * Math.min(1, dt * 4);
    const { l, r } = this.h;
    this.guard = l.ok && r.ok && l.guard && r.guard;

    // ---- volant / manche ----
    this.wheelOk = l.ok && r.ok && l.y < 1.35 && r.y < 1.35 && Math.hypot(l.x - r.x, l.y - r.y) > 0.3;
    if (this.wheelOk) {
      const a = Math.atan2(r.y - l.y, Math.max(0.15, r.x - l.x));
      this.wheel += (clamp(a / TUNE.wheelFull, -1, 1) - this.wheel) * Math.min(1, dt * 12);
      // monter / descendre : hauteur moyenne des deux mains sous les épaules (la profondeur est trop imprécise à la webcam).
      // La position neutre se règle pendant le décompte ; elle reste à hauteur de poitrine même si les mains arrivent tard.
      const m = (l.y + r.y) / 2;
      if (this.calibrating) this.neutralY += (clamp(m, 0.15, 0.75) - this.neutralY) * Math.min(1, dt * 3);
      const up = (this.neutralY - m) / TUNE.pitchFull, a2 = Math.max(0, Math.abs(up) - TUNE.pitchDead) / (1 - TUNE.pitchDead);
      this.pitch += (clamp(Math.sign(up) * a2, -1, 1) - this.pitch) * Math.min(1, dt * 10);   // mains hautes = +1 = monter
    } else { this.wheel *= Math.exp(-dt * 3); this.pitch *= Math.exp(-dt * 3); }

    this.pointing(dt); this.reins(raw?.pts || pts, mid, S, dt);

    // ---- visée : le bras levé le plus haut ----
    const up = k => this.h[k].ok && this.h[k].y < 0.95;
    let side = this.aim.side;
    if (!side || !up(side)) side = up('r') && (!up('l') || r.y <= l.y) ? 'r' : up('l') ? 'l' : null;
    else { const o = side === 'l' ? 'r' : 'l'; if (up(o) && this.h[o].y < this.h[side].y - 0.45) side = o; }
    this.fireCool -= dt; this.swingCool -= dt;
    if (side) {
      const h = this.h[side], gx = clamp(h.tx / TUNE.aimX, -1.15, 1.15), gy = clamp(h.ty / TUNE.aimY, -1.15, 1.15);
      const fresh = this.aim.side !== side, sp = Math.hypot(gx - this.aim.x, gy - this.aim.y);
      const a = fresh ? 1 : clamp(0.18 + sp * 2.2, 0.18, 0.85);      // stable quand on vise, rapide quand on bouge
      this.aim.x += (gx - this.aim.x) * a; this.aim.y += (gy - this.aim.y) * a; this.aim.side = side; this.aim.ok = true;
      this.aimHist.push({ t: this.t, x: this.aim.x, y: this.aim.y });
      while (this.aimHist.length > 20) this.aimHist.shift();
      // tir : petit coup de poignet vers le haut. On garde la visée d'avant le geste.
      const flicked = h.flickVel < -TUNE.flick || h.tvy < -TUNE.flickAll;
      if (flicked && this.flickArmed && this.fireCool <= 0 && !fresh) {
        this.flickArmed = false; this.fireCool = TUNE.flickCool;
        const o = [...this.aimHist].reverse().find(p => this.t - p.t >= TUNE.aimLag) || this.aimHist[0];
        if (this.trig <= 0) this.queue.push({ t: 'fire', x: o.x, y: o.y });
      }
      if (h.flickVel > -TUNE.flick * 0.3 && h.tvy > -TUNE.flickAll * 0.4) this.flickArmed = true;
    } else { this.aim.ok = false; this.aim.side = null; this.aimHist = []; }

    // ---- jambes et bras pour le fitness ----
    this.legs = hipsOk && ok(25, 0.45) && ok(26, 0.45);
    if (this.legs) ['l', 'r'].forEach((k, i) => {
      const e = (pts[L.knee[i]].y - pts[L.hip[i]].y) / S; this.kneeH[k] = e;
      this.kneeUp[k] = this.kneeUp[k] ? e < 0.8 : e < 0.55;
    });
    // course sur place, lue sur les points du moment (le lissage efface les petits pas). Vu de face, un genou qui avance vers la caméra
    // paraît redescendre : ce sont surtout les pieds qui montrent la foulée. Pieds hors de l'image : on prend les bras, s'ils battent en rythme.
    const R = raw?.pts || pts, gap = (q) => (R[q[1]].y - R[q[0]].y) / S, feet = ok(27, 0.25) && ok(28, 0.25), knees = ok(25, 0.35) && ok(26, 0.35); this.stepBy = feet ? 'p' : knees ? 'k' : l.ok && r.ok ? 'a' : '';
    const leg = this.swing(this.osc.leg, feet || knees ? (feet ? gap(L.ank) + 0.6 * (knees ? gap(L.knee) : 0) : 1.3 * gap(L.knee)) : null, TUNE.stepLeg, dt); if (leg) { this.legAt = this.runT; this.stepped(leg, this.osc.leg.top); }
    const { arm, elb } = this.osc, a1 = this.swing(arm, l.ok && r.ok ? gap(L.wr) : null, TUNE.stepArm, dt), a2 = this.swing(elb, ok(13) && ok(14) ? gap(L.el) : null, TUNE.stepArm, dt), cur = this.armBy === elb ? elb : arm, oth = cur === arm ? elb : arm, best = this.armBy = (oth.top || 0) > (cur.top || 0) * 1.6 || (!cur.beat && oth.beat >= 2) ? oth : cur, as = best === elb ? a2 : a1;
    if (as && best.beat >= 2 && this.runT - this.legAt > 0.6) this.stepped(as, best.top);
    this.runTick(dt);
    this.feetWide = ok(27, 0.4) && ok(28, 0.4) ? Math.abs(pts[27].x - pts[28].x) / S : null;
    const ny = (pts[0].y - mid.y) / S;
    this.armsUp = l.ok && r.ok && l.y < ny && r.y < ny; this.armsDown = l.y > 0.2 && r.y > 0.2;
    this.t += dt;
  }

  // avion : il va là où sont les mains. Une seule main levée suffit. Le milieu se règle pendant le décompte.
  pointing(dt) {
    const f = this.fly, H = ['l', 'r'].filter(k => this.h[k].ok && this.h[k].y < 1.35); f.n = H.length; f.ok = H.length > 0;
    if (!f.ok) { f.x *= Math.exp(-dt * 1.5); f.y *= Math.exp(-dt * 1.5); return; }
    let x = 0, y = 0; for (const k of H) { x += this.h[k].x / H.length; y += this.h[k].y / H.length; } if (H.length === 1) x -= (H[0] === 'r' ? 1 : -1) * TUNE.flyOne;
    if (this.calibrating) this.flyY += (clamp(y, 0.1, 0.8) - this.flyY) * Math.min(1, dt * 3);
    const u = this.flyY - y, tx = clamp(x / TUNE.flyX, -1, 1), ty = clamp(u / (u > 0 ? TUNE.flyUp : TUNE.flyDown), -1, 1), a = Math.min(1, dt * (7 + 22 * Math.hypot(tx - f.x, ty - f.y))); f.x += (tx - f.x) * a; f.y += (ty - f.y) * a;
  }
  // cheval : les deux mains tiennent les rênes. Secouer = accélérer, écarter = freiner, déplacer les mains (ou se pencher) = tourner, lever les deux mains = sauter
  reins(R, mid, S, dt) {
    const q = this.rein, { l, r } = this.h; q.ok = l.ok && r.ok && l.y < 1.4 && r.y < 1.4; if (!q.ok) { q.shake *= Math.exp(-dt * 5); q.brake *= Math.exp(-dt * 6); q.steer *= Math.exp(-dt * 3); q.was = false; this.osc.rl.m = this.osc.rr.m = null; return; }
    const y = L.wr.map(i => (R[i].y - mid.y) / S), v = q.was ? Math.min(...y.map((a, i) => Math.min(6, Math.abs(a - q.y[i]) / dt))) : 0, vy = q.was ? (y[0] + y[1] - q.y[0] - q.y[1]) / 2 / dt : 0; q.y = y; q.was = true;
    // une secousse, c'est un va-et-vient des deux mains ; un geste isolé ne compte pas
    [this.osc.rl, this.osc.rr].forEach((o, i) => { if (this.swing(o, y[i], TUNE.reinShake, dt)) q.rev[i] = this.t; }); q.e += (v - q.e) * Math.min(1, dt * 5); const on = q.rev.every(t => this.t - t < 0.5) && Math.min(this.osc.rl.beat, this.osc.rr.beat) >= 1;
    q.shake += ((on ? clamp((q.e - TUNE.shakeFrom) / (TUNE.shakeFull - TUNE.shakeFrom), 0.25, 1) : 0) - q.shake) * Math.min(1, dt * (on ? 9 : 5));
    q.gap = Math.abs(r.x - l.x); q.brake += (clamp((q.gap - TUNE.reinOpen) / (TUNE.reinWide - TUNE.reinOpen), 0, 1) - q.brake) * Math.min(1, dt * 9);
    const x = (l.x + r.x) / 2 / TUNE.reinTurn + this.lean * 0.7, a = Math.max(0, Math.abs(x) - 0.16) / 0.84; q.steer += (clamp(Math.sign(x) * a, -1, 1) - q.steer) * Math.min(1, dt * 8);
    // saut : on anticipe un peu la montée des mains, pour rattraper le retard de la caméra
    const m = (y[0] + y[1]) / 2 + Math.min(0, vy) * 0.05; if (this.leapArmed && m < TUNE.leapAt && Math.max(...y) < 0.05 && !this.calibrating) { this.leapArmed = false; this.queue.push({ t: 'leap' }); } else if (m > TUNE.leapArm) this.leapArmed = true;
  }

  // ---- à chaque image du jeu ---- (body : js/pose.js ; W,H : taille de l'écran)
  update(dt, body, W, H) {
    if (body.who !== this._who) { this._who = body.who; this.present = false; this.baseX = null; }      // un autre joueur a pris la place : on refait les repères
    if (body.pts && body.frame !== this._frame) { this._frame = body.frame; this.ingest(body.pts, body.world, body.frameDt || 0.033, body.raw); }
    if (!body.pts) this.present = false;
    if (!this.present) this.runTick(dt);
    const mouseOn = body.mouse.last > 0 && (!this.present || body.now - body.mouse.last < 1200);
    this.mouseMode = !this.present; this.mouse = mouseOn ? { x: clamp(body.mouse.x / W, 0, 1) * 2 - 1, y: clamp(body.mouse.y / H, 0, 1) * 2 - 1 } : null;
    this.trig = Math.max(0, this.trig - dt);
    this.ev = { punch: [], fire: null, swing: null, tap: false, trigger: false, jump: null, step: null, leap: null };
    for (const q of this.queue) { if (q.t === 'punch') this.ev.punch.push(q); else this.ev[q.t] = q; }
    this.queue = [];
    // clavier et souris : secours sans caméra, ou pour essayer
    const K = this.keys, axis = (a, b) => (K.has(b) ? 1 : 0) - (K.has(a) ? 1 : 0);
    const ax = axis('ArrowLeft', 'ArrowRight'), ay = axis('ArrowDown', 'ArrowUp');
    const o = this.out = { lean: this.lean, crouch: this.crouch, guard: this.guard, wheel: this.wheel, pitch: this.pitch };
    o.fly = { ...this.fly }; o.rein = { ok: this.rein.ok, steer: this.rein.steer, shake: this.rein.shake, brake: this.rein.brake };
    if (!this.present) { o.lean = o.crouch = o.wheel = o.pitch = 0; o.guard = false; o.fly = { x: 0, y: 0, ok: false, n: 0 }; o.rein = { ok: false, steer: 0, shake: 0, brake: 0 }; }
    if (ax) { o.lean = ax; o.wheel = ax * 0.8; }
    if (ay) { o.pitch = ay; if (ay < 0) o.crouch = 1; else o.guard = true; }
    if (!this.present && this.mouse && !ax && !ay) { o.wheel = clamp(this.mouse.x * 1.4, -1, 1); o.pitch = clamp(-this.mouse.y * 1.5, -1, 1); }
    // clavier de l'avion : les flèches déplacent la cible ; du cheval : haut = secouer, bas = freiner
    const F = this.flyK; if (ax || ay) { F.x = clamp(F.x + ax * dt * 1.5, -1, 1); F.y = clamp(F.y + ay * dt * 1.5, -1, 1); F.on = true; } else if (this.present) F.on = false;
    if (F.on) o.fly = { x: F.x, y: F.y, ok: true, n: 2 }; else if (!this.present && this.mouse) { o.fly = { x: clamp(this.mouse.x * 1.25, -1, 1), y: clamp(-this.mouse.y * 1.25, -1, 1), ok: true, n: 1 }; F.x = o.fly.x; F.y = o.fly.y; }
    if (ax) o.rein.steer = ax * 0.8; if (ay > 0) o.rein.shake = 1; if (ay < 0) o.rein.brake = 1; if (!this.present && this.mouse && !ax && !ay) { o.rein.steer = clamp(this.mouse.x * 1.3, -1, 1); o.rein.shake = clamp(-this.mouse.y * 1.6, 0, 1); o.rein.brake = clamp((this.mouse.y - 0.4) * 2, 0, 1); }
    this.aimNow = this.present && this.aim.ok ? { x: this.aim.x, y: this.aim.y } : this.mouse ? { ...this.mouse } : null;
  }
  click(x, y, W, H) {
    const mx = x / W * 2 - 1, my = y / H * 2 - 1;
    this.queue.push({ t: 'punch', side: mx < 0 ? 'l' : 'r', power: 0.8 }, { t: 'fire', x: mx, y: my }, { t: 'swing', side: 'r', power: 0.75, dir: 0, spin: 0, mouse: true }, { t: 'tap' }, { t: 'jump', mouse: true }, { t: 'leap', mouse: true });
    this.stepped(mx < 0 ? -1 : 1);
  }
  key(e) {
    if (e.key === 'f' || e.key === 'F') this.queue.push({ t: 'punch', side: 'l', power: 0.8 });
    if (e.key === 'j' || e.key === 'J') this.queue.push({ t: 'punch', side: 'r', power: 0.8 });
    if (e.key === 'f' || e.key === 'F' || e.key === 'ArrowLeft') this.stepped(-1);
    if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowRight') this.stepped(1);
    if (e.key === ' ' || e.key === 'ArrowUp') this.queue.push({ t: 'jump' });
    if (e.key === ' ') this.queue.push({ t: 'leap' });
    // Espace, ou le bouton Bluetooth (bouton-tir/bouton-tir.ino) qui envoie F13
    if (e.key === ' ' || e.key === 'F13') { this.trig = TUNE.buttonHold; this.queue.push({ t: 'tap' }, { t: 'trigger' }); }
  }
}
