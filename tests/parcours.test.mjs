// Vérifie les parcours d'équitation et la conduite du cheval sans navigateur. node --test tests/parcours.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, Parcours, Mount, WIDE, FENCE, topSpeed, rival } from '../js/teens/parcours.js';
import { terrain } from '../js/teens/circuits.js';
const ST = { vitesse: 4, saut: 4, virages: 4 }, idle = { shake: 0, brake: 0, steer: 0, leap: false };
// cavalier simulé : secoue quand il faut, garde le milieu, lève les mains « lead » secondes avant l'appel
const pilot = (T, st, { shake = 1, lead = 0.25, dt = 1 / 60, laps = 2, steer = true } = {}) => { const m = new Mount(T, st), ev = []; let t = 0; while (m.s < T.len * laps && t < 600) { t += dt; ev.push(...m.step(dt, { shake: m.e < shake ? 1 : 0, brake: 0, steer: steer ? Math.max(-1, Math.min(1, -m.d * 0.6 + T.k(m.s + 6) * m.v * 0.3)) : 0, leap: lead != null && !m.jump && m.wait < lead && m.asked == null })); assert.ok(Number.isFinite(m.s + m.d + m.v + m.y) && Math.abs(m.d) < WIDE + 3); } return { m, ev, t }; };
for (const c of COURSES) {
  const T = new Parcours(c), S = T.S, n = T.N;
  test(`${c.name} : chemin fermé, praticable, départ à plat`, () => {
    assert.ok(T.len > 800 && T.len < 1150, 'longueur ' + T.len); for (let i = 0; i < n; i++) { const a = S[i], b = S[(i + 1) % n], d = Math.hypot(b.x - a.x, b.z - a.z); assert.ok(Math.abs(b.y - a.y) / d < 0.24, 'pente ' + i / n); assert.ok(Math.abs(a.k) < 1 / 14, `virage trop serré en ${(i / n).toFixed(2)} : ${a.k}`); }
    for (let i = 0; i < n; i += 3) for (let j = i + 40; j < n - Math.max(0, 40 - i); j += 3) assert.ok(Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) > 26, `le chemin se croise presque : ${(i / n).toFixed(2)} et ${(j / n).toFixed(2)}`);
  });
  test(`${c.name} : obstacles sur du plat et du droit, bien espacés`, () => { const F = T.fences; assert.ok(F.length >= 8, F.length + ' obstacles'); F.forEach((f, i) => { assert.ok(FENCE[f.type]); const g = T.wrap(F[(i + 1) % F.length].s - f.s); assert.ok(g >= 55, `obstacles trop proches (${g.toFixed(0)} m)`); assert.ok(Math.abs(T.k(f.s)) < 0.0185); }); for (const h of T.shoes) for (const f of F) assert.ok(Math.min(T.wrap(h.s - f.s), T.wrap(f.s - h.s)) > 10, 'fer sur un obstacle'); });
  test(`${c.name} : deux tours durent de 2 à 3 minutes`, () => { const { t, m, ev } = pilot(T, ST); assert.ok(t > 105 && t < 190, `${t.toFixed(0)} s`); assert.equal(m.done, T.fences.length * 2, 'obstacles franchis'); assert.equal(ev.filter(e => e.q === 'touche').length, 0); });
  test(`${c.name} : le sol reste sous le chemin`, () => { const f = terrain(T, () => 25); for (let i = 0; i < n; i += 5) for (const d of [-4.6, 0, 4.6]) { const s = S[i]; assert.ok(f(s.x - s.tz * d, s.z + s.tx * d) < s.y - 0.05); } });
}
const T = new Parcours(COURSES[0]);
test('sans rien faire, le cheval avance quand même et termine', () => { const { m, ev, t } = pilot(T, ST, { shake: 0, lead: null, steer: false }); assert.ok(m.s >= T.len * 2 && t < 420, t); assert.ok(ev.filter(e => e.t === 'hit').length === T.fences.length * 2); });
test('secouer fait nettement gagner, freiner ralentit', () => { const a = pilot(T, ST, { shake: 1 }).t, b = pilot(T, ST, { shake: 0 }).t; assert.ok(a < b * 0.72, `${a} ${b}`); const m = new Mount(T, ST); for (let i = 0; i < 180; i++) m.step(1 / 60, { ...idle, shake: 1 }); const v = m.v; assert.ok(v > 11, v); for (let i = 0; i < 90; i++) m.step(1 / 60, { ...idle, brake: 1 }); assert.ok(m.v < v * 0.5, m.v); });
test('le moment du saut est jugé : parfait, bien, trop tôt, juste, raté', () => { const q = (lead) => { const e = pilot(T, ST, { lead, laps: 0.4 }).ev.filter(o => o.t === 'jump').map(o => o.q); return new Set(e); }; assert.deepEqual([...q(0.3)], ['parfait']); assert.deepEqual([...q(0.8)], ['bien']); assert.deepEqual([...q(1.3)], ['tot']); assert.deepEqual([...q(null)], ['touche']); assert.deepEqual([...q(-0.12)], ['juste']); });
test('à 25 images par seconde comme à 60, même course', () => { const a = pilot(T, ST, { dt: 1 / 60 }).t, b = pilot(T, ST, { dt: 1 / 25 }).t; assert.ok(Math.abs(a - b) < 6, `${a} ${b}`); });
test('aucun cheval n’est nettement meilleur : moins de 8 % d’écart', () => { const t = [[5, 3, 3], [4, 4, 3], [3, 4, 4], [3, 3, 5], [3, 5, 3]].map(([vitesse, saut, virages]) => COURSES.reduce((s, c) => s + pilot(new Parcours(c), { vitesse, saut, virages }, { lead: 0.5 }).t, 0)); assert.ok(Math.max(...t) / Math.min(...t) < 1.08, t.map(v => v.toFixed(0)).join(' ')); assert.ok(topSpeed({ vitesse: 5 }) < 17.5); });
test('les adversaires finissent, et attendent un peu le joueur', () => { const m = new Mount(T, ST); let t = 0; while (m.s < T.len * 2 && t < 400) { t += 1 / 60; m.step(1 / 60, rival(m, 0.7, 1 / 60, 0)); } assert.ok(t > 110 && t < 220, t); const slow = new Mount(T, ST); let u = 0; while (slow.s < T.len * 2 && u < 400) { u += 1 / 60; slow.step(1 / 60, rival(slow, 0.7, 1 / 60, 40)); } assert.ok(u > t + 5, `${t} ${u}`); });
