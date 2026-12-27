// Jeu 5 : La descente en skate — Pistache roule sur le chemin. L'enfant va à gauche / à droite pour attraper
// les étoiles, saute par-dessus les troncs et se baisse sous les guirlandes. Une chute = « Oups ! », jamais perdu.
import { marker } from '../teens/hud.js';
import { GameScene } from './base.js';
import { gameById } from '../games.js';
import { drawEmoji, drawCharacter, label } from '../draw.js';
import { rand, pick } from '../fx.js';

const K = 7;            // force de la perspective
const JUMP = 1.2;       // durée d'un saut (s)
const SIDE = ['🌳', '🌲', '🌷', '🌻', '🍄', '🏡', '🌳', '🌼', '🌲', '🌸'];

export class SkateScene extends GameScene {
  constructor(app) { super(app, gameById('skate')); this.duration = 75; this.showHands = false; }

  start() {
    this.buddies = [];
    this.items = []; this.decor = []; this.traveled = 0; this.nextAt = 0.25; this.speed = 0.24;
    this.lane = 0; this.laneX = 0; this.jumpT = -1; this.duckT = 0; this.tumble = -1;
    this.base = null; this.armed = true; this.sinceObstacle = 0; this.lastStarLane = 0; this._jumpReq = false;
    this.bubble = null;
    for (let i = 0; i < 16; i++) this.decor.push(this.mkDecor(Math.random() * 1.2));
    this.host = 'chiot'; this.nudge = false;
    this.app.say('skate_intro');
  }

  mkDecor(z) { return { z, side: Math.random() < 0.5 ? -1 : 1, e: pick(SIDE), off: rand(0.3, 1.6) }; }

  proj(z) {
    const H = this.app.H, hy = H * 0.36, by = H * 0.93;
    const p = 1 / (1 + Math.max(-0.1, z) * K);
    return { p, y: hy + (by - hy) * p };
  }
  lx(l, p) { return this.app.W / 2 + l * this.app.W * 0.23 * p; }
  jumpH() { return this.jumpT >= 0 ? Math.sin(Math.PI * Math.min(1, this.jumpT / JUMP)) : 0; }

  // ---- lecture du corps ----
  controls(dt) {
    const app = this.app, b = app.body, { W, H } = app;
    const sm = b.shoulderMid();
    let jumpNow = false, duck = false;
    if (b.present && sm) {
      const rel = (sm.x - W / 2) / W, th = 0.09, hy = 0.025;
      if (this.lane === 0) { if (rel < -th) this.lane = -1; else if (rel > th) this.lane = 1; }
      else if (this.lane === -1) { if (rel > th) this.lane = 1; else if (rel > -th + hy) this.lane = 0; }
      else { if (rel < -th) this.lane = -1; else if (rel < th - hy) this.lane = 0; }
      if (this.base == null) this.base = sm.y;
      const dev = sm.y - this.base;
      if (Math.abs(dev) < b.sw * 0.25) this.base += dev * Math.min(1, dt / 1.5);
      if (this.armed && -dev > b.sw * 0.28) { this.armed = false; jumpNow = true; }
      if (-dev < b.sw * 0.1) this.armed = true;
      duck = dev > b.sw * 0.55;
    } else {
      if (!sm) this.base = null;
      const m = b.hitters.find(h => h.mouse);
      if (m) { const rel = (m.x - W / 2) / W; this.lane = rel < -0.12 ? -1 : rel > 0.12 ? 1 : 0; duck = m.y > H * 0.85; }
    }
    if (jumpNow || this._jumpReq) this.jump();
    this._jumpReq = false;
    if (duck) this.duckT = 0.5;
  }
  jump() {
    if (this.jumpT < 0 || this.jumpT > JUMP * 0.8) { this.jumpT = 0; this.app.sound.boing(); }
  }
  onKey(k) { if (k === 'space') this._jumpReq = true; }
  click() { this._jumpReq = true; }

  spawnNext() {
    this.sinceObstacle++;
    if (this.elapsed > 7 && this.sinceObstacle >= 3 && Math.random() < 0.55) {
      this.items.push({ type: Math.random() < 0.5 ? 'log' : 'arch', z: 1.05, lane: 0 });
      this.sinceObstacle = 0;
      this.nextAt = this.traveled + 0.4;
    } else {
      const lanes = [-1, 0, 1].filter(l => l !== this.lastStarLane);
      const lane = pick(lanes), n = 4;
      for (let i = 0; i < n; i++) this.items.push({ type: 'star', z: 1.05 + i * 0.07, lane });
      this.lastStarLane = lane;
      this.nextAt = this.traveled + n * 0.07 + rand(0.12, 0.25);
    }
  }

