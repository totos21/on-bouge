// La salle d'arcade : huit bornes 3D. On garde la main devant une borne, ou on clique.
import { THREE, V, C, box, cyl, sphere, torus, capsule, plane, canvasTex, damp } from './engine.js';
import { RoomWorld, lighten, pbr, metal, paint, glow, bright } from './mats.js';
import { std, once } from './real.js';
import { part, join, vpaint, vsteel, glove, pinShape, pinMat, bowlBall } from './gear.js';
import { raceCar } from './vehicles.js';
import { TEEN_GAMES, teens, player, best, champion } from './list.js';
import { txt, panel, HoldButton, cursors, thumb, INK, FONT } from './hud.js';
import { prepareHorse } from './horse.js';
import { startBeat } from './beat.js';

const P = (parent, g, m, o) => part(g, m, { parent, shadow: false, ...o });
const PROPS = {
  boxing(g) { const q = glove('#b3161e', 1); q.scale.setScalar(2.3); q.position.y = 0.02; q.rotation.y = 0.5; g.add(q); },
  bowling(g) { for (const [x, z] of [[-0.14, -0.06], [0.0, -0.14]]) P(g, pinShape().clone(), pinMat(), { pos: [x, -0.3, z], scale: 1.6 }); const b = bowlBall(0.17); b.position.set(0.13, -0.12, 0.08); b.rotation.x = 0.3; g.add(b); },
  fitness(g) { const L = [[cyl(0.022, 0.022, 0.62, 18), '#c9ced6', [0, 0, 0], [0, 0, Math.PI / 2]]]; for (const s of [-1, 1]) L.push([cyl(0.2, 0.2, 0.055, 36), '#1b1d22', [s * 0.2, 0, 0], [0, 0, Math.PI / 2]], [new THREE.TorusGeometry(0.185, 0.016, 8, 36), '#c62a1c', [s * 0.23, 0, 0], [0, Math.PI / 2, 0]], [cyl(0.14, 0.14, 0.045, 30), '#23262d', [s * 0.255, 0, 0], [0, 0, Math.PI / 2]], [cyl(0.05, 0.05, 0.05, 20), '#c9ced6', [s * 0.3, 0, 0], [0, 0, Math.PI / 2]]); P(g, join(L), vsteel()); },
  equi(g) { const m = P(g, new THREE.TorusGeometry(0.17, 0.042, 12, 40, Math.PI * 1.5).rotateZ(-Math.PI * 0.25), metal('#f2b42c', 0.22), { pos: [0, 0.02, 0] }); m.scale.z = 0.6; for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.722; P(g, box(0.018, 0.028, 0.06, 0.004), metal('#6b4a12', 0.5), { pos: [Math.cos(a) * 0.17, 0.02 + Math.sin(a) * 0.17, 0] }); } },
  drive(g) { const c = raceCar('#b80f18', '#f1f1ee', 1); c.scale.setScalar(0.165); c.position.y = -0.13; c.rotation.y = Math.PI * 0.78; g.add(c); },
  rail(g) { const t = canvasTex(256, 256, (c) => { [['#f2efe6', 126], ['#b3161e', 104], ['#f2efe6', 80], ['#b3161e', 56], ['#e8b21c', 28]].forEach(([k, r]) => { c.fillStyle = k; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }); }), m = std({ map: t, roughness: 0.5 }); m.userData.own = true; P(g, cyl(0.29, 0.29, 0.05, 48), metal('#5b616c', 0.4), { rot: [Math.PI / 2, 0, 0] }); P(g, new THREE.CircleGeometry(0.28, 48), m, { pos: [0, 0, 0.027] }); for (const [x, y] of [[0.03, 0.02], [-0.07, 0.06], [0.1, -0.09]]) P(g, new THREE.CircleGeometry(0.013, 14), paint('#050505', 1), { pos: [x, y, 0.029] }); },
  saber(g) { for (const [s, c] of [[-1, '#ff8a1f'], [1, '#12c2b0']]) { const k = new THREE.Group(); k.rotation.z = s * 0.6; g.add(k); const at = { pos: [0, 0.12, s * 0.05] }; P(k, capsule(0.017, 0.46), glow('#ffffff', 2.5), at); const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.4), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.own = true; P(k, capsule(0.034, 0.46), m, at); P(k, join([[cyl(0.03, 0.03, 0.2, 22), '#c3c8d0'], [cyl(0.036, 0.03, 0.03, 22), '#16181d', [0, 0.1, 0]], ...[0, 1, 2, 3].map(i => [new THREE.TorusGeometry(0.031, 0.005, 6, 22), '#16181d', [0, -0.08 + i * 0.025, 0], [Math.PI / 2, 0, 0]])]), vsteel(), { pos: [0, -0.24, s * 0.05] }); } },
  athle(g) { const L = [[box(0.64, 0.085, 0.03, 0.01), '#f2f3f5', [0, 0.2, 0]], ...[-0.24, -0.08, 0.08, 0.24].map(x => [box(0.08, 0.087, 0.032, 0.006), '#b3161e', [x, 0.2, 0]]), [box(0.6, 0.022, 0.022, 0.006), '#c3c8d0', [0, 0.02, 0]]]; for (const s of [-1, 1]) L.push([box(0.028, 0.46, 0.028, 0.006), '#c3c8d0', [s * 0.28, -0.03, 0]], [box(0.036, 0.028, 0.32, 0.01), '#8d939d', [s * 0.28, -0.26, 0.12]], [box(0.05, 0.05, 0.09, 0.015), '#22262e', [s * 0.28, -0.24, 0.23]]); P(g, join(L), vpaint()); },
  ski(g) { for (const s of [-1, 1]) { const k = new THREE.Group(); k.rotation.z = s * 0.42; g.add(k); P(k, join([[box(0.075, 0.66, 0.014, 0.006), '#b3161e', [0, 0, s * 0.03]], [box(0.075, 0.14, 0.014, 0.006), '#b3161e', [0, 0.385, s * 0.03 + 0.03], [0.5, 0, 0]], [box(0.077, 0.16, 0.015, 0.006), '#f2f3f5', [0, 0.17, s * 0.03]], [box(0.06, 0.08, 0.045, 0.012), '#1b1d22', [0, -0.03, s * 0.03 + 0.025]], [box(0.05, 0.06, 0.05, 0.012), '#1b1d22', [0, -0.17, s * 0.03 + 0.025]]]), vpaint()); } },
};
// flanc de borne : silhouette de vraie borne d'arcade (z vers l'avant, y vers le haut)
const PROF = [[-0.42, 0], [0.34, 0], [0.34, 0.86], [0.5, 0.98], [0.5, 1.08], [0.24, 1.2], [0.14, 1.95], [0.36, 2.12], [0.36, 2.46], [-0.42, 2.46]];
const flank = once(() => { const s = new THREE.Shape(); PROF.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }); g.rotateY(-Math.PI / 2); return g; });
const trim = once(() => { const c = new THREE.CurvePath(); for (let i = 1; i < PROF.length - 1; i++) c.add(new THREE.LineCurve3(V(0, PROF[i][1], PROF[i][0]), V(0, PROF[i + 1][1], PROF[i + 1][0]))); return new THREE.TubeGeometry(c, 90, 0.013, 6); });

