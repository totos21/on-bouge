// Squelette d'un jeu des Grands : consignes, décompte, partie, pause, résultats et record.
import { V, C } from './engine.js';
import { txt, panel, thumb, HoldButton, cursors, splash, INK } from './hud.js';
import { drawEmoji } from '../draw.js';
import { startBeat, sfx } from './beat.js';
import { teenGame, best, champion, record, player } from './list.js';

export class TeenGame {
  constructor(app, id) { this.app = app; this.id = id; this.meta = teenGame(id); this.three = true; this.rig = app.rig; this.stage = app.stage; }
  get how() { return this.meta.how; }
  get recId() { return this.id; }      // sous quel nom le record est gardé

  enter(params = {}) {
    const app = this.app;
    this.params = params; this.t = 0; this.time = 0; this.score = 0; this.shown = 0; this.combo = 0; this.phase = 'count'; this.phaseT = 0;
    this.absent = 0; this.paused = false; this.words = []; this.banner = null; this.resultT = 0;
    this.sfx = sfx(app.sound); app.hype.load(); this.quiet = 0; this.calls = 0; this.rig.reset();
    this.world?.dispose();
    this.build(params);
    startBeat(app.sound, this.id);
    this.countLen = 7; this.lastBeep = 9;
    this.bAgain = new HoldButton({ text: 'Rejouer', icon: '🔁', fill: C.yellow, onPress: () => app.go(this.id, this.params) });
    this.bMenu = new HoldButton({ text: 'Menu', icon: '🕹️', fill: '#fff', onPress: () => app.go('arcade') });
  }
  exit() { this.app.hype.stop(); this.app.sound.stopMusic(); this.world?.dispose(); this.world = null; }

  // ---- outils pour les jeux ----
  // la foule réagit ; si rien ne s'est passé depuis un moment, elle relance le joueur
  hype(kind, o) { if (this.app.hype.play(kind, o)) this.quiet = 0; }
  get cheerable() { return true; }      // faux quand la foule doit se taire (départ d'une course…)
  encourage(dt) { this.quiet += this.cheerable ? dt : 0; if (this.quiet > 14) { this.quiet = 0; this.hype(['allez', 'bravo', 'ouais'][this.calls++ % 3]); } }
  pt(p) { return this.stage.project(this.world, p); }
  // mot de BD qui jaillit à un endroit de la scène (ou de l'écran)
  word(s, at, { color = C.yellow, size = 0.07, burst = null, life = 0.8 } = {}) {
    const p = at?.isVector3 ? this.pt(at) : at || { x: this.app.W / 2, y: this.app.H * 0.35 };
    this.words.push({ s, x: p.x, y: p.y, color, size: size * this.app.H, burst, t: 0, life, rot: (Math.random() - 0.5) * 0.25 });
    if (this.words.length > 14) this.words.shift();
  }
  say(s, color = C.yellow, dur = 1.4) { this.banner = { s, color, t: 0, dur }; }
  points(n, at, o = {}) { this.score += Math.round(n); if (at) this.word('+' + Math.round(n), at, { size: 0.045, color: '#fff', ...o }); }
  over(win, title, detail = '') {
    if (this.phase !== 'play') return;
    this.phase = 'end'; this.phaseT = 0; this.win = win; this.title = title; this.detail = detail;
    this.score = Math.max(0, Math.round(this.score));
    const prev = best(this.app.store, this.recId);
    this.isRecord = record(this.app.store, this.recId, this.score) && this.score > 0; this.prev = prev;
    this.app.save(); this.app.sound.stopMusic(); win ? this.sfx.win() : this.sfx.lose(); this.hype(win ? 'ovation' : 'bravo', { at: win ? 0.25 : 1 });
    if (win) this.app.fx.confetti(this.app.W, this.app.H, 120);
  }

