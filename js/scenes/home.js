// Écran d'accueil : deux grosses portes, « Petits » (la carte d'aventure) et « Grands » (la salle d'arcade).
import { drawEmoji, label, Buddy } from '../draw.js';

const INK = '#1B1430';
const COMIC = '"Segoe UI Black","Arial Black",sans-serif';

export class HomeScene {
  constructor(app) { this.app = app; }
  enter() {
    this.t = 0; this.cool = 1.2; this.k = [0, 0]; this.p = [0, 0]; this.tick = 0;
    this.buddies = [new Buddy('chiot', 0, 0, 1), new Buddy('ourson', 0, 0, 1), new Buddy('lapine', 0, 0, 1)];
    this.buddies[0].do('wave', 2);
    this.app.preloadTeens();
  }
  exit() {}
  doors() {
    const { W, H } = this.app, w = Math.min(W * 0.36, H * 0.62), h = H * 0.7, y = H * 0.21;
    return [{ x: W * 0.27 - w / 2, y, w, h }, { x: W * 0.73 - w / 2, y, w, h }];
  }
  at(x, y) { return this.doors().findIndex(d => x > d.x - 15 && x < d.x + d.w + 15 && y > d.y - 15 && y < d.y + d.h + 15); }
  choose(i) { this.app.sound.sparkle(); if (i === 0) this.app.go('map'); else this.app.goTeens(); }

  update(dt) {
    const app = this.app; this.t += dt; this.cool -= dt;
    let hot = -1, hand = -1;
    for (const h of app.body.hands()) { const i = this.at(h.x, h.y); if (i >= 0) { hot = i; if (!h.mouse) hand = i; } }
    for (const i of [0, 1]) {
      this.k[i] += ((i === hot ? 1 : 0) - this.k[i]) * Math.min(1, dt * 8);
      if (i === hand && this.cool <= 0) {
        const b = Math.floor(this.p[i] * 5); this.p[i] += dt / 1.6;
        if (Math.floor(this.p[i] * 5) > b) app.sound.tick(1 + this.p[i]);
        if (this.p[i] >= 1) { this.p[i] = 0; this.cool = 1; this.choose(i); return; }
      } else this.p[i] = Math.max(0, this.p[i] - dt * 2);
    }
    const d = this.doors()[0];
    this.buddies.forEach((b, i) => { b.size = d.h * (i === 1 ? 0.42 : 0.36); b.x = d.x + d.w * (0.24 + i * 0.26); b.y = d.y + d.h * 0.93; b.setBase(this.k[0] > 0.5 ? 'cheer' : 'idle'); b.update(dt); });
  }
  onClick(x, y) {
    if (x > this.app.W - 80 && y < 80) { this.app.showSettings(); return; }
    const i = this.at(x, y); if (i >= 0) this.choose(i);
  }

