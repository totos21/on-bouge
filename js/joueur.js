// Qui joue ? Choisit une personne parmi celles que voit la caméra, puis ne suit plus qu'elle.
// Aucune dépendance à l'écran : testé par tests/joueur.test.mjs. Positions 0..1 dans l'image de la caméra (non retournée), x multiplié par la forme de l'image.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
export const SUIVI = {
  scanFree: 700, scanLost: 200, scanDoubt: 1500,   // rythme des recherches de toutes les personnes (ms) : menus, joueur perdu, doute
  jump: 0.9, speed: 6, ratio: 1.75, depth: 1.4,                // au-delà, ce n'est plus la même personne : écart (largeurs d'épaules), vitesse, taille
  badMs: 250, lostFree: 500, lostPlay: 2200, lostSeat: 9000,       // joueur introuvable depuis… : on accepte quelqu'un d'autre
  better: 1.5, betterPlay: 2, betterSeat: 1.6, side: 2.7, tight: 1.35,
};
const vis = (p) => p.visibility ?? 1;

// résumé d'une personne : centre du buste, taille S (largeur d'épaules), posture, note « a l'air de jouer »
export function portrait(pts, asp) {
  const P = (i) => ({ x: pts[i].x * asp, y: pts[i].y, v: vis(pts[i]) }), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
  const a = P(11), b = P(12), sh = mid(a, b), hip = mid(P(23), P(24)), tx = hip.x - sh.x, ty = hip.y - sh.y, torso = hyp(tx, ty), S = Math.max(0.02, hyp(a.x - b.x, a.y - b.y), torso * 0.68);
  const up = ty / (torso || 1), kn = mid(P(25), P(26)), seated = kn.v > 0.5 && hip.v > 0.5 && kn.y - hip.y < torso * 0.42;
  const hand = [[15, 11], [16, 12]].some(([w, s]) => { const q = P(w); return q.v > 0.5 && q.y < P(s).y + 0.1 * S; });
  const c = { x: sh.x + tx * 0.35, y: sh.y + ty * 0.35 }, off = Math.abs(c.x - asp / 2) / (asp / 2), out = sh.v < 0.4 || c.x < 0 || c.x > asp;
  const floor = hip.y + 2.3 * S, feet = clamp(floor, 0.6, 1.1);      // plus les pieds sont bas dans l'image, plus la personne est près de l'écran
  const score = Math.pow(S, 0.8) * Math.pow(feet, 1.5) * (up > 0.8 ? 1 : up > 0.55 ? 0.6 : 0.2) * (seated ? 0.4 : 1) * (1 - 0.55 * clamp(off, 0, 1) ** 2) * (hand ? 1.35 : 1) * (out ? 0.2 : 1);
  return { c, S, floor, up, seated, hand, score, idle: seated || up < 0.55 };
}

export class Suivi {
  constructor() { this.reset(); }
  reset() { this.me = null; this.who = 0; this.badSince = 0; this.lastScan = -1e9; this.tight = false; this.clear = false; this.rival = null; this.doubtAt = 0; this.free = true; this.wide = false; }
  // ce qu'il faut faire de la prochaine image : scan = chercher tout le monde ; band = [gauche, droite] à garder (0..1), le reste est masqué ; clear = oublier la personne suivie
  plan(now, asp) {
    const m = this.me, since = now - this.lastScan, T = SUIVI; let scan = false;
    if (!m) scan = since >= T.scanLost; else if (this.badSince && now - this.badSince > T.badMs) scan = since >= T.scanLost; else if (this.free) scan = since >= T.scanFree; else if (this.doubtAt && now - this.doubtAt > T.scanDoubt) scan = since >= T.scanDoubt;
    if (scan) { this.lastScan = now; this.wide = !this.wide; return { scan: true, wide: !this.wide }; }      // une fois le milieu de l'image (mieux vu), une fois tout
    if (!m) return { skip: true };
    const w = (this.tight ? T.tight : T.side) * m.S, clear = this.clear; this.clear = false;
    return { band: [clamp((m.c.x - w) / asp, 0, 1), clamp((m.c.x + w) / asp, 0, 1)], clear };
  }
  same(q, now, k = 1) {
    const m = this.me, dt = clamp((now - m.t) / 1000, 0.02, 1), d = hyp(q.c.x - m.c.x, (q.c.y - m.c.y) * 1.5) / m.S, r = Math.max(q.S / m.S, m.S / q.S);
    if (m.up > 0.75 && q.up < 0.5) return false;      // le joueur était debout, celui-ci est allongé
    if (Math.abs(q.floor - m.floor) > SUIVI.depth * m.S) return false;      // les pieds bien plus haut ou plus bas dans l'image : quelqu'un devant ou derrière lui
    return d < Math.min(2, SUIVI.jump + SUIVI.speed * Math.max(0, dt - 0.03) * 0.5) * k && r < SUIVI.ratio;
  }
  keep(q, t) { const m = this.me; q.t = t; if (m) { q.S = m.S + (q.S - m.S) * 0.25; q.floor = m.floor + (q.floor - m.floor) * clamp((t - m.t) / 1500, 0, 0.3); } this.me = q; this.badSince = 0; if (!q.idle) this.doubtAt = 0; else this.doubtAt ||= t; }
  // résultat du suivi d'une seule personne : vrai si c'est bien le joueur
  one(pts, t, asp) {
    if (!this.me) return false; const q = pts && portrait(pts, asp);
    if (q && this.same(q, t)) { this.keep(q, t); this.tight = false; return true; }
    this.badSince ||= t; return false;
  }
  // résultat d'une recherche : liste de personnes. Renvoie le numéro du joueur, ou -1
  many(list, t, asp) {
    const T = SUIVI, L = list.map((p, i) => ({ ...portrait(p, asp), i })), top = L.filter(q => q.score > 0.012).sort((a, b) => b.score - a.score)[0]; let mine = null;
    if (this.me) { let bs = 1e9; for (const q of L) { const d = hyp(q.c.x - this.me.c.x, q.c.y - this.me.c.y) / this.me.S + 2 * Math.abs(Math.log(q.S / this.me.S)); if (d < bs && (this.badSince ? this.same(q, t, 1.6) : d < 0.9)) {      // suivi en cours : la recherche ne sert qu'à comparer, elle ne déplace pas le joueur
        bs = d; mine = q; } } }
    if (mine) {
      const k = this.free ? T.better : mine.idle && !top?.idle ? T.betterSeat : T.betterPlay, r = top && top !== mine && top.score > mine.score * k ? top : null;
      if (r && this.rival && hyp(r.c.x - this.rival.c.x, r.c.y - this.rival.c.y) < 1.5 * r.S) return this.take(r, t);      // mieux placé deux fois de suite : il prend la main
      this.rival = r; if (this.badSince) { this.clear = this.tight = true; } this.keep(mine, t); return mine.i;
    }
    if (this.me && t - this.me.t < (this.free ? T.lostFree : T.lostPlay)) return -1;
    // en pleine partie, on attend le retour du joueur plutôt que de prendre quelqu'un d'assis
    if (this.me && !this.free && (!top || top.idle) && t - this.me.t < T.lostSeat) return -1;
    if (!top) { this.me = null; return -1; } return this.take(top, t);
  }
  take(q, t) { this.me = null; this.who++; this.rival = null; this.doubtAt = 0; this.clear = this.tight = true; this.keep(q, t); return q.i; }
}
