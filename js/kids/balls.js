// Les ballons rigolos : des ballons arrivent du fond, on les renvoie avec les mains ou les pieds vers des cibles.
// Le ballon part toujours vers la cible la plus proche du geste : on ne rate jamais, mais viser rapporte plus.
import { KidScene3D } from './ar.js';
import { gameById } from '../games.js';
import { THREE, V, C, mesh, cyl, sphere, toon, flat, canvasTex, clamp, damp } from '../teens/engine.js';
import { label, drawEmoji } from '../draw.js';
import { rand, pick } from '../fx.js';

const NEAR = 3, FAR = 17, TD = 11;           // distances : là où on frappe, départ des ballons, cibles
// Rythme pensé pour 4 ans : un seul ballon à la fois, toujours à la même vitesse douce, du début à la fin.
// Après un ballon manqué, le suivant est un peu plus gros, plus lent et plus près (ease).
const PACE = { travel: 3, hover: 6, pause: 1.3, footEvery: 5, footAfter: 25, rainbowEvery: 6 };
const SPOTS = [[0.12, 0.3], [0.3, 0.22], [0.7, 0.22], [0.88, 0.3], [0.1, 0.55], [0.9, 0.55]];
const starGeo = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.5 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).translate(0, 0, -0.11); };
const face = (c, x, y, s) => { c.fillStyle = C.ink; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * s * 0.3, y - s * 0.08, s * 0.09, s * 0.14, 0, 0, 7); c.fill(); } c.lineWidth = s * 0.08; c.lineCap = 'round'; c.strokeStyle = C.ink; c.beginPath(); c.arc(x, y + s * 0.08, s * 0.22, 0.25, Math.PI - 0.25); c.stroke(); };
const SKIN = {
  plage: (c, W, H) => { ['#FF4A36', '#fff', '#FFD400', '#fff', '#2B59FF', '#fff', '#5BCB3F', '#fff'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * W / 8, 0, W / 8 + 1, H); }); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H * 0.07); c.fillRect(0, H * 0.93, W, H * 0.07); },
  foot: (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = C.ink; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = (i + (j % 2) * 0.5) * W / 5 + 20, y = (j + 0.5) * H / 4, r = H * 0.075, q = 1 / Math.max(0.45, Math.sin(Math.PI * y / H)); c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; c.lineTo(x + Math.cos(a) * r * q, y + Math.sin(a) * r); } c.fill(); } },
  pois: (c, W, H) => { c.fillStyle = C.pink; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const y = (j + 0.5) * H / 5, q = 1 / Math.max(0.4, Math.sin(Math.PI * y / H)); c.beginPath(); c.ellipse((i + (j % 2) * 0.5) * W / 8 + 14, y, H * 0.055 * q, H * 0.055, 0, 0, 7); c.fill(); } },
  or: (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); ['#FF4A36', '#FF8A1F', '#FFD400', '#5BCB3F', '#12C2B0', '#2B59FF', '#B98AF0', '#FF4A36'].forEach((k, i) => g.addColorStop(i / 7, k)); c.fillStyle = g; c.fillRect(0, 0, W, H); },
};

export class BallsScene extends KidScene3D {
  constructor(app) { super(app, gameById('balls')); this.duration = 75; this.showFeet = true; }

