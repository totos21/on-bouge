// Descente à ski dans cinq pays (pistes.js) : on se penche pour tourner, on s'accroupit pour accélérer, on saute sur les tremplins et par-dessus les troncs.
import { TeenGame } from './game.js';
import { THREE, V, C, mesh, box, cyl, cone, sphere, plane, canvasTex, damp, clamp, lerp } from './engine.js';
import { RealWorld, Human, humanGeo, Puff, flakes, snowGround, snowMat, snowCap, mountains, trees, treeMat, rocks, rockMat, barkMat, endMat, std, once, noise } from './real.js';
import { txt, panel, HoldButton, cursors, INK } from './hud.js';
import { PISTES, piste, BUILD, fuse, Lift, volcano } from './pistes.js';
import { flag } from './flags.js';
import { startBeat } from './beat.js';
import { best } from './list.js';
import { drawEmoji } from '../draw.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const HALF = 9, GOAL = 3000, LIVES = 4, G = 15, VY = 8.8;
// la pente : descend avec z, ondule (selon la piste), et remonte sur les bords comme une demi-lune
let R = PISTES[0].relief;
const ground = (x, z) => z * 0.27 + Math.sin(z * R[1]) * R[0] + Math.sin(z * R[3] + 1) * R[2] + Math.pow(Math.max(0, Math.abs(x) - HALF - 1), 1.25) * R[4];
// hors piste : la même pente, avec des bosses de poudreuse (décor seulement)
const wild = (x, z) => ground(x, z) + clamp((Math.abs(x) - 10.5) / 5, 0, 1) * (noise(x * 0.16, z * 0.16) * 2.2 - 0.7 + noise(x * 0.5, z * 0.5) * 0.4);
const CW = 130, CL = 40, NX = 104, NZ = 26;
const starShape = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.27 : 0.56; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.07); };

