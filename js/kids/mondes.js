// Les deux mondes des bébés animaux : les grandes images du choix, le décor au bord de l'écran, et les dessins des soins du safari.
import { THREE } from '../teens/engine.js';
import { drawEmoji, label } from '../draw.js';
import { HoverButton } from '../ui.js';
import { noise } from './furry.js';
import { rand } from '../fx.js';

export const SOL = {      // couleurs de l'herbe (bas, haut sombre, haut clair), hauteur, terre
  europe: { a: [0.018, 0.06, 0.012], b: [0.12, 0.34, 0.035], c: [0.3, 0.44, 0.06], h: [0.04, 0.105], soil: '#2c4a18' },
  safari: { a: [0.1, 0.052, 0.012], b: [0.42, 0.26, 0.06], c: [0.72, 0.53, 0.18], h: [0.05, 0.15], soil: '#6d4c20' },
};

// ---------- le choix : deux grandes images rondes ----------
const paint = {
  europe(x, s) {
    const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#59b8f5'); g.addColorStop(0.62, '#d4f1ff'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.fillStyle = '#fff6b8'; x.beginPath(); x.arc(s * 0.74, s * 0.2, s * 0.08, 0, 7); x.fill();
    for (const [y, a, c] of [[0.6, 0.06, '#8ccf6a'], [0.72, -0.05, '#5fb344']]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, s); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * s, s * (y + Math.sin(i / 20 * 6 + a * 40) * a)); x.lineTo(s, s); x.fill(); }
    drawEmoji(x, '🌳', s * 0.2, s * 0.48, s * 0.27); drawEmoji(x, '🌼', s * 0.16, s * 0.76, s * 0.08); drawEmoji(x, '🌷', s * 0.86, s * 0.7, s * 0.09); drawEmoji(x, '🦊', s * 0.36, s * 0.64, s * 0.27); drawEmoji(x, '🐰', s * 0.66, s * 0.6, s * 0.29); drawEmoji(x, '🐥', s * 0.52, s * 0.83, s * 0.17);
  },
  safari(x, s) {
    const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#ff8a3c'); g.addColorStop(0.62, '#ffe08a'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(s * 0.62, s * 0.42, s * 0.15, 0, 7); x.fill();
    x.fillStyle = '#d9a441'; x.beginPath(); x.moveTo(0, s); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * s, s * (0.62 + Math.sin(i / 20 * 5) * 0.02)); x.lineTo(s, s); x.fill(); x.fillStyle = '#c28a2c'; x.fillRect(0, s * 0.8, s, s * 0.2);
    x.strokeStyle = '#5a3417'; x.lineWidth = s * 0.022; x.lineCap = 'round'; for (const [a, b] of [[0.13, 0.36], [0.26, 0.34], [0.19, 0.33]]) { x.beginPath(); x.moveTo(s * 0.19, s * 0.66); x.quadraticCurveTo(s * 0.19, s * 0.5, s * a, s * b); x.stroke(); } x.fillStyle = '#4f7a2c'; for (const [a, b, r] of [[0.19, 0.31, 0.17], [0.09, 0.36, 0.09], [0.3, 0.35, 0.09]]) { x.beginPath(); x.ellipse(s * a, s * b, s * r, s * 0.04, 0, 0, 7); x.fill(); }
    drawEmoji(x, '🐘', s * 0.36, s * 0.64, s * 0.3); drawEmoji(x, '🦁', s * 0.68, s * 0.64, s * 0.27); drawEmoji(x, '🐒', s * 0.52, s * 0.84, s * 0.17);
  },
};
export class MondeButton extends HoverButton {
  constructor(id, text, onPress) { super({ text, hold: 1.2, onPress }); this.id = id; }
  draw(ctx, t) {
    const r = this.r * (this.hover ? 1.07 : 1 + Math.sin(t * 2.6 + (this.id === 'safari' ? 1.6 : 0)) * 0.025), n = Math.round(this.r * 2.2); if (!this.pic || this.pic.width !== n) { this.pic = document.createElement('canvas'); this.pic.width = this.pic.height = n; paint[this.id](this.pic.getContext('2d'), n); }
    ctx.save(); ctx.fillStyle = 'rgba(20,10,50,.28)'; ctx.beginPath(); ctx.arc(this.x, this.y + r * 0.07, r * 1.05, 0, 7); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, 7); ctx.clip(); ctx.drawImage(this.pic, this.x - r, this.y - r, r * 2, r * 2); ctx.restore(); ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, 7); ctx.lineWidth = r * 0.07; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (this.p > 0) { ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = r * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(this.x, this.y, r * 1.08, -Math.PI / 2, -Math.PI / 2 + Math.min(1, this.p) * Math.PI * 2); ctx.stroke(); } label(ctx, this.text, this.x, this.y + r * 1.27, r * 0.27); ctx.restore();
  }
}

