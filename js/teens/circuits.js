// Les circuits de la course : tracés, reliefs, tremplins. Aucune dépendance à la 3D ni à l'écran : testé par tests/circuits.test.mjs.
// Un point = [x, z, hauteur] en mètres. Départ en (0, 0), vers les z négatifs, toujours à plat (tribunes).
// jumps : tremplins. u : où (0 à 1 du tour), len : longueur de la montée, h : hauteur, gap : trou à franchir. humps : bosses de la route [où, hauteur, demi-longueur]. pads : turbos [où, écart].
export const HALF = 7, G = 16;      // demi-largeur de la route ; pesanteur (un peu douce, pour des sauts qui durent)
export const CIRCUITS = [
  { id: 'france', rec: 'drive-car', name: 'France', sub: 'Le Grand Prix', level: 'Tout plat, pour commencer', laps: 6,
    pts: [[0, 0], [0, -90], [30, -150], [95, -165], [140, -120], [120, -60], [165, -10], [150, 60], [90, 80], [60, 40], [20, 95], [-45, 110], [-75, 60], [-40, 30]],
    pads: [[0.07, 3], [0.2, -3.5], [0.33, 2], [0.47, -3], [0.6, 3.5], [0.74, 0], [0.88, -3]] },
  { id: 'suisse', name: 'Suisse', sub: 'Le col des Alpes', level: 'Grande montée, longue descente', laps: 3,
    pts: [[0, 0, 0], [0, -95, 0], [22, -180, 8], [95, -235, 24], [190, -225, 41], [238, -150, 52], [205, -75, 50], [245, 0, 42], [325, 45, 29], [320, 140, 15], [235, 180, 7], [140, 145, 12], [70, 195, 7], [-25, 190, 2], [-35, 100, 0]],
    jumps: [{ u: 0.575, len: 15, h: 1.3 }, { u: 0.862, len: 15, h: 1.5, gap: 20 }], pads: [[0.06, 3], [0.17, -3], [0.27, 3], [0.41, -3], [0.7, 2], [0.93, 0]] },
  { id: 'egypte', name: 'Égypte', sub: 'La piste des pyramides', level: 'Des dunes et des bosses', laps: 3,
    pts: [[0, 0, 0], [0, -100, 0], [-30, -200, 3], [-120, -260, 8], [-230, -235, 5], [-280, -140, 9], [-240, -40, 4], [-275, 60, 8], [-230, 160, 4], [-120, 190, 7], [-30, 170, 3], [10, 90, 0]],
    humps: [[0.13, 3.4, 30], [0.36, 3.2, 30], [0.42, 3.2, 30], [0.655, 3.6, 32]], jumps: [{ u: 0.235, len: 15, h: 1.4 }, { u: 0.78, len: 15, h: 1.5 }], pads: [[0.05, -3], [0.2, 0], [0.32, 3], [0.5, -3], [0.6, 2], [0.75, 0], [0.9, 3]] },
  { id: 'japon', name: 'Japon', sub: 'La route des cerisiers', level: 'Virages serrés en montagne', laps: 3,
    pts: [[0, 0, 0], [0, -90, 0], [35, -155, 6], [110, -165, 15], [150, -110, 22], [215, -80, 29], [285, -120, 36], [340, -70, 40], [300, 0, 36], [215, 5, 29], [180, 65, 22], [245, 110, 15], [230, 180, 9], [150, 195, 5], [100, 130, 8], [40, 140, 4], [-15, 90, 0]],
    jumps: [{ u: 0.605, len: 14, h: 1.2 }], humps: [[0.9, 2.2, 26]], pads: [[0.06, -3], [0.2, 3], [0.36, -3], [0.52, 3], [0.7, -3], [0.93, 0]] },
  { id: 'usa', name: 'États-Unis', sub: 'Le saut du canyon', level: 'Très rapide, avec un saut géant', laps: 3,
    pts: [[0, 0, 0], [0, -110, 0], [25, -230, 5], [110, -305, 12], [220, -290, 18], [290, -200, 20], [300, -80, 20], [300, 50, 17], [250, 150, 9], [150, 185, 4], [85, 130, 6], [25, 165, 3], [-40, 130, 0], [-20, 60, 0]],
    jumps: [{ u: 0.115, len: 15, h: 1.4 }, { u: 0.535, len: 20, h: 2.2, gap: 34 }], humps: [[0.33, 2.8, 30]], pads: [[0.05, 3], [0.22, -3], [0.42, 3], [0.488, 0], [0.7, -3], [0.86, 2]] },
  { id: 'bresil', name: 'Brésil', sub: 'La baie de Rio', level: 'La plage, puis la colline', laps: 3,
    pts: [[0, 0, 0], [0, -100, 0], [-20, -210, 1], [15, -310, 3], [105, -335, 12], [190, -285, 25], [195, -190, 34], [260, -115, 38], [255, -15, 33], [175, 25, 24], [165, 110, 14], [225, 175, 8], [170, 250, 4], [70, 240, 1], [15, 160, 0], [0, 80, 0]],
    jumps: [{ u: 0.165, len: 15, h: 1.4 }, { u: 0.63, len: 15, h: 1.3 }], humps: [[0.925, 2.4, 28]], pads: [[0.05, -3], [0.13, 0], [0.27, 3], [0.4, -3], [0.55, 3], [0.8, -3]] },
];
export const circuit = (id) => CIRCUITS.find(c => c.id === id) || CIRCUITS[0];

