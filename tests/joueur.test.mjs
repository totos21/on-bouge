// Choix et suivi du joueur : le salon de la capture (un enfant debout devant, des personnes assises et allongées derrière).
import test from 'node:test'; import assert from 'node:assert/strict';
import { Suivi, portrait } from '../js/joueur.js';
const A = 16 / 9; let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
// x, y : milieu des épaules (0..1) ; S : largeur d'épaules (fraction de la hauteur) ; mode : debout, assis, couche ; main : main levée
function body(x, y, S, mode = 'debout', main = false) {
  const X = x * A, P = Array.from({ length: 33 }, () => [X, y, 0.9]), t = mode === 'couche' ? [1.35 * S, 0.25 * S] : [0, 1.4 * S], set = (i, a, b, v = 0.9) => { P[i] = [X + a, y + b, v]; };
  set(0, 0, -0.7 * S); set(11, S / 2, 0); set(12, -S / 2, 0); set(13, 0.6 * S, 0.8 * S); set(14, -0.6 * S, 0.8 * S); set(15, 0.6 * S, 1.5 * S); set(16, -0.6 * S, main ? -0.4 * S : 1.5 * S);
  set(23, t[0] + 0.33 * S, t[1]); set(24, t[0] - 0.33 * S, t[1]); const k = mode === 'debout' ? 1.2 * S : 0.2 * S; set(25, t[0] + 0.33 * S, t[1] + k); set(26, t[0] - 0.33 * S, t[1] + k); set(27, t[0] + 0.33 * S, t[1] + 2.3 * S); set(28, t[0] - 0.33 * S, t[1] + 2.3 * S);
  return P.map(([a, b, v]) => ({ x: (a + rnd() * 0.004) / A, y: b + rnd() * 0.004, z: 0, visibility: v }));
}
const salon = (x = 0.63) => [body(0.41, 0.5, 0.13, 'assis'), body(0.62, 0.52, 0.12, 'couche'), body(0.93, 0.6, 0.17, 'couche'), body(x, 0.68, 0.12)];
// boucle comme js/pose.js : cam(t) = personnes visibles ; suit(list, me) = ce que renvoie le suivi rapide
function go(s, from, secs, cam, track) { const log = []; for (let t = from; t < from + secs * 1000; t += 45) { const L = cam((t - from) / 1000), p = s.plan(t, A); if (p.skip) continue; const i = p.scan ? s.many(L, t, A) : s.one(L[track(L, p, (t - from) / 1000)], t, A) ? track(L, p, (t - from) / 1000) : -1; log.push({ t: (t - from) / 1000, i, scan: !!p.scan, band: p.band }); } return log; }

test("l'enfant debout devant est choisi, pas les personnes du canapé", () => { const s = new Suivi(), L = salon(); assert.equal(s.many(L, 0, A), 3); assert.ok(portrait(L[0], A).seated && portrait(L[1], A).idle && !portrait(L[3], A).idle); });
test("si la détection rapide saute sur quelqu'un d'autre, ses gestes sont ignorés et le joueur est retrouvé", () => {
  const s = new Suivi(); s.many(salon(), 0, A); s.free = false; let wrong = true;
  const log = go(s, 50, 3, () => salon(), (L, p, t) => { if (p.clear && t > 1) wrong = false; return t > 1 && wrong ? 0 : 3; });
  assert.ok(log.every(q => q.i === 3 || q.i === -1), 'jamais les gestes des autres'); assert.equal(s.who, 1); const lost = log.filter(q => q.i < 0); assert.ok(lost.length > 0 && lost.length * 0.045 < 0.5, 'trou ' + lost.length * 0.045); assert.equal(log.at(-1).i, 3);
});
test('le joueur se déplace et saute : on le garde', () => { const s = new Suivi(); s.many(salon(), 0, A); s.free = false; const log = go(s, 50, 6, (t) => { const L = salon(0.6 + 0.22 * Math.sin(t * 2.2)); L[3].forEach(p => { p.y -= 0.05 * Math.abs(Math.sin(t * 6)); }); return L; }, () => 3); assert.ok(log.every(q => q.i === 3)); });
test("quelqu'un passe devant pendant la partie : le joueur reste le même", () => { const s = new Suivi(); s.many(salon(), 0, A); s.free = false; const log = go(s, 50, 5, (t) => [...salon(), body(-0.2 + t * 0.3, 0.45, 0.2)], (L, p, t) => (Math.abs(-0.2 + t * 0.3 - 0.63) < 0.05 ? 4 : 3)); assert.ok(log.filter(q => q.i === 4).length < 4); assert.equal(log.at(-1).i, 3); });
test('caché une seconde par le joueur, un adulte derrière ne prend pas sa place', () => { const s = new Suivi(), ad = body(0.72, 0.42, 0.115), px = (t) => 0.6 + 0.2 * Math.sin(t * 1.6); s.many([body(0.6, 0.6, 0.13)], 0, A); const log = go(s, 50, 6, (t) => [ad, body(px(t), 0.6, 0.13)], () => 1); assert.ok(log.every(q => q.i !== 0), JSON.stringify(log.filter(q => q.i === 0)[0])); const m = new Suivi(); m.many([body(0.7, 0.6, 0.13)], 0, A); m.one(body(0.7, 0.6, 0.13), 40, A); assert.equal(m.many([ad], 90, A), -1); });
test('le joueur sort : on attend, on ne prend pas les gens assis ; il revient : on le reprend', () => {
  const s = new Suivi(); s.many(salon(), 0, A); s.free = false; let log = go(s, 50, 5, () => salon().slice(0, 3), () => 0); assert.ok(log.every(q => q.i === -1));
  log = go(s, 5050, 2, () => salon(0.3), () => 3); assert.equal(log.at(-1).i, 3); assert.ok(log.find(q => q.i === 3).t < 0.5);
});
test('dans les menus, celui qui lève la main devant prend la place', () => {
  const s = new Suivi(); s.many([body(0.35, 0.4, 0.14)], 0, A); const log = go(s, 50, 4, () => [body(0.35, 0.4, 0.14), body(0.6, 0.4, 0.15, 'debout', true)], (L) => (Math.abs(s.me.c.x / A - 0.6) < 0.1 ? 1 : 0)); assert.equal(log.at(-1).i, 1); assert.equal(s.who, 2);
});
test("bande gardée autour du joueur, le reste de l'image est masqué", () => { const s = new Suivi(); s.many(salon(), 0, A); s.free = false; s.one(salon()[3], 40, A); const p = s.plan(80, A); assert.ok(p.band[0] > 0.35 && p.band[0] < 0.55 && p.band[1] < 0.9, p.band.join()); });
test('personne : aucune image envoyée en rafale', () => { const s = new Suivi(); const log = go(s, 0, 2, () => [], () => 0); assert.ok(log.length <= 11 && log.every(q => q.scan)); });
