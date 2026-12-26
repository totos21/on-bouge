// Squelette commun aux jeux : chrono visuel, score, pause si l'enfant sort du cadre, fin de partie.
import { drawEmoji, label, Buddy } from '../draw.js';
import { rand } from '../fx.js';
import { startTune } from '../tunes.js';

export class GameScene {
  constructor(app, meta) { this.app = app; this.meta = meta; this.duration = 60; this.showFeet = false; this.host = 'chiot'; }

  enter(params) {
    const { W, H } = this.app;
    this.t = 0; this.elapsed = 0; this.score = 0;
    this.ending = false; this.endTimer = 0; this.absent = 0; this.paused = false;
    this.hypeT = 9; this.still = 0; this.saidHalf = false; this.saidLast = false;
    const s = H * 0.26;
    this.buddies = [new Buddy('chiot', W * 0.07, H - 8, s), new Buddy('ourson', W * 0.93, H - 8, s, true)];
    this.start(params);
    if (this.ownMusic !== true) startTune(this.app.sound, this.meta.id);
  }
  exit() { this.app.sound.stopMusic(); }

  buddy(kind) { return this.buddies.find(b => b.kind === kind) || this.buddies[0]; }
  cheer(text) {
    for (const b of this.buddies) b.do('cheer', 1.0);
    if (text && this.buddies.length) this.buddies[Math.floor(Math.random() * this.buddies.length)].talk(text, 1.4);
  }

  progress() { return Math.min(1, this.elapsed / this.duration); }
  isDone() { return this.elapsed >= this.duration; }

  update(dt) {
    const app = this.app;
    this.t += dt;
    // place les copains (si la fenêtre change de taille)
    const s = app.H * 0.26;
    if (this.buddies[0]) { this.buddies[0].x = app.W * 0.07; this.buddies[0].y = app.H - 8; this.buddies[0].size = s; }
    if (this.buddies[1]) { this.buddies[1].x = app.W * 0.93; this.buddies[1].y = app.H - 8; this.buddies[1].size = s; }

    const here = app.body.isHere() || !app.body.tracking;
    this.absent = here ? 0 : this.absent + dt;
    const was = this.paused;
    this.paused = this.absent > 1.2 && !this.ending;
    if (this.paused && !was) { this.onPause?.(); app.say('absent', { key: 'absent', gap: 8 }); }
    if (!this.paused && was) this.onResume?.();

    if (!this.paused) {
      if (!this.ending) this.elapsed += dt;
      this.step(dt);
      if (!this.ending && this.coach !== false) this.coachStep(dt);
    }
    for (const b of this.buddies) b.update(dt);

    if (!this.ending && this.isDone()) {
      this.ending = true; this.endTimer = 0;
      this.onEnd?.();
      app.sound.stopMusic(); app.sound.fanfare();
      app.say(this.meta.id + '_end');
      for (const b of this.buddies) b.do('jump', 2.5);
    }
    if (this.ending) {
      this.endTimer += dt;
      if (this.endTimer > 2.4) app.go('reward', { game: this.meta.id, score: this.score });
    }
  }

  // Les copains encouragent l'enfant à se donner à fond : encouragements réguliers, relance si elle bouge peu,
  // la moitié du parcours et le dernier effort. Jamais par-dessus une autre phrase.
  coachStep(dt) {
    const app = this.app, v = app.voice;
    const kinds = this.buddies.map(b => b.kind);
    const who = kinds.length ? kinds[Math.floor(Math.random() * kinds.length)] : this.host;
    const left = this.duration - this.elapsed;
    if (!this.saidHalf && this.elapsed > this.duration / 2 && !v.isBusy()) this.saidHalf = app.say('half', { interrupt: false });
    if (!this.saidLast && left < 10 && left > 4 && !v.isBusy()) this.saidLast = app.say('last10', { interrupt: false });
    this.hypeT -= dt;
    if (this.hypeT <= 0 && !v.isBusy()) {
      if (app.say('hype_' + who, { who, interrupt: false })) this.hypeT = rand(11, 16);
    }
    if (this.nudge !== false && app.body.tracking) {
      this.still = app.body.motion < 0.4 ? this.still + dt : 0;
      if (this.still > 5 && !v.isBusy() && app.say('nudge_' + who, { who, interrupt: false, key: 'nudge', gap: 12 })) this.still = 0;
    }
  }

  draw(ctx) {
    const app = this.app;
    if (this.drawBackground) this.drawBackground(ctx); else app.drawCamera(ctx);
    app.fx.drawStains(ctx);
    this.render(ctx);
    app.fx.draw(ctx);
    for (const b of this.buddies) b.draw(ctx);
    if (this.showHands !== false) app.drawHands(ctx, { feet: this.showFeet });
    this.renderTop?.(ctx);
    this.drawHUD(ctx);
    if (this.paused) {
      ctx.fillStyle = 'rgba(30,15,70,.55)'; ctx.fillRect(0, 0, app.W, app.H);
      drawEmoji(ctx, '👋', app.W / 2, app.H * 0.42, app.H * 0.2, Math.sin(this.t * 6) * 0.3);
      label(ctx, 'Viens devant la caméra !', app.W / 2, app.H * 0.62, app.H * 0.07);
    }
    if (this.ending) {
      const k = Math.min(1, this.endTimer / 0.4);
      label(ctx, 'Bravo !', app.W / 2, app.H * 0.45, app.H * 0.16 * (0.5 + 0.5 * k) * (1 + Math.sin(this.endTimer * 8) * 0.03), { color: '#FFD23F' });
    }
  }

  drawHUD(ctx) {
    const { W, H } = this.app;
    const u = Math.max(40, H * 0.07);
    // bouton maison (souris)
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.roundRect(16, 16, u * 1.2, u * 1.2, u * 0.3); ctx.fill();
    drawEmoji(ctx, '🏠', 16 + u * 0.6, 16 + u * 0.6, u * 0.8);
    // chemin du soleil = temps restant
    const x0 = W * 0.3, x1 = W * 0.7, y = 16 + u * 0.6, p = this.progress();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = u * 0.35;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.strokeStyle = '#FFC93C'; ctx.lineWidth = u * 0.22;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * p, y); ctx.stroke();
    drawEmoji(ctx, '🏁', x1 + u * 0.3, y - u * 0.1, u * 0.8);
    drawEmoji(ctx, '☀️', x0 + (x1 - x0) * p, y, u * 0.9, this.t * 0.8);
    // score
    const sw = u * 2.6;
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.roundRect(W - sw - 16, 16, sw, u * 1.2, u * 0.6); ctx.fill();
    drawEmoji(ctx, this.meta.scoreIcon, W - sw - 16 + u * 0.65, 16 + u * 0.6, u * 0.8);
    label(ctx, String(this.score), W - 16 - sw * 0.38, 16 + u * 0.63, u * 0.75, { color: '#3a2a5a', stroke: null });
    if (!this.app.body.tracking) label(ctx, 'Mode souris : la caméra n’est pas prête', W / 2, H - 24, 18, { color: '#fff' });
  }

  onClick(x, y) {
    const u = Math.max(40, this.app.H * 0.07);
    if (x < 16 + u * 1.2 && y < 16 + u * 1.2) this.app.go('map');
    else this.click?.(x, y);
  }
}