// ---------- décor : un arbre de chaque côté, derrière l'animal ----------
export function decor(world, monde, half) {
  const own = (m) => { m.userData.own = true; return m; }, L = (color) => own(new THREE.MeshLambertMaterial({ color, flatShading: false })), saf = monde === 'safari', bark = L(saf ? '#6b4a2e' : '#7a5636'), greens = (saf ? ['#6f8a35', '#869a45', '#5b7429'] : ['#4f8f34', '#67a842', '#3f7a2b']).map(L);
  const blob = (r, sy, k) => { const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.72 + 0.4 * noise(x * 2.4 + k, y * 2.4, z * 2.4) + 0.22 * noise(x * 8 + k, y * 8, z * 8); p.setXYZ(i, x * r * n, y * r * sy * n, z * r * n); } g.computeVertexNormals(); return g; };
  const limb = (g, a, b, r0, r1) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), q = new THREE.CylinderGeometry(r1, r0, d.length(), 9); const o = new THREE.Mesh(q, bark); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); };
  for (const s of [-1, 1]) {
    const g = new THREE.Group(), leaf = (p, r, sy, i) => { const o = new THREE.Mesh(blob(r, sy, i * 7 + s), greens[i % 3]); o.position.set(...p); g.add(o); };
    if (saf) { limb(g, [0, -0.02, 0], [s * -0.05, 0.42, 0], 0.045, 0.03); for (const [i, [x, y, z]] of [[-0.24, 0.8, 0.02], [0.2, 0.84, -0.05], [-0.03, 0.88, 0.08]].entries()) { limb(g, [s * -0.05, 0.4, 0], [x, y, z], 0.026, 0.011); leaf([x, y + 0.03, z], 0.27 - i * 0.02, 0.24, i); } leaf([0, 0.93, 0], 0.3, 0.2, 1); }
    else { limb(g, [0, -0.02, 0], [0.01, 0.45, 0], 0.05, 0.035); for (const [i, [x, y, r]] of [[-0.13, 0.62, 0.2], [0.14, 0.66, 0.19], [0, 0.82, 0.21], [0.02, 0.62, 0.22]].entries()) leaf([x, y, (i % 2) * 0.06], r, 0.92, i); }
    g.position.set(s * half * 1.16, 0, -0.62); g.scale.setScalar(s > 0 ? 1 : 0.88); g.rotation.y = s; world.add(g);
    if (saf) { const st = L('#b08d63'); for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(blob(0.055 + i * 0.022, 0.72, i * 3 + s), st); o.position.set(s * (half * 0.93 + i * 0.09 - 0.1), 0.02, 0.2 - i * 0.12); world.add(o); } }
  }
}
// flaque de boue devant l'animal
export class Flaque {
  constructor() {
    const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 0.31 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.6) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.6); } this.geo = new THREE.ShapeGeometry(s); this.mat = new THREE.MeshPhongMaterial({ color: '#5e341a', shininess: 120, specular: '#8a6a50' }); this.o = new THREE.Mesh(this.geo, this.mat); this.o.rotation.x = -Math.PI / 2; 
  }
  dispose() { this.o.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}

// ---------- petits dessins ----------
export function splat(ctx, x, y, r, rot = 0) {      // tache de boue
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = r * (0.66 + 0.2 * Math.max(0, Math.sin(a * 7 + 0.6)) ** 0.7 + 0.06 * Math.sin(a * 3)); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.fillStyle = '#7a451f'; ctx.fill(); ctx.lineWidth = r * 0.07; ctx.strokeStyle = '#4a2710'; ctx.stroke(); ctx.fillStyle = 'rgba(255,220,180,.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.24, -r * 0.28, r * 0.17, r * 0.09, -0.6, 0, 7); ctx.fill(); ctx.restore();
}
export function mouche(ctx, x, y, s, t, dir = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(Math.sin(t * 7) * 0.2); const w = 0.5 + 0.5 * Math.abs(Math.sin(t * 60)); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.82, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(225,240,255,.92)'; ctx.strokeStyle = '#5b6b86'; ctx.lineWidth = s * 0.05; for (const a of [-0.5, 0.35]) { ctx.save(); ctx.translate(-s * 0.05, -s * 0.2); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.34, s * 0.19, s * 0.4 * w, -0.4, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = '#2c3340'; ctx.beginPath(); ctx.ellipse(-s * 0.08, 0, s * 0.42, s * 0.25, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.02, s * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.41, -s * 0.07, s * 0.105, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.43, -s * 0.06, s * 0.05, 0, 7); ctx.fill(); ctx.restore();
}
export function goutte(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y - s * 1.7); ctx.quadraticCurveTo(x + s * 0.95, y - s * 0.1, x, y + s * 0.6); ctx.quadraticCurveTo(x - s * 0.95, y - s * 0.1, x, y - s * 1.7); ctx.fill(); }
export { rand };
