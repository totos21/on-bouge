// Coups de poing lus sur de vraies sorties de la détection du corps : un personnage 3D filmé en train de boxer (tests/cobaye.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Rig } from '../js/teens/rig.js';
const { points, films } = JSON.parse(fs.readFileSync(new URL('./films-boxe.json', import.meta.url)));
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const read = (a, noise) => { const pts = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 })), world = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 })); points.forEach((i, k) => { const q = a.slice(k * 6, k * 6 + 6).map(v => v / 1000); pts[i] = { x: 1280 - q[0] * 1280 + rnd() * noise, y: q[1] * 720 + rnd() * noise, v: q[2] }; world[i] = { x: q[3], y: q[4], z: q[5] }; }); return { pts, world }; };
function play(frames, { noise = 0, every = 1 } = {}) {
  const r = new Rig(), ev = []; let s = null;
  const one = (f, t) => { const raw = read(f, noise); if (!s) s = structuredClone(raw); else for (const [k, a] of [['pts', 0.6], ['world', 0.65]]) s[k].forEach((p, i) => { for (const c of ['x', 'y', 'z']) if (c in p) p[c] += (raw[k][i][c] - p[c]) * a; if (k === 'pts') p.v = raw.pts[i].v; }); r.ingest(s.pts, s.world, every / 30, raw); if (t != null) for (const e of r.queue) if (e.t === 'punch') ev.push({ ...e, at: t }); r.queue = []; };
  r.calibrating = true; for (let i = 0; i < 40; i++) one(frames[0]); r.calibrating = false; frames.forEach((f, i) => { if (i % every === 0) one(f, i / 30); }); return { ev, r };
}
function score(f, o) { const { ev } = play(f.frames, o), used = new Set(); let late = 0; for (const [t, side] of f.hits) { const i = ev.findIndex((e, k) => !used.has(k) && e.side === side && e.at > t - 0.2 && e.at < t + 0.3); if (i >= 0) { used.add(i); late += ev[i].at - t; } } return { ok: used.size, extra: ev.length - used.size, late: late / (used.size || 1), n: f.hits.length }; }
const add = (S) => S.reduce((a, b) => ({ ok: a.ok + b.ok, extra: a.extra + b.extra, n: a.n + b.n }));

test('image nette : presque tous les coups, sans coup en trop', () => { const a = add(films.map(f => score(f))); assert.ok(a.ok >= a.n * 0.96 && a.extra <= 2, JSON.stringify(a)); });
if (process.env.VOIR) for (const f of films) { const { ev } = play(f.frames, { noise: 12 }); console.log(f.vue, f.name, JSON.stringify(score(f, { noise: 12 })), f.hits.filter(h => h[1] === 'l').map(h => h[0]).join(' '), '|', ev.filter(e => e.side === 'l').map(e => e.at.toFixed(2) + e.kind[0]).join(' ')); }
test('image qui tremble (6 pixels) : la lecture tient', () => { const a = add(films.map(f => score(f, { noise: 12 }))); assert.ok(a.ok >= a.n * 0.93 && a.extra <= 4, JSON.stringify(a)); });
test('caméra lente (15 images par seconde) : la lecture tient', () => { const a = add(films.map(f => score(f, { every: 2 }))); assert.ok(a.ok >= a.n * 0.93 && a.extra <= 3, JSON.stringify(a)); });
test('en garde ou en se balançant, même avec du tremblement : aucun coup', () => { for (const f of films.filter(f => !f.hits.length)) assert.equal(play(f.frames, { noise: 12 }).ev.length, 0, f.name); });
test('le coup est lu avant la fin du geste', () => { for (const f of films.filter(f => f.name === 'rafale')) { const s = score(f); assert.ok(s.late < 0.09, f.vue + ' ' + s.late); } });
test('garde : vue bras repliés, ouverte pendant un coup', () => { const g = films.find(f => f.name === 'garde'); assert.ok(play(g.frames).r.guard); const d = films.find(f => f.name === 'mou'), t = d.hits[0][0]; assert.ok(!play(d.frames.slice(0, Math.round((t + 0.26) * 30))).r.guard); });
