// Salon plein de monde devant le vrai js/pose.js (console : const Sa = await import('/tests/salon.js'); await Sa.prep(); await Sa.tout()).
export const wait = (ms) => new Promise(r => setTimeout(r, ms));
let CB; const app = window.app;
export async function prep() { while (!app.body.modelOk) await wait(200); const T = await import('/tests/outils.js'); await T.prep(); app._loop = () => {}; CB = window.CB = await import('/tests/cobaye.js?' + Math.random()); }
export const gens = (o = {}) => [{ who: 'leo', at: [0.35, 0.4], size: 0.68, pose: t => CB.jog(t, { hz: 3 }), ...o }, { at: [-0.7, -1], pose: CB.pose0.assis }, { at: [0.4, -1.1], pose: CB.pose0.assis }, { at: [1.3, -0.9], pose: CB.pose0.attend }];
const proj = (x, z) => 0.5 + x / ((2.6 - z) * Math.tan(23 * Math.PI / 180) * 16 / 9 * 2);
// old : comme avant (aucun choix). truth(t) : où est vraiment le joueur dans l'image, ou null s'il est sorti
export async function essai(G, { secs = 8, old = false, free = t => t < 3, truth = () => proj(0.35, 0.4), from = 1.5 } = {}) {
  const b = app.body, S = b.suivi, ms = [], faux = []; if (old) { S.plan = () => ({}); S.one = function (p) { this.me = null; return !!p; }; } let n = 0, ok = 0, trou = 0, last = null, no = 0;
  await CB.live(G, { secs, free, each: (t, b) => { const X = 1 - (b.raw.pts[11].x + b.raw.pts[12].x) / 2560, v = truth(t); ms.push(b.detectMs); if (t < from) return; if (v == null) { no++; last = null; return; } n++; if (Math.abs(X - v) < 0.07) ok++; else faux.push(t.toFixed(1) + ':' + X.toFixed(2)); if (last) trou = Math.max(trou, t - last); last = t; } });
  delete S.plan; delete S.one; ms.sort((a, c) => a - c); return { avant: old, par_s: Math.round(n / (secs - from)), bon: Math.round(100 * ok / (n || 1)) + ' %', trou: +trou.toFixed(2), ms: Math.round(ms[ms.length >> 1]), joueurs: S.who, faux: faux.slice(0, 5), sans_joueur: no };
}
export async function bouge(old = false, o = {}) { const m = t => [0.35 + 0.5 * Math.sin(t * 1.4), 0.4]; return essai(gens({ move: m }), { old, truth: t => proj(...m(t)), ...o }); }
export async function tout() {
  const R = {}, bouge = t => [0.35 + 0.5 * Math.sin(t * 1.4), 0.4];
  R.course = [await essai(gens(), { old: true }), await essai(gens())];
  R.bouge = [await essai(gens({ move: bouge }), { old: true, truth: t => proj(...bouge(t)) }), await essai(gens({ move: bouge }), { truth: t => proj(...bouge(t)) })];
  const passe = [...gens(), { who: 'nova', pose: t => CB.jog(t, { hz: 2.5 }), move: t => [-2.4 + 0.75 * t, -0.35] }]; R.passe = [await essai(passe, { old: true }), await essai(passe)];
  const sort = t => [t > 4 && t < 7 ? 9 : 0.35, 0.4, !(t > 4 && t < 7)], G = gens({ move: sort }); R.sort = await essai(G, { secs: 10, truth: t => (t > 4 && t < 7.05 ? null : proj(0.35, 0.4)) });
  return R;
}
// Vraie épreuve d'athlétisme, en temps réel, avec le salon plein derrière : le joueur court sur place dès le départ (hz pas par seconde).
export async function athle({ hz = 3, style = 'talons', secs = 40, seul = false } = {}) {
  delete app._loop; let g = null; const b = app.body, C = await import('./cobaye.js'), G = gens({ pose: t => (g?.st === 'run' ? C.jog(t, { hz, style }) : C.pose0.debout()) }), k = C.room(seul ? G.slice(0, 1) : G), T0 = performance.now(), T = () => (performance.now() - T0) / 1000, tick = setInterval(() => k.draw(T()), 33), st = k.c.captureStream(30);
  b.video.srcObject = st; b.video.muted = true; await b.video.play(); b.suivi.reset(); b.camOk = true; const l0 = app._last = performance.now(); void l0; if (!app.tourne) { app.tourne = true; (await import('./horloge.js')).horloge(); requestAnimationFrame(t => app._loop(t)); } app.go('athle'); g = app.scene; g.countLen = 5; let vm = 0, n = 0, sum = 0, im = 0, t1 = 0, f0 = 0;
  await new Promise(r => { const q = setInterval(() => { if (g.st === 'run' && g.me.fin == null) { if (!t1) { t1 = performance.now(); f0 = b.frame; } if (g.clock > 1.5) { vm = Math.max(vm, g.me.v); sum += g.me.v; n++; } } if (g.me?.fin != null || T() > secs) { clearInterval(q); r(); } }, 50); });
  const d = (performance.now() - t1) / 1000; clearInterval(tick); st.getTracks().forEach(t => t.stop()); b.camOk = false; b.video.srcObject = null; k.r.dispose(); void im;
  return { hz, style, arrive: g.me.fin?.toFixed(1) ?? null, z: Math.round(g.me.z), place: g.place, vmoy: +(sum / n).toFixed(1), vmax: +vm.toFixed(1), detections_s: Math.round((b.frame - f0) / d), depart: g.go };
}
// Vraie course de voiture, en temps réel, avec le salon plein derrière : le joueur tient un volant imaginaire et réagit avec un peu de retard.
export async function volant({ circuit = 'suisse', secs = 30, seul = false, retard = 0.15 } = {}) {
  delete app._loop; let g = null, a = 0; const b = app.body, C = await import('./cobaye.js'), H = [], cl = (v, m) => Math.max(-m, Math.min(m, v)), P = () => { const c = Math.cos(a) * 0.2, s = Math.sin(a) * 0.2; return { ...C.pose0.debout(), hands: [[-c, 1.2 - s, 0.34], [c, 1.2 + s, 0.34]] }; }, G = gens({ pose: P }), k = C.room(seul ? G.slice(0, 1) : G), T0 = performance.now(), T = () => (performance.now() - T0) / 1000, tick = setInterval(() => k.draw(T()), 33), st = k.c.captureStream(30);
  b.video.srcObject = st; b.video.muted = true; await b.video.play(); b.suivi.reset(); b.camOk = true; app._last = performance.now(); if (!app.tourne) { app.tourne = true; (await import('./horloge.js')).horloge(); requestAnimationFrame(t => app._loop(t)); } app.go('drive', { mode: 'car', circuit }); g = app.scene; g.countLen = 5; let n = 0, ok = 0, off = 0, im = 0, f0 = 0, t1 = 0, sc = 0, sa = 0, sw = 0; const R0 = app.stage.render; app.stage.render = (...x) => { im++; R0(...x); };
  await new Promise(r => { const q = setInterval(() => { const m = g.me; if (g.phase === 'play') { if (!t1) { t1 = performance.now(); f0 = b.frame; im = 0; } const e = g.at(m.dist + 14, 0), w = cl((e.k * m.v * 0.62 + (-m.d * 0.1 - m.psi) * 2.4) / 1.25, 1) * 0.75; H.push([T(), w]); while (H.length > 1 && H[1][0] < T() - retard) H.shift(); a = H[0][1]; n++; ok += g.rig.wheelOk; off += Math.abs(m.d) > 6.6; sc += a * g.rig.out.wheel; sa += a * a; sw += g.rig.out.wheel ** 2; if (performance.now() - t1 > secs * 1000) { clearInterval(q); r(); } } if (T() > secs + 25) { clearInterval(q); r(); } }, 40); });
  const d = (performance.now() - t1) / 1000; app.stage.render = R0; clearInterval(tick); st.getTracks().forEach(t => t.stop()); b.camOk = false; b.video.srcObject = null; k.r.dispose();
  return { circuit, images_s: Math.round(im / d), detections_s: Math.round((b.frame - f0) / d), ms: Math.round(b.detectMs), q: app.stage.q, volant_vu: Math.round(100 * ok / n) + ' %', accord: +(sc / Math.sqrt(sa * sw)).toFixed(2), hors_piste: Math.round(100 * off / n) + ' %', metres: Math.round(g.me.dist), rang: g.rank, sauts: g.flights };
}
