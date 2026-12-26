// Boutons qu'on active en gardant la main dessus (ou en cliquant à la souris).
import { drawEmoji, label } from './draw.js';

export class HoverButton {
  constructor({ x = 0, y = 0, r = 80, icon = '⭐', text = '', color = '#7b5cff', hold = 1.5, onPress }) {
    Object.assign(this, { x, y, r, icon, text, color, hold, onPress });
    this.p = 0; this.hover = false; this.enabled = true; this._lastTick = 0;
  }
  contains(px, py, pad = 1.1) { return Math.hypot(px - this.x, py - this.y) < this.r * pad; }
  update(dt, app) {
    if (!this.enabled) { this.p = 0; return; }
    this.hover = app.body.hands().some(h => this.contains(h.x, h.y));
    if (this.hover) {
      this.p += dt / this.hold;
      const step = Math.floor(this.p * 5);
      if (step !== this._lastTick) { this._lastTick = step; app.sound.tick(1 + step * 0.15); }
      if (this.p >= 1) this.press();
    } else {
      this.p = Math.max(0, this.p - dt * 1.5);
      this._lastTick = Math.floor(this.p * 5);
    }
  }
  press() { this.p = 0; this._lastTick = 0; this.onPress?.(); }
  click(x, y) { if (this.enabled && this.contains(x, y)) { this.press(); return true; } return false; }
  draw(ctx, t) {
    const pulse = this.hover ? 1.08 : 1 + Math.sin(t * 3) * 0.03;
    const r = this.r * pulse;
    ctx.save();
    ctx.globalAlpha = this.enabled ? 1 : 0.4;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.arc(this.x, this.y + r * 0.08, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = this.color;
    ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = r * 0.08; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (this.p > 0) {
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(this.x, this.y, r * 1.12, -Math.PI / 2, -Math.PI / 2 + this.p * Math.PI * 2); ctx.stroke();
    }
    drawEmoji(ctx, this.icon, this.x, this.y - (this.text ? r * 0.12 : 0), r * 0.95);
    if (this.text) label(ctx, this.text, this.x, this.y + r * 0.62, r * 0.3);
    ctx.restore();
  }
}
