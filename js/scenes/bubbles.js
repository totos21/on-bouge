// Jeu 2 : La rivière aux bulles — éclater des bulles avec les mains, les pieds ou la tête.
import { GameScene } from './base.js';
import { gameById } from '../games.js';
import { drawEmoji } from '../draw.js';
import { rand, pick } from '../fx.js';


export class BubblesScene extends GameScene {
  constructor(app) { super(app, gameById('bubbles')); this.duration = 60; this.showFeet = true; }

  start() {
    this.bubbles = []; this.spawnT = 0.5; this.count = 0;
    const { W, H } = this.app;
    this.far = Array.from({ length: 22 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: H * rand(0.008, 0.022), v: H * rand(0.015, 0.04), ph: rand(0, 6), hue: rand(0, 360) }));
    this.host = 'lapine';
    this.app.say('bubbles_intro');
    this.buddies[1].kind = 'lapine';
  }

  // Les bulles arrivent de partout : des 4 bords, et aussi du fond de l'écran (elles grossissent en approchant)
  spawn() {
    const { W, H } = this.app, body = this.app.body;
    const sm = body.shoulderMid() || { x: W / 2, y: H * 0.45 };
    const sw = body.present ? body.sw : H * 0.15;
    const gold = ++this.count % 9 === 0;
    const r = H * rand(0.05, 0.085) * (gold ? 1.35 : 1);
    // un point à portée de l'enfant (mains, tête, mais aussi pieds)
    const tx = Math.max(W * 0.08, Math.min(W * 0.92, sm.x + rand(-2.4, 2.4) * sw));
    const ty = Math.max(H * 0.15, Math.min(H * 0.92, sm.y + rand(-1.6, 3.2) * sw));
    const roll = Math.random();
    let x, y, depth = false;
    if (roll < 0.17) { x = -r; y = rand(0.1, 0.95) * H; }
    else if (roll < 0.34) { x = W + r; y = rand(0.1, 0.95) * H; }
    else if (roll < 0.48) { x = rand(0.05, 0.95) * W; y = -r; }
    else if (roll < 0.62) { x = rand(0.05, 0.95) * W; y = H + r; }
    else { depth = true; x = tx + rand(-1, 1) * sw * 0.8; y = ty + rand(-1, 1) * sw * 0.8; }
    const sp = H * rand(0.09, 0.14) * (depth ? 0.25 : 1);
    const dx = tx - x, dy = ty - y, n = Math.hypot(dx, dy) || 1;
    this.bubbles.push({
      x, y, r, vx: dx / n * sp, vy: dy / n * sp, ph: Math.random() * 6, hue: rand(0, 360), gold, age: 0,
      depth, scale: depth ? 0.12 : 1,
    });
  }

  step(dt) {
    const app = this.app, { W, H } = app;
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.bubbles.length < 12) { this.spawn(); this.spawnT = rand(0.55, 1.0); }
    const hit = app.body.hitters;
    for (const b of this.bubbles) {
      b.age += dt;
      if (b.depth && b.scale < 1) b.scale = Math.min(1, b.scale + dt * 0.6);
      // flottement doux perpendiculaire à la trajectoire
      const n = Math.hypot(b.vx, b.vy) || 1, wob = Math.sin(this.t * 1.6 + b.ph) * H * 0.035;
      b.x += (b.vx - b.vy / n * wob) * dt;
      b.y += (b.vy + b.vx / n * wob) * dt;
      if (b.dead || b.scale < 0.6) continue;
      const rr = b.r * b.scale;
      for (const h of hit) {
        if (Math.hypot(h.x - b.x, h.y - b.y) < rr + h.r * 0.8) { this.pop(b, h); break; }
      }
    }
    const m = H * 0.2;
    this.bubbles = this.bubbles.filter(b => !b.dead && !(b.age > 2 && (b.x < -m || b.x > W + m || b.y < -m || b.y > H + m)) && b.age < 25);
  }

  pop(b, h) {
    const app = this.app;
    b.dead = true; this.score++;
    app.sound.pop(1.5 - (b.r / app.H) * 6 + Math.random() * 0.2);
    const col = `hsl(${b.hue},90%,70%)`;
    app.fx.burst(b.x, b.y, { n: 14, colors: [col, '#fff', '#CFF4FF'], speed: 380, size: 7, gravity: 400, grow: 1.5 });
    app.fx.ring(b.x, b.y, b.r, '#fff');
    if (Math.random() < 0.35) app.fx.text(b.x, b.y, 'POP !', { size: app.H * 0.05, color: col });
    if (b.gold) {
      app.sound.sparkle();
      app.fx.burst(b.x, b.y, { n: 30, colors: ['#FFD23F', '#fff'], shape: 'star', speed: 500, size: 10, gravity: 200 });
      app.say('bubbles_gold', { key: 'gold', gap: 4 });
      this.cheer('Magique !');
    } else if (h.kind === 'foot') {
      app.say('bubbles_foot', { key: 'foot', gap: 6 });
      this.cheer('Le pied !');
    } else if (h.kind === 'head') {
      app.say('bubbles_head', { key: 'head', gap: 6 });
      this.cheer('La tête !');
    } else if (this.score % 8 === 0) {
      app.say('bubbles_enc', { key: 'enc', gap: 5 });
      this.cheer();
    }
  }

  render(ctx) {
    // petites bulles lointaines (décor, on ne peut pas les toucher) : elles donnent de la profondeur
    const { W, H } = this.app;
    for (const f of this.far) {
      f.y -= f.v * (this.paused ? 0 : 1 / 60); f.x += Math.sin(this.t + f.ph) * 0.2;
      if (f.y < -10) { f.y = H + 10; f.x = Math.random() * W; }
      ctx.strokeStyle = `hsla(${f.hue},90%,85%,.45)`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
    }
    for (const b of this.bubbles) {
      const x = b.x, y = b.y, r = b.r * b.scale * (1 + Math.sin(this.t * 3 + b.ph) * 0.03);
      ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * b.scale;
      ctx.fillStyle = 'rgba(20,10,40,.12)'; ctx.beginPath(); ctx.ellipse(x + r * 0.15, y + r * 1.15, r * 0.7, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      if (b.gold) {
        g.addColorStop(0, 'rgba(255,250,200,.6)'); g.addColorStop(0.8, 'rgba(255,210,60,.45)'); g.addColorStop(1, 'rgba(255,170,0,.9)');
      } else {
        g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(0.75, `hsla(${b.hue},90%,75%,.18)`); g.addColorStop(1, `hsla(${b.hue + 40},90%,70%,.75)`);
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(2, r * 0.04); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, r * 0.72, Math.PI * 1.1, Math.PI * 1.35); ctx.stroke();
      if (b.gold) drawEmoji(ctx, '⭐', x, y, r * 0.8, Math.sin(this.t * 2) * 0.2);
      ctx.restore();
    }
  }
}
