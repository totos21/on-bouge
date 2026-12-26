// Bowling : on balance le bras en arrière puis en avant. 10 manches, avec le vrai calcul des points.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, plane, canvasTex, damp, clamp, instanced, place } from './engine.js';
import { RoomWorld, lighten, bright, pbr, pbrTex, metal, paint, glow } from './mats.js';
import { part, pinShape, pinMat, bowlBall } from './gear.js';
import { LANE, HALF, BR, rack, throwBall, stepSim, settled, scoreCard, marks } from './bowlingCore.js';
import { txt, panel, INK, bar } from './hud.js';

export class BowlingGame extends TeenGame {
  constructor(app) { super(app, 'bowling'); }
  build() {
    const w = this.world = new RoomWorld(this.stage, { fov: 50, key: [1.5, 7, 3], keyPower: 2.6, shadowSize: 4, exposure: 0.95, env: 0.6, back: '#0a0b14', wall: '#2c2740', hemi: ['#b9b4e6', '#5c4636', 0.75], lamps: [['#ffe9c8', 14, 0, 4.8, 1, 5, 0.7], ['#ffe9c8', 14, 0, 4.8, -3, 5, 0.7], ['#6f7dff', 7, -5, 2.6, -2, 0.6, 7], ['#ff5fa8', 7, 5, 2.6, -2, 0.6, 7]] }), P = (g, m, o) => part(g, m, { parent: w.scene, ...o }), L = LANE + 2, flatR = [-Math.PI / 2, 0, 0], XS = [0, -1.75, 1.75, -3.5, 3.5];
    // piste vernie : lames de bois, flèches, repères ; légèrement transparente pour laisser voir les reflets
    const wood = canvasTex(512, 2048, (c, W, H) => {
      const img = pbrTex('laminate_floor_02', 'd').image; c.fillStyle = '#d9a564'; c.fillRect(0, 0, W, H); c.globalAlpha = 0.5; if (img) for (let i = 0; i < 4; i++) c.drawImage(img, 0, i * 512, 512, 512); c.globalAlpha = 1;
      for (let i = 0; i < 39; i++) for (let y = -Math.random() * 300; y < H;) { const h = 260 + Math.random() * 500; c.fillStyle = ['#e2ae6b', '#d19a55', '#e9bb7d', '#c98f4c', '#dca763'][Math.floor(Math.random() * 5)]; c.globalAlpha = 0.5; c.fillRect(i * W / 39, y, W / 39, h); c.globalAlpha = 0.4; c.strokeStyle = '#6d431c'; c.lineWidth = 1; c.strokeRect(i * W / 39, y, W / 39, h); y += h; }
      c.globalAlpha = 1; c.fillStyle = '#5b2412'; for (let i = -3; i <= 3; i++) { const x = W / 2 + i * 64, y = H * 0.72 + Math.abs(i) * 26; c.beginPath(); c.moveTo(x, y - 46); c.lineTo(x + 13, y + 10); c.lineTo(x, y); c.lineTo(x - 13, y + 10); c.fill(); } for (let i = -4; i <= 4; i++) if (i) { c.beginPath(); c.ellipse(W / 2 + i * 52, H * 0.87, 7, 12, 0, 0, 7); c.fill(); }
    });
    const lm = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.17, transparent: true, opacity: 0.84 }), side = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.2 }); lm.userData.own = side.userData.own = true;
    const gut = new THREE.CylinderGeometry(0.12, 0.12, L, 18, 1, true, Math.PI / 2, Math.PI), gm = paint('#1d1f29', 0.35, { side: THREE.DoubleSide }), cap = paint('#3b3f4e', 0.3); XS.forEach((x, i) => { P(plane(HALF * 2, L), i ? side : lm, { pos: [x, 0, -L / 2], rot: flatR }).castShadow = false; for (const s of [-1, 1]) { P(gut, gm, { pos: [x + s * (HALF + 0.12), 0, -L / 2], rot: [Math.PI / 2, Math.PI / 2, 0] }).castShadow = false; if (i < 3) P(box(0.13, 0.12, L, 0.03), cap, { pos: [x + s * (HALF + 0.31), -0.01, -L / 2] }); } });
    P(plane(16, L + 6), paint('#0b0c12', 0.9), { pos: [0, -0.5, -L / 2], rot: flatR });
    // zone d'élan en parquet, ligne de faute, retour de boules
    P(plane(16, 6), pbr('laminate_floor_02', { x: 7, y: 2.6, n: 0.5, color: '#d8b48a', hi: w.hi, ...(w.hi ? {} : { roughness: 0.3 }) }), { pos: [0, -0.004, 3], rot: flatR }).castShadow = false; P(box(16, 0.012, 0.05, 0), paint('#15161c', 0.4), { pos: [0, 0.001, 0.02] }); for (let i = -4; i <= 4; i++) P(new THREE.CircleGeometry(0.018, 16), paint('#5b2412', 0.5), { pos: [i * 0.13, 0.001, 0.6], rot: flatR, shadow: false });
    P(box(0.42, 0.42, 1.5, 0.12), paint('#1b1d27', 0.35), { pos: [0.875, 0.16, 1.05] }); P(box(0.3, 0.06, 1.3, 0.03), metal('#aeb4c0', 0.3), { pos: [0.875, 0.39, 1.05] }); [['#7b0f1c', '#e2556a'], ['#0f5b4b', '#4fd0ae'], ['#4a1680', '#a96cf0']].forEach(([a, b], i) => { const q = bowlBall(BR, a, b); q.position.set(0.875, 0.42 + BR, 0.62 + i * 0.26); q.rotation.set(i, i * 2, 0); w.add(q); });
    // murs, bandeaux lumineux, plafond en gradins
    for (const s of [-1, 1]) { P(box(0.3, 5, L + 9, 0), pbr('brushed_concrete', { x: 7, y: 1.6, color: bright('#8a7fb8', 1.9), hi: false }), { pos: [s * 4.75, 1.5, -L / 2 + 2], shadow: false }); P(box(0.06, 0.05, L + 6, 0), glow(s < 0 ? '#5b74ff' : '#ff4f9e', 3), { pos: [s * 4.55, 0.35, -L / 2 + 2], shadow: false }); P(box(0.06, 0.05, L + 6, 0), glow(s < 0 ? '#5b74ff' : '#ff4f9e', 3), { pos: [s * 4.55, 2.55, -L / 2 + 2], shadow: false }); for (let i = 0; i < 7; i++) P(box(0.14, 2, 0.9, 0.03), paint(i % 2 ? '#4a3f78' : '#6a58ae', 0.6), { pos: [s * 4.56, 1.45, 1.5 - i * 2.7], shadow: false }); }
    for (let i = 0; i < 8; i++) { const z = 2 - i * 2.7; P(box(10, 0.3, 1.9, 0.03), paint('#191a26', 0.8), { pos: [0, 3.55, z], shadow: false }); P(box(6.5, 0.03, 0.12, 0), glow('#ffdcae', 3.4), { pos: [0, 3.36, z + 1.28], shadow: false }); }
    // fosse et fronton lumineux au-dessus des quilles
    const art = canvasTex(2048, 300, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a3a'); g.addColorStop(0.6, '#4a1470'); g.addColorStop(1, '#c4306e'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; c.fillRect(Math.random() * W, Math.random() * H * 0.6, 2, 2); } c.strokeStyle = 'rgba(255,150,220,.55)'; c.lineWidth = 2; for (let i = -30; i <= 30; i++) { c.beginPath(); c.moveTo(W / 2 + i * 24, H * 0.72); c.lineTo(W / 2 + i * 150, H); c.stroke(); } for (let i = 0; i < 6; i++) { const y = H * 0.72 + i * i * 3.4; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.font = 'italic 900 190px "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff4fa8'; c.shadowBlur = 46; c.fillStyle = '#fff3d6'; for (let i = 0; i < 2; i++) c.fillText('STRIKE CLUB', W / 2, H * 0.44); });
    const am = new THREE.MeshBasicMaterial({ map: art, color: new THREE.Color(1.15, 1.15, 1.15) }); am.userData.own = true; P(box(9.4, 1.5, 0.3, 0.03), paint('#0f1018', 0.4), { pos: [0, 1.62, -LANE + 0.33], shadow: false }); P(plane(9.2, 1.35), am, { pos: [0, 1.62, -LANE + 0.49], shadow: false }); P(box(9.4, 0.035, 0.05, 0), glow('#ffe2b0', 5), { pos: [0, 0.86, -LANE + 0.44], shadow: false });
    P(box(9.4, 2, 0.1, 0), paint('#08080d', 0.9), { pos: [0, 0.4, -LANE - 1.9], shadow: false }); for (const x of [-2.625, -0.875, 0.875, 2.625]) P(box(0.22, 1.1, 2.6, 0.02), paint('#20222e', 0.4), { pos: [x, 0.4, -LANE - 0.85] });
    const pit = new THREE.PointLight('#ffe4bd', 9, 5, 1.6); pit.position.set(0, 0.95, -LANE + 0.75); w.add(pit);
    // quilles, boule, et leurs reflets dans le vernis (copies retournées sous la piste)
    const pg = pinShape().clone(), pm = pinMat(), rows = rack(); instanced(pg, pm, XS.slice(1).flatMap(x => rows.map(p => place(x + p.x, 0, -p.d))), { parent: w.scene, outline: false });
    const mir = this.mir = new THREE.Group(); mir.scale.y = -1; w.add(mir); this.pinM = rows.map(() => { const g = new THREE.Group(); part(pg, pm, { parent: g }); w.add(g); const r = new THREE.Group(); part(pg, pm, { parent: r, shadow: false }); mir.add(r); g.userData.r = r; return g; });
    const sign = new THREE.Mesh(plane(9.2, 1.35), am); sign.position.set(0, 1.62, -LANE + 0.49); mir.add(sign);
    this.ballM = bowlBall(BR); w.add(this.ballM); this.ballR = part(this.ballM.geometry, this.ballM.material, { parent: mir, shadow: false });
    const arr = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc21a').multiplyScalar(1.6), transparent: true, depthWrite: false }); arr.userData.own = true; this.arrow = new THREE.Group(); w.add(this.arrow); for (let i = 0; i < 5; i++) { const m = arr.clone(); m.userData.own = true; m.opacity = 0.85 - i * 0.15; part(cone3(), m, { parent: this.arrow, shadow: false, pos: [0, 0.01, -0.5 - i * 0.42], rot: flatR }); }
    lighten(w, [0.3, 0.27, 0.3]);
    this.pins = rack(); this.rolls = []; this.card = scoreCard([]); this.st = 'aim'; this.stT = 0; this.x = 0; this.roll = 0; this.ball = null; this.clap = 0; this.lift = 0;
    this.camP = V(0, 1.5, 2.3); this.look = V(0, 0.3, -6); this.sync(0);
  }
  idle(dt) { this.aim(dt); this.sync(dt); }
  after(dt) { this.sync(dt); }
  aim(dt) {
    const r = this.rig; let t = r.present ? r.out.lean * 0.42 : r.mouse ? r.mouse.x * 0.7 : 0;
    if (r.keys.has('ArrowLeft') || r.keys.has('ArrowRight')) t = this.x + (r.keys.has('ArrowRight') ? 1 : -1) * 0.3;
    this.x = damp(this.x, clamp(t, -0.38, 0.38), 6, dt);
  }
  step(dt) {
    this.stT += dt; const r = this.rig;
    if (this.st === 'aim') {
      this.aim(dt);
      const s = r.ev.swing || (r.ev.tap && !r.present ? { power: 0.7, dir: 0, spin: 0 } : null);
      if (s && this.stT > 0.4) {
        // à la souris : la vitesse du curseur donne l'effet
        const m = s.mouse ? clamp((this.app.body.hitters.find(h => h.mouse)?.vx || 0) / 2500, -1, 1) : 0;
        this.ball = throwBall({ x: this.x, dir: s.dir * 0.8, power: s.power, spin: s.spin * 0.8 + m });
        this.st = 'roll'; this.stT = 0; this.sfx.roll(); this.app.sound.whoosh();
      }
    } else if (this.st === 'roll') {
      const n = stepSim(this.ball, this.pins, dt); this.roll += this.ball.vd * dt / BR;
      if (n) { this.sfx.pins(n); this.world.shake(0.03 * n); this.world.bits.burst(V(this.ball.x, 0.25, -this.ball.d), { n: 8, speed: 2.5, size: 0.012, colors: ['#ffffff', '#ffe2b0'] }); }
      if (this.ball.gutter && !this.saidGutter) { this.saidGutter = true; this.word('Rigole…', { x: this.app.W / 2, y: this.app.H * 0.4 }, { color: '#fff' }); this.app.sound.pouf(); }
      if ((settled(this.ball, this.pins) && this.stT > 1) || this.stT > 7) { this.st = 'count'; this.stT = 0; this.count(); }
    } else if (this.st === 'count' && this.stT > 1.5) {
      const c = this.card;
      if (c.over) { this.score = c.total; const s = this.rolls.filter(v => v === 10).length; this.over(true, c.total >= 200 ? 'Quel score !' : 'Partie finie', `Strikes : ${s}`); return; }
      if (c.standing === 10) { this.pins = rack(); this.lift = 1; } else for (const p of this.pins) if (p.down) p.gone = true; else { p.x = p.x0; p.d = p.d0; p.vx = p.vd = 0; }
      this.ball = null; this.saidGutter = false; this.st = 'aim'; this.stT = 0;
    }
    this.sync(dt);
  }
  count() {
    const before = this.card.standing, n = this.pins.filter(p => p.down && !p.gone).length;
    this.rolls.push(n); this.card = scoreCard(this.rolls); this.score = this.card.total;
    if (n === 10 && before === 10) { this.say('Strike !', C.yellow, 1.6); this.sfx.win(); this.hype(this.rolls.at(-2) === 10 ? 'corne' : 'ovation'); this.app.fx.confetti(this.app.W, this.app.H, 70); this.world.bits.burst(V(0, 0.6, -LANE), { n: 40, speed: 5, size: 0.03 }); }
    else if (n === before) { this.say('Spare !', C.teal, 1.6); this.sfx.good(); this.hype('ouais'); }
    else { if (n > 6 || !n) this.hype(n ? 'bravo' : 'oh'); this.say(n === 0 ? 'Aucune quille' : n === 1 ? '1 quille' : n + ' quilles', '#fff', 1.3); }
  }
  sync(dt) {
    this.lift = damp(this.lift, 0, 4, dt);
    this.pins.forEach((p, i) => {
      const g = this.pinM[i]; g.visible = !p.gone; g.position.set(p.x, this.lift * 1.2, -p.d);
      // tombe dans la direction du choc, en pivotant sur sa base
      const a = p.fall * Math.PI / 2; if (p.down) g.quaternion.setFromAxisAngle(V(-p.dd, 0, -p.dx).normalize(), a); else g.quaternion.identity();
      g.position.y += p.down ? Math.sin(p.fall * Math.PI) * 0.09 + p.fall * 0.05 : 0;
    });
    for (const g of this.pinM) { const r = g.userData.r; r.visible = g.visible; r.position.copy(g.position); r.quaternion.copy(g.quaternion); }
    const b = this.ball, cam = this.world.camera;
    if (b) { this.ballM.position.set(b.x, BR + b.y, -b.d); this.ballM.rotation.x = -this.roll; this.ballM.visible = b.d < LANE + 1.5; }
    else { this.ballM.visible = true; this.ballM.position.set(this.x, BR + Math.abs(Math.sin(this.t * 2)) * 0.03, 0.15); this.ballM.rotation.x = 0; }
    this.ballR.visible = this.ballM.visible; this.ballR.position.copy(this.ballM.position); this.ballR.quaternion.copy(this.ballM.quaternion);
    this.arrow.visible = !b && this.phase !== 'end'; this.arrow.position.set(this.x, 0, Math.sin(this.t * 5) * 0.06);
    const far = b ? Math.min(b.d, LANE - 3.6) : 0;
    this.camP.lerp(b ? V(b.x * 0.4, 1.15, -far + 1.9) : V(this.x * 0.5, 1.5, 2.5), 1 - Math.exp(-(b ? 5 : 3) * dt)); this.look.lerp(V(0, b ? 0.2 : 0.35, b ? -Math.max(far + 3, LANE * 0.6) - 1 : -3.6), 1 - Math.exp(-4 * dt));
    cam.position.copy(this.camP); cam.lookAt(this.look); cam.updateMatrixWorld(); this.world.sunAt(V(0, 0, -(b ? far + 2 : 1)));
  }
  hud(c, W, H, u) {
    const c0 = this.card, cw = Math.min(W * 0.068, 92), x0 = W / 2 - cw * 5.2, y = 14, h = cw * 0.92;
    c0.frames.forEach((f, i) => {
      const x = x0 + i * cw + (i === 9 ? 0 : 0), w = i === 9 ? cw * 1.35 : cw, on = i === c0.cur;
      c.fillStyle = INK; c.fillRect(x, y, w, h); c.fillStyle = on ? C.yellow : '#fff'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
      const m = marks(f), n = i === 9 ? 3 : 2; m.forEach((s, k) => txt(c, s, x + w * (k + 0.5) / n, y + h * 0.3, h * 0.34, { color: s === 'X' ? C.red : s === '/' ? C.blue : INK, stroke: null }));
      if (f.total != null) txt(c, String(f.total), x + w / 2, y + h * 0.72, h * 0.36, { color: INK, stroke: null });
    });
    txt(c, 'Total ' + c0.total, W - 24, y + h + u * 0.7, u * 0.8, { align: 'right' });
    if (this.st === 'aim' && this.phase === 'play') txt(c, this.rig.present ? (this.stT > 6 ? 'Bras en bas, en arrière, puis lance vers l’avant' : 'À toi : place-toi et lance') : 'Place-toi à la souris, clique pour lancer', W / 2, H * 0.21, H * 0.042, { body: true });
  }
}
function cone3() { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0, 0.24); s.lineTo(0.13, 0); s.lineTo(0, 0.07); return new THREE.ShapeGeometry(s); }
