// Physique et calcul des points du bowling, sans affichage (testé par tests/bowling.test.mjs).
export const LANE = 14, HALF = 0.53, BR = 0.11, PR = 0.06;
const GAP = 0.305, ROW = GAP * 0.866;
// x : droite, d : distance depuis la ligne de lancer. Quille 1 devant.
export function rack() {
  const p = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) p.push({ x: (i - r / 2) * GAP, d: LANE + r * ROW, vx: 0, vd: 0, down: false, fall: 0, dx: 0, dd: 1, x0: (i - r / 2) * GAP, d0: LANE + r * ROW, gone: false });
  return p;
}
export function throwBall({ x = 0, dir = 0, power = 0.7, spin = 0 }) {
  const v = 6.5 + power * 5, a = dir * 0.05;
  return { x: Math.max(-HALF + BR, Math.min(HALF - BR, x)), d: 0, vx: Math.sin(a) * v, vd: Math.cos(a) * v, spin, gutter: false, y: 0, done: false };
}
// KP, KS : un peu de générosité dans les chocs entre quilles, pour que les strikes soient à portée d'un bon lancer
const MB = 7, MP = 1.5, KP = 1.12, KS = 6;
function push(p, vx, vd) {
  p.vx += vx; p.vd += vd;
  if (!p.down && Math.hypot(p.vx, p.vd) > 0.28) { p.down = true; const l = Math.hypot(p.vx, p.vd); p.dx = p.vx / l; p.dd = p.vd / l; }
}
export function stepSim(ball, pins, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; let hits = 0;
  for (let k = 0; k < n; k++) {
    if (!ball.done) {
      if (!ball.gutter) {
        if (ball.d > LANE * 0.35) ball.vx += ball.spin * 0.85 * h;       // l'effet « mord » sur la fin de la piste
        if (Math.abs(ball.x) > HALF) { ball.gutter = true; ball.x = Math.sign(ball.x) * (HALF + 0.12); ball.vx = 0; }
      } else ball.y = Math.max(-0.09, ball.y - h * 0.8);
      ball.x += ball.vx * h; ball.d += ball.vd * h;
      if (ball.d > LANE + 1.5) ball.done = true;
      if (!ball.gutter) for (const p of pins) {
        if (p.gone || p.fall > 0.9) continue;
        const dx = p.x - ball.x, dd = p.d - ball.d, l = Math.hypot(dx, dd), R = BR + PR;
        if (l < R && l > 0) {
          const nx = dx / l, nd = dd / l, rv = (ball.vx - p.vx) * nx + (ball.vd - p.vd) * nd;
          p.x = ball.x + nx * R; p.d = ball.d + nd * R;
          if (rv > 0) { const j = 1.65 * rv / (1 / MB + 1 / MP); ball.vx -= j / MB * nx; ball.vd -= j / MB * nd; if (!p.down) hits++; push(p, j / MP * nx, j / MP * nd); }
        }
      }
    }
    for (const p of pins) {
      if (p.gone) continue;
      if (p.down) p.fall = Math.min(1, p.fall + h * 3.6);
      const f = Math.exp(-h * (p.down ? 1.7 : 5)); p.vx *= f; p.vd *= f; p.x += p.vx * h; p.d += p.vd * h;
      if (Math.abs(p.x) > HALF + 0.22) { p.vx *= -0.35; p.x = Math.sign(p.x) * (HALF + 0.22); }   // rebond sur les côtés
      if (p.d > LANE + 1.6) { p.vd *= -0.2; p.d = LANE + 1.6; }
    }
    for (const a of pins) if (a.down && !a.gone) for (const b of pins) {
      if (a === b || b.gone || (b.down && b.fall > 0.5)) continue;
      // une quille qui tombe balaie sur sa longueur
      const L = 0.36 * Math.sin(a.fall * Math.PI / 2), ux = b.x - a.x, ud = b.d - a.d, k2 = Math.max(0, Math.min(L, ux * a.dx + ud * a.dd));
      const dx = ux - a.dx * k2, dd = ud - a.dd * k2, l = Math.hypot(dx, dd), R = PR * 2 * KP;
      if (l < R && l > 0) {
        const nx = dx / l, nd = dd / l, sweep = L > 0.05 ? k2 * KS * (1 - a.fall) : 0;
        const rv = (a.vx + a.dx * sweep - b.vx) * nx + (a.vd + a.dd * sweep - b.vd) * nd;
        b.x += nx * (R - l); b.d += nd * (R - l);
        if (rv > 0) { const j = 0.8 * rv; if (!b.down) hits++; push(b, j * nx, j * nd); a.vx -= j * nx * 0.7; a.vd -= j * nd * 0.7; }
      }
    }
  }
  return hits;
}
export const settled = (ball, pins) => ball.done && pins.every(p => p.gone || Math.hypot(p.vx, p.vd) < 0.12);

// ---- points : rolls = nombre de quilles tombées à chaque lancer ----
// renvoie les 10 cases { rolls:[…], total (null si pas encore calculable), done }, le total et l'état du jeu
export function scoreCard(rolls) {
  const frames = []; let i = 0, sum = 0, open = true;
  for (let f = 0; f < 10; f++) {
    const a = rolls[i], b = rolls[i + 1], c = rolls[i + 2]; let r, pts = null, done;
    if (f < 9) {
      if (a === 10) { r = [10]; done = true; if (b != null && c != null) pts = 10 + b + c; i += 1; }
      else { r = [a, b].filter(v => v != null); done = r.length === 2; if (done) pts = a + b < 10 ? a + b : c != null ? 10 + c : null; i += 2; }
    } else {
      const bonus = a === 10 || (a ?? 0) + (b ?? 0) === 10 && b != null;
      r = [a, b, c].filter(v => v != null).slice(0, bonus ? 3 : 2); done = r.length === (bonus ? 3 : 2); if (done) pts = r.reduce((x, y) => x + y, 0);
    }
    if (pts == null) open = false; else if (open) sum += pts;
    frames.push({ rolls: r, total: open && pts != null ? sum : null, done });
  }
  const cur = frames.findIndex(f => !f.done), F = frames[cur];
  let standing = 10;
  if (F) for (const v of F.rolls) { standing -= v; if (standing === 0) standing = 10; }
  return { frames, total: sum, cur: cur < 0 ? 10 : cur, over: cur < 0, standing };
}
export function marks(f, last) {
  const out = []; let left = 10, first = true;      // first : premier lancer sur 10 quilles
  for (const v of f.rolls) {
    left -= v; out.push(left === 0 ? (first ? 'X' : '/') : v ? String(v) : '–');
    first = left === 0 || !first; if (first) left = 10;
  }
  return out;
}
