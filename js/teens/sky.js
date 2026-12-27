// Pilotage d'avion : l'avion va là où sont les mains. Se greffe sur DriveGame (drive.js).
import { THREE, V, C, torus, sphere, damp, clamp } from './engine.js';
import { RealWorld, Puff, std } from './real.js';
import { part } from './gear.js';
import { sea, island, seaStack, balloon, cloudBank, shoalTime } from './nature.js';
import { biplane } from './vehicles.js';
import { txt, INK } from './hud.js';
import { drawEmoji } from '../draw.js';

const rnd = (a, b) => a + Math.random() * (b - a), LONG = 150, STEP = 42, FIRST = -80, DOTS = 4, NDOT = 48;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const SKY_HOW = [['🖐️', 'Lève les mains : l’avion les suit partout'], ['↔️', 'Mains à droite, il va à droite. Mains en haut, il monte'], ['⭕', 'Passe dans les anneaux pour garder du carburant']];

export const Sky = {
  buildSky() {
    const w = this.world = new RealWorld(this.stage, { fov: 60, fog: [260, 900], haze: '#cfe0ee', sun: [-0.45, 0.5, -0.62], shadowSize: 9, exposure: 0.92 }); w.sun.intensity = 3.2;
    this.sea = sea(w, { haze: '#c3d8ea' });
    this.p = V(0, 2, 0); this.v = V(); this.aimAt = V(0, 2, 0); this.speed = 24; this.left = 40; this.ringN = 0; this.miss = 0; this.serie = 0; this.hitT = 0; this.rings = []; this.props = []; this.made = 0; this.nextProp = 0; this.told = 0;
    this.seedA = rnd(0, 6.28); this.seedB = rnd(0, 6.28);
    const g = this.plane = biplane(w); w.add(g); this.prop = g.userData.prop; this.pilot = g.userData.pilot; this.pilotPose(0.016);
    const cl = []; for (let i = 0; i < (w.hi ? 34 : 18); i++) { const x = rnd(-330, 330), z = -rnd(120, 560), y = rnd(26, 95), s = rnd(16, 34); for (let k = 0; k < 4; k++) cl.push([x + rnd(-1, 1) * s, y + rnd(-0.2, 0.3) * s, z + rnd(-8, 8), s * rnd(0.6, 1.1)]); } cl.sort((a, b) => a[2] - b[2]); this.clouds = cloudBank(w, cl);
    this.ringG = torus(1, 0.075, 56); this.ringMats = [['#e8590c', '#ff5a00'], ['#e0a411', '#ffb000']].map(([c, e]) => { const m = std({ color: c, roughness: 0.25, metalness: 0.35, emissive: e, emissiveIntensity: 0.55 }); m.userData.own = true; return m; }); this.spray = new Puff(w, 300);
    // pointillés dorés : la route d'un anneau à l'autre
    const dm = std({ color: '#ffd76a', roughness: 0.3, emissive: '#ffb300', emissiveIntensity: 0.9 }); this.dots = new THREE.InstancedMesh(sphere(0.34, 10), dm, NDOT); this.dots.frustumCulled = false; w.scene.add(this.dots); this.dotL = [];
    while (this.ringZ(this.made) > -340) this.addRing(); while (this.nextProp > -420) this.addProp();
    this.skyMove(0.016, false);
  },
  // la route ondule doucement ; elle reste droite au début puis s'élargit
  ringZ(n) { return FIRST - n * STEP; },
  route(z) {
    const s = (FIRST - z) / STEP, a = smooth(1.5, 9, s) * 8 + smooth(9, 70, s) * 13, b = smooth(3, 10, s) * 5 + smooth(10, 70, s) * 6;
    return [a * (0.72 * Math.sin(s * 0.62 + this.seedA) + 0.28 * Math.sin(s * 1.13 + this.seedB)), 2.5 + b * (0.75 * Math.sin(s * 0.71 + this.seedB) + 0.25 * Math.sin(s * 1.3 + this.seedA))];
  },
  addRing() {
    const n = this.made++, z = this.ringZ(n), [x, y] = this.route(z), gold = n % 6 === 5, r = 8 - 2.6 * smooth(4, 70, n);
    const m = new THREE.Group(), o = part(this.ringG, this.ringMats[gold ? 1 : 0], { parent: m, scale: r }); o.userData.shared = true; o.castShadow = false; m.position.set(x, y, z); this.world.add(m); this.rings.push({ m, r, gold, x, y, z });
    for (let i = 1; i <= DOTS; i++) { const q = z + STEP * (1 - i / (DOTS + 1)); this.dotL.push({ z: q, p: this.route(q), on: true }); }
  },
  pilotPose(dt) { const q = this.v || V(), x = clamp(q.x / 26, -1, 1), y = clamp(q.y / 18, -1, 1); this.pilot.pose({ dt, hip: [0, 0.2, 0], tilt: [0.06, x * 0.1, x * 0.12], hands: [[-0.14 - x * 0.05, 0.42, 0.34], [0.14 - x * 0.05, 0.42, 0.34]], feet: [[-0.12, -0.2, 0.62], [0.12, -0.2, 0.62]], knees: [[-0.2, 1, 0.4], [0.2, 1, 0.4]], headTilt: [-y * 0.15, x * 0.35, x * 0.1] }); },
  addProp() {
    const z = this.nextProp; this.nextProp -= rnd(13, 24); const k = Math.random(), w = this.world; let g, r = 0, x = 0, y = 0, danger = false;
    if (k < 0.42) { const s = rnd(14, 34); x = (Math.random() < 0.5 ? -1 : 1) * rnd(36 + s, 190); g = island(w, s); y = -26; }
    else if (k < 0.62 && z < FIRST - STEP * 13) {   // pilier de roche : jamais sur la route, et assez loin d'elle pour passer
      const h = rnd(18, 40), c = this.route(z)[0], side = c > 0 ? -1 : 1; r = 3.6; danger = true; g = seaStack(w, h); g.userData.top = h - 25; y = -26; x = c + side * rnd(14, 26);
    } else { x = (Math.random() < 0.5 ? -1 : 1) * rnd(38, 90); y = rnd(-8, 28); g = balloon(w); }
    g.position.set(x, y, z); this.world.add(g); this.props.push({ g, z, x, r, danger });
  },
  drop(g) { this.world.scene.remove(g); g.traverse(o => { if (!o.userData.shared) o.geometry?.dispose(); if (o.material?.userData?.own) o.material.dispose(); }); },
  drawDots() {
    const M = this._m4 ||= new THREE.Matrix4(); let i = 0; for (const d of this.dotL) if (d.on && i < NDOT) { const s = 1 + 0.18 * Math.sin(this.t * 5 + d.z); this.dots.setMatrixAt(i++, M.makeScale(s, s, s).setPosition(d.p[0], d.p[1], d.z)); }
    this.dots.count = i; this.dots.instanceMatrix.needsUpdate = true;
  },
  skyMove(dt, live) {
    const f = this.rig.out?.fly || { x: 0, y: 0 }, end = this.phase === 'end', p = this.p, T = this.aimAt; this.hitT = Math.max(0, this.hitT - dt);
    // la cible : la position des mains, un peu attirée par l'anneau quand elle passe tout près
    const next = this.rings.find(r => !r.done); if (!end) { T.set(f.x * 26, 2 + f.y * (f.y > 0 ? 16 : 14), 0); this.rawAt = { x: T.x, y: T.y }; } else T.set(p.x * 0.98, this.win ? p.y + 6 : -20, 0);
    if (live && next) { const d = Math.hypot(next.x - T.x, next.y - T.y), k = 0.6 * smooth(next.r * 2.1, next.r * 0.7, d) * smooth(70, 30, p.z - next.z); T.x += (next.x - T.x) * k; T.y += (next.y - T.y) * k; }
    this.v.x = damp(this.v.x, clamp((T.x - p.x) * 3.4, -44, 44), 7, dt); this.v.y = damp(this.v.y, clamp((T.y - p.y) * 3.4, -34, 34), 7, dt); p.x += this.v.x * dt; p.y = clamp(p.y + this.v.y * dt, -23, 24);
    if (live) { this.speed = damp(this.speed, (24 + 20 * Math.min(1, this.time / LONG)) * (this.hitT > 0 ? 0.6 : 1), 1.2, dt); this.left -= dt; }
    if (this.phase !== 'count') p.z -= this.speed * dt;
    for (const d of this.dotL) if (d.on && d.z > p.z - 1.5) { d.on = false; if (live && Math.hypot(d.p[0] - p.x, d.p[1] - p.y) < 3.6) { this.points(5); this.app.sound.tick?.(1.5); this.world.bits.burst(V(d.p[0], d.p[1], d.z), { n: 5, speed: 5, size: 0.05, g: 2, colors: ['#ffd24a', '#ffffff'] }); } } this.dotL = this.dotL.filter(d => d.on);
    for (const r of this.rings) {
      if (r.done || p.z > r.z) continue; r.done = true; if (!live) continue;
      if (Math.hypot(p.x - r.x, p.y - r.y) < r.r + 0.6) {
        this.ringN++; this.serie++; const pts = (r.gold ? 150 : 50) + Math.min(100, this.serie * 5); this.points(pts, r.m.position); this.left = Math.min(45, this.left + (r.gold ? 1.6 : 0) + 2.2 - 0.8 * Math.min(1, this.time / LONG)); this.app.sound.star(); r.hit = 0.001; this.world.bits.burst(r.m.position, { n: 26, speed: 12, size: 0.07, g: 3, colors: ['#ffd24a', '#ffffff', '#ff9a3a'] }); if (r.gold) this.hype('wouh'); if (this.serie % 8 === 0) { this.hype('ouais'); this.say(`${this.serie} anneaux d’affilée !`); }
      } else { this.serie = 0; this.miss++; this.word('Raté', { x: this.app.W / 2, y: this.app.H * 0.36 }, { color: '#fff', size: 0.05 }); }
    }
    for (const r of this.rings) if (r.hit) { r.hit += dt * 4; r.m.scale.setScalar(1 + r.hit * 0.8); r.m.visible = r.hit < 1.4; }
    if (live && this.hitT <= 0) for (const q of this.props) if (q.danger && Math.abs(q.z - p.z) < 3.5 && Math.abs(q.x - p.x) < q.r + 1.4 && p.y < q.g.userData.top) { this.hitT = 1.4; this.left -= 4; this.serie = 0; this.v.x = Math.sign(p.x - q.x || 1) * 30; this.world.shake(0.8); this.sfx.boom(); this.hype('oh'); this.word('CRAC !', this.plane.position, { color: '#fff', burst: C.red, size: 0.1 }); this.word('–4 s', { x: this.app.W / 2, y: this.app.H * 0.2 }, { color: C.red }); break; }
    if (live && this.told === 0 && this.time > LONG * 0.5) { this.told = 1; this.say('Ça accélère !'); }
    this.rings = this.rings.filter(r => { if (r.z > p.z + 14) { this.drop(r.m); return false; } return true; }); this.props = this.props.filter(q => { if (q.z > p.z + 25) { this.drop(q.g); return false; } return true; });
    while (this.ringZ(this.made) > p.z - 340) this.addRing(); while (this.nextProp > p.z - 420) this.addProp(); this.drawDots();
    if (live && this.left <= 0) this.over(false, 'Plus de carburant', `${this.ringN} anneaux traversés`);
    else if (live && this.time > LONG) { this.points(this.left * 20); this.over(true, 'Quel vol !', `${this.ringN} anneaux traversés`); }
    const g = this.plane; g.position.copy(p); g.rotation.set(this.v.y * 0.016, -this.v.x * 0.010, -clamp(this.v.x * 0.026, -0.85, 0.85) + (this.hitT > 0.6 ? Math.sin(this.t * 40) * 0.15 : 0)); this.prop.rotation.z += dt * 38;
    this.sea.position.set(p.x, -26, p.z - 300); this.sea.material.uniforms.time.value = this.t; shoalTime(this.t); this.clouds.position.z = p.z; this.clouds.position.x = p.x * 0.7; this.pilotPose(dt); this.spray.update(dt, this.app.H);
    if (p.y < -9 && this.phase === 'play' && Math.random() < 0.5) this.spray.add(V(p.x + rnd(-1, 1), -25.6, p.z - 2), V(0, 4, -this.speed * 0.5), { size: 2, life: 0.8, spread: 2.4, a: 0.35, g: 7 });
    // la caméra suit doucement : ainsi l'avion se déplace vraiment à l'écran, comme la main
    const cam = this.world.camera, q = this.eye ||= { x: p.x, y: p.y }; q.x = damp(q.x, p.x * 0.78, 5, dt); q.y = damp(q.y, p.y * 0.78 + 0.4, 5, dt); cam.position.set(q.x, q.y + 3, p.z + 13); cam.lookAt(q.x * 1.02, q.y + 0.9, p.z - 16); cam.rotateZ(-this.v.x * 0.0035); cam.updateMatrixWorld(); this.world.sunAt(p);
  },
  skyHud(c, W, H, u) {
    this.drawScore(c, W, u); this.drawTime(c, W, u, this.left); txt(c, 'carburant', W / 2, 16 + u * 1.75, u * 0.42, { body: true }); drawEmoji(c, '⭕', 16 + u * 2.3, 16 + u * 0.65, u * 0.85); txt(c, String(this.ringN), 16 + u * 3, 16 + u * 0.68, u, { align: 'left' }); if (this.serie > 2) txt(c, 'Série ' + this.serie, W - 24, 16 + u * 1.8, u * 0.6, { align: 'right', color: C.yellow });
    // viseur : là où les mains envoient l'avion
    const f = this.rig.out.fly, a = this.pt(this.plane.position); if (this.rawAt) { const s = this.pt(V(this.rawAt.x, this.rawAt.y, this.p.z)), R = H * 0.036, dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy); c.save(); c.globalAlpha = f.ok ? 1 : 0.35; if (d > H * 0.09) { c.setLineDash([10, 12]); c.lineCap = 'round'; for (const [l, k] of [[9, INK], [4, '#fff']]) { c.lineWidth = l; c.strokeStyle = k; c.beginPath(); c.moveTo(a.x + dx / d * H * 0.05, a.y + dy / d * H * 0.05); c.lineTo(s.x - dx / d * R, s.y - dy / d * R); c.stroke(); } c.setLineDash([]); } for (const [l, k] of [[11, INK], [5, C.yellow]]) { c.lineWidth = l; c.strokeStyle = k; c.beginPath(); c.arc(s.x, s.y, R, 0, 7); c.stroke(); } c.restore(); }
    // flèche vers le prochain anneau s'il est loin de l'axe
    const r = this.rings.find(q => !q.done); if (r) { const s = this.pt(r.m.position), dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy); if (d > H * 0.16) { c.save(); c.translate(a.x + dx / d * H * 0.17, a.y + dy / d * H * 0.17); c.rotate(Math.atan2(dy, dx)); c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -16); c.lineTo(-4, 0); c.lineTo(-12, 16); c.closePath(); c.fillStyle = '#ff8a1f'; c.lineWidth = 9; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore(); } }
    if (this.rig.present && !f.ok) txt(c, 'Lève une main ou les deux devant toi', W / 2, H * 0.9, H * 0.045, { color: C.yellow });
  },
};