const st = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = st(0, 1, x - i), v = st(0, 1, y - j); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const hill = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 9) * 0.15;

export class Track {
  constructor(c) {
    this.c = c; const P = c.pts.map(([x, z, y = 0]) => [x, y, z]), M = P.length, raw = [];
    // courbe de Catmull-Rom « centripète » fermée, puis points régulièrement espacés
    for (let i = 0; i < M; i++) { const q = [-1, 0, 1, 2].map(k => P[(i + k + M) % M]), d = [0, 1, 2].map(k => Math.sqrt(Math.max(1e-4, Math.hypot(...q[k].map((v, a) => v - q[k + 1][a]))))); for (let s = 0; s < 80; s++) { const t = s / 80; raw.push([0, 1, 2].map(a => { const [x0, x1, x2, x3] = q.map(p => p[a]); const t1 = ((x1 - x0) / d[0] - (x2 - x0) / (d[0] + d[1]) + (x2 - x1) / d[1]) * d[1], t2 = ((x2 - x1) / d[1] - (x3 - x1) / (d[1] + d[2]) + (x3 - x2) / d[2]) * d[1]; return x1 + t1 * t + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * t * t + (2 * x1 - 2 * x2 + t1 + t2) * t * t * t; })); } }
    const L = [0]; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[2] - a[2])); } const len = this.len = L.at(-1), n = this.N = Math.round(len / 1.45), X = [], Z = []; let Y = [];
    for (let i = 0, j = 0; i < n; i++) { const s = i / n * len; while (L[j + 1] < s) j++; const k = (s - L[j]) / (L[j + 1] - L[j] || 1), a = raw[j], b = raw[(j + 1) % raw.length]; X.push(a[0] + (b[0] - a[0]) * k); Y.push(a[1] + (b[1] - a[1]) * k); Z.push(a[2] + (b[2] - a[2]) * k); }
    for (let r = 0; r < 3; r++) Y = Y.map((_, i) => { let s = 0; for (let k = -9; k <= 9; k++) s += Y[(i + k + n) % n]; return s / 19; });      // relief adouci
    for (const [u, h, w] of c.humps || []) for (let i = 0; i < n; i++) { let d = Math.abs(i / n - u); d = Math.min(d, 1 - d) * len; if (d < w) Y[i] += h * Math.cos(d / w * Math.PI / 2) ** 2; }
    const flat = (i) => { const s = i / n * len; return Math.max(1 - st(75, 105, s), st(len - 45, len - 15, s)); }; Y = Y.map((y, i) => y * (1 - flat(i)));      // départ à plat
    this.S = X.map((x, i) => { const a = (i + n - 1) % n, b = (i + 1) % n, dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); return { x, y: Y[i], z: Z[i], tx: dx / l, tz: dz / l, k: 0, hole: false }; });
    const cv = this.S.map((s, i) => { const b = this.S[(i + 4) % n]; return (s.tx * b.tz - s.tz * b.tx) / (4 * len / n); }); this.S.forEach((s, i) => { let k = 0; for (let j = -5; j <= 5; j++) k += cv[(i + j + n) % n]; s.k = k / 11; });
    this.jumps = (c.jumps || []).map(j => ({ gap: 0, ...j, s: j.u * len })); this.S.forEach((s, i) => { s.hole = this.jumps.some(j => { const d = i / n * len - j.s; return d > 0 && d < j.gap; }); });
    this.box = { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) };
  }
  wrap(s) { return ((s % this.len) + this.len) % this.len; }
  road(s) { const f = this.wrap(s) / this.len * this.N, i = Math.floor(f) % this.N, k = f - Math.floor(f); return this.S[i].y + (this.S[(i + 1) % this.N].y - this.S[i].y) * k; }
  // hauteur où roulent les voitures : route + tremplin ; au-dessus d'un trou, une ligne entre les deux bords (on ne tombe jamais dedans)
  height(s) {
    s = this.wrap(s); for (const j of this.jumps) { const a = s - (j.s - j.len); if (a >= 0 && a < j.len) return this.road(s) + j.h * Math.pow(a / j.len, 1.5); const b = s - j.s; if (b >= 0 && b < j.gap) { const y0 = this.road(j.s), y1 = this.road(j.s + j.gap); return y0 + (y1 - y0) * b / j.gap - 0.4 * Math.sin(b / j.gap * Math.PI); } }
    return this.road(s);
  }
  slope(s) { return (this.height(s + 0.7) - this.height(s - 0.7)) / 1.4; }
  // distance au bord d'un trou (tremplin) quand on vient de le quitter
  takeoff(s0, s1) { return this.jumps.find(j => { const a = this.wrap(j.s - s0); return a > 0 && a <= this.wrap(s1 - s0) && this.wrap(s1 - s0) < 20; }); }
  // fait rouler ou voler une voiture : o.dist déjà avancé. Rend la durée du vol quand elle retombe, sinon 0
  fly(o, dt) {
    let v = Math.max(4, o.v); const g = this.height(o.dist); if (o.y == null) { o.y = g; o.vy = 0; o.air = 0; o.last = o.dist; }
    const jump = this.takeoff(o.last, o.dist), free = o.y + o.vy * dt - G * dt * dt / 2; o.last = o.dist; let done = 0;
    if (jump && !(o.air > 0.1)) { const sl = 1.5 * jump.h / jump.len + (this.road(jump.s) - this.road(jump.s - 3)) / 3; o.vy = Math.max(o.vy, sl * v); if (jump.gap) { v = o.v = Math.max(v, 26); const T = (jump.gap + 6) / v, dy = this.road(jump.s + jump.gap + 6) - this.road(jump.s) - jump.h; o.vy = Math.max(o.vy, (dy + G * T * T / 2) / T); } o.y = Math.max(o.y, this.road(jump.s) + jump.h); o.air = dt; o.y += o.vy * dt; o.over = 0; return 0; }
    if (free > g + 0.004) { o.y = free; o.vy -= G * dt; o.air += dt; o.over = Math.max(o.over || 0, o.y - g); }
    else { done = o.air; o.hit = Math.max(0, this.slope(o.dist) * v - o.vy); o.y = g; o.vy = this.slope(o.dist) * v; o.air = 0; if (!((o.over || 0) > 0.35)) done = 0; o.over = 0; }
    return done;
  }
  // distance horizontale à la route, et repère le plus proche
  near(x, z, step = 3) { let m = 1e9, k = 0; for (let i = 0; i < this.N; i += step) { const s = this.S[i], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < m) { m = d; k = i; } } return [Math.sqrt(m), k]; }
}

