// Gestes simulés : un corps synthétique joue chaque mouvement à 30 images/s, avec du bruit comme une vraie webcam.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Rig } from '../js/teens/rig.js';
const M = 360;                                  // pixels par mètre
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
// positions en mètres, y vers le bas, origine entre les hanches, z négatif = vers la caméra
const stand = () => ({ dx: 0, dy: 0, lean: 0, l: { el: [-0.25, -0.22, 0], wr: [-0.27, 0.02, -0.03] }, r: { el: [0.25, -0.22, 0], wr: [0.27, 0.02, -0.03] }, knee: [0.42, 0.42], ank: 0.13, flick: { l: 0, r: 0 } });
function frame(p, noise = 1) {
  const w = Array.from({ length: 33 }, () => [0, 0, 0]);
  w[0] = [p.lean, -0.75, -0.1]; w[11] = [-0.18 + p.lean, -0.5, 0]; w[12] = [0.18 + p.lean, -0.5, 0];
  w[13] = p.l.el; w[14] = p.r.el; w[15] = p.l.wr; w[16] = p.r.wr;
  w[19] = [p.l.wr[0], p.l.wr[1] - 0.02 - p.flick.l, p.l.wr[2] - 0.08]; w[20] = [p.r.wr[0], p.r.wr[1] - 0.02 - p.flick.r, p.r.wr[2] - 0.08];
  w[23] = [-0.12, 0, 0]; w[24] = [0.12, 0, 0]; w[25] = [-0.13, p.knee[0], 0]; w[26] = [0.13, p.knee[1], 0]; w[27] = [-p.ank, 0.84, 0]; w[28] = [p.ank, 0.84, 0];
  const world = w.map(([x, y, z]) => ({ x: x + rnd() * 0.01 * noise, y: y + rnd() * 0.01 * noise, z: z + rnd() * 0.03 * noise }));
  const pts = w.map(([x, y]) => ({ x: 640 + (x + p.dx) * M + rnd() * 3 * noise, y: 400 + (y + p.dy) * M + rnd() * 3 * noise, v: 0.95 }));
  return { pts, world };
}
// joue une suite de poses avec le même lissage que js/pose.js, et ramasse les évènements
function run(rig, secs, fn) {
  const ev = []; const n = Math.round(secs * 30);
  for (let i = 0; i < n; i++) {
    const p = stand(); fn(p, i / n, i / 30); const { pts, world } = frame(p);
    if (!rig._s) rig._s = { pts, world }; else for (const [k, a] of [['pts', 0.6], ['world', 0.65]]) rig._s[k].forEach((o, j) => { for (const c of ['x', 'y', 'z']) if (c in o) o[c] += (({ pts, world })[k][j][c] - o[c]) * a; });
    rig.ingest(rig._s.pts, rig._s.world, 1 / 30); ev.push(...rig.queue.map(q => ({ ...q, at: i / 30 }))); rig.queue = [];
  }
  return ev;
}
const ready = () => { const r = new Rig(); r.calibrating = true; run(r, 1.5, () => {}); r.calibrating = false; return r; };
const guardArm = (s) => ({ el: [s * 0.22, -0.28, -0.12], wr: [s * 0.13, -0.5, -0.2] }), jab = (s, k) => { const g = guardArm(s), e = { el: [s * 0.17, -0.5, -0.28], wr: [s * 0.12, -0.53, -0.54] }; const m = (a, b) => a.map((v, i) => v + (b[i] - v) * k); return { el: m(g.el, e.el), wr: m(g.wr, e.wr) }; };
const pulse = (t, at, up = 0.13, hold = 0.06, down = 0.2) => t < at ? 0 : t < at + up ? (t - at) / up : t < at + up + hold ? 1 : t < at + up + hold + down ? 1 - (t - at - up - hold) / down : 0;