const real = (geo, mat, o = {}) => mesh(geo, mat, { outline: false, ...o });
const gold = once(() => std({ color: '#FFC21A', metalness: 0.55, roughness: 0.22, emissive: '#FF9D00', emissiveIntensity: 0.6 })), ruby = once(() => std({ color: '#FF3D7F', metalness: 0.5, roughness: 0.16, emissive: '#FF1466', emissiveIntensity: 0.55 }));
const ice = once(() => std({ color: '#CFE9FF', roughness: 0.08, transparent: true, opacity: 0.62 })), red = once(() => std({ color: '#C8141B', roughness: 0.4 })), dark = once(() => std({ color: '#16181D', roughness: 0.55 }));
const flagGeo = once(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.42, 0, 0.62, 0.2, 0.06], 3)); g.computeVertexNormals(); return g; }), flagMat = once(() => std({ color: '#FF6A00', side: THREE.DoubleSide, roughness: 0.7 }));
// panneau de départ / d'arrivée
const banner = (s) => canvasTex(1024, 88, (c, W, H) => { c.fillStyle = '#B3121A'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(0, 0, W, 5); c.fillRect(0, H - 5, W, 5); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { c.fillRect(i * 18, 8 + j * 18, 18, 18); c.fillRect(W - 144 + i * 18, 8 + j * 18, 18, 18); } c.font = '800 62px "Segoe UI","Arial"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, W / 2, H / 2 + 2); });
const body = once(() => [humanGeo({ top: '#B5121B', top2: '#141C33', pants: '#1A2136', glove: '#1B1D22' }), std({ vertexColors: true, roughness: 0.68 })]);
const skiGeo = once(() => { const g = new THREE.BoxGeometry(0.1, 0.016, 1.78, 2, 1, 36), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = Math.max(0, (z - 0.6) / 0.29), b = Math.max(0, (-z - 0.76) / 0.13); p.setX(i, p.getX(i) * (0.76 + 0.3 * z * z) * (1 - 0.65 * Math.pow(t, 4))); p.setY(i, p.getY(i) + t * t * 0.13 + b * b * 0.02); p.setZ(i, z + 0.12); } g.computeVertexNormals(); return g; });
const skiMat = once(() => std({ roughness: 0.22, map: canvasTex(64, 512, (c) => { c.fillStyle = '#F4C20D'; c.fillRect(0, 0, 64, 512); c.fillStyle = '#15171C'; c.fillRect(0, 170, 64, 120); c.fillStyle = '#C8141B'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 40 + i * 20); c.lineTo(64, 20 + i * 20); c.lineTo(64, 28 + i * 20); c.lineTo(0, 48 + i * 20); c.fill(); } c.fillStyle = '#fff'; c.font = '900 40px Arial'; c.save(); c.translate(32, 400); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ALTA', 0, 2); c.restore(); }) }));

export class SkiGame extends TeenGame {
  constructor(app) { super(app, 'ski'); }
  get recId() { return this.co.rec || 'ski-' + this.co.id; }
  get heading() { return `${this.co.name} : ${this.co.sub.replace(/^L[ea]s? /, (m) => m.toLowerCase())}`; }
  enter(params = {}) {
    super.enter(params); this.bMenu = new HoldButton({ text: 'Pistes', icon: '🏔️', fill: '#fff', onPress: () => this.app.go('ski') }); if (params.piste) return; this.phase = 'pick'; this.pickT = 0; startBeat(this.app.sound, 'menu');
    this.picks = PISTES.map(q => Object.assign(new HoldButton({ text: q.name, hold: 1.3, onPress: () => this.app.go('ski', { piste: q.id }) }), { q }));
  }
  update(dt) {
    if (this.phase !== 'pick') return super.update(dt); this.t += dt; this.pickT += dt; this.rig.update(dt, this.app.body, this.app.W, this.app.H); this.move(dt, false); this.world.update(dt);
    if (this.pickT > 1.6) for (const b of this.picks) { b.update(dt, this.app); if (this.app.scene !== this || this.phase !== 'pick') return; }
  }
  onClick(x, y) { if (this.phase === 'pick' && this.picks.some(b => b.click(x, y))) return; super.onClick(x, y); }
  draw(c) { super.draw(c); if (this.phase === 'pick') { this.drawPistes(c); cursors(c, this.app, this.t); } }
  // choix de la piste : une carte par pays, avec un petit paysage
  drawPistes(c) {
    const { W, H } = this.app, g = Math.min(W * 0.02, H * 0.03), w = Math.min(W * 0.295, H * 0.56), h = H * 0.36, y0 = H * 0.15; c.fillStyle = 'rgba(27,20,48,.35)'; c.fillRect(0, 0, W, H); txt(c, 'Dans quel pays skier ?', W / 2, H * 0.075, H * 0.075);
    this.picks.forEach((b, i) => {
      const q = b.q, n = i < 3 ? 3 : 2, x = (W - n * w - (n - 1) * g) / 2 + (i % 3) * (w + g), y = y0 + Math.floor(i / 3) * (h + g), m = 9, ph = h * 0.46, k = best(this.app.store, q.rec || 'ski-' + q.id); Object.assign(b, { x, y, w, h }); panel(c, x, y, w, h, { fill: b.over ? C.yellow : '#fff', skew: 0.02 });
      c.save(); c.beginPath(); c.rect(x + m, y + m, w - m * 2, ph); c.clip(); const s = c.createLinearGradient(0, y, 0, y + ph); s.addColorStop(0, q.card[0]); s.addColorStop(1, q.card[1]); c.fillStyle = s; c.fillRect(x, y, w, ph + m);
      const mont = (P, col) => { c.beginPath(); c.moveTo(x, y + ph + m); for (const [a, d] of P) c.lineTo(x + w * a, y + m + ph * d); c.lineTo(x + w, y + ph + m); c.fillStyle = col; c.fill(); }; mont([[0, 0.72], [0.14, 0.42], [0.25, 0.6], [0.42, 0.24], [0.58, 0.56], [0.72, 0.36], [0.88, 0.62], [1, 0.5]], q.card[3]); mont([[0.34, 0.41], [0.42, 0.24], [0.5, 0.42], [0.45, 0.38], [0.42, 0.46], [0.38, 0.38]], q.card[2]); mont([[0, 0.86], [0.3, 0.74], [0.65, 0.84], [1, 0.66]], q.card[2]);
      if (q.night) { c.fillStyle = '#fff'; for (let j = 0; j < 14; j++) c.fillRect(x + w * ((j * 0.377) % 1), y + m + ph * ((j * 0.23) % 0.4), 2.5, 2.5); } if (q.flakes) { c.fillStyle = '#fff'; for (let j = 0; j < 26; j++) { c.beginPath(); c.arc(x + w * ((j * 0.377 + this.t * 0.01) % 1), y + m + ph * ((j * 0.291 + this.t * 0.12) % 1), 2.6, 0, 7); c.fill(); } } drawEmoji(c, q.icon, x + w * 0.8, y + m + ph * 0.6, ph * 0.52); c.restore();
      const fh = h * 0.16; flag(c, q.id, x + w * 0.07, y + ph - fh * 0.35, fh * 1.5, fh); txt(c, q.name, x + w * 0.1 + fh * 1.5, y + ph + fh * 0.62, h * 0.14, { color: INK, stroke: null, align: 'left', max: w * 0.55 }); txt(c, k ? 'Record ' + k : '', x + w * 0.94, y + ph + fh * 0.66, h * 0.07, { color: INK, stroke: null, align: 'right', body: true, max: w * 0.3 });
      txt(c, q.sub, x + w * 0.07, y + h * 0.71, h * 0.082, { color: C.red, stroke: null, align: 'left', max: w * 0.86 }); txt(c, q.level, x + w * 0.07, y + h * 0.82, h * 0.068, { color: INK, stroke: null, align: 'left', body: true, max: w * 0.86 });
      if (b.p > 0) { c.fillStyle = INK; c.fillRect(x + 10, y + h - 20, w - 28, 14); c.fillStyle = C.teal; c.fillRect(x + 13, y + h - 17, (w - 34) * Math.min(1, b.p), 8); }
    });
  }
  build(o = {}) {
    const co = this.co = piste(o.piste); R = co.relief; const w = this.world = new RealWorld(this.stage, { fov: 62, shadowSize: this.stage.hi ? 42 : 27, ...co.sky }), hi = w.hi; this.reach = hi ? 270 : 210;
    this.p = V(0, ground(0, 0), 0); this.vx = 0; this.vy = 0; this.sp = 0; this.air = false; this.airT = 0; this.lives = LIVES; this.fallT = 0; this.safe = 0; this.stars = 0; this.serie = 0; this.bigAirs = 0; this.style = 0; this.next = -55; this.row = 0; this.rampRow = -1; this.items = []; this.pool = {}; this.trickA = 0; this.landT = 0; this.camP = null; this.ended = 0; this.lastKind = '';
    this.snow = snowGround(HALF, hi, { lamps: co.lamps, amb: co.night ? [0.075, 0.115, 0.25] : co.sky.dusk ? [0.23, 0.22, 0.36] : undefined }); this.puff = new Puff(w, hi ? 900 : 420); this.flakes = flakes(w, (hi ? 650 : 300) * (co.flakes || 1), '#ffffff', co.flakes ? 0.075 : 0.035); this.woods = [];
    const NC = this.NC = hi ? 11 : 9; this.chunks = []; for (let i = 0; i < NC; i++) { const g = new THREE.BufferGeometry(), n = (NX + 1) * (NZ + 1), ix = []; for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let j = 0; j < NZ; j++) for (let k = 0; k < NX; k++) { const q = j * (NX + 1) + k; ix.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1); } g.setIndex(ix); const m = new THREE.Mesh(g, this.snow); m.receiveShadow = true; m.frustumCulled = false; w.add(m); this.chunks.push(m); this.shape(m, 60 - i * CL); } this.chunkZ = 60 - NC * CL;
    // montagnes au loin : elles suivent le skieur
    const [mg, mm0] = mountains(), mm = mm0.clone(), F = co.far, U = mm.uniforms; mm.userData.own = true; U.t.value = mm0.uniforms.t.value; for (const k of ['haze', 'lit', 'dim', 'roc']) if (F[k]) U[k].value.setRGB(...F[k]); U.level.value = F.level || 0; this.far = new THREE.Mesh(mg, mm); this.far.scale.y = F.y || 1; this.far.frustumCulled = false; w.add(this.far); this.volcan = F.volcan ? volcano(F.volcan, F.haze) : null; if (this.volcan) w.add(this.volcan); this.trail();
    this.lift = co.lift ? new Lift(w, co.lift, 0.27, hi) : null; this.bord = co.bord.map(([type, gap, x0, x1, side, r], i) => ({ type, gap, x0, x1, side, r, z: -20 - (i * 0.37 % 1) * gap, s: i % 2 ? 1 : -1 })); if (co.lamps) this.bord.push({ type: 'lampadaire', gap: co.lamps, x0: 10.9, x1: 10.9, side: 0, r: 1, z: 0, s: 1, fix: true });
    this.starG = starShape(); this.hero(); this.treesTo = 20; this.trees(-this.reach); while (this.next > -this.reach) this.addRow();
    const s = this.make('gate'); s.g.position.set(0, ground(0, -9), -9); this.move(0.016, false);
  }
  shape(m, z0) {
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, W = NX + 3, h = new Float32Array(W * (NZ + 3)), dx = CW / NX, dz = CL / NZ; let i = 0;
    for (let j = -1; j <= NZ + 1; j++) for (let k = -1; k <= NX + 1; k++) h[(j + 1) * W + k + 1] = wild((k / NX - 0.5) * CW, z0 - j * dz);
    for (let j = 0; j <= NZ; j++) for (let k = 0; k <= NX; k++, i++) { const q = (j + 1) * W + k + 1, a = (h[q - 1] - h[q + 1]) / (2 * dx), b = (h[q + W] - h[q - W]) / (2 * dz), l = Math.hypot(a, 1, b); p.setXYZ(i, (k / NX - 0.5) * CW, h[q], z0 - j * dz); n.setXYZ(i, a / l, 1 / l, b / l); }
    p.needsUpdate = n.needsUpdate = true; m.userData.z = z0;
  }
  // les deux traces laissées par les skis
  trail() {
    const N = this.TN = 130, g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); for (let i = 0; i < N - 1; i++) for (const o of [0, 2]) { const q = i * 4 + o; I.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } g.setIndex(I);
    const m = new THREE.MeshBasicMaterial({ color: '#7E9CCB', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.own = true; this.tr = new THREE.Mesh(g, m); this.tr.frustumCulled = false; this.world.add(this.tr); this.tq = [];
  }
  mark() {
    const p = this.p, L = this.tq, on = !this.air && !this.onRamp && this.fallT <= 0, e = L[0]; if (!e || Math.hypot(p.x - e.x, p.z - e.z) > 0.45) { L.unshift({ x: p.x, z: p.z, w: on ? 0.05 : 0 }); if (L.length > this.TN) L.pop(); }
    const a = this.tr.geometry.attributes.position; for (let i = 0; i < this.TN; i++) { const q = L[Math.min(i, L.length - 1)]; [-0.2, -0.1, 0.1, 0.2].forEach((o, k) => { const x = q.x + (o < 0 ? -0.15 : 0.15) + (k % 2 ? q.w : -q.w); a.setXYZ(i * 4 + k, x, ground(x, q.z) + 0.015, q.z); }); } a.needsUpdate = true;
  }
  hero() {
    const [geo, mat] = body(), f = this.fig = new Human(geo, mat), H = f.head, T = f.torso; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.tilt.add(f.g); f.g.rotation.y = Math.PI; this.world.add(this.root);
    // casque verni, masque aux verres miroir, tour de cou
    const shell = new THREE.MeshPhysicalMaterial({ color: '#E9EDF2', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }), lens = std({ color: '#FF9A3C', metalness: 1, roughness: 0.06 }), skin = std({ color: '#D9A17E', roughness: 0.6 }); shell.userData.own = lens.userData.own = skin.userData.own = true;
    real(sphere(0.098, 24), skin, { parent: H, pos: [0, 0.115, 0.018] }).scale.set(0.92, 1.18, 1); const hg = new THREE.SphereGeometry(0.142, 40, 26, 0, Math.PI * 2, 0, 1.95), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i), z = hp.getZ(i); if (z > 0.03 && y < 0.055) hp.setXYZ(i, hp.getX(i), Math.max(y, 0.052), z); hp.setZ(i, hp.getZ(i) * 1.1 - 0.012); } hg.computeVertexNormals(); real(hg, shell, { parent: H, pos: [0, 0.158, 0] });
    for (const x of [-0.045, 0, 0.045]) real(box(0.014, 0.012, 0.12, 0.005), dark(), { parent: H, pos: [x, 0.292 - Math.abs(x) * 0.18, -0.03], rot: [-0.18, 0, 0] }); real(new THREE.TorusGeometry(0.14, 0.011, 8, 40), dark(), { parent: H, pos: [0, 0.16, -0.012], rot: [Math.PI / 2, 0, 0] }).scale.set(1, 1.1, 1.6);
    real(new THREE.SphereGeometry(0.146, 28, 14, Math.PI * 0.2, Math.PI * 0.6, 1.24, 0.62), lens, { parent: H, pos: [0, 0.158, 0.01] }); real(cyl(0.1, 0.092, 0.115, 22), dark(), { parent: H, pos: [0, 0.03, 0.014] }).scale.x = 0.94; real(sphere(0.02, 10), skin, { parent: H, pos: [0, 0.105, 0.115] });
    // sac à dos
    const bag = std({ color: '#D9701A', roughness: 0.75 }); bag.userData.own = true; real(box(0.27, 0.4, 0.13, 0.055), bag, { parent: T, pos: [0, 0.27, -0.185] }); real(box(0.2, 0.17, 0.05, 0.022), bag, { parent: T, pos: [0, 0.19, -0.26] }); real(box(0.24, 0.02, 0.135, 0.008), dark(), { parent: T, pos: [0, 0.36, -0.19] }); real(box(0.19, 0.012, 0.012, 0.004), dark(), { parent: T, pos: [0, 0.255, -0.287] }); for (const x of [-0.105, 0.105]) real(box(0.04, 0.34, 0.012, 0.005), dark(), { parent: T, pos: [x, 0.31, 0.142], rot: [-0.06, 0, 0] });
    for (const g of f.foot) { real(box(0.115, 0.1, 0.31, 0.045), dark(), { parent: g, pos: [0, 0.02, 0.01] }); real(cyl(0.068, 0.062, 0.2, 16), dark(), { parent: g, pos: [0, 0.14, -0.045], rot: [0.12, 0, 0] }); for (const y of [0.09, 0.17]) real(box(0.13, 0.018, 0.05, 0.006), red(), { parent: g, pos: [0, y, 0.022] }); }
    this.skis = [-1, 1].map(() => { const g = new THREE.Group(); f.g.add(g); real(skiGeo(), skiMat(), { parent: g }); real(box(0.075, 0.035, 0.34, 0.012), dark(), { parent: g, pos: [0, 0.02, 0.03] }); return g; });
    const alu = std({ color: '#C9CED6', metalness: 1, roughness: 0.28 }); alu.userData.own = true; this.poles = [-1, 1].map(() => { const g = new THREE.Group(); f.g.add(g); real(cyl(0.0085, 0.006, 1.08, 8), alu, { parent: g, pos: [0, -0.46, 0] }); real(cyl(0.016, 0.014, 0.13, 10), dark(), { parent: g, pos: [0, 0.03, 0] }); real(cyl(0.045, 0.045, 0.008, 14), dark(), { parent: g, pos: [0, -0.93, 0] }); return g; });
  }
  // objets réutilisés d'une rangée à l'autre
  make(type) {
    let o = (this.pool[type] ||= []).find(q => !q.on); if (o) { o.on = true; o.g.visible = true; o.done = false; o.pop = 0; o.ramp = null; o.g.rotation.set(0, 0, 0); o.g.scale.setScalar(1); return o; }
    const g = new THREE.Group(), parts = [], a = (geo, col, pos, rot, extra = {}) => { const m = mesh(geo, col, { parent: g, pos, rot, ...extra, outline: false }); if (typeof col === 'string') parts.push(m); return m; };
    const B = barkMat(), wood = (r, l, pos, rot) => { a(cyl(r, r * 1.05, l, 22), B, pos, rot); };
    if (type === 'star' || type === 'gold') real(this.starG, type === 'gold' ? ruby() : gold(), { parent: g });
    if (BUILD[type]) BUILD[type](a, this, g);
    if (type === 'tree') { const m = real(trees()[Math.floor(rnd(0, 4))], treeMat(), { parent: g, rot: [rnd(-0.03, 0.03), rnd(0, 6), rnd(-0.03, 0.03)] }); m.receiveShadow = this.stage.hi; a(snowCap(1.9, 1.7, 0.3, 3), snowMat(), [0, -0.12, 0]); }
    if (type === 'rock') { a(rocks()[Math.floor(rnd(0, 3))], rockMat(), [0, 0.1, 0], [0, rnd(0, 6), 0]); a(snowCap(2.7, 2.4, 0.3, 7), snowMat(), [0, -0.14, 0]); }
    if (type === 'man') { const ball = (r, y) => { const q = new THREE.SphereGeometry(r, 32, 22), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), Y = p.getY(i), z = p.getZ(i), k = 0.95 + 0.1 * noise(x * 4 + r * 9, Y * 4, z * 4) + 0.03 * noise(x * 15, Y * 15, z * 15); p.setXYZ(i, x * k, Y * k * 0.93, z * k); } q.computeVertexNormals(); a(q, snowMat(), [0, y, 0]); }; ball(0.78, 0.6); ball(0.56, 1.58); ball(0.4, 2.3); a(snowCap(2.2, 2, 0.26, 5), snowMat(), [0, -0.1, 0]);
      a(cone(0.055, 0.42, 12), '#E8671A', [0, 2.3, 0.54], [Math.PI / 2, 0, 0]); for (const x of [-0.13, 0.13]) a(sphere(0.042, 10), '#141414', [x, 2.42, 0.345]); for (let i = 0; i < 5; i++) a(sphere(0.026, 8), '#141414', [(i - 2) * 0.075, 2.14 + Math.abs(i - 2) * 0.028, 0.355]); for (const y of [1.4, 1.62, 1.82]) a(sphere(0.045, 10), '#141414', [0, y, 0.52 - Math.abs(y - 1.58) * 0.25]);
      a(cyl(0.25, 0.27, 0.38, 24), '#1C1B22', [0.03, 2.8, 0], [0, 0, -0.08]); a(cyl(0.43, 0.43, 0.035, 28), '#1C1B22', [0.02, 2.62, 0], [0, 0, -0.08]); a(cyl(0.276, 0.276, 0.07, 24), '#A3161D', [0.02, 2.67, 0], [0, 0, -0.08]); a(new THREE.TorusGeometry(0.37, 0.085, 10, 28), '#A3161D', [0, 2.0, 0], [Math.PI / 2, 0, 0]); a(box(0.17, 0.55, 0.06, 0.025), '#A3161D', [0.2, 1.74, 0.5], [-0.12, 0.3, 0.12]); for (const s of [-1, 1]) { a(cyl(0.018, 0.028, 0.85, 7), '#3E2B1C', [s * 0.85, 1.85, 0], [0, 0, -s * 1.0]); a(cyl(0.011, 0.016, 0.26, 6), '#3E2B1C', [s * 1.13, 2.1, 0.03], [0, 0, -s * 0.2]); } }
    if (type === 'log') { wood(0.4, 7.4, [0, 0.38, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) a(new THREE.CircleGeometry(0.4, 26), endMat(), [s * 3.71, 0.38, 0], [0, s * Math.PI / 2, 0]); a(snowCap(6.9, 0.62, 0.2, 2), snowMat(), [0, 0.66, 0]); a(snowCap(8, 1.7, 0.26, 9), snowMat(), [0, -0.08, 0]); a(cyl(0.05, 0.09, 0.5, 8), B, [1.6, 0.8, 0.1], [0.3, 0, -0.5]); }
    if (type === 'arch' && this.co.torii) BUILD.toriiBas(a); else if (type === 'arch') { for (const s of [-1, 1]) { wood(0.19, 2.7, [s * 3.7, 1.0, 0]); a(snowCap(1.3, 1.3, 0.3, s + 4), snowMat(), [s * 3.7, -0.08, 0]); } wood(0.32, 8.2, [0, 1.98, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) a(new THREE.CircleGeometry(0.32, 24), endMat(), [s * 4.11, 1.98, 0], [0, s * Math.PI / 2, 0]); a(snowCap(7.9, 0.56, 0.24, 6), snowMat(), [0, 2.18, 0]); for (let i = 0; i < 24; i++) a(cone(rnd(0.025, 0.05), rnd(0.15, 0.55), 7), ice(), [(i - 11.5) * 0.3 + rnd(-0.1, 0.1), 1.52, rnd(-0.08, 0.08)], [Math.PI, 0, 0], { shadow: false }); }
    if (type === 'ramp') { const s = new THREE.Shape(); s.moveTo(-0.6, -1.4); s.lineTo(0, -1.2); s.lineTo(4.4, 2.05); s.lineTo(4.7, 1.2); s.lineTo(5.1, -2); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 4.2, bevelEnabled: true, bevelSize: 0.0, bevelThickness: 0.22, bevelSegments: 2 }); geo.rotateY(Math.PI / 2).translate(-2.1, 0, 2.2); a(geo, snowMat());
      // colorant bleu sur la neige, comme sur les vrais tremplins, et fanions
      const dye = std({ transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(256, 320, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(18,84,205,.85)'; c.fillRect(4, 0, 16, H); c.fillRect(W - 20, 0, 16, H); c.fillRect(0, 0, W, 20); for (const y of [50, 135, 220]) { c.beginPath(); c.moveTo(W / 2, y); c.lineTo(W / 2 + 74, y + 58); c.lineTo(W / 2 + 74, y + 88); c.lineTo(W / 2, y + 30); c.lineTo(W / 2 - 74, y + 88); c.lineTo(W / 2 - 74, y + 58); c.fill(); } }) }); dye.userData.own = true; a(plane(4.1, 5.4), dye, [0, 0.452, 0.0], [-Math.PI / 2 + Math.atan2(3.25, 4.4), 0, 0], { shadow: false });
      for (const x of [-2.5, 2.5]) for (const [y, z] of [[0.3, 1.6], [2.2, -2.1]]) { a(cyl(0.025, 0.025, 1.7, 8), '#F2F2F2', [x, y + 0.3, z]); a(flagGeo(), flagMat(), [x, y + 0.72, z]); } }
    if (type === 'gate') { for (const s of [-1, 1]) { a(cyl(0.24, 0.24, 6.6, 20), red(), [s * 7, 3.1, 0]); a(snowCap(1.7, 1.7, 0.45, s + 2), snowMat(), [s * 7, -0.1, 0]); } a(box(14.6, 1.4, 0.42, 0.16), red(), [0, 5.9, 0]); a(snowCap(14.2, 0.5, 0.2, 8), snowMat(), [0, 6.58, 0]); const bm = std({ map: banner('DÉPART'), roughness: 0.6 }); bm.userData.own = true; g.userData.sign = a(plane(13.8, 1.2), bm, [0, 5.9, 0.22]); }
    if (parts.length > 1) fuse(g, parts);
    this.world.add(g); o = { type, g, on: true, done: false, pop: 0 }; this.pool[type].push(o); return o;
  }
  put(type, x, z, { h = 0, s = 1, r = 0, wood = false } = {}) { const o = this.make(type); o.g.position.set(x, (wood ? wild : ground)(x, z) + h, z); o.g.scale.setScalar(s); o.x = x; o.z = z; o.h = h; o.r = r; o.s = s; if (!wood) this.items.push(o); else this.woods.push(o); return o; }
  trees(to) {
    // le décor du pays d'abord, puis la forêt autour
    const hi = this.stage.hi, co = this.co; for (const d of this.bord) while (d.z > to - 14) { d.z -= d.fix ? d.gap : d.gap * rnd(0.7, 1.3); d.s *= -1; const s = d.side || d.s, x = s * rnd(d.x0, d.x1), o = this.put(d.type, x, d.z, { wood: true }); o.r = d.r; o.g.rotation.y = d.fix ? (s < 0 ? Math.PI : 0) : d.r > 2 ? -s * rnd(0.35, 0.95) : d.type === 'drapeau' ? (s < 0 ? 0.25 : Math.PI - 0.25) : 0; if (d.type === 'lampadaire') for (const q of o.g.children) if (q.renderOrder === 3) q.rotation.y = -o.g.rotation.y; }
    while (this.treesTo > to) {
      this.treesTo -= (hi ? rnd(0.9, 2.9) : rnd(1.5, 3.7)) / co.dense; const side = Math.random() < 0.5 ? -1 : 1, x = side * (12.6 + Math.pow(Math.random(), 1.4) * (hi ? 34 : 24)), z = this.treesTo; if (co.lift && Math.abs(x - co.lift) < 3.4 || this.woods.some(o => o.r && Math.abs(o.x - x) < o.r + 0.6 && Math.abs(o.z - z) < o.r + 0.6)) continue;
      let u = Math.random(), [type, k] = co.woods[0]; if (co.woods.length > 1 && co.woods[0][1] < 1) for (const [t, p] of co.woods) { type = t; k = 1; if ((u -= p) < 0) break; } else [type, k] = co.woods[Math.floor(u * co.woods.length)]; this.put(type, x, z, { s: rnd(0.8, 1.75) * k, wood: true });
    }
  }
  addRow() {
    const z = this.next, d = clamp(-z / GOAL, 0, 1), n = this.row++; if (z < -GOAL + 60) { this.next = -1e9; const e = this.make('gate'); e.g.position.set(0, ground(0, -GOAL), -GOAL); e.g.userData.sign.material.map.dispose(); e.g.userData.sign.material.map = banner('ARRIVÉE'); return; }
    let kinds = n < 2 ? ['stars'] : n < 5 ? ['stars', 'trees', 'ramp'] : this.co.kinds; kinds = kinds.filter(k => k !== this.lastKind || k === 'trees'); const kind = n - (this.rampRow ?? -1) > this.co.saut ? 'ramp' : kinds[Math.floor(Math.random() * kinds.length)]; this.lastKind = kind; if (kind === 'ramp') this.rampRow = n;
    const line = (x0, x1, z0, m, f = () => 0.75, gap = 3) => { for (let i = 0; i < m; i++) this.put('star', lerp(x0, x1, m > 1 ? i / (m - 1) : 0), z0 - i * gap, { h: f(m > 1 ? i / (m - 1) : 0) }); }, me = clamp(this.p.x, -7, 7); let len = 0;
    if (kind === 'stars') { const a = rnd(-6, 6), b = clamp(a + rnd(-6, 6), -7.5, 7.5); line(a, b, z, 6); len = 14; }
    if (kind === 'trees' || kind === 'mix') { const m = 2 + Math.round(d * 2) + (Math.random() < 0.5 ? 1 : 0), used = []; for (let i = 0; i < m; i++) { let x = i === 0 ? me + rnd(-0.6, 0.6) * (d < 0.12 ? 5 : 1) : rnd(-HALF, HALF); if (used.some(u => Math.abs(u - x) < 3.2)) continue; used.push(x); const L = this.co.obst, t = kind === 'mix' ? [L[1], 'man'][i % 2] : L[Math.floor(Math.random() * L.length)]; this.put(t, x, z + rnd(-1.5, 1.5), { r: { tree: 0.75, rock: 0.95, roche: 0.95, juhyo: 0.95, pic: 1, lanterne: 0.6, souche: 0.7 }[t] || 0.8, s: t === 'tree' ? rnd(0.95, 1.2) : t === 'juhyo' ? rnd(0.8, 1) : 1 }); }
      let gx = 0, bd = -1; for (let x = -7.5; x <= 7.5; x += 1.5) { const q = Math.min(...used.map(u => Math.abs(u - x))) - Math.abs(x - me) * 0.12; if (q > bd) { bd = q; gx = x; } } line(gx, gx, z + 3, 3); len = 5; }
    if (kind === 'log') { const x = clamp(me * 0.6 + rnd(-2.5, 2.5), -5, 5); this.put('log', x, z, { r: 3.8 }); line(x, x, z + 3, 3, (k) => 1.0 + Math.sin(k * Math.PI) * 1.1, 3); len = 5; }
    if (kind === 'arch') { const x = clamp(me * 0.6 + rnd(-2.5, 2.5), -5, 5); this.put('arch', x, z, { r: 3.9 }); line(x, x, z + 3, 3, () => 0.6); len = 5; }
    if (kind === 'ramp') { const x = clamp(me + rnd(-4, 4), -6, 6); const rp = this.put('ramp', x, z), v = this.speedAt(z); for (let i = 0; i < 6; i++) { const t = 0.25 + i * 0.2; const o = this.put(i === 3 ? 'gold' : 'star', x, z - 2.2 - v * t); o.ramp = rp; o.g.position.y = o.fy = this.flight(rp, o, v, VY); } len = v * 1.5 + 4; }
    if (kind === 'slalom') { const m = 4, s = Math.random() < 0.5 ? -1 : 1, g = this.speedAt(z) * 0.8; for (let i = 0; i < m; i++) { const x = (i % 2 ? -s : s) * 3.4; this.put('gold', x, z - i * g, { h: 0.8 }); this.put(this.co.obst[0], x - Math.sign(x) * 3.1, z - i * g, { r: 0.7, s: 0.8 }); } len = m * g; }
    this.next -= len + this.speedAt(z) * lerp(1.55, 1.1, d) + 4;
  }
  // hauteur du skieur (au niveau du buste) quand il passe au-dessus de l'étoile o, après avoir quitté le tremplin
  flight(ramp, o, v, vy) { const t = Math.max(0, ramp.z - 2.2 - o.z) / v; return Math.max(ground(o.x, o.z) + 0.75, ground(ramp.x, ramp.z) + 2.05 + (vy - 0.27 * v * 0.55) * t - G * t * t / 2 + 0.95); }
  speedAt(z) { return lerp(...this.co.speed, clamp(-z / GOAL * 1.15, 0, 1)); }
  begin() { this.sp = 8; }
  idle(dt) { this.move(dt, false); }
  after(dt) { this.ended += dt; this.move(dt, false); }
  step(dt) {
    this.move(dt, true); if (this.phase !== 'play') return;
    this.points(this.sp * dt * 0.6);
    if (this.p.z < -GOAL) { this.points(500 + this.lives * 200); this.over(true, 'Arrivée !', `${this.stars} étoiles, ${this.bigAirs} grand${this.bigAirs > 1 ? 's' : ''} saut${this.bigAirs > 1 ? 's' : ''}, ${LIVES - this.lives} chute${LIVES - this.lives > 1 ? 's' : ''}`); }
  }
  crash(o) {
    this.lives--; this.fallT = 1.25; this.safe = 3; this.serie = 0; this.sp *= 0.35; this.world.shake(0.45); this.sfx.boom(); this.sfx.hurt(); this.hype('oh'); this.word(o.type === 'man' ? 'POUF !' : 'BADABOUM !', this.p.clone().add(V(0, 2, 0)), { color: '#fff', burst: C.blue, size: 0.1 });
    this.puff.burst(this.p.clone().add(V(0, 0.6, -0.5)), 90, 5.5, { size: 0.75, life: 1.3, a: 0.6 }); if (o.type === 'man') o.g.visible = false;
    if (this.lives <= 0) this.over(false, 'Trop de chutes', `${this.stars} étoiles, ${Math.round(-this.p.z / GOAL * 100)} % de la descente`);
  }
  move(dt, live) {
    const o = this.rig.out || {}, rig = this.rig, p = this.p, end = this.phase === 'end', run = live || end; this.fallT = Math.max(0, this.fallT - dt); this.safe = Math.max(0, this.safe - dt); this.landT = Math.max(0, this.landT - dt); this.trickA = Math.max(0, this.trickA - dt);
    let steer = 0, tuck = 0; if (live) { steer = o.lean; tuck = o.crouch; if (!rig.present && rig.mouse && !rig.keys.has('ArrowLeft') && !rig.keys.has('ArrowRight')) steer = clamp((rig.mouse.x * HALF * 1.15 - p.x) * 0.3, -1, 1); if (Math.abs(steer) < 0.1) steer = 0; }
    if (this.fallT > 0) steer = tuck = 0; this.tuck = damp(this.tuck || 0, tuck > 0.45 ? 1 : 0, 10, dt); this.st = damp(this.st || 0, steer, 8, dt);
    if (run) {
      const want = end ? 0 : this.fallT > 0 ? 5 : this.speedAt(p.z) * (1 + 0.22 * this.tuck); this.sp = damp(this.sp, want, end ? 1.1 : want < this.sp ? 0.9 : 0.8, dt);
      this.vx = damp(this.vx, steer * 12.5, this.air ? 2.2 : 5.5, dt); p.x += this.vx * dt; if (Math.abs(p.x) > HALF + 1.6) { p.x = Math.sign(p.x) * (HALF + 1.6); this.vx *= 0.3; }
      const pz = p.z; p.z -= this.sp * dt; const gy = ground(p.x, p.z);
      // tremplin et saut volontaire
      if (live && !this.air && this.fallT <= 0) {
        const r = this.items.find(q => q.type === 'ramp' && !q.done && Math.abs(q.x - p.x) < 2.5 && p.z < q.z + 2.2 && p.z > q.z - 2.2);
        if (r) { this.onRamp = r; p.y = Math.max(gy, r.g.position.y + lerp(-0.2, 2.05, clamp((r.z + 2.2 - p.z) / 4.4, 0, 1))); if (rig.ev.jump || rig.jump > 0.35) this.boost = true; }
        else if (this.onRamp) { const b = this.boost; const rp = this.onRamp; rp.done = true; this.onRamp = null; this.boost = false; this.air = true; this.big = true; this.airT = 0; this.style = 0; this.vy = VY + (b ? 2.2 : 0); for (const q of this.items) if (q.ramp === rp) q.fy = this.flight(rp, q, this.sp, this.vy);   // élan ou vitesse différents : les étoiles suivent la vraie courbe
          this.say(b ? 'Super saut !' : 'Grand saut !', b ? C.green : C.yellow, 0.9); this.app.sound.boing(); this.hype('wouh'); if (b) this.points(60); }
        else { p.y = gy; if (rig.ev.jump) { this.air = true; this.big = false; this.airT = 0; this.vy = 6.6; this.app.sound.boing(); } }
      }
      if (this.air) {
        this.airT += dt; this.vy -= G * dt; p.y += (this.vy - 0.27 * this.sp * 0.55) * dt;
        if (this.big && live && (rig.armsUp || rig.keys.has('ArrowUp')) && this.airT > 0.2) { this.style += dt; this.trickA = 0.15; }
        if (p.y <= gy) { p.y = gy; this.air = false; this.landT = 0.28; this.puff.burst(p.clone().add(V(0, 0.15, 0)), this.big ? 60 : 22, 3.4, { size: 0.5, life: 0.9 }); if (this.big && live) { this.bigAirs++; const s = Math.round(this.airT * 60 + this.style * 160); this.points(s); this.word(this.style > 0.35 ? `Quel style ! +${s}` : `Saut +${s}`, p.clone().add(V(0, 2.4, 0)), { color: C.green, size: 0.06, life: 1.1 }); this.sfx.good(); this.hype(this.style > 0.35 ? 'ouais' : 'bravo'); this.world.shake(0.12); } this.big = false; }
      } else if (!live || this.fallT > 0) p.y = gy;
      // poudreuse soulevée par les skis : un filet en ligne droite, une gerbe dans les virages
      if (!this.air && this.sp > 5) { const tv = Math.abs(this.vx) / 12, k = dt * (this.world.hi ? 1 : 0.5) * (14 + tv * 190 + (end ? 60 : 0)); for (let i = Math.floor(k + Math.random()); i > 0; i--) this.puff.add(V(p.x + (Math.random() < 0.5 ? -0.17 : 0.17), p.y + 0.06, p.z + rnd(0.1, 0.8)), V(this.vx * 0.9 + Math.sign(this.vx) * tv * 3.5, 0.8 + tv * 3, -this.sp * 0.8), { size: 0.2 + tv * 0.45, life: 0.5 + tv * 0.4, spread: 0.8, a: 0.4 + tv * 0.35 }); }
      if (live) this.hits(pz);
    } else p.y = ground(p.x, p.z);
    // le décor avance avec le skieur
    if (!end || p.z > -GOAL - 60) { while (this.next > p.z - this.reach) this.addRow(); this.trees(p.z - this.reach); }
    const gone = (q) => { if (q.g.position.z > p.z + 10) { q.on = false; q.g.visible = false; return false; } return true; }; this.items = this.items.filter(gone); this.woods = this.woods.filter(gone);
    for (const c of this.chunks) if (c.userData.z - CL > p.z + 22) { this.shape(c, this.chunkZ); this.chunkZ -= CL; }
    for (const q of this.items) if (q.type === 'star' || q.type === 'gold') { q.g.rotation.y = this.t * 3 + q.z; if (q.ramp && !q.pop) q.g.position.y = damp(q.g.position.y, q.fy, 9, dt); if (q.pop > 0) { q.pop += dt * 5; q.g.scale.setScalar(Math.max(0.01, (1 + q.pop) * (1 - q.pop / 2))); q.g.position.y += dt * 5; if (q.pop > 1.9) q.g.visible = false; } }
    this.mark(); this.puff.update(dt, this.app.H); this.flakes.time.value = this.t; this.flakes.px.value = this.app.H * 0.9;
    this.pose(dt, end); const cam = this.world.camera, intro = this.phase === 'count' ? clamp(1 - this.phaseT / 5, 0, 1) : this.phase === 'pick' ? 1 : 0, gy = ground(p.x * 0.8, p.z + 6), ty = lerp(gy, p.y + 0.27 * 6, 0.45 + 0.5 * (this.up = damp(this.up || 0, this.air && this.big ? 1 : 0, 6, dt)));
    if (!this.camP) this.camP = V(p.x * 0.8, ty, p.z); this.camP.x = damp(this.camP.x, p.x * 0.82, 7, dt); this.camP.y = run ? damp(this.camP.y, ty, 9, dt) : ty; if (Math.abs(this.camP.y - ty) > 1.2) this.camP.y = ty + Math.sign(this.camP.y - ty) * 1.2;
    const turn = end && this.win ? Math.min(1, this.ended / 1.5) : 0; cam.position.set(this.camP.x + intro * 4 + turn * 3.2, this.camP.y + 2.75 + intro * 2 - turn, p.z + 6.4 + intro * 4 - turn * 2); cam.lookAt(lerp(this.camP.x, p.x, 0.5 + turn * 0.5), lerp(ground(p.x, p.z - 7) + 1.5, p.y + 0.6, Math.max(turn, this.up * 0.6)), p.z - 7 * (1 - turn)); cam.rotateZ(-this.st * 0.045);
    cam.fov = damp(cam.fov, 58 + this.sp * 0.42 + this.tuck * 5, 4, dt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); { const q = this.world.hi ? 1.5 : 1, z = p.z - (this.world.hi ? 30 : 17); this.world.sunAt(V(Math.round(p.x / q) * q, ground(0, z), Math.round(z / q) * q)); } this.far.position.set(p.x * 0.5, p.y - 20, p.z); this.volcan?.position.set(this.co.far.volcan[0] + p.x * 0.5, p.y - 60, p.z - 880); this.lift?.update(this.t, p.z);
  }
  hits(pz) {
    const p = this.p; for (const q of this.items) {
      if (q.done || q.z > pz + 1.2 || q.z < p.z - 1.2) continue; const dx = Math.abs(q.x - p.x), base = q.g.position.y - q.h;
      if (q.type === 'star' || q.type === 'gold') { if (dx < 1.45 && Math.abs(q.g.position.y - (p.y + 0.95)) < 1.75) { q.done = true; q.pop = 0.01; this.stars++; this.serie++; const m = 1 + Math.min(4, Math.floor(this.serie / 10)); this.points((q.type === 'gold' ? 50 : 10) * m, this.serie % 5 === 0 || q.type === 'gold' ? q.g.position : null); this.app.sound.tone({ type: 'triangle', f0: 660 * Math.pow(1.06, this.serie % 12), dur: 0.12, vol: 0.2 }); if (this.serie % 10 === 0) this.hype('he'); if (this.serie % 10 === 0 && m <= 5) this.say(`${this.serie} étoiles : points × ${m}`, C.yellow, 1.1); } continue; }
      if (q.type === 'ramp' || this.safe > 0 || Math.abs(q.z - p.z) > 0.7) continue; let hit = false;
      if (q.type === 'log') hit = dx < q.r && p.y - base < 0.55; else if (q.type === 'arch') hit = dx < q.r && (this.rig.out.crouch < 0.32 && this.tuck < 0.4 || p.y - base > 0.7) && p.y - base < 2.3; else hit = dx < q.r && p.y - base < (q.type === 'rock' || q.type === 'roche' || q.type === 'souche' ? 1.1 : 2.6);
      if (hit) { q.done = true; this.crash(q); return; }
      if (q.z > p.z) { q.done = true; if (q.type === 'log' && dx < q.r || q.type === 'arch' && dx < q.r) { this.points(40); this.word('Bien passé !', p.clone().add(V(0, 2.4, 0)), { color: C.green, size: 0.05 }); this.sfx.good(); } }
    }
    if (this.serie && this.items.some(q => (q.type === 'star') && !q.done && q.g.position.z > p.z + 2 && !q.miss && (q.miss = true))) { if (++this.missed > 5) { this.serie = 0; this.missed = 0; } } else if (!this.serie) this.missed = 0;
  }
  pose(dt, end) {
    const p = this.p, f = this.fig, slope = Math.atan2(ground(p.x, p.z + 1) - ground(p.x, p.z - 1), 2), a = this.air ? 1 : 0; this.root.position.copy(p); this.root.position.y += 0.03; this.airK = damp(this.airK || 0, a, 10, dt);
    this.tilt.rotation.set(-slope * (1 - this.airK * 0.7) + this.airK * (this.big ? 0.12 : 0), -this.vx * 0.035, -this.st * 0.32); this.root.visible = !(this.safe > 0 && this.fallT <= 0 && Math.floor(this.t * 12) % 2 && this.phase === 'play');
    let y = 0.86 - this.tuck * 0.3 - (this.landT > 0 ? Math.sin(this.landT / 0.28 * Math.PI) * 0.22 : 0), lean = 0.35 + this.tuck * 0.65, hands = [[-0.42, 0.95 - this.tuck * 0.12, 0.35], [0.42, 0.95 - this.tuck * 0.12, 0.35]], pr = 0.75 + this.tuck * 0.6, feet = [[-0.15, 0.07, 0.02], [0.15, 0.07, 0.02]], sr = [0, 0]; const bob = Math.sin(this.t * 17) * 0.012 * Math.min(1, this.sp / 15); y += bob;
    // virage : la jambe intérieure se plie et avance, les skis prennent la carre, le buste reste plus droit que les jambes
    const st0 = this.air ? 0 : this.st, go = Math.min(1, this.sp / 12), sw = Math.sin(this.t * 2.3) * 0.05 * (1 - this.tuck) * go; let edge = st0 * 0.34, roll = -st0 * 0.24, twist = st0 * 0.18; const hx = -st0 * 0.09; feet[st0 > 0 ? 0 : 1][1] += Math.abs(st0) * 0.07; feet[st0 > 0 ? 0 : 1][2] += Math.abs(st0) * 0.13; y -= Math.abs(st0) * 0.07; hands.forEach((h, i) => { h[2] += (i ? -sw : sw); h[1] += (i ? 1 : -1) * st0 * 0.1; });
    if (this.air && this.big) { const st = this.trickA > 0; hands = st ? [[-0.55, 1.75, 0], [0.55, 1.75, 0]] : [[-0.72, 1.2, 0.05], [0.72, 1.2, 0.05]]; feet = [[-0.16, 0.24, 0.1], [0.16, 0.24, 0.1]]; sr = st ? [0.32, -0.32] : [0.1, -0.1]; lean = 0.2; pr = 1.6; }
    else if (this.air) { feet = [[-0.15, 0.3, 0.05], [0.15, 0.3, 0.05]]; }
    if (end && this.win && this.sp < 6) { const j = Math.sin(this.t * 7) * 0.06; hands = [[-0.42, 1.8 + j, 0], [0.42, 1.8 + j, 0]]; y = 0.9; lean = 0; pr = 0; }
    if (this.fallT > 0) { const k = this.fallT / 1.25; this.tilt.rotation.x = -slope - (1 - k) * Math.PI * 2; this.tilt.position.y = Math.sin(k * Math.PI) * 0.9; hands = [[-0.7, 1.2, 0.2], [0.7, 0.8, 0.3]]; y = 0.7; } else this.tilt.position.y = 0;
    // gestes adoucis : on ne passe jamais d'un coup d'une pose à l'autre
    const T = [y, lean, pr, edge, roll, twist, hx, ...hands.flat(), ...feet.flat(), ...sr], S = this.ps ||= [...T]; T.forEach((v, i) => { S[i] = damp(S[i], v, this.landT > 0 || this.fallT > 0 ? 24 : 13, dt); }); [y, lean, pr, edge, roll, twist] = S; hands = [S.slice(7, 10), S.slice(10, 13)]; feet = [S.slice(13, 16), S.slice(16, 19)]; sr = S.slice(19, 21);
    f.pose({ hip: [S[6], y, -0.05 - lean * 0.12], tilt: [lean, twist, roll], elbows: [[-1, -0.35, -0.7], [1, -0.35, -0.7]], hands, feet, headTilt: [-lean * 0.55, -twist * 1.4, -roll * 0.6] }); this.skis.forEach((g, i) => { g.position.set(feet[i][0], feet[i][1] - 0.05, feet[i][2]); g.rotation.set(0, 0, sr[i] + edge); g.rotation.y = sr[i] * 0.8; }); this.poles.forEach((g, i) => { g.position.copy(f.hand[i].position); g.rotation.set(pr, 0, 0); });
  }
  hud(c, W, H, u) {
    this.drawScore(c, W, u); for (let i = 0; i < LIVES; i++) drawEmoji(c, i < this.lives ? '❤️' : '🖤', 16 + u * (1.95 + i * 0.95), 16 + u * 0.65, u * 0.8); drawEmoji(c, '⭐', W - 24 - u * 2.1, 16 + u * 1.85, u * 0.75); txt(c, String(this.stars), W - 24, 16 + u * 1.9, u * 0.8, { align: 'right' }); if (this.serie >= 10) txt(c, 'Points × ' + (1 + Math.min(4, Math.floor(this.serie / 10))), W - 24, 16 + u * 2.95, u * 0.62, { align: 'right', color: C.yellow });
    const bw = W * 0.34, bx = (W - bw) / 2, by = 16 + u * 0.45, k = clamp(-this.p.z / GOAL, 0, 1); c.fillStyle = INK; c.fillRect(bx - 5, by - 5, bw + 10, 20); c.fillStyle = '#fff'; c.fillRect(bx, by, bw, 10); c.fillStyle = C.teal; c.fillRect(bx, by, bw * k, 10); drawEmoji(c, '⛷️', bx + bw * k, by + 4, u * 0.85); drawEmoji(c, '🏁', bx + bw + u * 0.6, by + 4, u * 0.7); txt(c, Math.round(this.sp * 3.6) + ' km/h', W / 2, by + u * 0.95, u * 0.55, { color: this.tuck > 0.5 ? C.orange : '#fff' });
    // consigne juste avant l'obstacle
    const v = Math.max(8, this.sp), q = this.fallT > 0 ? null : this.items.find(o => !o.done && (o.type === 'log' || o.type === 'arch' || o.type === 'ramp') && Math.abs(o.x - this.p.x) < (o.r || 2.4) && this.p.z - o.z > 0 && this.p.z - o.z < v * (o.type === 'log' ? 0.62 : 1.1));
    if (q) txt(c, q.type === 'arch' ? 'Baisse-toi !' : q.type === 'log' ? 'Saute !' : 'Tremplin !', W / 2, H * 0.3, H * 0.09, { color: C.yellow }); else if (this.big && this.airT > 0.05) txt(c, 'Lève les bras !', W / 2, H * 0.36, H * 0.055, { color: C.yellow });
    if (!this.rig.present) txt(c, 'Sans caméra : ← → tourner, ↓ se baisser, espace sauter', W / 2, H * 0.94, H * 0.028, { body: true });
  }
}