// hauteur du terrain autour de la route. nat(x, z) : relief naturel du pays ; il s'efface près de la route et des tribunes
export function terrain(T, nat, { depth = 15, canyon = 170 } = {}) {
  const S = T.S, holes = T.jumps.filter(j => j.gap).map(j => { const s = S[Math.round((j.s + j.gap / 2) / T.len * T.N) % T.N]; return { ...s, half: j.gap / 2 }; });
  return (x, z) => {
    let w = 0, yy = 0, m = 1e9, near = 0, solid = 1e9; for (let i = 0; i < S.length; i += 3) { const s = S[i], d = (s.x - x) ** 2 + (s.z - z) ** 2, q = 1 / (d + 9) ** 2; w += q; yy += q * s.y; if (d < m) { m = d; near = i; } if (!s.hole && d < solid) solid = d; }
    // repère exact le plus proche
    for (let i = near - 3; i <= near + 3; i++) { const s = S[(i + S.length) % S.length], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < m) { m = d; near = (i + S.length) % S.length; } } const s = S[near], d = Math.sqrt(m), along = (x - s.x) * s.tx + (z - s.z) * s.tz, sl = (S[(near + 2) % S.length].y - S[(near + S.length - 2) % S.length].y) / (4 * T.len / T.N);
    const stand = Math.max(Math.abs(x) - 27, Math.max(-66 - z, z - 8), 0), base = (yy / w), out = st(18, 62, d) * st(2, 40, stand); let y = (s.y + along * sl - 0.28) * (1 - st(16, 40, d)) + base * st(16, 40, d) + nat(x, z, d) * out; if (d >= 16 && stand <= 0) y = Math.min(y, -0.12);
    for (const h of holes) { const a = Math.abs((x - h.x) * h.tx + (z - h.z) * h.tz), b = Math.abs(-(x - h.x) * h.tz + (z - h.z) * h.tx); if (b < canyon) y -= depth * st(h.half + 1.5, h.half - 3.5, a) * (b < 24 ? 1 : st(canyon, canyon * 0.6, b) * st(20, 42, Math.sqrt(solid))); }
    return y;
  };
}