test('immobile : aucun geste parasite', () => { const r = ready(); const ev = run(r, 8, () => {}); assert.deepEqual(ev, []); assert.ok(Math.abs(r.lean) < 0.15 && r.crouch < 0.15 && !r.guard); });
test('coups droits : un coup = un évènement, du bon côté', () => {
  const r = ready(); const ev = run(r, 5, (p, k, t) => { p.l = jab(-1, Math.max(pulse(t, 1), pulse(t, 3))); p.r = jab(1, Math.max(pulse(t, 2), pulse(t, 3.6))); });
  assert.deepEqual(ev.filter(e => e.t === 'punch').map(e => e.side), ['l', 'r', 'l', 'r']);
});
test('garde levée, sans coup', () => { const r = ready(); const ev = run(r, 2, (p) => { p.l = guardArm(-1); p.r = guardArm(1); }); assert.ok(r.guard); assert.equal(ev.filter(e => e.t === 'punch' && e.at > 0.4).length, 0); });
test('lever la garde tranquillement, saluer, baisser les bras : pas de coup', () => {
  const r = ready(), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), arm = (s, k) => { const d = { el: [s * 0.25, -0.22, 0], wr: [s * 0.27, 0.02, -0.03] }, g = guardArm(s); return { el: mix(d.el, g.el, k), wr: mix(d.wr, g.wr, k) }; };
  const ev = run(r, 6, (p, k, t) => { const u = t < 1 ? 0 : t < 1.5 ? (t - 1) / 0.5 : t < 4 ? 1 : t < 4.6 ? 1 - (t - 4) / 0.6 : 0; p.l = arm(-1, u); p.r = arm(1, u); });
  assert.deepEqual(ev.filter(e => e.t === 'punch'), []);
});
test('esquive : se pencher ou faire un pas', () => {
  let r = ready(); run(r, 0.6, (p, k) => { p.lean = 0.2 * Math.min(1, k * 2); }); assert.ok(r.lean > 0.42, 'penché ' + r.lean);
  r = ready(); run(r, 0.6, (p, k) => { p.dx = -0.25 * Math.min(1, k * 2); }); assert.ok(r.lean < -0.42, 'pas ' + r.lean);
});
test('accroupi puis debout', () => { const r = ready(); run(r, 2.5, (p, k) => { p.dy = 0.3 * Math.min(1, k * 6); }); assert.ok(r.crouch > 0.5, 'bas ' + r.crouch); run(r, 0.8, () => {}); assert.ok(r.crouch < 0.22, 'haut ' + r.crouch); });
test('volant : gauche, droite', () => {
  const hold = (a) => (p) => { p.l.wr = [-0.18 * Math.cos(a), -0.3 - 0.18 * Math.sin(a), -0.35]; p.r.wr = [0.18 * Math.cos(a), -0.3 + 0.18 * Math.sin(a), -0.35]; };
  const r = ready(); run(r, 0.8, hold(0)); assert.ok(r.wheelOk && Math.abs(r.wheel) < 0.15); run(r, 0.5, hold(0.6)); assert.ok(r.wheel > 0.6, 'droite ' + r.wheel); run(r, 0.6, hold(-0.6)); assert.ok(r.wheel < -0.6, 'gauche ' + r.wheel);
});
const stick = (h, a = 0) => (p) => { p.l.wr = [-0.18 * Math.cos(a), h - 0.18 * Math.sin(a), -0.35]; p.r.wr = [0.18 * Math.cos(a), h + 0.18 * Math.sin(a), -0.35]; };
test('avion : lever les mains monte, les baisser descend', () => {
  const r = new Rig(); r.calibrating = true; run(r, 3, stick(-0.3)); r.calibrating = false;
  run(r, 1, stick(-0.3)); assert.ok(Math.abs(r.pitch) < 0.15, 'neutre ' + r.pitch);
  run(r, 0.6, stick(-0.45)); assert.ok(r.pitch > 0.6, 'monte ' + r.pitch); run(r, 0.7, stick(-0.15)); assert.ok(r.pitch < -0.6, 'descend ' + r.pitch);
  run(r, 0.8, stick(-0.3, 0.6)); assert.ok(Math.abs(r.pitch) < 0.2 && r.wheel > 0.6, 'tourner ne fait pas monter ' + r.pitch);
});
test('avion : mains levées seulement après le décompte', () => { const r = ready(); run(r, 1, stick(-0.33)); assert.ok(Math.abs(r.pitch) < 0.2, 'neutre ' + r.pitch); run(r, 0.6, stick(-0.5)); assert.ok(r.pitch > 0.6); run(r, 0.7, stick(-0.14)); assert.ok(r.pitch < -0.6); });
const point = (p, x, y, f = 0) => { p.r = { el: [0.18 + x / 2, -0.5 + y / 2, -0.28], wr: [0.18 + x, -0.5 + y - f * 0.05, -0.52] }; p.flick.r = f * 0.07; };
test('tir : un coup de poignet = un tir, la visée ne saute pas', () => {
  const r = ready(); run(r, 1, (p) => point(p, 0.2, 0.1)); const aim = { ...r.aim };
  const ev = run(r, 4, (p, k, t) => point(p, 0.2, 0.1, Math.max(pulse(t, 1, 0.09, 0.03, 0.15), pulse(t, 2, 0.09, 0.03, 0.15), pulse(t, 3, 0.09, 0.03, 0.15)))).filter(e => e.t === 'fire');
  assert.equal(ev.length, 3); for (const e of ev) assert.ok(Math.hypot(e.x - aim.x, e.y - aim.y) < 0.15, 'visée stable');
});
test('déplacer la visée doucement ne tire pas', () => { const r = ready(); run(r, 1, p => point(p, -0.3, 0.2)); const ev = run(r, 3, (p, k) => point(p, -0.3 + 0.7 * k, 0.2 - 0.45 * k)); assert.equal(ev.filter(e => e.t === 'fire').length, 0); assert.ok(r.aim.x > 0.4 && r.aim.y < -0.3); });
test('bowling : bras en arrière puis en avant = un seul lancer', () => {
  const r = ready(); const ev = run(r, 3, (p, k, t) => { const a = t < 0.5 ? 0 : t < 1.1 ? -0.7 * (t - 0.5) / 0.6 : t < 1.5 ? -0.7 + 2.2 * (t - 1.1) / 0.4 : 1.5 * Math.max(0, 1 - (t - 1.5) / 0.8); p.r = { el: [0.2, -0.5 + 0.27 * Math.cos(a), -0.27 * Math.sin(a)], wr: [0.2, -0.5 + 0.53 * Math.cos(a), -0.53 * Math.sin(a)] }; }).filter(e => e.t === 'swing');
  assert.equal(ev.length, 1); assert.equal(ev[0].side, 'r'); assert.ok(ev[0].at > 1.1 && ev[0].at < 1.6, 'au bon moment ' + ev[0].at);
});
test('fitness : genoux et jumping jacks', () => {
  const r = ready(); let n = 0, was = false; run(r, 4, (p, k, t) => { p.knee = [0.42 - 0.38 * Math.max(0, Math.sin(t * 5)), 0.42]; if (r.kneeUp.l && !was) n++; was = r.kneeUp.l; }); assert.equal(n, 4);
  run(r, 0.6, (p) => { p.ank = 0.38; p.l = { el: [-0.3, -0.75, 0], wr: [-0.2, -1.0, 0] }; p.r = { el: [0.3, -0.75, 0], wr: [0.2, -1.0, 0] }; }); assert.ok(r.armsUp && r.feetWide > 1.25); run(r, 0.6, () => {}); assert.ok(r.armsDown && r.feetWide < 1.25);
});
test('bouton : il tire, et coupe le coup de poignet pendant 30 s', () => {
  const r = ready(), flick = () => run(r, 1.6, (p, k, t) => { p.r = { el: [0.2, -0.5, -0.28], wr: [0.2, -0.5, -0.5] }; p.flick.r = 0.1 * pulse(t, 1, 0.07); }).filter(e => e.t === 'fire' && e.at > 0.6).length;
  const body = { pts: null, mouse: { last: 0 }, now: 0 };
  assert.equal(flick(), 1, 'poignet seul');
  r.key({ key: 'F13' }); r.update(0.016, body, 100, 100); assert.ok(r.ev.trigger); assert.equal(r.ev.fire, null);
  r.update(0.016, body, 100, 100); assert.ok(!r.ev.trigger, 'un appui = un tir');
  assert.equal(flick(), 0, 'poignet coupé'); r.reset(); assert.ok(r.trig > 29, 'gardé entre deux parties');
  r.update(31, body, 100, 100); r.calibrating = true; run(r, 1.5, () => {}); r.calibrating = false; assert.equal(flick(), 1, 'poignet revenu');
});
const jog = (p, t, hz, h = 0.2) => { const s = Math.sin(t * hz * Math.PI); p.knee = [0.42 - h * Math.max(0, s), 0.42 - h * Math.max(0, -s)]; p.dy = -0.035 * Math.abs(s); };
test('course sur place : la vitesse suit le rythme, sans faux saut', () => {
  const at = (hz) => { const r = ready(), ev = run(r, 6, (p, k, t) => jog(p, t, hz)); assert.equal(ev.filter(e => e.t === 'jump').length, 0, 'faux saut à ' + hz); return [r.run, ev.filter(e => e.t === 'step').length]; };
  const [a, na] = at(2), [b, nb] = at(4), [c] = at(5); assert.ok(Math.abs(na - 12) <= 2 && Math.abs(nb - 24) <= 3, `pas ${na} ${nb}`); assert.ok(a > 0.3 && a < 0.65 && b > 0.75 && c > b, `vitesses ${a} ${b} ${c}`);
  const r = ready(); run(r, 3, (p, k, t) => jog(p, t, 4)); run(r, 1.3, () => {}); assert.ok(r.run < 0.05, 'arrêt ' + r.run);
});
test('course : petits pas acceptés, immobile = 0', () => { let r = ready(); run(r, 4, (p, k, t) => jog(p, t, 3.5, 0.1)); assert.ok(r.run > 0.55, 'petits pas ' + r.run); r = ready(); run(r, 5, () => {}); assert.equal(r.run, 0); });
test('saut : un seul évènement par saut, même en courant', () => {
  const hop = (p, t, at) => { const u = t - at; if (u > 0 && u < 0.4) p.dy = -0.24 * Math.sin(u / 0.4 * Math.PI); if (u > -0.25 && u <= 0) p.dy = 0.08; };
  let r = ready(); let ev = run(r, 6, (p, k, t) => { hop(p, t, 1); hop(p, t, 2.5); hop(p, t, 4); }); assert.equal(ev.filter(e => e.t === 'jump').length, 3);
  r = ready(); ev = run(r, 6, (p, k, t) => { jog(p, t, 4); hop(p, t, 2); hop(p, t, 3.6); }); const j = ev.filter(e => e.t === 'jump'); assert.equal(j.length, 2); assert.ok(j[0].at < 2.3, 'retard ' + j[0].at);
});
// ---- avion : la main montre où aller ----
const both = (x, y) => (p) => { p.l = { el: [-0.2 + x / 2, y / 2 - 0.25, -0.2], wr: [-0.14 + x, y, -0.35] }; p.r = { el: [0.2 + x / 2, y / 2 - 0.25, -0.2], wr: [0.14 + x, y, -0.35] }; };
const pilot = (y = -0.35) => { const r = new Rig(); r.calibrating = true; run(r, 3, both(0, y)); r.calibrating = false; return r; };
test('avion : il va là où sont les mains', () => {
  const r = pilot(); assert.ok(r.fly.ok && Math.hypot(r.fly.x, r.fly.y) < 0.12, 'milieu');
  run(r, 0.6, both(0.32, -0.35)); assert.ok(r.fly.x > 0.75 && Math.abs(r.fly.y) < 0.2, 'droite ' + r.fly.x); run(r, 0.7, both(-0.32, -0.35)); assert.ok(r.fly.x < -0.75, 'gauche ' + r.fly.x);
  run(r, 0.7, both(0, -0.68)); assert.ok(r.fly.y > 0.75 && Math.abs(r.fly.x) < 0.2, 'haut ' + r.fly.y); run(r, 0.7, both(0, -0.14)); assert.ok(r.fly.y < -0.75, 'bas ' + r.fly.y);
  run(r, 0.8, both(0, -0.35)); assert.ok(Math.hypot(r.fly.x, r.fly.y) < 0.15, 'retour au milieu');
});
test('avion : une seule main suffit, bras ballants = on plane droit', () => {
  const one = (x, y) => (p) => { p.r = { el: [0.24 + x / 2, y / 2 - 0.25, -0.2], wr: [0.14 + x, y, -0.35] }; };
  const r = pilot(); run(r, 0.7, one(0, -0.35)); assert.ok(r.fly.ok && r.fly.n === 1 && Math.abs(r.fly.x) < 0.2, 'milieu ' + r.fly.x); run(r, 0.7, one(0.32, -0.35)); assert.ok(r.fly.x > 0.7);
  run(r, 3, () => {}); assert.ok(!r.fly.ok && Math.hypot(r.fly.x, r.fly.y) < 0.1, 'bras baissés ' + r.fly.x);
});
// ---- cheval ----
const rein = (dx = 0, gap = 0.16, y = -0.15) => (p) => { for (const [k, s] of [['l', -1], ['r', 1]]) p[k] = { el: [s * 0.24, -0.22, -0.05], wr: [s * gap + dx, y, -0.3] }; };
const shake = (hz, amp) => (p, k, t) => rein(0, 0.16, -0.15 + amp * Math.sin(t * hz * 6.283))(p);
test('cheval : secouer les deux mains accélère, sans déclencher de saut', () => {
  for (const [hz, amp] of [[2, 0.07], [3, 0.06], [4, 0.05]]) { const r = ready(), ev = run(r, 4, shake(hz, amp)); assert.ok(r.rein.shake > 0.35, `${hz} Hz : ${r.rein.shake}`); assert.equal(ev.filter(e => e.t === 'leap').length, 0, 'saut parasite'); assert.ok(r.rein.brake < 0.2); }
});
test('cheval : mains tranquilles = ni vitesse, ni frein, ni virage', () => { const r = ready(); run(r, 3, rein()); assert.ok(r.rein.ok && r.rein.shake < 0.08 && r.rein.brake < 0.05 && Math.abs(r.rein.steer) < 0.12, JSON.stringify(r.rein)); });
test('cheval : écarter les mains freine', () => { const r = ready(); run(r, 1, shake(3, 0.06)); run(r, 0.6, rein(0, 0.42)); assert.ok(r.rein.brake > 0.8, 'frein ' + r.rein.brake); run(r, 0.6, rein()); assert.ok(r.rein.brake < 0.1); });
test('cheval : déplacer les mains tourne', () => { const r = ready(); run(r, 0.7, rein(0.22)); assert.ok(r.rein.steer > 0.6, 'droite ' + r.rein.steer); run(r, 0.7, rein(-0.22)); assert.ok(r.rein.steer < -0.6, 'gauche ' + r.rein.steer); });
test('cheval : lever les deux mains = un seul saut, même en secouant avant et après', () => {
  const r = ready(), ev = run(r, 6, (p, k, t) => { const up = Math.max(pulse(t, 2, 0.2, 0.3, 0.3), pulse(t, 4, 0.2, 0.3, 0.3)); rein(0, 0.16, -0.15 + 0.06 * Math.sin(t * 18) * (1 - up) - 0.55 * up)(p); }).filter(e => e.t === 'leap');
  assert.equal(ev.length, 2); assert.ok(ev[0].at > 2 && ev[0].at < 2.4, 'au bon moment ' + ev[0].at);
});
test('cheval : lever une seule main ne fait pas sauter', () => { const r = ready(), ev = run(r, 3, (p, k, t) => { rein()(p); p.r.wr[1] = -0.15 - 0.55 * pulse(t, 1, 0.2, 0.4, 0.3); }); assert.equal(ev.filter(e => e.t === 'leap').length, 0); });
