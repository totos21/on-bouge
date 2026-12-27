// La carte d'aventure : un chemin avec 7 étapes. On choisit en gardant la main sur une image.
import { marker } from '../teens/hud.js';
import { drawEmoji, label, Buddy, drawStar } from '../draw.js';
import { GAMES } from '../games.js';
import { startTune } from '../tunes.js';

const STOPS = [[0.08, 0.7], [0.22, 0.41], [0.36, 0.7], [0.5, 0.41], [0.64, 0.7], [0.78, 0.41], [0.92, 0.7]];
const DECOR = [
  ['🌳', 0.05, 0.45, 0.08], ['🌲', 0.15, 0.63, 0.06], ['🌷', 0.21, 0.88, 0.05], ['🍄', 0.29, 0.6, 0.04],
  ['🌳', 0.36, 0.43, 0.08], ['🌻', 0.5, 0.88, 0.06], ['🌲', 0.57, 0.6, 0.05], ['🌼', 0.78, 0.89, 0.05],
  ['🌳', 0.65, 0.43, 0.08], ['🦋', 0.14, 0.27, 0.05], ['🌸', 0.02, 0.9, 0.05], ['🏰', 0.94, 0.42, 0.12],
];

export class MapScene {
  constructor(app) { this.app = app; this.t = 0; this.prog = GAMES.map(() => 0); }

