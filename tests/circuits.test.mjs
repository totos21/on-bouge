// Vérifie les circuits de la course sans navigateur : tracé, pentes, tremplins. node --test tests/circuits.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUITS, Track, terrain, HALF } from '../js/teens/circuits.js';

for (const c of CIRCUITS) {
  const T = new Track(c), S = T.S, n = T.N, pas = T.len / n;
  test(`${c.name} : circuit fermé, praticable, départ à plat`, () => {
    for (let i = 0; i < n; i++) { const a = S[i], b = S[(i + 1) % n], d = Math.hypot(b.x - a.x, b.z - a.z); assert.ok(d < pas * 1.3, `trou dans le tracé en ${i}`); assert.ok(Math.abs(b.y - a.y) / d < 0.25, `pente trop forte en ${(i / n).toFixed(2)}`); assert.ok(Math.abs(a.k) < 1 / (HALF + 1), `virage plus serré que la route en ${(i / n).toFixed(2)}`); }
    for (let s = -40; s < 70; s += 5) assert.ok(Math.abs(T.road(s)) < 0.3, 'départ en pente');
    for (let i = 0; i < n; i += 3) for (let j = i + 60; j < n - Math.max(0, 60 - i); j += 3) assert.ok(Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) > 2 * HALF + 18, `la route se croise presque : ${(i / n).toFixed(2)} et ${(j / n).toFixed(2)}`);
  });
  test(`${c.name} : les turbos sont sur la route, loin des trous`, () => { for (const [u, d] of c.pads) { assert.ok(Math.abs(d) < HALF - 1.5); for (const j of T.jumps) { const e = T.wrap(u * T.len - (j.s - j.len - 4)); assert.ok(e > j.len + j.gap + 12, `turbo ${u} sur un tremplin`); } } });
  test(`${c.name} : à toute vitesse ou très lentement, on franchit toujours les trous`, () => {
    for (const v of [6, 12, 24, 35, 43, 58, 66]) for (const dt of [1 / 60, 1 / 25]) {
      const o = { dist: 0, v }; let vols = 0, haut = 0; while (o.dist < T.len * 1.2) { o.dist += o.v * dt; if (T.fly(o, dt)) vols++; const s = T.wrap(o.dist), j = T.jumps.find(q => q.gap && s > q.s + 1 && s < q.s + q.gap - 1); if (j) assert.ok(o.air > 0, `roule dans le vide à ${v} m/s`); assert.ok(Number.isFinite(o.y)); haut = Math.max(haut, o.y - T.height(o.dist)); }
      assert.ok(haut < 9, `saut de ${haut.toFixed(1)} m à ${v} m/s`); if (v >= 24 && T.jumps.length) assert.ok(vols >= T.jumps.length, `${vols} sauts à ${v} m/s`); if (!T.jumps.length && !c.humps) assert.equal(vols, 0);
    }
  });
  test(`${c.name} : le terrain reste sous la route`, () => { const f = terrain(T, () => 25); for (let i = 0; i < n; i += 5) for (const d of [-11, -5, 0, 5, 11]) { const s = S[i], y = f(s.x - s.tz * d, s.z + s.tx * d); assert.ok(y < s.y - 0.05, `le sol dépasse de ${(y - s.y).toFixed(2)} m en ${(i / n).toFixed(2)}`); } });
}