export class ArcadeScene {
  constructor(app) { this.app = app; this.three = true; }
  enter() {
    const app = this.app;
    this.t = 0; this.cool = 0.9; this.hot = -1; teens(app.store);
    const w = this.world = new RoomWorld(app.stage, { fov: 42, key: [2.5, 7, 6], keyPower: 2.1, shadowSize: 6, exposure: 1.0, env: 0.75, back: '#0b0a14', wall: '#231d38', hemi: ['#a79be6', '#5a3a55', 0.7], lamps: [['#ffe6c4', 13, 0, 4.8, 2, 6, 0.6], ['#ff4f9e', 8, -5, 2.4, 1, 0.6, 6], ['#4f7bff', 8, 5, 2.4, 1, 0.6, 6], ['#fff0dd', 6, 0, 3, 5.6, 6, 0.4]] });
    // moquette à motifs, mur de briques peintes, néons, plafond technique
    const floor = canvasTex(1024, 1024, (c, W) => { c.fillStyle = '#15112b'; c.fillRect(0, 0, W, W); const K = ['#7a1f5c', '#1f4f8c', '#0f6f67', '#a8761a', '#6a2fa8']; for (let i = 0; i < 150; i++) { const x = Math.random() * W, y = Math.random() * W, r = 12 + Math.random() * 44; c.strokeStyle = c.fillStyle = K[i % 5]; c.lineWidth = 5; for (const dx of [0, W, -W]) for (const dy of [0, W, -W]) { c.save(); c.translate(x + dx, y + dy); c.rotate(i); c.beginPath(); if (i % 3 === 0) { c.arc(0, 0, r, 0, 4); c.stroke(); } else if (i % 3 === 1) { c.moveTo(0, -r); c.lineTo(r * 0.8, r * 0.6); c.lineTo(-r * 0.8, r * 0.6); c.closePath(); c.stroke(); } else { c.arc(0, 0, r * 0.22, 0, 7); c.fill(); } c.restore(); } } for (let i = 0; i < 60000; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.06)'; c.fillRect(Math.random() * W, Math.random() * W, 2, 2); } });
    floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(9, 5); const fm = std({ map: floor, roughness: 0.95 }); fm.userData.own = true; const R = (g, m, o) => part(g, m, { parent: w.scene, ...o }); R(plane(36, 20), fm, { rot: [-Math.PI / 2, 0, 0] }).castShadow = false;
    R(plane(36, 8), pbr('brushed_concrete', { x: 9, y: 2, color: bright('#7a6fa8', 1.5), hi: false }), { pos: [0, 4, -2.7] }).castShadow = false; for (const [y, c] of [[0.18, '#ff3f94'], [3.3, '#3f7bff']]) { R(box(36, 0.05, 0.05, 0), glow(c, 3.5), { pos: [0, y, -2.62], shadow: false }); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying float v; void main() { v = uv.y * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; uniform vec3 c; void main() { gl_FragColor = vec4(c, pow(1.0 - abs(v), 2.5) * 0.55); }' }); m.userData.own = true; R(plane(36, 2), m, { pos: [0, y, -2.66], shadow: false }); }
    this.cabs = TEEN_GAMES.map((g, i) => this.cabinet(g, i)); lighten(w, [0.3, 0.27, 0.36]);
    this.back = new HoldButton({ text: 'Retour', icon: '🚪', fill: '#fff', hold: 1.4, onPress: () => app.go('home') });
    this.next = new HoldButton({ text: '', icon: '👤', fill: '#fff', onPress: () => { const t = teens(app.store); t.current = (t.current + 1) % t.players.length; app.save(); app.sound.pop(); } });
    this.add = new HoldButton({ text: 'Ajouter', icon: '➕', fill: C.yellow, onPress: () => app.askPlayer() });
    startBeat(app.sound, 'menu');
  }
  exit() { this.app.sound.stopMusic(); this.world?.dispose(); this.world = null; }

  cabinet(g, i) {
    const a = (i - (TEEN_GAMES.length - 1) / 2) * 0.17, R = 7.6, grp = new THREE.Group(); this.world.add(grp);
    grp.position.set(Math.sin(a) * R, 0, 7.2 - Math.cos(a) * R); grp.rotation.y = -a;
    const Q = (geo, m, o) => part(geo, m, { parent: grp, ...o }), dark = new THREE.Color(g.color).multiplyScalar(0.42), body = std({ color: dark, roughness: 0.28 }), blk = paint('#101116', 0.45); body.userData.own = true;
    for (const x of [-0.56, 0.605]) Q(flank(), body, { pos: [x, 0, 0] }); for (const x of [-0.585, 0.585]) Q(trim(), glow(g.color, 2.2), { pos: [x, 0, 0], shadow: false });
    Q(box(1.1, 0.88, 0.68, 0.02), blk, { pos: [0, 0.44, -0.02] }); const art = canvasTex(512, 400, (c, W, H) => { c.fillStyle = '#' + dark.getHexString(); c.fillRect(0, 0, W, H); c.fillStyle = g.color; for (let i = 0; i < 6; i++) { c.globalAlpha = 0.85 - i * 0.13; c.beginPath(); c.moveTo(-20, H - i * 58); c.lineTo(W + 20, H - 150 - i * 58); c.lineTo(W + 20, H - 178 - i * 58); c.lineTo(-20, H - 28 - i * 58); c.fill(); } }), am = std({ map: art, roughness: 0.4 }); am.userData.own = true; Q(plane(1.08, 0.86), am, { pos: [0, 0.45, 0.323], shadow: false }); Q(box(1.1, 2.44, 0.1, 0.02), blk, { pos: [0, 1.22, -0.37] }); Q(box(1.1, 0.05, 0.36, 0.01), blk, { pos: [0, 1.1, 0.36], rot: [0.43, 0, 0] }); Q(box(1.1, 0.14, 0.05, 0.01), blk, { pos: [0, 0.98, 0.46] });
    // monnayeur, haut-parleurs, commandes
    const k = [[box(0.42, 0.44, 0.03, 0.012), '#1b1d23', [0, 0.36, 0.33]], [box(0.17, 0.3, 0.02, 0.006), '#3a3e48', [-0.1, 0.38, 0.347]], [box(0.17, 0.3, 0.02, 0.006), '#3a3e48', [0.1, 0.38, 0.347]], ...[-0.1, 0.1].flatMap(x => [[box(0.05, 0.07, 0.02, 0.004), '#c62a1c', [x, 0.46, 0.355]], [box(0.008, 0.045, 0.004, 0), '#0a0b0e', [x, 0.46, 0.367]], [box(0.09, 0.05, 0.02, 0.004), '#0a0b0e', [x, 0.29, 0.352]]]), [cyl(0.012, 0.012, 0.13, 10), '#c9ced6', [-0.3, 1.2, 0.36]], [cyl(0.05, 0.055, 0.015, 20), '#0a0b0e', [-0.3, 1.13, 0.35], [0.43, 0, 0]]]; for (const x of [-0.36, 0.36]) for (let i = 0; i < 5; i++) k.push([box(0.2, 0.01, 0.012, 0.002), '#2b2e36', [x, 2.0 + i * 0.025, 0.22 + i * 0.026]]); Q(join(k), vpaint()); Q(sphere(0.042, 20), paint('#c41520', 0.12), { pos: [-0.3, 1.28, 0.36] });
    for (const [x, z, c] of [[0.08, 0.34, '#ffc21a'], [0.2, 0.31, '#ff2a2a'], [0.32, 0.31, '#19c2b0'], [0.08, 0.43, '#ffffff'], [0.2, 0.4, '#3f7bff'], [0.32, 0.4, '#ff4f9e']]) Q(cyl(0.032, 0.034, 0.03, 20), glow(c, 1.1), { pos: [x, 1.135 - (z - 0.36) * 0.46, z], rot: [0.43, 0, 0], shadow: false });
    // écran animé et fronton rétroéclairé
    const scr = canvasTex(512, 400, (c, W, H) => { const q = c.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H / 2, W * 0.62); q.addColorStop(0, g.color); q.addColorStop(1, '#07060f'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.globalAlpha = 0.18; c.fillStyle = '#fff'; for (let k = 0; k < 14; k++) { c.beginPath(); const a = k * Math.PI / 7; c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a) * 500, H / 2 + Math.sin(a) * 500); c.lineTo(W / 2 + Math.cos(a + 0.2) * 500, H / 2 + Math.sin(a + 0.2) * 500); c.fill(); } c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.6); });
    const lit = (map, k) => { const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k) }); m.userData.own = true; return m; }; Q(box(1.1, 0.84, 0.04, 0.01), blk, { pos: [0, 1.58, 0.13], rot: [-0.13, 0, 0] }); Q(plane(0.94, 0.7), lit(scr, 1.3), { pos: [0, 1.585, 0.155], rot: [-0.13, 0, 0], shadow: false });
    const mar = canvasTex(1024, 280, (c, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#ffe9c4'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.fillStyle = g.color; c.fillRect(0, H - 34, W, 34); c.fillRect(0, 0, W, 20); txt(c, g.title, W / 2, H / 2 - 4, 150, { color: g.color, max: W * 0.88 }); });
    Q(box(1.1, 0.36, 0.7, 0.02), blk, { pos: [0, 2.28, -0.02] }); Q(plane(1.09, 0.3), lit(mar, 0.95), { pos: [0, 2.29, 0.345], shadow: false });
    const prop = new THREE.Group(); prop.position.set(0, 1.62, 0.5); grp.add(prop); PROPS[g.id](prop);
    return { g, grp, prop, p: 0, k: 0, base: grp.position.clone() };
  }
  recs(g) { return g.records || [[g.id, '']]; }
  choose(i) { this.app.sound.sparkle(); this.app.go(TEEN_GAMES[i].id); }
  rect(cab) {   // zone de la borne à l'écran
    const s = this.app.stage, a = s.project(this.world, V(0, 2.45, 0).add(cab.base)), b = s.project(this.world, V(0, 0.1, 0).add(cab.base));
    const h = b.y - a.y; return { x: a.x, y: a.y, h, w: h * 0.52 };
  }
  at(x, y) { return this.cabs.findIndex(c => { const r = this.rect(c); return Math.abs(x - r.x) < r.w / 2 && y > r.y && y < r.y + r.h; }); }

  update(dt) {
    const app = this.app, { W, H } = app, cam = this.world.camera;
    this.t += dt; this.cool -= dt; if (this.t > 1.5 && prepareHorse(2)) prepareHorse(2, 1);      // les chevaux se préparent pendant qu'on choisit
    const dist = Math.max(7.2, 13.7 / (2 * Math.tan(21 * Math.PI / 180) * W / H));
    cam.position.set(Math.sin(this.t * 0.4) * 0.15, 1.75, dist - 0.4); cam.lookAt(0, 1.32, 0); cam.updateMatrixWorld();
    let hot = -1, hand = -1;
    for (const h of app.body.hands()) { const i = this.at(h.x, h.y); if (i >= 0) { hot = i; if (!h.mouse) hand = i; } }
    this.hot = hot;
    for (let i = 0; i < this.cabs.length; i++) {
      const c = this.cabs[i], on = i === hot;
      c.k = damp(c.k, on ? 1 : 0, 9, dt);
      const fw = V(-Math.sin(c.grp.rotation.y) * -1, 0, Math.cos(c.grp.rotation.y));
      c.grp.position.copy(c.base).addScaledVector(fw, c.k * 0.55); c.grp.rotation.z = c.k * Math.sin(this.t * 9) * 0.015;
      c.prop.rotation.y = Math.sin(this.t * 1.3 + i) * 0.5 + c.k * Math.sin(this.t * 6) * 0.4; c.prop.scale.setScalar(1 + c.k * 0.35);
      if (i === hand && this.cool <= 0) {
        const before = Math.floor(c.p * 5); c.p += dt / 1.4; if (Math.floor(c.p * 5) > before) app.sound.tick(1 + c.p);
        if (c.p >= 1) { this.choose(i); return; }
      } else c.p = Math.max(0, c.p - dt * 2);
    }
    if (this.cool <= 0) for (const b of [this.back, this.next, this.add]) { b.update(dt, app); if (app.scene !== this) return; }
    this.world.update(dt);
  }
  onClick(x, y) {
    if (x > this.app.W - 80 && y < 80) { this.app.showSettings(); return; }
    if (this.back.click(x, y) || this.next.click(x, y) || this.add.click(x, y)) return;
    const i = this.at(x, y); if (i >= 0) this.choose(i);
  }
  draw(c) {
    const app = this.app, { W, H } = app, st = app.store, u = Math.min(H * 0.1, W * 0.07);
    txt(c, 'Choisis ta borne', W / 2, H * 0.085, Math.min(H * 0.09, W * 0.06));
    for (const cab of this.cabs) {
      const r = this.rect(cab), b = this.recs(cab.g).map(([id, n]) => [n, best(st, id)]).filter(q => q[1]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, v]) => (n ? n + ' ' : 'Record ') + v).join(', ');
      if (cab.p > 0) { c.fillStyle = INK; c.fillRect(r.x - r.w * 0.45, r.y - 34, r.w * 0.9, 18); c.fillStyle = C.teal; c.fillRect(r.x - r.w * 0.45 + 4, r.y - 30, (r.w * 0.9 - 8) * Math.min(1, cab.p), 10); }
      txt(c, b || 'À toi de jouer', r.x, r.y + r.h + H * 0.035, Math.max(12, H * 0.024), { body: true, max: r.w * 1.05 });
    }
    if (this.hot >= 0) { const g = this.cabs[this.hot].g, s = this.recs(g).map(([id, n]) => [n, champion(st, id)]).filter(q => q[1]).sort((a, b) => b[1].score - a[1].score).slice(0, 3).map(([n, ch]) => `${n || g.title} : ${ch.name}, ${ch.score}`).join('   '); if (s) txt(c, 'Meilleur score. ' + s, W / 2, H * 0.17, H * 0.03, { body: true }); }
    const y = H - u - 18; this.next.text = player(st);
    Object.assign(this.back, { x: 24, y, w: u * 2.6, h: u }); Object.assign(this.next, { x: W / 2 - u * 1.9, y, w: u * 3.8, h: u }); Object.assign(this.add, { x: W / 2 + u * 2.05, y, w: u * 2.8, h: u });
    this.back.draw(c); this.next.draw(c); this.add.draw(c);
    thumb(c, app, W - W * 0.12 - 20, H - W * 0.12 * 9 / 16 - 20, W * 0.12, app.body.present);
    c.font = '34px "Segoe UI Emoji"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚙️', W - 40, 40);
    cursors(c, app, this.t);
  }
}