  update(dt) {
    const app = this.app, b = app.body;
    this.t += dt; this.phaseT += dt;
    this.rig.calibrating = this.phase === 'count';
    this.rig.update(dt, b, app.W, app.H);
    const here = b.isHere() || !b.tracking || this.rig.keys.size > 0;
    this.absent = here ? 0 : this.absent + dt;
    this.paused = this.phase === 'play' && this.absent > 1.2;
    if (this.phase === 'count') {
      if (this.rig.ev.tap && this.phaseT < this.countLen - 3) this.phaseT = this.countLen - 3;
      // le décompte attend que le joueur soit visible
      if (b.tracking && !b.present && !here) this.phaseT = Math.min(this.phaseT, this.countLen - 3.01);
      const left = Math.ceil(this.countLen - this.phaseT);
      if (left <= 3 && left !== this.lastBeep && left > 0) { this.lastBeep = left; this.sfx.beep(false); }
      this.idle?.(dt);
      if (this.phaseT >= this.countLen) { this.phase = 'play'; this.sfx.beep(true); this.say('C’est parti !'); this.hype('ouais'); this.begin?.(); }
    } else if (this.phase === 'play') { if (!this.paused) { this.time += dt; this.step(dt); this.encourage(dt); } }
    else {
      this.after?.(dt); this.resultT += dt;
      const on = this.resultT > 2; this.bAgain.on = this.bMenu.on = on;
      this.bAgain.update(dt, app); if (app.scene !== this) return;
      this.bMenu.update(dt, app); if (app.scene !== this) return;
    }
    this.shown += (this.score - this.shown) * Math.min(1, dt * 10);
    for (const w of this.words) w.t += dt;
    this.words = this.words.filter(w => w.t < w.life);
    if (this.banner && (this.banner.t += dt) > this.banner.dur) this.banner = null;
    this.world?.update(dt);
  }

  onClick(x, y) {
    const u = this.u;
    if (x < 16 + u * 1.3 && y < 16 + u * 1.3) { this.app.go('arcade'); return; }
    if (this.phase === 'end') { if (this.resultT > 0.5) this.bAgain.click(x, y) || this.bMenu.click(x, y); return; }
    this.rig.click(x, y, this.app.W, this.app.H);
  }
  get u() { return Math.max(34, Math.min(this.app.H * 0.065, this.app.W * 0.045)); }

