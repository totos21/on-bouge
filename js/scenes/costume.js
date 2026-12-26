// Jeu 1 : La cabane aux déguisements — des déguisements suivent la tête, agiter les bras fait des étoiles.
import { GameScene } from './base.js';
import { gameById } from '../games.js';
import { drawEmoji } from '../draw.js';

const COSTUMES = [
  { id: 'explorer' },
  { id: 'puppy' },
  { id: 'crown' },
  { id: 'bunny' },
  { id: 'clown' },
  { id: 'star' },
];
const PER = 11;

export class CostumeScene extends GameScene {
  constructor(app) { super(app, gameById('costume')); this.duration = PER * COSTUMES.length; }

  start() {
    this.idx = -1; this.handCool = {};
    this.host = 'lapine';
    this.buddies[1].kind = 'lapine';
  }

  step(dt) {
    const app = this.app;
    const want = Math.min(COSTUMES.length - 1, Math.floor(this.elapsed / PER));
    if (want !== this.idx) {
      this.idx = want;
      app.sound.sparkle();
      app.say('costume_' + COSTUMES[want].id);
      const h = app.body.head();
      if (h) app.fx.burst(h.x, h.y - h.w * 0.6, { n: 30, colors: ['#FFD23F', '#FF8FB1', '#fff', '#B98AF0'], shape: 'star', speed: 420, size: 10, gravity: 200 });
      this.cheer(['Waouh !', 'Trop beau !', 'Hi hi !'][want % 3]);
    }
    // agiter les bras = étoiles
    for (const h of app.body.hands()) {
      this.handCool[h.key] = (this.handCool[h.key] || 0) - dt;
      if (h.speed > 650 && this.handCool[h.key] <= 0) {
        this.handCool[h.key] = 0.12;
        app.fx.burst(h.x, h.y, { n: 5, colors: ['#FFD23F', '#FFF4C2', '#FF8FB1', '#9BE7FF'], shape: 'star', speed: 260, size: 8, gravity: -60, drag: 2, life: 1.1, grow: 2.5 });
        this.score++;
        if (this.score % 25 === 0) { app.sound.sparkle(); this.cheer('Bravo !'); }
        else if (Math.random() < 0.3) app.sound.tick(2 + Math.random());
      }
    }
  }

  render(ctx) {
    const app = this.app, h = app.body.head();
    if (!h || this.idx < 0) return;
    const c = COSTUMES[this.idx].id, u = h.w, t = this.t;
    ctx.save();
    // ombre portée : le déguisement « décolle » de l'image
    ctx.shadowColor = 'rgba(20,10,40,.45)'; ctx.shadowBlur = u * 0.1; ctx.shadowOffsetX = u * 0.03; ctx.shadowOffsetY = u * 0.08;
    ctx.translate(h.x, h.y);
    ctx.rotate(h.angle);
    // position du nez dans le repère de la tête
    const dx = h.nose.x - h.x, dy = h.nose.y - h.y;
    const ca = Math.cos(h.angle), sa = Math.sin(h.angle);
    const nx = dx * ca + dy * sa, ny = -dx * sa + dy * ca;
    switch (c) {
      case 'explorer': {
        const y = -u * 0.56;
        ctx.fillStyle = '#C79A5B'; ctx.beginPath(); ctx.ellipse(0, y, u * 0.85, u * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#E2BE85'; ctx.beginPath(); ctx.ellipse(0, y - u * 0.05, u * 0.48, u * 0.45, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#6B4F2A'; ctx.fillRect(-u * 0.48, y - u * 0.16, u * 0.96, u * 0.11);
        drawEmoji(ctx, '🌼', u * 0.33, y - u * 0.12, u * 0.25);
        break;
      }
      case 'puppy': {
        ctx.fillStyle = '#8C5A2B';
        for (const sd of [-1, 1]) {
          ctx.save(); ctx.translate(sd * u * 0.55, -u * 0.4); ctx.rotate(-sd * (0.35 + Math.sin(t * 4) * 0.08));
          ctx.beginPath(); ctx.ellipse(0, u * 0.3, u * 0.2, u * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.ellipse(nx, ny, u * 0.12, u * 0.09, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(nx + u * 0.03, ny - u * 0.03, u * 0.025, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FF7A9A'; ctx.beginPath(); ctx.ellipse(nx, ny + u * 0.32 + Math.sin(t * 8) * u * 0.02, u * 0.08, u * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'crown': {
        drawEmoji(ctx, '👑', 0, -u * 0.85 + Math.sin(t * 3) * u * 0.03, u * 0.95);
        if (Math.random() < 0.15) { const a = Math.random() * Math.PI * 2; app.fx.burst(h.x + Math.cos(a) * u * 0.7, h.y - u * 0.5 + Math.sin(a) * u * 0.5, { n: 1, colors: ['#FFD23F', '#fff'], shape: 'star', speed: 30, gravity: -20, size: 7 }); }
        break;
      }
      case 'bunny': {
        for (const sd of [-1, 1]) {
          ctx.save(); ctx.translate(sd * u * 0.22, -u * 0.6); ctx.rotate(sd * (0.18 + Math.sin(t * 3 + sd) * 0.1));
          ctx.fillStyle = '#FBF6F9'; ctx.beginPath(); ctx.ellipse(0, -u * 0.45, u * 0.16, u * 0.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#E2D2DD'; ctx.lineWidth = u * 0.02; ctx.stroke();
          ctx.fillStyle = '#FFB8CF'; ctx.beginPath(); ctx.ellipse(0, -u * 0.42, u * 0.08, u * 0.38, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.ellipse(nx, ny, u * 0.07, u * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = u * 0.015;
        for (const sd of [-1, 1]) for (const k of [-1, 0, 1]) {
          ctx.beginPath(); ctx.moveTo(nx + sd * u * 0.1, ny + u * 0.05); ctx.lineTo(nx + sd * u * 0.42, ny + u * 0.05 + k * u * 0.08); ctx.stroke();
        }
        break;
      }
      case 'clown': {
        const cols = ['#FF5F6D', '#FFC93C', '#6CC36C', '#4CC9F0', '#B98AF0'];
        for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) {
          ctx.fillStyle = cols[i];
          ctx.beginPath(); ctx.arc(sd * (u * 0.48 + i * u * 0.05), -u * 0.45 + i * u * 0.12, u * 0.17, 0, Math.PI * 2); ctx.fill();
        }
        drawEmoji(ctx, '🎩', 0, -u * 0.85, u * 0.7, Math.sin(t * 2) * 0.1);
        const nr = u * (0.13 + Math.sin(t * 6) * 0.01);
        ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(nx - nr * 0.35, ny - nr * 0.35, nr * 0.3, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'star': {
        drawEmoji(ctx, '🕶️', 0, ny - u * 0.2, u * 0.85);
        for (let i = 0; i < 5; i++) {
          const a = t * 1.5 + i * Math.PI * 2 / 5;
          drawEmoji(ctx, '⭐', Math.cos(a) * u * 0.8, -u * 0.55 + Math.sin(a) * u * 0.25, u * 0.22);
        }
        break;
      }
    }
    ctx.restore();
  }
}