  start() {
    this.newWorld({ fov: 50, sun: [3, 6, 6] });
    this.balls = []; this.targets = []; this.count = 0; this.wait = 1.2; this.serie = 0; this.side = 1; this.ease = 0; this.sinceFoot = 0;
    this.tex = Object.fromEntries(Object.entries(SKIN).map(([k, f]) => [k, canvasTex(512, 256, f)]));
    this.sph = new THREE.SphereGeometry(1, 32, 20); this.star = starGeo();
    this.disc = canvasTex(256, 256, (c) => { for (const [r, k] of [[128, C.red], [98, '#fff'], [68, C.red]]) { c.fillStyle = k; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); } c.fillStyle = '#FFD400'; c.beginPath(); c.arc(128, 128, 58, 0, 7); c.fill(); face(c, 128, 126, 84); });
    this.gold = canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); face(c, 128, 128, 120); });
    [0, 1, 2, 3].forEach(i => this.addTarget(i === 1));
    this.host = 'chiot'; this.app.say('balls_intro');
  }
  exit() { for (const t of Object.values(this.tex || {})) t.dispose(); this.disc?.dispose(); this.gold?.dispose(); super.exit(); }

  addTarget(gold = false) {
    const used = this.targets.map(t => t.spot), free = SPOTS.map((_, i) => i).filter(i => !used.includes(i)), spot = pick(free), g = new THREE.Group();
    if (gold) { mesh(this.star, C.yellow, { parent: g, shadow: false }).scale.setScalar(0.95); mesh(new THREE.PlaneGeometry(1.15, 1.15), flat('#fff', { map: this.gold }), { parent: g, outline: false, shadow: false, pos: [0, -0.05, 0.24] }); }
    else { mesh(cyl(1.1, 1.1, 0.25, 40), C.white, { parent: g, shadow: false, rot: [Math.PI / 2, 0, 0] }); mesh(new THREE.CircleGeometry(1.04, 40), flat('#fff', { map: this.disc }), { parent: g, outline: false, shadow: false, pos: [0, 0, 0.14] }); }
    g.scale.setScalar(0.001); this.world.add(g); this.targets.push({ g, spot, gold, pts: gold ? 5 : 2, k: 0, ph: rand(0, 6), spin: 0, dead: 0 });
  }
  // petit : à hauteur de bras ; en bas : pour les pieds (seulement si on les voit)
  launch() {
    const { W, H } = this.app, b = this.app.body, sm = b.shoulderMid() || { x: W / 2, y: H * 0.42 }, sw = b.present ? b.sw : H * 0.15;
    const n = ++this.count, rainbow = n % PACE.rainbowEvery === 0, foot = b.P('lAnk', 0.5) || b.P('rAnk', 0.5); this.side *= -1;
    const low = !rainbow && this.elapsed > PACE.footAfter && ++this.sinceFoot >= PACE.footEvery - 1 && !this.ease && (foot || !b.present) && (!foot || foot.y < H * 0.98), r = (rainbow ? 0.36 : 0.3) * (1 + this.ease * 0.25); if (low) this.sinceFoot = 0;
    const to = low ? { x: (foot ? (b.P('lAnk', 0.5) || foot).x * 0.5 + (b.P('rAnk', 0.5) || foot).x * 0.5 : W / 2) + this.side * sw * 0.75, y: Math.min(H * 0.9, (foot ? foot.y : H * 0.86) - sw * 0.1) } : { x: sm.x + this.side * sw * rand(1.05, 1.4) * (1 - this.ease * 0.15), y: sm.y + sw * rand(-0.45, 0.2) };
    to.x = clamp(to.x, W * 0.1, W * 0.9); to.y = clamp(to.y, H * 0.2, H * 0.9);
    const m = mesh(this.sph, toon('#fff', { map: this.tex[rainbow ? 'or' : pick(['plage', 'foot', 'pois'])] }), { parent: this.world.scene, shadow: false }); m.scale.setScalar(r);
    const a = this.at(rand(0.3, 0.7) * W, H * 0.36, FAR), p = this.at(to.x, to.y, NEAR);
    this.balls.push({ m, r, a, p, to, low, rainbow, st: 'come', k: 0, dur: PACE.travel + this.ease * 0.7, spin: V(rand(-3, 3), rand(-3, 3), 0), t: 0 });
    m.position.copy(a); this.app.sound.tone({ type: 'sine', f0: 300, f1: 620, dur: 0.35, vol: 0.12 });
    if (low) this.app.say('balls_foot_cue', { key: 'footcue', gap: 14 });
  }

  step(dt) {
    const { W, H } = this.app, hit = this.app.body.hitters.filter(h => h.kind !== 'head');
    this.wait -= dt;
    if (!this.ending && this.wait <= 0 && this.balls.filter(b => b.st !== 'back' && b.st !== 'fall').length < 1) this.launch();
    for (const t of this.targets) {
      const s = SPOTS[t.spot], p = this.at((s[0] + Math.sin(this.t * 0.6 + t.ph) * 0.025) * W, (s[1] + Math.sin(this.t * 0.9 + t.ph) * 0.02) * H, TD);
      t.k = damp(t.k, t.dead ? 0 : 1, t.dead ? 7 : 4, dt); t.spin = damp(t.spin, 0, 2.2, dt); t.g.position.copy(p); t.g.scale.setScalar(Math.max(0.001, t.k * (H > W ? 0.7 : 1)));
      t.g.rotation.set(0, t.spin * Math.PI * 2 + Math.sin(this.t * 1.4 + t.ph) * 0.25, Math.sin(this.t * 2 + t.ph) * 0.08); if (t.dead) t.dead += dt;
    }
    const gone = this.targets.filter(t => t.dead > 1); if (gone.length) { gone.forEach(t => this.world.scene.remove(t.g)); this.targets = this.targets.filter(t => !gone.includes(t)); gone.forEach(() => this.addTarget(!this.targets.some(t => t.gold))); }
    for (const b of this.balls) {
      const m = b.m; b.t += dt; m.rotation.x += b.spin.x * dt; m.rotation.y += b.spin.y * dt;
      if (b.st === 'come') { b.k = Math.min(1, b.k + dt / b.dur); m.position.lerpVectors(b.a, b.p, b.k); m.position.y += Math.sin(Math.PI * b.k) * (b.low ? 0.5 : 1.6); if (b.k >= 1) { b.st = 'float'; b.t = 0; b.v = 0; } }
      else if (b.st === 'float') { m.position.y += Math.cos(b.t * 2.5) * 0.06 * dt; if (b.t > PACE.hover) { b.st = 'fall'; b.t = 0; this.wait = PACE.pause; this.ease = Math.min(1, this.ease + 0.5); this.serie = 0; this.app.sound.pouf(); } }
      else if (b.st === 'fall') { b.v += 6 * dt; m.position.y -= b.v * dt; m.scale.setScalar(b.r * Math.max(0.01, 1 - b.t)); if (b.t > 1) b.done = true; }
      else { b.k = Math.min(1, b.k + dt / b.dur); m.position.lerpVectors(b.a, b.target.g.position, b.k); m.position.y += Math.sin(Math.PI * b.k) * 1.5; if (b.k >= 1) this.score1(b); }
      if ((b.st === 'come' && b.k > 0.8) || b.st === 'float') {
        const q = this.px(m.position), R = this.size(b.r, NEAR);
        for (const h of hit) if (Math.hypot(h.x - q.x, h.y - q.y) < R + h.r * 0.9) { this.smash(b, h, q); break; }
      }
    }
    this.balls = this.balls.filter(b => { if (b.done) { this.world.scene.remove(b.m); b.m.material.dispose(); } return !b.done; });
    this.world.update(dt);
  }
  smash(b, h, q) {
    const n = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, sw = this.app.body.sw, sp = Math.min(1, Math.hypot(h.vx, h.vy) / (sw * 4)), v = n(h.vx, h.vy), o = n(q.x - h.x, q.y - h.y);
    const dx = v[0] * sp + o[0] * 0.35, dy = v[1] * sp + o[1] * 0.35 - 0.12; let best = null, bs = -9;
    for (const t of this.targets) if (!t.dead) { const p = this.px(t.g.position), e = n(p.x - q.x, p.y - q.y), s = e[0] * dx + e[1] * dy; if (s > bs) { bs = s; best = t; } }
    if (!best) return;
    this.wait = PACE.pause; this.ease = Math.max(0, this.ease - 0.25);
    b.st = 'back'; b.k = 0; b.a = b.m.position.clone(); b.target = best; b.dur = 0.62 - sp * 0.2; b.spin.set(-14, 6, 0); b.kind = h.kind;
    this.app.sound.boing(); this.app.sound.noise({ dur: 0.07, vol: 0.4, type: 'lowpass', f0: 900 });
    this.app.fx.ring(q.x, q.y, this.size(b.r, NEAR), '#fff'); this.app.fx.burst(q.x, q.y, { n: 10, colors: ['#fff', '#FFD23F'], speed: 420, size: 7, gravity: 200 });
  }
  score1(b) {
    b.done = true; const all = b.rainbow ? this.targets.filter(t => !t.dead) : [b.target]; this.serie++;
    all.forEach((t, i) => {
      if (t.dead) return; t.spin = 2; t.dead = b.rainbow || t.gold ? 0.001 : 0; t.hits = (t.hits || 0) + 1; if (t.hits >= 2) t.dead = 0.001; this.score += t.pts;
      const p = this.px(t.g.position); this.app.fx.burst(p.x, p.y, { n: 26, colors: ['#FFD23F', '#FF5F6D', '#4CC9F0', '#6CC36C', '#fff'], speed: 520, size: 9, gravity: 500, shape: t.gold ? 'star' : undefined });
      this.app.fx.text(p.x, p.y, '+' + t.pts, { size: this.app.H * (t.gold ? 0.11 : 0.08), color: t.gold ? '#FFD23F' : '#fff' });
    });
    const s = this.app.sound; if (b.rainbow) { s.sparkle(); s.fanfare(); this.app.say('balls_rainbow', { key: 'rb', gap: 5 }); this.cheer('Waouh !'); }
    else if (b.target.gold) { s.sparkle(); this.app.say('balls_gold', { key: 'gd', gap: 6 }); this.cheer('Étoile !'); }
    else { s.coin(); if (b.kind === 'foot') { this.app.say('balls_foot', { key: 'ft', gap: 7 }); this.cheer('Le pied !'); } else if (this.serie % 4 === 0) { this.app.say('balls_enc', { key: 'enc', gap: 6 }); this.cheer(); } }
  }
  render(ctx) {
    // rond qui se resserre là où le ballon arrive : l'enfant sait où mettre la main ou le pied
    for (const b of this.balls) if (b.st === 'come' && b.k > 0.25) {
      const R = this.size(b.r, NEAR), k = (b.k - 0.25) / 0.75, a = Math.min(1, k * 2);
      ctx.save(); ctx.globalAlpha = a * 0.9; ctx.setLineDash([R * 0.35, R * 0.22]); ctx.lineDashOffset = -this.t * R; ctx.lineWidth = R * 0.12; ctx.strokeStyle = b.low ? '#FF8A1F' : '#fff'; ctx.beginPath(); ctx.arc(b.to.x, b.to.y, R * (2.4 - 1.3 * k), 0, 7); ctx.stroke(); ctx.restore();
      if (b.low) drawEmoji(ctx, '🦶', b.to.x, b.to.y - R * 0.1, R * 0.9, 0, a * (1 - k));
    }
  }
}
