// Encouragements des Grands : la foule acclame, applaudit et relance le joueur. Sons du dossier sons/ (voir creer_sons.py).
const FILES = ['ouais1', 'ouais2', 'ovation', 'bravo', 'allez', 'he', 'oh', 'wouh', 'corne'];
// genre : sons possibles, volume, priorité (un son plus fort coupe le silence imposé entre deux encouragements)
const KINDS = {
  he: [['he'], 0.36, 0], bravo: [['bravo'], 0.39, 1], allez: [['allez'], 0.39, 1], oh: [['oh'], 0.39, 1],
  ouais: [['ouais1', 'ouais2'], 0.45, 2], wouh: [['wouh'], 0.42, 2], corne: [['corne'], 0.33, 3], ovation: [['ovation'], 0.55, 4],
};
export class Hype {
  constructor(sound) { this.s = sound; this.buf = {}; this.until = 0; this.prio = 0; this.n = 0; this.log = []; }
  load() {
    if (this.loading || !this.s.ctx) return this.loading; const c = this.s.ctx;
    return this.loading = Promise.all(FILES.map(f => fetch(`sons/${f}.wav`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { this.buf[f] = b; }).catch(() => console.warn('Son introuvable :', f))));
  }
  // renvoie vrai si le son part. Deux encouragements ne se chevauchent pas, sauf si le nouveau compte davantage.
  play(kind, { at = 0 } = {}) {
    const c = this.s.ctx; if (!c) return false; const [names, vol, prio] = KINDS[kind], now = c.currentTime;
    if (now < this.until && prio <= this.prio) return false;
    const b = this.buf[names[this.n++ % names.length]]; if (!b) return false;
    if (this.src && now < this.until) { const g = this.g; g.gain.setTargetAtTime(0, now, 0.08); }
    const src = this.src = c.createBufferSource(), g = this.g = c.createGain(); src.buffer = b; src.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = vol; src.connect(g); g.connect(this.s.master); src.start(now + at);
    this.until = now + at + b.duration * 0.8; this.prio = prio; this.last = now; this.log.push(kind); if (this.log.length > 200) this.log.shift(); return true;
  }
  stop() { if (this.src && this.s.ctx.currentTime < this.until) this.g.gain.setTargetAtTime(0, this.s.ctx.currentTime, 0.1); this.until = 0; }
}