  draw(c) {
    const { W, H } = this.app, t = this.t, [a, b] = this.doors();
    // le mur : moitié prairie, moitié planche de comics, séparées par une diagonale
    c.fillStyle = '#7CCBFF'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#7CCB5E'; c.fillRect(0, H * 0.82, W, H * 0.18);
    c.save(); c.beginPath(); c.moveTo(W * 0.55, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(W * 0.45, H); c.closePath(); c.fillStyle = '#FF4A36'; c.fill(); c.clip();
    c.fillStyle = 'rgba(255,212,0,.45)';
    const s = H / 26; for (let j = 0; j < 27; j++) for (let i = 0; i < W / s; i++) { const r = s * 0.42 * (j / 27); c.beginPath(); c.arc(W * 0.42 + i * s + (j % 2) * s / 2, j * s, r, 0, 7); c.fill(); }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(W * 0.55, -5); c.lineTo(W * 0.45, H + 5); c.stroke();
    drawEmoji(c, '☁️', W * 0.08 + Math.sin(t * 0.3) * 20, H * 0.14, H * 0.13); drawEmoji(c, '☁️', W * 0.44 + Math.sin(t * 0.2) * 20, H * 0.3, H * 0.1);
    label(c, 'Qui joue ?', W / 2, H * 0.1, H * 0.1, { color: '#fff', stroke: INK });

    this.door(c, a, 0, '#FF9A3D', '#FFF4C2', () => {
      const g = c.createLinearGradient(0, a.y, 0, a.y + a.h); g.addColorStop(0, '#BDE8FF'); g.addColorStop(0.7, '#E9FBD9'); g.addColorStop(0.71, '#8ED66F'); g.addColorStop(1, '#7CCB5E');
      c.fillStyle = g; c.fillRect(a.x, a.y, a.w, a.h);
      drawEmoji(c, '☀️', a.x + a.w * 0.8, a.y + a.h * 0.32, a.h * 0.14, t * 0.3); drawEmoji(c, '🌳', a.x + a.w * 0.14, a.y + a.h * 0.55, a.h * 0.22);
      for (const q of this.buddies) q.draw(c);
    });
    this.door(c, b, 1, '#2B59FF', '#FFD400', () => {
      c.fillStyle = '#FFD400'; c.fillRect(b.x, b.y, b.w, b.h);
      c.save(); c.translate(b.x + b.w / 2, b.y + b.h * 0.6); c.rotate(t * 0.12); c.fillStyle = '#FF8A1F';
      for (let i = 0; i < 9; i++) { c.rotate(Math.PI * 2 / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-b.w * 0.24, -b.h); c.lineTo(b.w * 0.24, -b.h); c.fill(); }
      c.restore();
      const cx = b.x + b.w / 2, cy = b.y + b.h * 0.6, z = b.h * 0.17;
      [['🥊', 0, 0, 1.9], ['🎳', -1.1, -0.95, 1], ['🏎️', 1.1, -0.95, 1], ['💪', -1.15, 1.05, 1], ['🎯', 1.15, 1.05, 1]].forEach(([e, x, y, k], i) => drawEmoji(c, e, cx + x * z, cy + y * z, z * k * (1 + this.k[1] * 0.12 * Math.sin(t * 9 + i)), Math.sin(t * 2 + i) * 0.12));
    });
    drawEmoji(c, '⚙️', W - 40, 40, 42);
    if (this.app.loadingTeens) label(c, 'Chargement…', b.x + b.w / 2, b.y + b.h * 0.6, H * 0.05);
    this.app.drawHands(c);
  }
  door(c, d, i, frame, plate, inside) {
    const k = this.k[i], g = k * 0.035;
    c.save(); c.translate(d.x + d.w / 2, d.y + d.h); c.scale(1 + g, 1 + g); c.translate(-d.x - d.w / 2, -d.y - d.h);
    const path = (o) => { c.beginPath(); c.roundRect(d.x - o, d.y - o, d.w + 2 * o, d.h + o, [d.w * 0.2 + o, d.w * 0.2 + o, 6, 6]); };
    c.fillStyle = 'rgba(27,20,48,.35)'; c.save(); c.translate(16, 14); path(18); c.fill(); c.restore();
    path(20); c.fillStyle = frame; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.save(); path(0); c.clip(); inside(); c.restore();
    path(0); c.stroke();
    // plaque
    const h = d.h * 0.17, w = d.w * 0.86, x = d.x + (d.w - w) / 2, y = d.y + d.h * 0.05;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, w, h, i ? 4 : h / 2); c.fill(); c.lineWidth = 6; c.stroke();
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${i ? 'italic ' : ''}900 ${h * 0.68}px ${COMIC}`; c.fillText(i ? 'Grands' : 'Petits', x + w / 2, y + h * 0.54);
    if (this.p[i] > 0) { c.fillStyle = INK; c.fillRect(d.x, d.y + d.h - 30, d.w, 24); c.fillStyle = plate; c.fillRect(d.x + 5, d.y + d.h - 25, (d.w - 10) * Math.min(1, this.p[i]), 14); }
    c.restore();
  }
}
