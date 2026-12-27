// Joueur simulé, à charger dans la page (console : await import('/tests/bot.js')). Il remplace la caméra par un corps
// synthétique et joue une partie entière en accéléré, avec de vrais gestes lus par js/teens/rig.js.
const M = 330, app = window.app, rnd = () => Math.random() - 0.5, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const stand = () => ({ dx: 0, dy: 0, lean: 0, l: { el: [-0.25, -0.22, 0], wr: [-0.27, 0.02, -0.03] }, r: { el: [0.25, -0.22, 0], wr: [0.27, 0.02, -0.03] }, knee: [0.42, 0.42], ank: 0.13, flick: 0 });
function feed(b, p, dt) {
  const w = Array.from({ length: 33 }, () => [0, 0, 0]);
  w[0] = [p.lean, -0.75, -0.1]; w[7] = [-0.08 + p.lean, -0.75, 0]; w[8] = [0.08 + p.lean, -0.75, 0]; w[11] = [-0.18 + p.lean, -0.5, 0]; w[12] = [0.18 + p.lean, -0.5, 0]; w[13] = p.l.el; w[14] = p.r.el; w[15] = p.l.wr; w[16] = p.r.wr;
  w[19] = [p.l.wr[0], p.l.wr[1] - 0.02, p.l.wr[2] - 0.08]; w[20] = [p.r.wr[0], p.r.wr[1] - 0.02 - p.flick * 0.07, p.r.wr[2] - 0.08]; w[23] = [-0.12, 0, 0]; w[24] = [0.12, 0, 0]; w[25] = [-0.13, p.knee[0], 0]; w[26] = [0.13, p.knee[1], 0]; w[27] = [-p.ank, 0.84, 0]; w[28] = [p.ank, 0.84, 0];
  if (p.foot) { w[p.foot[0]][0] = p.foot[1]; w[p.foot[0]][1] = p.foot[2]; }
  const world = w.map(([x, y, z]) => ({ x: x + rnd() * 0.01, y: y + rnd() * 0.01, z: z + rnd() * 0.03 })), k = 0.6;
  const pts = w.map(([x, y]) => ({ x: app.W / 2 + (x + p.dx) * M + rnd() * 3, y: app.H * 0.62 + (y + p.dy) * M + rnd() * 3, v: 0.95 }));
  if (!b.pts || !b.world) { b.pts = pts; b.world = world; } else for (let i = 0; i < 33; i++) { for (const c of ['x', 'y']) b.pts[i][c] += (pts[i][c] - b.pts[i][c]) * k; for (const c of ['x', 'y', 'z']) b.world[i][c] += (world[i][c] - b.world[i][c]) * 0.65; }
  b.sw = 0.36 * M; b.present = true; b.frame = (b.frame || 0) + 1; b.frameDt = dt;
}
const guard = (s) => ({ el: [s * 0.22, -0.28, -0.12], wr: [s * 0.13, -0.45, -0.2] }), jab = (s, k) => { const g = guard(s); return { el: mix(g.el, [s * 0.17, -0.5, -0.28], k), wr: mix(g.wr, [s * 0.12, -0.53, -0.54], k) }; };
const wheel = (p, a, up = 0) => { const z = -0.35, h = -0.3 - up; p.l = { el: [-0.24, -0.25, -0.15], wr: [-0.18 * Math.cos(a), h - 0.18 * Math.sin(a), z] }; p.r = { el: [0.24, -0.25, -0.15], wr: [0.18 * Math.cos(a), h + 0.18 * Math.sin(a), z] }; };
const BOTS = {
  // params.gap : secondes entre deux coups (0.2 = rafale, 0.5 = tranquille) ; params.brute : ne se protège jamais
  boxing(g, p, t, m) {
    p.l = guard(-1); p.r = guard(1); const f = g.foe, gap = g.params.gap || 0.3; if (!f) return; const slow = g.params.react ?? 0.3;
    if (!g.params.brute && !g.fall && ((f.st === 'wind' && f.t > slow) || f.st === 'hit')) { if (f.big) p.lean = -f.side * 0.24; return; }
    const n = Math.floor(t / gap), c = t - n * gap, s = n % 2 ? 1 : -1, up = 0.12, k = c < up ? c / up : 1, o = 1 - cl(c / 0.18, 0, 1); p[s < 0 ? 'l' : 'r'] = jab(s, k); if (o > 0 && n) p[s < 0 ? 'r' : 'l'] = jab(-s, o);
  },
  bowling(g, p, t, m) { if (g.st !== 'aim') { m.t0 = t; m.x = 0.035 + rnd() * 0.12; return; } const u = t - (m.t0 || 0) - 0.8; p.dx = (m.x || 0) * 0.65; const a = u < 0 ? 0 : u < 0.6 ? -0.7 * u / 0.6 : u < 1 ? -0.7 + 2.2 * (u - 0.6) / 0.4 : Math.max(0, 1.5 - (u - 1) * 2); p.r = { el: [0.2, -0.5 + 0.27 * Math.cos(a), -0.27 * Math.sin(a)], wr: [0.2, -0.5 + 0.53 * Math.cos(a), -0.53 * Math.sin(a)] }; if (u > 2.5) m.t0 = t; },
  fitness(g, p, t) { if (g.bt < 0) return; const id = g.cur; if (id === 'squat') p.dy = 0.32 * Math.max(0, Math.sin(t * 3.2)); if (id === 'jack' && Math.sin(t * 5) > 0) { p.ank = 0.38; p.l = { el: [-0.3, -0.75, 0], wr: [-0.2, -1, 0] }; p.r = { el: [0.3, -0.75, 0], wr: [0.2, -1, 0] }; } if (id === 'knee') p.knee = [0.42 - 0.38 * Math.max(0, Math.sin(t * 5)), 0.42 - 0.38 * Math.max(0, -Math.sin(t * 5))]; if (id === 'box') { const c = (t * 1.6) % 1, s = Math.floor(t * 1.6) % 2 ? 1 : -1, k = c < 0.2 ? c / 0.2 : c < 0.3 ? 1 : c < 0.65 ? 1 - (c - 0.3) / 0.35 : 0; p.l = guard(-1); p.r = guard(1); p[s < 0 ? 'l' : 'r'] = jab(s, k); } },
  drive(g, p, t, m) {
    let a = 0, up = 0;
    if (g.mode === 'car') { const q = g.at(g.me.dist + 14, 0), pad = !g.params.simple && g.pads.find(o => { const d = ((o.s - g.me.dist) % g.len + g.len) % g.len; return d < 45; }); a = cl((q.k * g.me.v * 0.62 + (((pad ? pad.d : 0) - g.me.d) * 0.1 - g.me.psi) * 2.4) / 1.25, -1, 1) * 0.75; if (g.params.simple) a = Math.abs(a) > 0.12 ? a * 0.75 + Math.sin(t * 1.7) * 0.12 : 0; }   // simple : joueur maladroit, sans turbos
    else {   // avion : les mains vont vers l'anneau, comme un joueur : en retard d'un quart de seconde et pas très précises
      const r = g.rings.find(o => !o.done), lazy = g.params.simple ? 0.75 : 1; let x = 0, y = 0; if (r) { x = cl(r.x / 26, -1, 1) * lazy; const d = r.y - 2; y = cl(d > 0 ? d / 16 : d / 14, -1, 1) * lazy; }
      m.x = (m.x || 0) + (x - (m.x || 0)) * 0.12; m.y = (m.y || 0) + (y - (m.y || 0)) * 0.12; const X = m.x * 0.34 + 0.02 * Math.sin(t * 2.1), Y = -0.33 - m.y * (m.y > 0 ? 0.36 : 0.215) + 0.02 * Math.sin(t * 1.7);
      p.l = { el: [-0.2 + X / 2, Y / 2 - 0.25, -0.2], wr: [-0.14 + X, Y, -0.35] }; p.r = { el: [0.2 + X / 2, Y / 2 - 0.25, -0.2], wr: [0.14 + X, Y, -0.35] }; return;
    }
    wheel(p, a, up);
  },
  rail(g, p, t, m) {
    const danger = g.shots.length > 0 && g.shots.some(s => s.t / s.dur > 0.25) || g.ammo === 0; if (danger) m.hide = t + 0.5; if (t < (m.hide || 0)) p.dy = 0.32;
    const f = g.foes.find(o => o.st !== 'dead' && o.st !== 'in' && (o.duck || 0) < 0.5); let ax = 0, ay = 0; if (f) { const q = g.pt(g.center(f)); ax = q.x / app.W * 2 - 1; ay = q.y / app.H * 2 - 1; } m.ax = (m.ax || 0) + (ax - (m.ax || 0)) * 0.2; m.ay = (m.ay || 0) + (ay - (m.ay || 0)) * 0.2;
    const c = t % 0.6, btn = g.params.button; let k = f && p.dy === 0 ? (c < 0.09 ? c / 0.09 : c < 0.3 ? 1 - (c - 0.09) / 0.21 : 0) : 0; const x = m.ax * 1.25 * 0.36, y = m.ay * 0.95 * 0.36 + 0.02;
    if (btn) { const down = k > 0; k = 0; if (down !== !!m.down) dispatchEvent(new KeyboardEvent((m.down = down) ? 'keydown' : 'keyup', { key: 'F13' })); }   // bouton Bluetooth au lieu du poignet
    p.r = { el: [0.18 + x / 2, -0.5 + y / 2, -0.28], wr: [0.18 + x, -0.5 + y - k * 0.05, -0.52] }; p.flick = k;
  },
  saber(g, p, t, m) {
    const o = g.obj.filter(q => q.type !== 'back').sort((a, b) => (1 - a.k) * a.dur - (1 - b.k) * b.dur)[0]; let tx = app.W / 2, ty = app.H * 0.55, sw = 0; if (o && (1 - o.k) * o.dur < 0.5) { const q = g.pt(o.to); tx = q.x; ty = q.y; sw = Math.sin(t * 16) * 0.35; }
    const x = cl((tx - app.W / 2) / M, -0.6, 0.6), y = (ty - app.H * 0.62) / M + 0.28, s = x < 0 ? 'l' : 'r', q = s === 'l' ? -1 : 1; p.l = { el: [-0.3, -0.2, -0.1], wr: [-0.3, -0.4, -0.3] }; p.r = { el: [0.3, -0.2, -0.1], wr: [0.3, -0.4, -0.3] }; p[s] = { el: [x + sw * 0.4, y + 0.22, -0.1], wr: [x + sw * 0.7, y - 0.02, -0.3] }; void q;
  },
  // cavalier : secoue les rênes, garde le chemin, lève les deux mains devant l'obstacle. params.simple : distrait et maladroit ; params.dort : ne fait rien
  equi(g, p, t, m) {
    const M = g.me.m, z = g.params.simple, lead = z ? 0.75 : 0.3; if (g.params.dort) return; if (!M.jump && M.wait < lead && M.asked == null && !(z && M.fence.i % 5 === 2) && t > (m.j || -9) + 1) m.j = t; const u = t - (m.j ?? -9), up = u < 0.16 ? u / 0.16 : u < 0.4 ? 1 : cl(1 - (u - 0.4) / 0.25, 0, 1);
    const st = cl(-M.d * 0.5 + g.T.k(M.s + 6) * M.v * 0.35, -1, 1) * (z ? 0.6 : 1), sh = M.e < (z ? 0.6 : 0.97) ? 0.06 * Math.sin(t * 18) : 0, x = st * 0.2; for (const [k, s] of [['l', -1], ['r', 1]]) p[k] = { el: [s * 0.24, -0.22, -0.05], wr: [s * 0.16 + x, -0.15 + sh * (1 - up) - 0.55 * up, -0.3] };
  },
  athle(g, p, t, m) {
    if (g.st !== 'run') return; const hz = g.params.hz || 4, s = Math.sin(t * hz * Math.PI); p.knee = [0.42 - 0.2 * Math.max(0, s), 0.42 - 0.2 * Math.max(0, -s)]; p.dy = -0.03 * Math.abs(s);
    const h = g.R.hur && g.hurdles[g.me.next * 6 + 2]; if (h && g.me.z - h.z < g.me.v * 0.42 + 0.5 && t > (m.j || 0) + 0.7) m.j = t; const u = t - (m.j ?? -9); if (u < 0.4) { p.dy = -0.24 * Math.sin(u / 0.4 * Math.PI); p.knee = [0.42, 0.42]; }
  },
  ski(g, p, t, m) {
    const z = g.p.z, v = Math.max(8, g.sp), A = g.items.filter(o => !o.done && o.z < z - 0.5), ob = A.filter(o => !['star', 'gold', 'log', 'arch', 'ramp'].includes(o.type) && z - o.z < v * 1.1), st = A.find(o => (o.type === 'star' || o.type === 'gold') && z - o.z > v * 0.25) || A.find(o => o.type === 'ramp');
    let best = 0, bs = 1e9; for (let x = -8; x <= 8; x += 0.8) { let c = Math.abs(x - (st ? st.x : 0)) * 0.5 + Math.abs(x - g.p.x) * 0.15; for (const o of ob) { const d = Math.abs(o.x - x); if (d < 2) c += (2 - d) * 12; } if (c < bs) { bs = c; best = x; } } p.lean = cl((best - g.p.x - g.vx * 0.15) * 0.14, -0.26, 0.26);
    const near = (k, s) => A.find(o => o.type === k && Math.abs(o.x - g.p.x) < (o.r || 2.5) && z - o.z < v * s); if (near('arch', 0.6)) p.dy = 0.32; if (near('log', 0.45) && t > (m.j || 0) + 0.8) m.j = t; const u = t - (m.j ?? -9); if (u < 0.4) p.dy = -0.24 * Math.sin(u / 0.4 * Math.PI); if (g.big) { p.l = { el: [-0.3, -0.75, 0], wr: [-0.25, -1.05, 0] }; p.r = { el: [0.3, -0.75, 0], wr: [0.25, -1.05, 0] }; }
  },
};
// renvoie le résultat d'une partie complète ; idle : le joueur reste immobile
export async function play(id, { params, idle = false, max = 420, until = null } = {}) {
  if (id === 'drive' && params?.mode === 'car' && !params.circuit) params = { ...params, circuit: 'france' };
  if (id === 'ski' && !params?.piste) params = { ...params, piste: 'france' };
  const b = app.body, orig = b.update; for (const s of Object.values(app.scenes)) delete s.update;
  const dt = 1 / 60, m = {}; let now = performance.now(), n = 0, err = null; b.camOk = b.modelOk = true; b.pts = b.world = b.raw = null; b.mouse.last = -1e9; b.update = () => {};
  app.go(id, params); const g = app.scene; const upd = Object.getPrototypeOf(g).update; g.update = () => {}; g.countLen = 5;
  try { for (; n < max * 60 && g.phase !== 'end'; n++) {
    now += dt * 1000; b.now = now; b.W = app.W; b.H = app.H; if (n % 2 === 0) { const p = stand(); if (!idle && g.phase === 'play') BOTS[id](g, p, n * dt, m); else if (!idle && id === 'drive') wheel(p, 0); feed(b, p, dt * 2); } b._computeHitters(); upd.call(g, dt); app.fx.update(dt);
    if (until && until(g, n * dt)) break; if (n % 1500 === 0) await new Promise(r => setTimeout(r));
  } } catch (e) { err = e.stack; }
  b.update = orig; const r = { id, ...params, phase: g.phase, win: g.win, title: g.title, detail: g.detail, score: Math.round(g.score), secs: Math.round(g.time), err }; if (!until) { b.camOk = b.modelOk = false; b.pts = null; } return r;
}

