import { INK } from './hud.js';
// drapeaux dessinés (Windows n'a pas les émojis de drapeaux) : w x h, coin en haut à gauche
export const FLAGS = {
  france(c, w, h) { ['#0b3b9c', '#fff', '#e1202c'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 3, 0, w / 3 + 1, h); }); },
  suisse(c, w, h) { c.fillStyle = '#d8121f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; const a = h * 0.2; c.fillRect(w / 2 - a / 2, h * 0.2, a, h * 0.6); c.fillRect(w / 2 - h * 0.3, h / 2 - a / 2, h * 0.6, a); },
  egypte(c, w, h) { ['#d3121e', '#fff', '#111'].forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * h / 3, w, h / 3 + 1); }); c.fillStyle = '#c99a2e'; c.beginPath(); c.moveTo(w * 0.42, h * 0.37); c.lineTo(w * 0.5, h * 0.42); c.lineTo(w * 0.58, h * 0.37); c.lineTo(w * 0.55, h * 0.6); c.lineTo(w * 0.45, h * 0.6); c.fill(); },
  japon(c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8102e'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.3, 0, 7); c.fill(); },
  usa(c, w, h) { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#fff' : '#b8202f'; c.fillRect(0, i * h / 13, w, h / 13 + 0.6); } c.fillStyle = '#27356b'; c.fillRect(0, 0, w * 0.42, h * 7 / 13); c.fillStyle = '#fff'; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w * (0.05 + i * 0.08), h * (0.07 + j * 0.13), h * 0.026, 0, 7); c.fill(); } },
  bresil(c, w, h) { c.fillStyle = '#0a9a43'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd91a'; c.beginPath(); c.moveTo(w / 2, h * 0.1); c.lineTo(w * 0.93, h / 2); c.lineTo(w / 2, h * 0.9); c.lineTo(w * 0.07, h / 2); c.fill(); c.fillStyle = '#1b2f86'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.24, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = h * 0.045; c.beginPath(); c.arc(w * 0.44, h * 0.84, h * 0.42, -1.95, -0.95); c.stroke(); },
  canada(c, w, h) {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8121f'; c.fillRect(0, 0, w * 0.25, h); c.fillRect(w * 0.75, 0, w * 0.25, h);
    const P = [[0, -0.4], [0.07, -0.27], [0.15, -0.31], [0.11, -0.09], [0.21, -0.2], [0.235, -0.14], [0.34, -0.16], [0.3, -0.05], [0.35, -0.02], [0.18, 0.13], [0.2, 0.2], [0.02, 0.17], [0.025, 0.37]]; c.beginPath(); for (const [x, y] of [...P, ...P.slice().reverse().map(([x, y]) => [-x, y])]) c.lineTo(w / 2 + x * h, h / 2 + y * h); c.fill();
  },
  norvege(c, w, h) { c.fillStyle = '#c8202f'; c.fillRect(0, 0, w, h); for (const [k, t] of [['#fff', 0.25], ['#1b2f6e', 0.125]]) { c.fillStyle = k; c.fillRect(w * 0.36 - h * t / 2, 0, h * t, h); c.fillRect(0, h / 2 - h * t / 2, w, h * t); } },
  chili(c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#d52b1e'; c.fillRect(0, h / 2, w, h / 2); c.fillStyle = '#0b3b9c'; c.fillRect(0, 0, h / 2, h / 2); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = h * (i % 2 ? 0.062 : 0.16); c.lineTo(h / 4 + Math.cos(a) * r, h / 4 + Math.sin(a) * r); } c.fill(); },
};
export const flag = (c, id, x, y, w, h) => { c.save(); c.translate(x, y); c.fillStyle = INK; c.fillRect(-4, -4, w + 8, h + 8); c.beginPath(); c.rect(0, 0, w, h); c.clip(); FLAGS[id](c, w, h); c.restore(); };