  draw(c) {
    const { W, H } = this.app, u = this.u;
    if (this.phase === 'play') this.hud(c, W, H, u);
    for (const w of this.words) {
      const k = w.t / w.life, s = k < 0.15 ? 0.5 + k / 0.15 * 0.65 : 1.15 - Math.min(0.15, k * 0.3), a = k > 0.75 ? (1 - k) * 4 : 1;
      c.save(); c.globalAlpha = a; c.translate(w.x, w.y - (w.burst ? 0 : k * H * 0.06)); c.rotate(w.rot);
      if (w.burst) splash(c, 0, 0, w.size * 1.25 * s, w.burst);
      txt(c, w.s, 0, 0, w.size * s, { color: w.color }); c.restore();
    }
    this.app.fx.draw(c);
    if (this.banner) {
      const b = this.banner, k = Math.min(1, b.t / 0.15), a = Math.min(1, (b.dur - b.t) * 5);
      txt(c, b.s, W / 2, H * 0.24, H * 0.085 * (1.5 - 0.5 * k), { color: b.color, alpha: a * k, max: W * 0.8 });
    }
    if (this.phase === 'count') this.drawCount(c, W, H, u);
    if (this.phase === 'end') this.drawEnd(c, W, H, u);
    // retour au menu (souris)
    panel(c, 16, 16, u * 1.25, u * 1.25, { drop: 5, lw: 4 }); drawEmoji(c, '🕹️', 16 + u * 0.62, 16 + u * 0.62, u * 0.75);
    if (this.phase !== 'end') thumb(c, this.app, 18, H - W * 0.13 * 9 / 16 - 18, W * 0.13, this.rig.present);
    if (!this.app.body.tracking) txt(c, this.app.body.camOk ? 'La détection du corps se prépare…' : 'Pas de caméra : souris et clavier', W / 2, H - 20, 16, { body: true });
    if (this.paused) {
      c.fillStyle = 'rgba(27,20,48,.6)'; c.fillRect(0, 0, W, H);
      txt(c, 'Pause', W / 2, H * 0.42, H * 0.14, { color: C.yellow }); txt(c, 'Reviens devant la caméra', W / 2, H * 0.56, H * 0.05);
    }
  }
  drawCount(c, W, H, u) {
    const left = Math.ceil(this.countLen - this.phaseT), how = this.how;
    if (left > 3 || !this.phaseT) {
      const w = Math.min(W * 0.8, H * 1.15), rh = H * 0.12, h = rh * how.length + H * 0.17, x = (W - w) / 2, y = (H - h) / 2;
      panel(c, x, y, w, h, { skew: 0.03 });
      c.fillStyle = this.meta.color; c.fillRect(x + 14, y + 12, w - 32, H * 0.095);
      txt(c, this.heading || this.meta.title, W / 2, y + 14 + H * 0.047, H * 0.06);
      how.forEach(([e, s], i) => { const yy = y + H * 0.13 + rh * (i + 0.5); drawEmoji(c, e, x + rh * 0.8, yy, rh * 0.62); txt(c, s, x + rh * 1.5, yy, rh * 0.34, { color: INK, stroke: null, align: 'left', body: true, max: w - rh * 1.9 }); });
      if (this.app.body.tracking && !this.rig.present) txt(c, 'Place-toi devant la caméra', W / 2, y + h + H * 0.06, H * 0.045, { color: C.yellow });
    } else {
      const k = (this.countLen - this.phaseT) % 1;
      txt(c, String(left), W / 2, H * 0.45, H * (0.25 + 0.12 * k), { color: C.yellow });
      txt(c, 'Tiens-toi droit, face à l’écran', W / 2, H * 0.68, H * 0.045);
    }
  }
  drawEnd(c, W, H, u) {
    const k = Math.min(1, this.phaseT / 0.35), e = 1 - Math.pow(1 - k, 3), st = this.app.store;
    c.fillStyle = `rgba(27,20,48,${0.45 * e})`; c.fillRect(0, 0, W, H);
    const w = Math.min(W * 0.7, H * 1.0), h = H * 0.56, x = (W - w) / 2, y = H * 0.1 - (1 - e) * H * 0.7;
    panel(c, x, y, w, h, { fill: this.win ? C.yellow : '#fff', skew: 0.05, lw: 7, drop: 12 });
    txt(c, this.title, W / 2, y + h * 0.17, H * 0.1, { color: this.win ? '#fff' : C.red, max: w * 0.88 });
    if (this.detail) txt(c, this.detail, W / 2, y + h * 0.34, H * 0.036, { color: INK, stroke: null, body: true, max: w * 0.88 });
    const n = Math.round(this.score * Math.min(1, Math.max(0, this.phaseT - 0.4) / 0.9));
    txt(c, String(n), W / 2, y + h * 0.56, H * 0.15, { color: '#fff' });
    if (this.isRecord && this.phaseT > 1.3) txt(c, `Nouveau record pour ${player(st)} !`, W / 2, y + h * 0.77, H * 0.045 * (1 + Math.sin(this.t * 8) * 0.03), { color: C.pink, max: w * 0.9 });
    else if (!this.isRecord) txt(c, `Record de ${player(st)} : ${best(st, this.recId)}`, W / 2, y + h * 0.77, H * 0.036, { color: INK, stroke: null, body: true, max: w * 0.88 });
    const ch = champion(st, this.recId);
    if (ch) txt(c, `Meilleur score : ${ch.name}, ${ch.score}`, W / 2, y + h * 0.89, H * 0.03, { color: INK, stroke: null, body: true, max: w * 0.88 });
    const bw = Math.min(W * 0.3, H * 0.42), bh = H * 0.13;
    Object.assign(this.bAgain, { x: W / 2 - bw - 20, y: H * 0.76, w: bw, h: bh }); Object.assign(this.bMenu, { x: W / 2 + 20, y: H * 0.76, w: bw, h: bh });
    this.bAgain.draw(c); this.bMenu.draw(c); cursors(c, this.app, this.t);
  }
  drawScore(c, W, u, x = W - 24) { txt(c, String(Math.round(this.shown)), x, 16 + u * 0.65, u * 1.1, { align: 'right' }); }
  drawTime(c, W, u, left) { const low = left < 10; txt(c, String(Math.max(0, Math.ceil(left))), W / 2, 16 + u * 0.7, u * (low ? 1.45 + Math.sin(this.t * 12) * 0.08 : 1.3), { color: low ? C.red : '#fff' }); }
  hud(c, W, H, u) { this.drawScore(c, W, u); }
}
export { V, C };