// ---- jeux 3D des Petits ---- mode : 'joue', 'saute' (animaux), 'immobile'
const hand = (p, k, q) => { const x = (q.x - app.W / 2) / M, y = (q.y - app.H * 0.62) / M, s = k === 'l' ? -1 : 1; p[k] = { el: [(x + s * 0.18) / 2, (y - 0.5) / 2, -0.1], wr: [x, y, -0.3] }; };
const KIDS = {
  balls(g, p, t, m) { const b = g.balls.find(o => (o.st === 'come' && o.k > 0.8) || o.st === 'float'); m.k = b ? Math.min(1, (m.k || 0) + 0.12) : 0; if (b && !b.low) hand(p, b.to.x < app.W / 2 ? 'l' : 'r', { x: b.to.x, y: b.to.y + (1 - m.k) * 160 }); if (b?.low) { m.f = true; const x = (b.to.x - app.W / 2) / M; p.foot = [x < 0 ? 27 : 28, x, (b.to.y - app.H * 0.62) / M]; } },
  pets(g, p, t, m) {
    if (g.pick) { const b = g.pick.b[m.monde === 'safari' ? 1 : 0]; if (g.pick.t > 1.5) hand(p, m.monde === 'safari' ? 'r' : 'l', b); return; }
    const P = g.pet; if (P?.st !== 'stay' || !P.top) return; const k = P.x < 0 ? 'l' : 'r', o = P.x < 0 ? 'r' : 'l', F = g.food, B = g.ball;
    if (F) { const q = g.px(P.f.mouthAt(P.f.g.position.clone())), n = F.st === 'held' ? 1 : 0; m.f = n ? Math.min(1, (m.f || 0) + 0.03) : 0; const h = g.home(); hand(p, o, { x: h.x + (q.x - h.x) * m.f, y: h.y + (q.y - h.y) * m.f }); }
    else if (B) { if (B.st === 'ready' && B.t > 1) { const q = g.px(B.p); hand(p, o, { x: q.x + Math.sin(t * 7) * 70, y: q.y }); } }
    else if (g.shower) hand(p, k, { x: P.top.x, y: P.top.y + 20 });
    else if (g.flies) { const f = g.flies.find(f => !f.out); if (f) hand(p, k, f); }
    else hand(p, k, { x: P.top.x + Math.sin(t * 5) * 45, y: P.top.y + app.H * 0.17 });
  },
};
export async function playKid(id, { mode = 'joue', secs = 160, until = null, monde = 'europe', params = {} } = {}) {
  const b = app.body, orig = b.update; b.update = () => {}; b.camOk = b.modelOk = true; b.pts = b.world = b.raw = null; b.mouse.last = -1e9; app.go(id, params);
  const g = app.scene, U = Object.getPrototypeOf(g).update, m = { monde }; g.update = () => {}; let now = performance.now(), err = null, n = 0, fled = 0;
  try { for (; n < secs * 60 && app.scene === g; n++) {
    now += 1000 / 60; b.now = now; b.W = app.W; b.H = app.H;
    if (n % 2 === 0) { const p = stand(); if (mode === 'joue') KIDS[id](g, p, n / 60, m); if (mode === 'saute' && g.pet?.st === 'stay' && g.pet.t > 1 && g.pet.t < 1.4) p.dy = -0.2; feed(b, p, 1 / 30); }
    b._computeHitters(); U.call(g, 1 / 60); app.fx.update(1 / 60); fled = g.fled || 0; if (until?.(g, n / 60)) break; if (n % 300 === 0) await new Promise(r => setTimeout(r));
  } } catch (e) { err = e.stack; }
  b.update = orig; if (!until) { delete g.update; b.camOk = b.modelOk = false; b.pts = null; }
  return { id, mode, score: g.score, secs: Math.round(n / 60), fini: app.scene !== g, fled, animaux: g.n, vus: g.seen, amis: g.friends, err };
}
