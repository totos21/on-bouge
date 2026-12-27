// Affichage 2D des Grands, par-dessus la 3D : lettrage et vignettes façon comics.
import { drawEmoji } from '../draw.js';
export const INK = '#1B1430';
export const FONT = 'italic 900 {s}px "Segoe UI Black","Arial Black","Trebuchet MS",sans-serif';
export const BODY = '700 {s}px "Segoe UI","Segoe UI Emoji","Trebuchet MS",sans-serif';
const font = (f, s) => f.replace('{s}', Math.max(8, s));

export function txt(c, s, x, y, size, { color = '#fff', stroke = INK, align = 'center', body = false, alpha = 1, w = 0.24, max } = {}) {
  c.save(); c.globalAlpha *= alpha;
  c.font = font(body ? BODY : FONT, size); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (max) { const m = c.measureText(s).width; if (m > max) c.font = font(body ? BODY : FONT, size * max / m); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = size * w; c.strokeText(s, x, y); }
  c.fillStyle = color; c.fillText(s, x, y); c.restore();
}
// vignette : bord encre, ombre franche décalée, côtés légèrement penchés
export function panel(c, x, y, w, h, { fill = '#fff', skew = 0.12, lw = 5, drop = 7 } = {}) {
  const k = Math.min(h * skew, 22), path = (o) => { c.beginPath(); c.moveTo(x + k + o, y + o); c.lineTo(x + w + o, y + o); c.lineTo(x + w - k + o, y + h + o); c.lineTo(x + o, y + h + o); c.closePath(); };
  c.save(); c.lineJoin = 'round';
  c.fillStyle = INK; path(drop); c.fill();
  c.fillStyle = fill; path(0); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.restore();
}
export function bar(c, x, y, w, h, p, color, { right = false, back = '#5C5580' } = {}) {
  p = Math.max(0, Math.min(1, p));
  c.save(); c.fillStyle = INK; c.fillRect(x - 5, y - 5, w + 10, h + 10); c.fillStyle = back; c.fillRect(x, y, w, h);
  c.fillStyle = color; c.fillRect(right ? x + w * (1 - p) : x, y, w * p, h);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(right ? x + w * (1 - p) : x, y, w * p, h * 0.3); c.restore();
}
// étoile d'impact derrière un mot (POW !)
export function splash(c, x, y, r, color, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, q = i % 2 ? r * 0.68 : r * (1 + 0.12 * Math.sin(i * 5)); c.lineTo(Math.cos(a) * q * 1.3, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = color; c.fill(); c.lineWidth = r * 0.07; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.restore();
}
// cadre jaune autour du joueur suivi (dans une image de la caméra déjà dessinée en x, y, w, h)
export function marker(c, app, x, y, w, h) {
  const b = app.body.frameBox?.(); if (!b) return; const X = x + b.x * w, Y = y + b.y * h, W = b.w * w, H = b.h * h, k = Math.min(W, H) * 0.28;
  c.beginPath(); for (const [px, py, sx, sy] of [[X, Y, 1, 1], [X + W, Y, -1, 1], [X + W, Y + H, -1, -1], [X, Y + H, 1, -1]]) { c.moveTo(px + sx * k, py); c.lineTo(px, py); c.lineTo(px, py + sy * k); }
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#FFD400'; c.stroke();
}
export function thumb(c, app, x, y, w, ok) {
  const h = w * 9 / 16, v = app.video;
  if (!app.body.camOk || v.readyState < 2) return;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x + w, y); c.scale(-1, 1);
  const s = Math.max(w / v.videoWidth, h / v.videoHeight);
  c.drawImage(v, (w - v.videoWidth * s) / 2, (h - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s); marker(c, app, (w - v.videoWidth * s) / 2, (h - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s); c.restore();
  c.lineWidth = 5; c.strokeStyle = ok ? '#5BCB3F' : '#FF4A36'; c.strokeRect(x, y, w, h);
}
// Bouton qu'on active en gardant la main dessus, ou d'un clic
export class HoldButton {
  constructor({ text, icon = '', fill = '#FFD400', hold = 1.2, onPress }) { Object.assign(this, { text, icon, fill, hold, onPress, x: 0, y: 0, w: 200, h: 80, p: 0, on: true, tick: 0 }); }
  has(x, y) { return x > this.x - 10 && x < this.x + this.w + 10 && y > this.y - 10 && y < this.y + this.h + 10; }
  update(dt, app) {
    this.over = this.on && app.body.hands().some(h => this.has(h.x, h.y));
    // la souris seule ne déclenche pas en restant dessus : elle clique
    const hand = this.on && app.body.hands().some(h => !h.mouse && this.has(h.x, h.y));
    this.p = hand ? this.p + dt / this.hold : Math.max(0, this.p - dt * 2);
    const k = Math.floor(this.p * 5); if (hand && k > this.tick) app.sound.tick(1 + k * 0.15); this.tick = k;
    if (this.p >= 1) { this.p = 0; this.onPress(); }
  }
  click(x, y) { if (this.on && this.has(x, y)) { this.onPress(); return true; } return false; }
  draw(c) {
    const { x, y, w, h } = this;
    c.save(); if (!this.on) c.globalAlpha = 0.45;
    panel(c, x, y, w, h, { fill: this.over ? '#fff' : this.fill });
    if (this.p > 0) { c.fillStyle = '#12C2B0'; c.fillRect(x + 8, y + h - 14, (w - 24) * Math.min(1, this.p), 9); }
    const s = h * 0.38;
    if (this.icon) drawEmoji(c, this.icon, x + h * 0.6, y + h / 2, h * 0.5);
    txt(c, this.text, x + (this.icon ? h * 1.0 + (w - h * 1.15) / 2 : w / 2), y + h * 0.52, s, { color: INK, stroke: null, max: w - (this.icon ? h * 1.25 : 30) });
    c.restore();
  }
}
export function cursors(c, app, t) {
  for (const h of app.body.hands()) {
    c.save(); c.translate(h.x, h.y); c.lineWidth = 12; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.stroke();
    c.lineWidth = 6; c.strokeStyle = h.side === 'l' ? '#FF8A1F' : '#12C2B0'; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill(); c.restore();
  }
}
