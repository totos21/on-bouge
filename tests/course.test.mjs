// Course sur place lue sur de vraies sorties de la détection du corps : un personnage 3D filmé (tests/filmcourse.js), plusieurs façons de courir et plusieurs distances.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Rig } from '../js/teens/rig.js';
const { points, films } = JSON.parse(fs.readFileSync(new URL('./films-course.json', import.meta.url)));
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const read = (a, noise) => { const pts = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 })); points.forEach((i, k) => { const q = a.slice(k * 3, k * 3 + 3); pts[i] = { x: 1280 - q[0] * 1.28 + rnd() * noise, y: q[1] * 0.72 + rnd() * noise, v: q[2] / 1000 }; }); return pts; };
export function play(f, { noise = 3, every = 1, hide = null } = {}) {
  const r = new Rig(), ev = [], runs = []; let s = null; const dt = every / 24;
  f.frames.forEach((a, n) => { if (n % every || !a) return; const raw = read(a, noise); if (hide) for (const i of hide) raw[i].v = 0.05; if (!s) s = structuredClone(raw); else s.forEach((p, i) => { p.x += (raw[i].x - p.x) * 0.6; p.y += (raw[i].y - p.y) * 0.6; p.v = raw[i].v; });
    const t = n / 24; r.calibrating = t < 0.8; r.ingest(s, null, dt, { pts: raw }); for (const e of r.queue) ev.push({ ...e, at: t }); r.queue = []; runs.push([t, r.run]); });
  const steps = ev.filter(e => e.t === 'step'), on = steps.filter(e => e.at >= f.de && e.at < f.a + 0.2), mid = runs.filter(([t]) => t > f.de + 1.2 && t < f.a - 0.1).map(q => q[1]);
  return { steps: on.length, want: Math.round((f.a - f.de) * f.hz), first: on[0] ? on[0].at - f.de : 9, faux: steps.length - on.length, jumps: ev.filter(e => e.t === 'jump').length, run: mid.reduce((a, b) => a + b, 0) / mid.length, low: Math.min(...mid), by: r.stepBy };
}
if (process.env.VOIR) for (const f of films) { const q = play(f); console.log(f.vue.padEnd(7), f.style.padEnd(7), f.hz, `pas ${q.steps}/${q.want}`.padEnd(11), 'vitesse', q.run.toFixed(2), 'mini', q.low.toFixed(2), '1er pas', q.first.toFixed(2), 'faux', q.faux, 'sauts', q.jumps, q.by); }

const cours = films.filter(f => f.hz), rate = (o) => cours.map(f => [f, play(f, o)]), nom = (f) => `${f.vue} ${f.style} ${f.hz}`;
test('chaque façon de courir est comptée, de près comme de loin', () => { for (const [f, q] of rate({})) { assert.ok(Math.abs(q.steps - q.want) <= 4, `${nom(f)} : ${q.steps} pas sur ${q.want}`); assert.ok(q.low > (f.vue === 'pres' && f.style === 'pas' ? -1 : 0.25), `${nom(f)} : vitesse tombée à ${q.low}`); assert.ok(q.faux <= 1, nom(f) + ' faux ' + q.faux); assert.equal(q.jumps, 0, nom(f) + ' faux saut'); } });
test('le départ répond tout de suite quand on voit les pieds', () => { for (const [f, q] of rate({})) if (f.vue !== 'pres') assert.ok(q.first < (f.hz > 3 || f.style !== 'pas' ? 0.35 : 0.7), `${nom(f)} : ${q.first}`); });
test('courir plus vite fait avancer plus vite', () => { for (const v of ['loin', 'moyen', 'haut', 'enfant']) { const g = (s, h) => play(films.find(f => f.vue === v && f.style === s && f.hz === h)).run; assert.ok(g('pas', 2.2) + 0.1 < g('talons', 3) && g('talons', 3) + 0.15 < g('talons', 4.2), v); } });
test("attendre en bougeant un peu et en levant un bras n'est pas courir", () => { for (const f of films.filter(f => !f.hz)) for (const noise of [3, 6]) { const q = play(f, { noise }); assert.ok(q.steps + q.faux <= 1 && q.run < 0.15, nom(f) + ' ' + JSON.stringify(q)); } });
test('caméra lente (12 images par seconde) ou image qui tremble : on avance quand même', () => { for (const o of [{ every: 2 }, { noise: 8 }]) for (const [f, q] of rate(o)) if (!(f.vue === 'pres' && f.style === 'pas')) assert.ok(q.steps >= q.want * 0.65 && q.run > 0.27, `${nom(f)} ${JSON.stringify(o)} ${JSON.stringify(q)}`); });
test('jambes hors de l’image : les bras qui battent suffisent', () => { for (const [f, q] of rate({ hide: [25, 26, 27, 28] })) if (f.style !== 'jambes') assert.ok(q.steps >= q.want * 0.65 && q.run > 0.35, `${nom(f)} ${JSON.stringify(q)}`); });
