// Jeu 3 : Le verger magique — trancher les fruits en balayant les bras. Attention à la vieille chaussette (beurk !).
import { GameScene } from './base.js';
import { gameById } from '../games.js';
import { emojiSprite, drawEmojiDepth } from '../draw.js';
import { rand, pick } from '../fx.js';

const FRUITS = [
  { e: '🍎', c: '#E63946' }, { e: '🍊', c: '#FB8500' }, { e: '🍉', c: '#EF476F' }, { e: '🍌', c: '#FFD166' },
  { e: '🍓', c: '#D62828' }, { e: '🍐', c: '#A7C957' }, { e: '🍇', c: '#7B2CBF' }, { e: '🍑', c: '#FF9F80' },
];

function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let k = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  k = Math.max(0, Math.min(1, k));
  return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
}

export class OrchardScene extends GameScene {
  constructor(app) { super(app, gameById('orchard')); this.duration = 75; }

  start() {
    this.items = []; this.halves = []; this.trails = {}; this.spawnT = 1.0; this.recent = [];
    this.host = 'ourson';
    this.app.say('orchard_intro');
  }

  launch() {
    const { W, H } = this.app, b = this.app.body;
    const g = H * 0.6, r = H * 0.075;
    const sm = b.shoulderMid();
    const cx = sm ? sm.x : W / 2;
    const x = Math.max(W * 0.15, Math.min(W * 0.85, cx + rand(-1, 1) * Math.max(W * 0.25, b.sw * 2.5)));
    const apex = H * rand(0.15, 0.42);
    const vy = -Math.sqrt(2 * g * (H + r - apex));
    const sock = this.elapsed > 6 && Math.random() < 0.14;
    const f = sock ? { e: '🧦', c: '#8BC34A' } : pick(FRUITS);
    this.items.push({ ...f, sock, x, y: H + r, vx: (W / 2 - x) * rand(0.05, 0.25), vy, g, r, rot: rand(0, 6), vr: rand(-2, 2), age: 0, s: 0.45, tApex: -vy / g });
  }

  step(dt) {
    const app = this.app, { H } = app;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.launch();
      if (Math.random() < 0.3) this.launch();
      this.spawnT = rand(1.0, 1.7);
    }
    // traînées des mains
    const hands = app.body.hands();
    for (const h of hands) {
      const tr = this.trails[h.key] || (this.trails[h.key] = []);
      tr.push({ x: h.x, y: h.y, t: this.t });
    }
    for (const k in this.trails) this.trails[k] = this.trails[k].filter(p => this.t - p.t < 0.18);

    for (const f of this.items) {
      f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      // le fruit est lancé de loin : il grossit en approchant (taille normale au sommet)
      f.age += dt; f.s = Math.max(0.2, Math.min(1.35, 0.45 + 0.55 * f.age / f.tApex));
      if (f.done) continue;
      for (const h of hands) {
        if (h.speed < 120) continue;
        if (f.s > 0.6 && distSeg(f.x, f.y, h.px, h.py, h.x, h.y) < f.r * f.s + h.r * 0.5) { f.sock ? this.yuck(f, h) : this.slice(f, h); break; }
      }
    }
    this.items = this.items.filter(f => !(f.done && !f.sock) && !(f.vy > 0 && f.y > H + f.r * 2));
    for (const p of this.halves) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.s = Math.min(1.7, p.s + dt * 0.5); }
    this.halves = this.halves.filter(p => p.y < H + p.r * 2);
  }

  slice(f, h) {
    const app = this.app;
    f.done = true; this.score++;
    const a = Math.atan2(h.vy, h.vx), nx = -Math.sin(a), ny = Math.cos(a);
    for (const side of [0, 1]) {
      const s = side ? 1 : -1;
      this.halves.push({ e: f.e, x: f.x, y: f.y, r: f.r, s: f.s, cut: a, rot: f.rot, vr: s * rand(2, 5), vx: f.vx * 0.3 + nx * s * 220, vy: Math.min(f.vy, 0) * 0.3 + ny * s * 220 - 120, g: f.g * 1.4, side });
    }
    app.fx.burst(f.x, f.y, { n: 22, colors: [f.c, f.c, '#fff'], speed: 480, size: 8 * f.s, gravity: 900, grow: 1.5 });
    app.fx.stain(f.x, f.y, f.c, f.r * 1.1);
    app.sound.splat(); app.sound.whoosh();
    this.recent.push(this.t);
    this.recent = this.recent.filter(t => this.t - t < 1.3);
    if (this.recent.length >= 3) {
      this.recent = [];
      app.fx.text(f.x, f.y - f.r, 'Génial !', { size: app.H * 0.08, color: '#FFD23F' });
      app.sound.sparkle(); app.say('orchard_combo', { key: 'combo', gap: 3 });
      this.cheer('Génial !');
    } else if (this.score % 7 === 0) {
      app.say('orchard_enc', { key: 'enc', gap: 5 });
      this.cheer();
    }
  }

  yuck(f, h) {
    const app = this.app;
    f.done = true;
    f.vx = (h.vx || 1) * 0.8 + Math.sign(h.vx || 1) * 400; f.vy = -500; f.vr = 12;
    app.sound.prout();
    app.say('orchard_sock', { key: 'sock', gap: 3 });
    app.fx.burst(f.x, f.y, { n: 8, emoji: ['💨'], speed: 200, size: 12, gravity: -80, life: 1.2 });
    app.fx.burst(f.x, f.y, { n: 14, colors: ['#9ACD32', '#B5E61D', '#7CB342'], speed: 250, size: 10, gravity: -40, life: 1.2 });
    const c = this.buddy('ourson');
    c.do('holdNose', 2); c.talk('Beurk !', 2);
  }

  render(ctx) {
    // traînées lumineuses
    for (const k in this.trails) {
      const tr = this.trails[k];
      if (tr.length < 2) continue;
      for (let i = 1; i < tr.length; i++) {
        const a = i / tr.length;
        ctx.strokeStyle = `rgba(255,255,255,${a * 0.9})`; ctx.lineWidth = 6 + a * 18; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
      }
    }
    for (const f of this.items) drawEmojiDepth(ctx, f.e, f.x, f.y, f.r * 2 * f.s, f.rot, Math.min(1, 0.4 + f.s));
    for (const p of this.halves) {
      const size = p.r * 2 * p.s, c = emojiSprite(p.e, size), w = c.width * size / c.s;
      ctx.save();
      ctx.shadowColor = 'rgba(20,10,40,.4)'; ctx.shadowBlur = size * 0.15; ctx.shadowOffsetY = size * 0.12;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.cut + p.rot * 0.3);
      ctx.beginPath(); ctx.rect(-w, p.side ? 0 : -w, w * 2, w); ctx.clip();
      ctx.rotate(-p.cut);
      ctx.rotate(p.rot - p.rot * 0.3);
      ctx.drawImage(c, -w / 2, -w / 2, w, w);
      ctx.restore();
    }
  }
}
