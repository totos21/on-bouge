// Particules, confettis, textes qui s'envolent, taches de jus.
import { drawEmoji, label, starPath } from './draw.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export { rand, pick };

export class FX {
  constructor() { this.clear(); }
  clear() { this.p = []; this.texts = []; this.stains = []; this.rings = []; }

  burst(x, y, o = {}) {
    const n = o.n ?? 14;
    for (let i = 0; i < n; i++) {
      const a = o.spread != null ? (o.angle ?? 0) + (Math.random() - 0.5) * o.spread : Math.random() * Math.PI * 2;
      const sp = (o.speed ?? 300) * rand(0.35, 1.1);
      this.p.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.vy0 ?? 0),
        life: (o.life ?? 0.8) * rand(0.7, 1.3), age: 0,
        size: (o.size ?? 8) * rand(0.6, 1.4),
        color: pick(o.colors || ['#fff']), g: o.gravity ?? 500, drag: o.drag ?? 1.5,
        shape: o.shape || 'circle', emoji: o.emoji ? pick(o.emoji) : null,
        rot: Math.random() * 6, vr: rand(-6, 6), grow: o.grow ?? 0,
      });
    }
  }
  ring(x, y, r, color = '#fff') { this.rings.push({ x, y, r, color, age: 0, life: 0.45 }); }
  confetti(W, H, n = 140) {
    const colors = ['#FF5F6D', '#FFC93C', '#6CC36C', '#4CC9F0', '#B98AF0', '#FF9A3D'];
    for (let i = 0; i < n; i++) {
      this.p.push({
        x: rand(0, W), y: rand(-H * 0.4, -10), vx: rand(-60, 60), vy: rand(80, 260),
        life: rand(2.5, 4), age: 0, size: rand(8, 16), color: pick(colors), g: 120, drag: 0.4,
        shape: 'rect', rot: Math.random() * 6, vr: rand(-8, 8),
      });
    }
  }
  text(x, y, str, { color = '#fff', size = 48, life = 1.0, vy = -90 } = {}) {
    this.texts.push({ x, y, str, color, size, life, age: 0, vy });
  }
  stain(x, y, color, r) {
    const blobs = Array.from({ length: 7 }, () => ({ dx: rand(-1, 1) * r * 0.9, dy: rand(-1, 1) * r * 0.9, r: r * rand(0.25, 0.55) }));
    this.stains.push({ x, y, color, r, blobs, age: 0, life: 2.2 });
  }

  update(dt) {
    for (const p of this.p) {
      p.age += dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.p = this.p.filter(p => p.age < p.life);
    for (const t of this.texts) { t.age += dt; t.y += t.vy * dt; }
    this.texts = this.texts.filter(t => t.age < t.life);
    for (const s of this.stains) s.age += dt;
    this.stains = this.stains.filter(s => s.age < s.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter(r => r.age < r.life);
  }

  drawStains(ctx) {
    for (const s of this.stains) {
      ctx.save();
      ctx.globalAlpha = 0.55 * (1 - s.age / s.life);
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.6, 0, Math.PI * 2); ctx.fill();
      for (const b of s.blobs) { ctx.beginPath(); ctx.arc(s.x + b.dx, s.y + b.dy + s.age * 25, b.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }

  draw(ctx) {
    for (const r of this.rings) {
      const k = r.age / r.life;
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.6 + k * 0.9), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    for (const p of this.p) {
      const a = Math.min(1, (1 - p.age / p.life) * 2);
      const sz = Math.max(0.1, p.size * (1 + (p.grow || 0) * p.age / p.life)); // « grow » = la particule vient vers nous
      if (p.emoji) { drawEmoji(ctx, p.emoji, p.x, p.y, sz * 3, p.rot * 0.3, a); continue; }
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.color;
      if (p.shape === 'star') { starPath(ctx, p.x, p.y, sz, p.rot); ctx.fill(); }
      else if (p.shape === 'rect') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    for (const t of this.texts) {
      const k = t.age / t.life;
      const sc = k < 0.15 ? 0.6 + k / 0.15 * 0.4 : 1;
      label(ctx, t.str, t.x, t.y, t.size * sc, { color: t.color, alpha: k > 0.7 ? (1 - k) / 0.3 : 1 });
    }
  }
}
