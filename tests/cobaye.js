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
  const next = () => new Promise(r => { w.onmessage = e => r(e.data); }); const n = next(); w.postMessage({ init: true, cdn: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${ver}`, model, opts: { runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 } }); const a = await n; if (a.error) throw new Error(a.error); W = { w, next, how: a.ready, t: 1000 }; return W;
}
export const say = (r3) => Math.round(r3 * 1000) / 1000;
// renvoie { name, fps, hits, ms, frames: [{ t, pts, world }] } (positions 0..1, comme MediaPipe)
export async function film(name, o = {}) {
  const F = FILMS[name], k = await worker(), fps = o.fps || 30, key = JSON.stringify([o.dist, o.high, o.who]); if (S?.key !== key) S = { ...studio(o), key }; const out = [], ms = []; S.r.shadowMap.enabled = false;
  for (let i = 0; i < 12; i++) S.p.pose(pose(F, 0));
  for (let i = -8; i < F.dur * fps; i++) { const t = Math.max(0, i / fps); S.p.pose({ ...pose(F, t), dt: 1 / fps }); S.r.render(S.s, S.cam); const img = await createImageBitmap(S.c, { resizeWidth: o.w || 960, resizeHeight: (o.w || 960) * 9 / 16, resizeQuality: 'low' }), n = k.next(); k.w.postMessage({ t: (k.t += 1000 / fps), img }, [img]); const m = await n; ms.push(m.ms); if (i >= 0) out.push({ t: say(t), pts: m.pts?.map(p => [say(p.x), say(p.y), say(p.visibility)]) || null, world: m.world?.map(p => [say(p.x), say(p.y), say(p.z)]) || null }); }
  ms.sort((a, b) => a - b); return { name, fps, how: k.how, ms: +ms[ms.length >> 1].toFixed(1), hits: F.hits.map(h => ({ t: say(h.t), side: h.s < 0 ? 'l' : 'r', k: h.k })), frames: out };
}
export const shot = () => S.c.toDataURL('image/jpeg', 0.8);
// Le vrai jeu, en temps réel, avec le cobaye filmé à la place de la webcam. rate : coups par seconde ; page : détection dans la page, comme avant.
export async function direct(id, { rate = 3, secs = 12, params, page = false } = {}) {
  const app = window.app, b = app.body, k = studio({}), kinds = ['droit', 'droit', 'crochet', 'droit', 'corps', 'uppercut'], F = { hits: Array.from({ length: 600 }, (_, i) => ({ t: 8 + i / rate, s: i % 2 ? 1 : -1, k: kinds[i % 6], sp: 1.1, back: 1 })) }, stream = k.c.captureStream(30), t0 = performance.now();
  const tick = setInterval(() => { const t = (performance.now() - t0) / 1000; k.p.pose({ ...pose(F, t), dt: 1 / 30 }); k.r.render(k.s, k.cam); }, 33);
  b.video.srcObject = stream; b.video.muted = true; await b.video.play(); b.camOk = true; const w = b.worker; if (page) { if (!b.landmarker) await b._loadHere(); b.worker = null; }
  app.go(id, params); const g = app.scene; g.countLen = 6; const gaps = [], from = () => g.phase === 'play' && g.time > 1; let last = 0, f0 = 0, tf = 0, h0 = 0, on = true;
  const seen = (now) => { if (from()) { if (last) gaps.push(now - last); else { f0 = b.frame; tf = now; h0 = g.thrown; } last = now; } if (on) requestAnimationFrame(seen); }; requestAnimationFrame(seen);
  await new Promise(r => { const q = setInterval(() => { if (g.time > secs || g.phase === 'end' || performance.now() - t0 > (secs + 20) * 1000) { clearInterval(q); r(); } }, 100); }); on = false;
  const s = gaps.slice().sort((a, b) => a - b), T = (last - tf) / 1000; clearInterval(tick); stream.getTracks().forEach(t => t.stop()); b.worker = w; b.camOk = false; b.video.srcObject = null; k.r.dispose();
  return { page, images_s: +(gaps.length / T).toFixed(1), pire_5pc_ms: +s[Math.floor(s.length * 0.95)]?.toFixed(1), max_ms: +s.at(-1)?.toFixed(1), camera_s: +((b.frame - f0) / T).toFixed(1), detection_ms: +(b.detectMs || 0).toFixed(1), coups_joues: Math.round(T * rate), coups_lus: g.thrown - h0, portes: g.hits, q: app.stage.q };
}