  step(dt) {
    const app = this.app;
    this.controls(dt);
    if (this.jumpT >= 0) { this.jumpT += dt; if (this.jumpT > JUMP) this.jumpT = -1; }
    this.duckT = Math.max(0, this.duckT - dt);
    if (this.tumble >= 0) { this.tumble += dt; if (this.tumble > 0.8) this.tumble = -1; }
    this.laneX += (this.lane - this.laneX) * Math.min(1, dt * 8);
    if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }

    this.speed = 0.24 + 0.08 * this.progress();
    const dz = this.speed * (this.tumble >= 0 ? 0.4 : 1) * dt;
    this.traveled += dz;
    for (const it of this.items) it.z -= dz;
    for (const d of this.decor) { d.z -= dz; if (d.z < -0.08) Object.assign(d, this.mkDecor(1.2)); }
    if (this.traveled >= this.nextAt) this.spawnNext();

    for (const it of this.items) {
      if (it.done) continue;
      if (it.type === 'star') {
        if (it.z < 0.035 && it.z > -0.04 && Math.abs(this.laneX - it.lane) < 0.5) this.collect(it);
      } else {
        if (it.z < 0.6 && !it.cued) {
          it.cued = true;
          app.say(it.type === 'log' ? 'skate_jump' : 'skate_duck', { key: 'cue', gap: 1 });
        }
        if (it.z < 0.02) {
          it.done = true;
          const ok = it.type === 'log' ? this.jumpH() > 0.25 : this.duckT > 0;
          ok ? this.pass(it) : this.crash(it);
        }
      }
    }
    this.items = this.items.filter(it => it.z > -0.12 && !(it.type === 'star' && it.done));
  }

  playerPos() {
    const H = this.app.H;
    return { x: this.lx(this.laneX, 1), y: H * 0.93 - this.jumpH() * H * 0.22, s: H * 0.3 };
  }

  collect(it) {
    const app = this.app, p = this.playerPos();
    it.done = true; this.score++;
    app.sound.coin();
    app.fx.burst(p.x, p.y - p.s * 0.6, { n: 10, colors: ['#FFD23F', '#fff'], shape: 'star', speed: 300, size: 8, gravity: 300 });
    if (this.score % 12 === 0) app.say('skate_enc', { key: 'enc', gap: 5 });
  }
  pass(it) {
    const app = this.app, p = this.playerPos();
    this.score += 3;
    app.sound.sparkle();
    app.fx.text(p.x, p.y - p.s * 1.1, '+3', { size: app.H * 0.08, color: '#FFD23F' });
    app.fx.burst(p.x, p.y - p.s * 0.5, { n: 24, colors: ['#FFD23F', '#FF8FB1', '#4CC9F0', '#fff'], shape: 'star', speed: 420, size: 10, gravity: 250 });
    app.say(it.type === 'log' ? 'skate_log' : 'skate_arch');
    this.bubble = { text: it.type === 'log' ? 'Youpi !' : 'Ouf !', t: 1.3 };
  }
  crash(it) {
    const app = this.app, p = this.playerPos();
    this.tumble = 0;
    app.sound.boing(); app.sound.pouf();
    app.fx.burst(p.x, p.y - p.s * 0.4, { n: 16, colors: it.type === 'log' ? ['#8B5A2B', '#C68642', '#6CC36C'] : ['#FF5F6D', '#FFC93C', '#4CC9F0'], speed: 380, size: 9, gravity: 600 });
    app.say('skate_crash');
    this.bubble = { text: 'Oups !', t: 1.3 };
  }

  // ---- dessin ----
  drawBackground(ctx) {
    const { W, H } = this.app, hy = H * 0.36, t = this.t;
    let g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, '#6EC6FF'); g.addColorStop(1, '#D6F0FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy + 2);
    ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.13, H * 0.06, 0, Math.PI * 2); ctx.fill();
    drawEmoji(ctx, '☁️', ((t * 15) % (W + 200)) - 100, H * 0.1, H * 0.09);
    drawEmoji(ctx, '☁️', ((t * 9 + W * 0.6) % (W + 200)) - 100, H * 0.2, H * 0.07);
    // collines
    ctx.fillStyle = '#A8DE86'; ctx.beginPath(); ctx.moveTo(0, hy);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, hy - H * 0.05 - Math.sin(x / W * 7 + 1) * H * 0.03);
    ctx.lineTo(W, hy); ctx.closePath(); ctx.fill();
    // herbe avec bandes qui défilent
    ctx.fillStyle = '#7CCB5E'; ctx.fillRect(0, hy, W, H - hy);
    const band = 0.1, ph = this.traveled % band, k0 = Math.floor(this.traveled / band);
    ctx.fillStyle = '#8ED66F';
    for (let j = 0; j < 14; j++) {
      const z0 = j * band - ph, z1 = z0 + band;
      if ((k0 + j) % 2) continue;
      const y0 = this.proj(Math.max(-0.1, z0)).y, y1 = this.proj(z1).y;
      ctx.fillRect(0, y1, W, y0 - y1);
    }
    // route
    const far = this.proj(1.3), near = this.proj(-0.1);
    ctx.fillStyle = '#F3D9A4';
    ctx.beginPath();
    ctx.moveTo(this.lx(-1.6, near.p), near.y); ctx.lineTo(this.lx(1.6, near.p), near.y);
    ctx.lineTo(this.lx(1.6, far.p), far.y); ctx.lineTo(this.lx(-1.6, far.p), far.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#D9B26F'; ctx.lineWidth = 8;
    for (const s of [-1.6, 1.6]) { ctx.beginPath(); ctx.moveTo(this.lx(s, near.p), near.y); ctx.lineTo(this.lx(s, far.p), far.y); ctx.stroke(); }
    // pointillés entre les voies
    const dash = 0.08, dph = this.traveled % (dash * 2);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const l of [-0.5, 0.5]) {
      for (let z = -dph; z < 1.3; z += dash * 2) {
        const a = this.proj(Math.max(-0.1, z)), b = this.proj(z + dash);
        const w0 = 10 * a.p, w1 = 10 * b.p;
        ctx.beginPath();
        ctx.moveTo(this.lx(l, a.p) - w0, a.y); ctx.lineTo(this.lx(l, a.p) + w0, a.y);
        ctx.lineTo(this.lx(l, b.p) + w1, b.y); ctx.lineTo(this.lx(l, b.p) - w1, b.y); ctx.closePath(); ctx.fill();
      }
    }
  }

  drawItem(ctx, it) {
    const { H, W } = this.app, pr = this.proj(it.z), p = pr.p, y = pr.y;
    if (it.type === 'star') {
      const s = H * 0.13 * p;
      ctx.fillStyle = 'rgba(60,40,20,.2)'; ctx.beginPath(); ctx.ellipse(this.lx(it.lane, p), y, s * 0.35, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      drawEmoji(ctx, '⭐', this.lx(it.lane, p), y - s * 0.7 - Math.sin(this.t * 5 + it.z * 20) * s * 0.1, s, Math.sin(this.t * 3 + it.z * 10) * 0.3);
    } else if (it.type === 'log') {
      const x0 = this.lx(-1.5, p), x1 = this.lx(1.5, p), h = H * 0.075 * p;
      ctx.fillStyle = '#8B5A2B'; ctx.beginPath(); ctx.roundRect(x0, y - h, x1 - x0, h, h / 2); ctx.fill();
      ctx.fillStyle = '#A9713A'; ctx.fillRect(x0 + h, y - h * 0.75, x1 - x0 - 2 * h, h * 0.15);
      for (const x of [x0 + h / 2, x1 - h / 2]) {
        ctx.fillStyle = '#E2B47A'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, h * 0.4, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#A9713A'; ctx.lineWidth = Math.max(1, h * 0.06); ctx.beginPath(); ctx.ellipse(x, y - h / 2, h * 0.2, h * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
      }
      if (!it.done && it.z > 0.03) drawEmoji(ctx, '⬆️', W / 2, y - h - H * 0.12 * Math.max(p, 0.35) - 10, H * 0.14 * Math.max(p, 0.4) * (1 + Math.sin(this.t * 10) * 0.08));
    } else if (it.type === 'arch') {
      const xl = this.lx(-1.65, p), xr = this.lx(1.65, p), top = y - H * 0.62 * p, gy = y - H * 0.4 * p;
      ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = Math.max(2, 16 * p); ctx.lineCap = 'round';
      for (const x of [xl, xr]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.stroke(); }
      // guirlande de fanions
      const cols = ['#FF5F6D', '#FFC93C', '#6CC36C', '#4CC9F0', '#B98AF0'];
      const n = 11, sag = H * 0.05 * p;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, 4 * p);
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const k = i / n, x = xl + (xr - xl) * k, yy = top + 10 * p + Math.sin(k * Math.PI) * sag; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, x = xl + (xr - xl) * k, yy = top + 10 * p + Math.sin(k * Math.PI) * sag, fw = (xr - xl) / n * 0.4;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.moveTo(x - fw, yy); ctx.lineTo(x + fw, yy); ctx.lineTo(x, yy + (gy - top) * 0.9); ctx.closePath(); ctx.fill();
      }
      if (!it.done && it.z > 0.03) drawEmoji(ctx, '⬇️', W / 2, top - H * 0.08 * Math.max(p, 0.4), H * 0.14 * Math.max(p, 0.4) * (1 + Math.sin(this.t * 10) * 0.08));
    }
  }

  drawPlayer(ctx) {
    const { H } = this.app, pp = this.playerPos(), base = H * 0.93, s = pp.s;
    // ombre
    const jh = this.jumpH();
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(pp.x, base, s * 0.3 * (1 - jh * 0.4), s * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(pp.x, pp.y);
    if (this.tumble >= 0) { ctx.translate(0, -s * 0.5); ctx.rotate(Math.PI * 2 * this.tumble / 0.8); ctx.translate(0, s * 0.5); }
    else ctx.rotate((this.lane - this.laneX) * -0.25);
    // skate
    const dw = s * 0.62;
    ctx.fillStyle = '#FF5F6D'; ctx.beginPath(); ctx.roundRect(-dw / 2, -s * 0.07, dw, s * 0.055, s * 0.03); ctx.fill();
    ctx.fillStyle = '#FFC93C'; ctx.fillRect(-dw * 0.3, -s * 0.06, dw * 0.6, s * 0.012);
    ctx.fillStyle = '#3a2a5a';
    for (const x of [-dw * 0.32, dw * 0.32]) { ctx.beginPath(); ctx.arc(x, -s * 0.012, s * 0.028, 0, Math.PI * 2); ctx.fill(); }
    const action = this.tumble >= 0 ? 'cheer' : this.duckT > 0 ? 'squat' : jh > 0 ? 'armsUp' : 'wide';
    drawCharacter(ctx, 'chiot', 0, -s * 0.065, s, this.t, action);
    ctx.restore();
    if (this.bubble) {
      label(ctx, this.bubble.text, pp.x, pp.y - s * 1.15, H * 0.06, { color: this.bubble.text === 'Oups !' ? '#FF8FB1' : '#FFD23F' });
    }
  }

  render(ctx) {
    const { W, H } = this.app;
    // décor (côtés de la route), du plus loin au plus près
    const all = [
      ...this.decor.map(d => ({ z: d.z, d })),
      ...this.items.filter(i => !(i.type === 'star' && i.done)).map(i => ({ z: i.z, i })),
    ].sort((a, b) => b.z - a.z);
    let playerDrawn = false;
    for (const o of all) {
      if (!playerDrawn && o.z < -0.01) { this.drawPlayer(ctx); playerDrawn = true; }
      if (o.d) {
        const pr = this.proj(o.z), s = H * 0.3 * pr.p, dx = W / 2 + o.d.side * W * 0.23 * (1.95 + o.d.off) * pr.p;
        ctx.fillStyle = 'rgba(30,60,20,.25)'; ctx.beginPath(); ctx.ellipse(dx, pr.y, s * 0.32, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        drawEmoji(ctx, o.d.e, dx, pr.y - s * 0.42, s);
      } else this.drawItem(ctx, o.i);
    }
    if (!playerDrawn) this.drawPlayer(ctx);
    this.drawThumb(ctx);
  }

  renderTop(ctx) {
    const { W, H } = this.app;
    const next = this.items.find(i => i.type !== 'star' && !i.done && i.z < 0.6 && i.z > 0);
    if (next) label(ctx, next.type === 'log' ? 'SAUTE !' : 'BAISSE-TOI !', W / 2, H * 0.2, H * 0.09 * (1 + Math.sin(this.t * 10) * 0.05), { color: '#FFD23F' });
  }

  // vignette caméra en bas à gauche, avec les 3 voies
  drawThumb(ctx) {
    const app = this.app, { W, H } = app;
    if (!app.body.camOk || app.video.readyState < 2) return;
    const w = W * 0.2, h = w * 9 / 16, x = 18, y = H - h - 18;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
    ctx.save();
    ctx.translate(x + w, y); ctx.scale(-1, 1);
    const vw = app.video.videoWidth, vh = app.video.videoHeight, s = Math.max(w / vw, h / vh);
    ctx.drawImage(app.video, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); marker(ctx, app, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s);
    ctx.restore();
    const zx = [x, x + w * 0.41, x + w * 0.59, x + w];
    ctx.fillStyle = 'rgba(255,210,60,.35)';
    ctx.fillRect(zx[this.lane + 1], y, zx[this.lane + 2] - zx[this.lane + 1], h);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
    for (const zz of [zx[1], zx[2]]) { ctx.beginPath(); ctx.moveTo(zz, y); ctx.lineTo(zz, y + h); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = app.body.present ? '#6CC36C' : '#fff';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  }
}
