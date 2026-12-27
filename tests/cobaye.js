// Cobaye filmé : un personnage 3D boxe devant une caméra virtuelle, et la vraie détection du corps (js/pose-worker.js) lit ces images.
// Console : const C = await import('/tests/cobaye.js'); const f = await C.film('directs'); Sert à régler rig.js avec les défauts réels de la détection.
import { THREE, V } from '/js/teens/engine.js';
import { Person, jersey, shorts } from '/js/teens/people.js';
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), G = (s) => [s * 0.12, 1.4, 0.27];
const bump = (u, up, hold, down) => u < 0 ? 0 : u < up ? Math.sin(u / up * Math.PI / 2) : u < up + hold ? 1 : u < up + hold + down ? Math.cos((u - up - hold) / down * Math.PI / 2) : 0;
const END = { droit: (s) => [s * 0.03, 1.44, 0.72], corps: (s) => [s * 0.05, 1.12, 0.66], crochet: (s) => [-s * 0.16, 1.46, 0.46], uppercut: (s) => [s * 0.04, 1.6, 0.42] };
const MID = { crochet: (s) => [s * 0.5, 1.4, 0.24], uppercut: (s) => [s * 0.14, 1.02, 0.28] };
// liste de coups [instant, côté (-1 = gauche du joueur), genre, vitesse]
const seq = (n, gap, kinds, sp = 1, back = 1) => ({ dur: 1 + n * gap + 0.8, hits: Array.from({ length: n }, (_, i) => ({ t: 1 + i * gap, s: i % 2 ? 1 : -1, k: kinds[i % kinds.length], sp, back })) });
export const FILMS = {
  garde: { dur: 4, hits: [] }, repos: { dur: 4, hits: [], rest: true }, balance: { dur: 6, hits: [], sway: 0.18 },
  directs: seq(10, 0.6, ['droit']), rafale: seq(20, 0.2, ['droit'], 1.35), mou: seq(8, 0.8, ['droit'], 0.6), corps: seq(8, 0.55, ['corps']), crochets: seq(8, 0.7, ['crochet']), uppercuts: seq(8, 0.7, ['uppercut']), melange: seq(16, 0.33, ['droit', 'droit', 'crochet', 'uppercut', 'corps'], 1.2), petits: seq(10, 0.4, ['droit'], 1.2, 0.6),
};
function pose(F, t) {
  const h = { '-1': G(-1), 1: G(1) }; let twist = 0; if (F.rest) { h[-1] = [-0.27, 0.86, 0.06]; h[1] = [0.27, 0.86, 0.06]; }
  for (const q of F.hits) { const u = (t - q.t) * q.sp; if (u < -0.22 || u > 0.6) continue; const base = mix(END[q.k](q.s), G(q.s), q.back); if (MID[q.k] && u < 0) { h[q.s] = mix(G(q.s), MID[q.k](q.s), Math.sin((u + 0.22) / 0.22 * Math.PI / 2)); continue; } const from = MID[q.k] ? MID[q.k](q.s) : u < 0 ? h[q.s] : base; if (u < 0) continue; const k = bump(u, 0.12, 0.04, 0.17); h[q.s] = u < 0.16 ? mix(MID[q.k] ? from : h[q.s], END[q.k](q.s), k) : mix(base, END[q.k](q.s), k); twist += -q.s * 0.45 * k; }
  const x = F.sway ? Math.sin(t * 2) * F.sway : Math.sin(t * 5) * 0.012, b = Math.sin(t * 9) * 0.008;
  const flip = (p) => [-p[0] + x, p[1] + b, p[2]];                          // le joueur fait face à la caméra : sa gauche est à x > 0
  return { hip: [x * 0.6, 0.9 + b, 0], tilt: [0.06, -twist, -x * 0.5], hands: [flip(h[1]), flip(h[-1])], elbows: [[-0.5, -1, -0.15], [0.5, -1, -0.15]], feet: [[-0.17, 0.05, -0.1], [0.17, 0.05, 0.12]] };
}
let W = null, S = null;
function studio({ dist = 2.6, high = 1.1, who = 'leo' }) {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(1280, 720, false);
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 30); s.background = new THREE.Color('#b9b2a6'); s.add(new THREE.HemisphereLight('#ffffff', '#777064', 2.2)); const d = new THREE.DirectionalLight('#fff3e0', 1.8); d.position.set(2, 4, 3); s.add(d);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshStandardMaterial({ color: '#cfc7b8' })); wall.position.set(0, 1.5, -1.8); s.add(wall); const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: '#80624a' })); fl.rotation.x = -Math.PI / 2; s.add(fl);
  const p = new Person(who, { top: jersey({ base: '#2d5fa8', style: 'side' }), bottom: shorts('#22262e', '#fff') }); s.add(p.g); cam.position.set(0, high, dist); cam.lookAt(0, 1.0, 0); void V; return { c, r, s, cam, p };
}
async function worker() {
  if (W) return W; const src = await (await fetch('/js/pose.js')).text(), ver = src.match(/VER = '([^']+)'/)[1], model = src.match(/MODEL_URL = '([^']+)'/)[1]; const w = new Worker('/js/pose-worker.js');
  const next = () => new Promise(r => { w.onmessage = e => r(e.data); }); const n = next(); w.postMessage({ init: true, cdn: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${ver}`, model, code: location.origin + '/js/pose-detect.js' }); const a = await n; if (a.error) throw new Error(a.error); W = { w, next, how: a.ready, t: 1000 }; return W;
}
export const say = (r3) => Math.round(r3 * 1000) / 1000;
// renvoie { name, fps, hits, ms, frames: [{ t, pts, world }] } (positions 0..1, comme MediaPipe)
export async function film(name, o = {}) {
  const F = FILMS[name], k = await worker(), fps = o.fps || 30, key = JSON.stringify([o.dist, o.high, o.who]); if (S?.key !== key) S = { ...studio(o), key }; const out = [], ms = []; S.r.shadowMap.enabled = false;
  for (let i = 0; i < 12; i++) S.p.pose(pose(F, 0));
  for (let i = -8; i < F.dur * fps; i++) { const t = Math.max(0, i / fps); S.p.pose({ ...pose(F, t), dt: 1 / fps }); S.r.render(S.s, S.cam); const img = await createImageBitmap(S.c, { resizeWidth: o.w || 960, resizeHeight: (o.w || 960) * 9 / 16, resizeQuality: 'low' }), n = k.next(); k.w.postMessage({ t: (k.t += 1000 / fps), img }, [img]); const m = await n; m.pts = m.list[0]; m.world = m.worlds[0]; ms.push(m.ms); if (i >= 0) out.push({ t: say(t), pts: m.pts?.map(p => [say(p.x), say(p.y), say(p.visibility)]) || null, world: m.world?.map(p => [say(p.x), say(p.y), say(p.z)]) || null }); }
  ms.sort((a, b) => a - b); return { name, fps, how: k.how, ms: +ms[ms.length >> 1].toFixed(1), hits: F.hits.map(h => ({ t: say(h.t), side: h.s < 0 ? 'l' : 'r', k: h.k })), frames: out };
}
export const shot = () => S.c.toDataURL('image/jpeg', 0.8);
// Le vrai jeu, en temps réel, avec le cobaye filmé à la place de la webcam. rate : coups par seconde ; page : détection dans la page, comme avant.
export async function direct(id, { rate = 3, secs = 12, params, page = false } = {}) {
  const app = window.app, b = app.body, k = studio({}), kinds = ['droit', 'droit', 'crochet', 'droit', 'corps', 'uppercut'], F = { hits: Array.from({ length: 600 }, (_, i) => ({ t: 8 + i / rate, s: i % 2 ? 1 : -1, k: kinds[i % 6], sp: 1.1, back: 1 })) }, stream = k.c.captureStream(30), t0 = performance.now();
  const tick = setInterval(() => { const t = (performance.now() - t0) / 1000; k.p.pose({ ...pose(F, t), dt: 1 / 30 }); k.r.render(k.s, k.cam); }, 33);
  b.video.srcObject = stream; b.video.muted = true; await b.video.play(); b.camOk = true; const w = b.worker; if (page) { if (!b.det) await b._loadHere(); b.worker = null; }
  app.go(id, params); const g = app.scene; g.countLen = 6; const gaps = [], from = () => g.phase === 'play' && g.time > 1; let last = 0, f0 = 0, tf = 0, h0 = 0, on = true;
  const seen = (now) => { if (from()) { if (last) gaps.push(now - last); else { f0 = b.frame; tf = now; h0 = g.thrown; } last = now; } if (on) requestAnimationFrame(seen); }; requestAnimationFrame(seen);
  await new Promise(r => { const q = setInterval(() => { if (g.time > secs || g.phase === 'end' || performance.now() - t0 > (secs + 20) * 1000) { clearInterval(q); r(); } }, 100); }); on = false;
  const s = gaps.slice().sort((a, b) => a - b), T = (last - tf) / 1000; clearInterval(tick); stream.getTracks().forEach(t => t.stop()); b.worker = w; b.camOk = false; b.video.srcObject = null; k.r.dispose();
  return { page, images_s: +(gaps.length / T).toFixed(1), pire_5pc_ms: +s[Math.floor(s.length * 0.95)]?.toFixed(1), max_ms: +s.at(-1)?.toFixed(1), camera_s: +((b.frame - f0) / T).toFixed(1), detection_ms: +(b.detectMs || 0).toFixed(1), coups_joues: Math.round(T * rate), coups_lus: g.thrown - h0, portes: g.hits, q: app.stage.q };
}

// ---------- course sur place et salon plein de monde ----------
// style : 'talons' (les pieds partent derrière), 'genoux' (les genoux montent), 'pas' (petits pas), 'bras' (jambes raides) ; hz : pas par seconde
export function jog(t, { hz = 3, style = 'talons', arms = 1, x = 0 } = {}) {
  const f = t * hz * Math.PI, s = Math.sin(f), up = (k) => Math.max(0, k * s), [H, B] = { talons: [0.2, -0.24], genoux: [0.26, 0.1], pas: [0.07, -0.05] }[style], bob = 0.035 * Math.abs(Math.cos(f)) * (style === 'pas' ? 0.5 : 1);
  const foot = (k) => [k * 0.12 + x, 0.05 + H * up(-k), 0.02 + B * up(-k)], hand = (k) => { const w = 0.5 + 0.5 * k * s * arms; return arms ? [k * 0.2 + x - k * 0.06 * w, 1.02 + 0.22 * w, 0.12 + 0.26 * w] : [k * 0.26 + x, 0.86, 0.06]; };
  return { hip: [x + 0.015 * s, 0.9 + bob, 0], tilt: [0.08, 0.12 * s, 0], hands: [hand(-1), hand(1)], elbows: [[-0.5, -0.6, -1], [0.5, -0.6, -1]], feet: [foot(-1), foot(1)] };
}
export const pose0 = { debout: () => ({ hip: [0, 0.92, 0], hands: [[-0.27, 0.86, 0.06], [0.27, 0.86, 0.06]] }), assis: (t) => ({ hip: [0, 0.48, 0], tilt: [-0.15, 0, 0], hands: [[-0.2, 0.75 + 0.05 * Math.sin(t * 3), 0.35], [0.2, 0.75, 0.35]], feet: [[-0.14, 0.05, 0.45], [0.14, 0.05, 0.45]] }), attend: (t) => ({ hip: [0.05 * Math.sin(t * 1.3), 0.91, 0], tilt: [0, 0.2 * Math.sin(t * 0.9), 0.04 * Math.sin(t * 1.3)], hands: [[-0.25 + 0.05 * Math.sin(t), 0.9 + 0.08 * Math.sin(t * 1.7), 0.1], [0.25, 0.88 + 0.1 * Math.max(0, Math.sin(t * 0.8)), 0.12]] }) };
// salon : gens = [{ who, at: [x, z], ry, size, pose(t) }], le premier est le joueur. Même caméra que studio().
export function room(gens, o = {}) {
  const k = studio(o); k.cam.position.set(0, o.high ?? 1.1, o.dist ?? 2.6); k.cam.lookAt(0, o.look ?? 1, 0); k.s.remove(k.p.g); const C = ['#b3202a', '#2d5fa8', '#3b7a4b', '#c9a227', '#6b4a8c'];
  k.L = gens.map((g, i) => { const p = i || (g.who && g.who !== 'leo') ? new Person(g.who || ['leo', 'nova', 'zed', 'kiko', 'brick'][i], { top: jersey({ base: C[i % 5], style: 'side' }), bottom: shorts('#22262e', '#fff') }) : k.p; k.s.add(p.g); p.g.scale.setScalar(g.size || 1); p.g.position.set(g.at?.[0] || 0, g.y || 0, g.at?.[1] || 0); p.g.rotation.y = g.ry || 0; for (let n = 0; n < 12; n++) p.pose({ ...g.pose(0), dt: 1 / 30 }); return p; });
  k.draw = (t, dt = 1 / 30) => { gens.forEach((g, i) => { if (g.move) { const m = g.move(t); k.L[i].g.position.x = m[0]; k.L[i].g.position.z = m[1]; k.L[i].g.visible = m[2] !== false; } k.L[i].pose({ ...g.pose(t), dt }); }); k.r.render(k.s, k.cam); }; k.r.shadowMap.enabled = false; return k;
}
// film brut d'une seule personne, comme film() : sert à régler la lecture de la course
export async function filmRoom(gens, { secs = 6, fps = 24, plan = {}, ...o } = {}) {
  const w = await worker(), k = room(gens, o), out = [], ms = [];
  for (let i = -8; i < secs * fps; i++) { const t = Math.max(0, i / fps); k.draw(t, 1 / fps); const img = await createImageBitmap(k.c, { resizeWidth: 960, resizeHeight: 540, resizeQuality: 'low' }), n = w.next(); w.w.postMessage({ t: (w.t += 1000 / fps), img, plan, asp: 16 / 9 }, [img]); const m = await n; ms.push(m.ms); if (i >= 0) out.push({ t: say(t), pts: m.list[0]?.map(p => [say(p.x), say(p.y), say(p.visibility)]) || null, world: m.worlds[0]?.map(p => [say(p.x), say(p.y), say(p.z)]) || null, n: m.list.length }); }
  ms.sort((a, b) => a - b); const shot = k.c.toDataURL('image/jpeg', 0.8); k.r.dispose(); return { fps, ms: +ms[ms.length >> 1].toFixed(1), frames: out, shot };
}
// le vrai js/pose.js, en temps réel, devant le salon filmé. each(t, body) est appelé à chaque nouvelle image lue.
export async function live(gens, { secs = 10, each, onframe, free = false, ...o } = {}) {
  const app = window.app, b = app.body, k = room(gens, o), stream = k.c.captureStream(30), T = () => (performance.now() - t0) / 1000; let t0 = performance.now(); k.draw(0); const tick = setInterval(() => k.draw(T()), 33); b.video.srcObject = stream; b.video.muted = true; await b.video.play(); b.suivi.reset(); b.camOk = true; b.pts = null; b._res = null; let f = b.frame; t0 = performance.now();
  await new Promise(r => { const q = setInterval(() => { if (free !== null) b.suivi.free = typeof free === 'function' ? free(T()) : free; b.update(performance.now(), 0.016, 1280, 720); onframe?.(T(), b); if (b.frame !== f) { f = b.frame; each?.(T(), b); } if (T() > secs) { clearInterval(q); r(); } }, 12); });
  clearInterval(tick); stream.getTracks().forEach(t => t.stop()); b.camOk = false; b.video.srcObject = null; const shot = k.c.toDataURL('image/jpeg', 0.8); k.r.dispose(); return shot;
}
// ---------- cavalier et pilote filmés ---------- renvoie, seconde par seconde, ce que lit js/teens/rig.js
const lerp3 = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, p] = L[i], [b, q] = L[i + 1], k = Math.max(0, Math.min(1, (t - a) / (b - a))); return mix(p, q, k * k * (3 - 2 * k)); };
export const GESTES = {
  // [temps, écart des mains, hauteur, décalage vers la droite du joueur, secousse]
  cheval: { secs: 17, k: [[0, [0.13, 1.12, 0, 0]], [3, [0.13, 1.12, 0, 0]], [3.2, [0.13, 1.12, 0, 1]], [6, [0.13, 1.12, 0, 1]], [6.2, [0.13, 1.12, 0, 0]], [8, [0.13, 1.12, 0, 0]], [8.3, [0.24, 1.86, 0, 0]], [8.7, [0.24, 1.86, 0, 0]], [9, [0.13, 1.12, 0, 0]], [10, [0.13, 1.12, 0, 0]], [10.3, [0.5, 1.12, 0, 0]], [12, [0.5, 1.12, 0, 0]], [12.3, [0.13, 1.12, 0, 0]], [13, [0.13, 1.12, 0.22, 0]], [14.6, [0.13, 1.12, 0.22, 0]], [15, [0.13, 1.12, -0.22, 0]], [17, [0.13, 1.12, -0.22, 0]]] },
  avion: { secs: 12, k: [[0, [0.12, 1.3, 0, 0]], [2.5, [0.12, 1.3, 0, 0]], [3, [0.12, 1.65, 0, 0]], [4.5, [0.12, 1.65, 0, 0]], [5, [0.12, 0.98, 0, 0]], [6.5, [0.12, 0.98, 0, 0]], [7, [0.12, 1.3, 0.3, 0]], [8.5, [0.12, 1.3, 0.3, 0]], [9, [0.12, 1.3, -0.3, 0]], [10.5, [0.12, 1.3, -0.3, 0]], [11, [0.12, 1.3, 0, 0]], [12, [0.12, 1.3, 0, 0]]] },
};
export async function gestes(nom, o = {}) {
  const G = GESTES[nom], { Rig } = await import('/js/teens/rig.js'), app = window.app, r = new Rig(), out = []; let last = 0, acc = null, step = 0.5; const p = (t) => { const [w, y, x, s] = lerp3(G.k, t), h = y + s * 0.06 * Math.sin(t * 2 * Math.PI * (o.hz || 2.8)); return { hip: [0, 0.9, 0], tilt: [0.05, 0, 0], hands: [[-w - x, h, 0.36], [w - x, h, 0.36]], elbows: [[-0.6, -1, -0.2], [0.6, -1, -0.2]], feet: [[-0.15, 0.05, 0], [0.15, 0.05, 0]] }; };
  await live([{ who: 'leo', at: [0, 0], pose: p }], { secs: G.secs, free: null, ...o, onframe: (t, b) => { const dt = Math.min(0.05, t - last); if (dt < 0.012) return; last = t; r.update(dt, b, 1280, 720); const q = nom === 'cheval' ? { s: r.out.rein.shake, b: r.out.rein.brake, d: r.out.rein.steer } : { x: r.out.fly.x, y: r.out.fly.y }; const i = Math.floor(t / step); if (acc?.i !== i) { if (acc) out.push(acc); acc = { i, t: i * step, n: 0, L: 0 }; } acc.n++; if (r.ev.leap) acc.L++; for (const k in q) acc[k] = (acc[k] || 0) + q[k]; } });
  return out.map(a => { const R = [a.t]; for (const k of nom === 'cheval' ? ['s', 'b', 'd'] : ['x', 'y']) R.push(k + (a[k] / a.n).toFixed(2)); if (a.L) R.push('SAUT x' + a.L); return R.join(' '); });
}