  enter() {
    const { W, H } = this.app;
    this.t = 0; this.cool = 1.2; this.prog = GAMES.map(() => 0); this._ticks = GAMES.map(() => 0);
    this.clouds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.06 + Math.random() * 0.16, s: 0.6 + Math.random() * 0.6, v: 0.004 + Math.random() * 0.01 }));
    const st = this.app.store.stickers;
    this.next = GAMES.findIndex(g => !st[g.id]);
    if (this.next < 0) this.next = (this.app.store.lastIndex ?? -1) + 1 >= GAMES.length ? 0 : (this.app.store.lastIndex ?? -1) + 1;
    this.buddies = [new Buddy('chiot', 0, 0, H * 0.2), new Buddy('ourson', 0, 0, H * 0.2), new Buddy('lapine', 0, 0, H * 0.2)];
    this.buddies[0].do('wave', 3);
    this.app.preloadTeens();      // moteur 3D des ballons et des bébés animaux
    startTune(this.app.sound, 'map');
    this.app.say('map_where', { key: 'map', gap: 25 });
  }
  exit() { this.app.sound.stopMusic(); }

  layout() {
    const { W, H } = this.app;
    const r = Math.min(W * 0.052, H * 0.09);
    return GAMES.map((g, i) => ({ g, i, x: STOPS[i][0] * W, y: STOPS[i][1] * H, r }));
  }

  choose(i) {
    const g = GAMES[i];
    this.app.store.lastIndex = i; this.app.save();
    this.app.sound.sparkle();
    this.app.say('go_' + g.id);
    this.app.goKid(g.id);
  }

  update(dt) {
    const app = this.app;
    this.t += dt; this.cool -= dt;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x > 1.15) c.x = -0.15; }
    const stops = this.layout();
    const hands = app.body.hands();
    for (const s of stops) {
      const inside = this.cool <= 0 && hands.some(h => Math.hypot(h.x - s.x, h.y - s.y) < s.r * 1.15);
      if (inside) {
        this.prog[s.i] += dt / 1.6;
        const k = Math.floor(this.prog[s.i] * 5);
        if (k !== this._ticks[s.i]) { this._ticks[s.i] = k; app.sound.tick(1 + k * 0.15); }
        if (this.prog[s.i] >= 1) { this.choose(s.i); return; }
      } else {
        this.prog[s.i] = Math.max(0, this.prog[s.i] - dt * 2);
        this._ticks[s.i] = Math.floor(this.prog[s.i] * 5);
      }
    }
    // les copains attendent à côté de l'étape suivante
    const n = stops[this.next], H = app.H;
    const dir = n.x > app.W * 0.6 ? -1 : 1;
    this.buddies.forEach((b, k) => {
      b.size = H * 0.17;
      const tx = n.x + dir * (n.r * 1.6 + k * b.size * 0.55), ty = n.y + n.r * 0.95 + (k % 2) * 6;
      b.flip = dir < 0;
      b.x += (tx - b.x) * Math.min(1, dt * 3); b.y += (ty - b.y) * Math.min(1, dt * 3);
      if (Math.random() < dt * 0.25) b.do(['wave', 'jump', 'cheer'][Math.floor(Math.random() * 3)], 1.2);
      b.update(dt);
    });
  }

  onClick(x, y) {
    const { W } = this.app;
    if (x > W - 80 && y < 80) { this.app.showSettings(); return; }
    if (x > W - 140 && y < 80) { this.app.go('home'); return; }
    for (const s of this.layout()) if (Math.hypot(x - s.x, y - s.y) < s.r * 1.15) { this.choose(s.i); return; }
  }

  draw(ctx) {
    const app = this.app, { W, H } = app, t = this.t;
    // ciel
    let g = ctx.createLinearGradient(0, 0, 0, H * 0.5);
    g.addColorStop(0, '#6EC6FF'); g.addColorStop(1, '#BDE8FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // soleil
    ctx.save(); ctx.translate(W * 0.08, H * 0.12); ctx.rotate(t * 0.2);
    ctx.fillStyle = 'rgba(255,220,80,.35)';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillRect(-6, H * 0.06, 12, H * 0.05); }
    ctx.restore();
    ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(W * 0.08, H * 0.12, H * 0.06, 0, Math.PI * 2); ctx.fill();
    // nuages
    for (const c of this.clouds) drawEmoji(ctx, '☁️', c.x * W, c.y * H, H * 0.1 * c.s);
    // collines
    const hill = (y0, amp, col, ph) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y0 * H + Math.sin(x / W * 6 + ph) * amp * H);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    hill(0.32, 0.04, '#9BDB7A', 0.5);
    hill(0.42, 0.03, '#7CCB5E', 2.1);
    // chemin
    const stops = this.layout();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath(); ctx.moveTo(-20, stops[0].y + 40);
      ctx.lineTo(stops[0].x, stops[0].y);
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i];
        ctx.bezierCurveTo((a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y, b.x, b.y);
      }
      ctx.lineTo(W + 20, stops[stops.length - 1].y - 80);
    };
    path(); ctx.strokeStyle = '#D9B26F'; ctx.lineWidth = H * 0.075; ctx.stroke();
    path(); ctx.strokeStyle = '#F3D9A4'; ctx.lineWidth = H * 0.055; ctx.stroke();
    ctx.setLineDash([H * 0.02, H * 0.03]);
    path(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = H * 0.008; ctx.stroke();
    ctx.setLineDash([]);
    // décor
    for (const [e, x, y, s] of DECOR) drawEmoji(ctx, e, x * W, y * H + (e === '🦋' ? Math.sin(t * 2) * 10 : 0), s * H, e === '🦋' ? Math.sin(t * 3) * 0.2 : 0);
    // titre
    label(ctx, 'La grande aventure', W / 2, H * 0.08, Math.min(W * 0.045, H * 0.075), { color: '#FFF4C2' });
    // étapes
    for (const s of stops) {
      const st = app.store.stickers[s.g.id] || 0;
      const isNext = s.i === this.next;
      const bounce = isNext ? Math.sin(t * 4) * 6 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + s.r * 0.95, s.r * 0.9, s.r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.g.color; ctx.beginPath(); ctx.arc(s.x, s.y + bounce, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = s.r * 0.1; ctx.strokeStyle = '#fff'; ctx.stroke();
      if (this.prog[s.i] > 0) {
        ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = s.r * 0.18; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(s.x, s.y + bounce, s.r * 1.15, -Math.PI / 2, -Math.PI / 2 + this.prog[s.i] * Math.PI * 2); ctx.stroke();
      }
      drawEmoji(ctx, s.g.icon, s.x, s.y + bounce, s.r * 1.1, Math.sin(t * 2 + s.i) * 0.08);
      label(ctx, s.g.title, s.x, s.y + s.r * 1.45, Math.max(14, s.r * 0.22));
      if (st > 0) {
        drawEmoji(ctx, s.g.sticker, s.x + s.r * 0.8, s.y - s.r * 0.75 + bounce, s.r * 0.6);
        if (st > 1) label(ctx, '×' + st, s.x + s.r * 1.2, s.y - s.r * 0.4 + bounce, s.r * 0.25);
      }
      if (isNext) drawEmoji(ctx, '⬇️', s.x, s.y - s.r * 1.45 + Math.sin(t * 5) * 8, s.r * 0.5);
    }
    for (const b of this.buddies) b.draw(ctx);
    // petite vignette caméra pour se voir
    this._thumb(ctx);
    // engrenage réglages
    drawEmoji(ctx, '⚙️', W - 40, 40, 42);
    drawEmoji(ctx, '🚪', W - 100, 40, 42);
    app.drawPaws(ctx);
  }

  _thumb(ctx) {
    const app = this.app, { W, H } = app;
    if (!app.body.camOk || app.video.readyState < 2) return;
    const w = W * 0.15, h = w * 9 / 16, x = W - w - 20, y = 80;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.clip();
    ctx.translate(x + w, y); ctx.scale(-1, 1);
    const vw = app.video.videoWidth, vh = app.video.videoHeight, s = Math.max(w / vw, h / vh);
    ctx.drawImage(app.video, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); marker(ctx, app, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s);
    ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = app.body.present ? '#6CC36C' : '#fff';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
    if (!app.body.tracking) label(ctx, 'Détection en préparation…', x + w / 2, y + h + 16, 14);
  }
}
