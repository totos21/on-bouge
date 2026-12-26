// Écran de victoire : 3 étoiles, un autocollant, et « Encore ! » ou « La carte ».
import { drawEmoji, label, drawStar, Buddy } from '../draw.js';
import { HoverButton } from '../ui.js';
import { gameById } from '../games.js';
import { startTune } from '../tunes.js';

export class RewardScene {
  constructor(app) { this.app = app; }

  enter({ game, score }) {
    const app = this.app;
    this.meta = gameById(game); this.score = score; this.t = 0; this.starsShown = 0;
    app.store.stickers[game] = (app.store.stickers[game] || 0) + 1;
    app.save();
    app.fx.confetti(app.W, app.H, 160);
    app.sound.fanfare(); startTune(app.sound, 'map', { delay: 1.4 });
    this.buddies = [new Buddy('chiot', 0, 0, 1), new Buddy('ourson', 0, 0, 1), new Buddy('lapine', 0, 0, 1)];
    app.say('reward');
    this.buddies.forEach(b => b.setBase('cheer'));
    this.again = new HoverButton({ icon: '🔁', text: 'Encore !', color: '#FF9A3D', onPress: () => app.go(game) });
    this.home = new HoverButton({ icon: '🗺️', text: 'La carte', color: '#7b5cff', onPress: () => app.go('map') });
    this.again.enabled = this.home.enabled = false;
  }
  exit() { this.app.sound.stopMusic(); }

  update(dt) {
    const app = this.app, { W, H } = app;
    this.t += dt;
    const times = [0.8, 1.3, 1.8];
    while (this.starsShown < 3 && this.t > times[this.starsShown]) {
      const x = W / 2 + (this.starsShown - 1) * H * 0.16, y = H * 0.66;
      app.sound.star(); app.fx.burst(x, y, { n: 18, colors: ['#FFD23F', '#fff'], shape: 'star', speed: 400, size: 9, gravity: 200 });
      this.starsShown++;
    }
    if (this.t > 2.2) this.again.enabled = this.home.enabled = true;
    const r = H * 0.11;
    Object.assign(this.again, { x: W * 0.2, y: H * 0.62, r });
    Object.assign(this.home, { x: W * 0.8, y: H * 0.62, r });
    this.again.update(dt, app); this.home.update(dt, app);
    this.buddies.forEach((b, k) => { b.x = W / 2 + (k - 1) * H * 0.22; b.y = H - 10; b.size = H * 0.18; b.update(dt); });
    if (Math.random() < dt * 1.5) app.fx.burst(Math.random() * W, Math.random() * H * 0.5, { n: 10, colors: ['#FFD23F', '#FF5F6D', '#4CC9F0', '#fff'], speed: 250, gravity: 150, shape: 'star', size: 6 });
  }

  onClick(x, y) { this.again.click(x, y) || this.home.click(x, y); }

  draw(ctx) {
    const app = this.app, { W, H } = app, t = this.t;
    const g = ctx.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, Math.max(W, H) * 0.7);
    g.addColorStop(0, '#FFE58A'); g.addColorStop(1, '#FF9A3D');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // rayons
    ctx.save(); ctx.translate(W / 2, H * 0.4); ctx.rotate(t * 0.15);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-W * 0.06, W); ctx.lineTo(W * 0.06, W); ctx.closePath(); ctx.fill(); }
    ctx.restore();

    label(ctx, 'Bravo !', W / 2, H * 0.12, H * 0.1, { color: '#fff', stroke: '#C2410C' });
    // autocollant qui arrive en grossissant
    const k = Math.min(1, t / 0.6), el = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 8) : 1;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(W / 2, H * 0.38, H * 0.15 * el, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = this.meta.color; ctx.stroke();
    drawEmoji(ctx, this.meta.sticker, W / 2, H * 0.38, H * 0.2 * el, Math.sin(t * 2) * 0.1);
    // score
    drawEmoji(ctx, this.meta.scoreIcon, W / 2 - H * 0.07, H * 0.53, H * 0.06);
    label(ctx, '× ' + this.score, W / 2 + H * 0.03, H * 0.535, H * 0.055, { color: '#fff', stroke: '#C2410C' });
    // étoiles
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * H * 0.16, y = H * 0.66;
      if (i < this.starsShown) drawStar(ctx, x, y, H * 0.065, { rot: Math.sin(t * 3 + i) * 0.15 });
      else drawStar(ctx, x, y, H * 0.065, { fill: 'rgba(255,255,255,.35)', stroke: null });
    }
    this.again.draw(ctx, t); this.home.draw(ctx, t);
    for (const b of this.buddies) b.draw(ctx);
    app.fx.draw(ctx);
    app.drawPaws(ctx);
  }
}
