// Athlétisme : quatre courses contre cinq autres coureurs. On court sur place, le rythme des pas donne la vitesse ; on saute les haies.
import { TeenGame } from './game.js';
import { THREE, V, C, box, cyl, plane, canvasTex, damp, clamp, instanced, place } from './engine.js';
import { RealWorld } from './real.js';
import { pbr, metal, paint, bright, lighten } from './mats.js';
import { Person, Crowd, jersey, shorts, plainCloth } from './people.js';
import { part, join, vpaint } from './gear.js';
import { txt, panel, INK } from './hud.js';
import { drawEmoji } from '../draw.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const RACES = [
  { name: '100 mètres', d: 100, pace: 6.8 },
  { name: '110 mètres haies', d: 110, pace: 6.6, hur: { n: 7, from: 18, gap: 12.5 } },
  { name: '200 mètres', d: 200, pace: 7.6 },
  { name: 'Finale : 200 mètres haies', d: 200, pace: 7.7, hur: { n: 13, from: 20, gap: 13.2 } },
];
const LANE = 1.45, ME = 2, VMAX = 9.6, AIR = 0.66, PTS = [500, 350, 250, 150, 90, 50], CUP = [6, 4, 3, 2, 1, 0];
const FOES = [['Zed', C.blue, 1.07], ['Nova', C.yellow, 1.0], null, ['Kiko', C.teal, 0.94], ['Brick', C.pink, 0.88], ['Momo', C.orange, 0.81]];
// tenue de chaque coureur : personnage, maillot, bande, short, dossard, style
const KIT = [['zed', '#1746A8', '#ffffff', '#12182b', 'side'], ['nova', '#E3B30A', '#1b1f2b', '#1b1f2b', 'sash'], ['leo', '#C01920', '#ffffff', '#18223f', 'side'], ['kiko', '#0C8577', '#ffffff', '#101820', 'sash'], ['brick', '#C22C74', '#ffffff', '#1a1420', 'chest'], ['momo', '#DE6A12', '#ffffff', '#20140c', 'side']];
const laneX = (i) => (i - 2.5) * LANE, ord = (n) => (n === 1 ? '1er' : n + 'e');

// haie de compétition : barre rayée, montants et pieds métalliques lestés
const hurdleGeo = (me) => { const L = [[box(1.2, 0.075, 0.03, 0.01), me ? '#FFC400' : '#f2f3f5', [0, 0.8, 0]], ...[-0.5, -0.25, 0, 0.25, 0.5].map(x => [box(0.11, 0.077, 0.032, 0.008), me ? '#B3161E' : '#1b1e25', [x, 0.8, 0]]), [box(1.12, 0.03, 0.03, 0.008), '#c3c8d0', [0, 0.5, 0]]]; for (const x of [-0.55, 0.55]) L.push([box(0.035, 0.8, 0.035, 0.008), me ? '#e8b000' : '#c3c8d0', [x, 0.4, 0]], [box(0.05, 0.035, 0.68, 0.012), '#8d939d', [x, 0.02, 0.3]], [box(0.07, 0.06, 0.16, 0.02), '#22262e', [x, 0.045, 0.52]]); return join(L); };
let _zone; const zone = () => (_zone ||= new THREE.MeshStandardMaterial({ color: '#ffc800', emissive: '#ffb400', emissiveIntensity: 0.55, transparent: true, opacity: 0.6, depthWrite: false, roughness: 0.8 }));

export class AthleGame extends TeenGame {
  constructor(app) { super(app, 'athle'); }
  build() {
    const w = this.world = new RealWorld(this.stage, { fov: 56, sun: [0.55, 0.62, 0.5], fog: [120, 420], haze: '#C9D8E8', shadowSize: 10, exposure: 0.88 });
    this.stadium();
    this.men = FOES.map((f, i) => {
      const me = i === ME, [id, base, trim, sh, style] = KIT[i], fig = new Person(id, { top: jersey({ base, trim, style, num: i + 1, name: me ? 'TOI' : f[0].toUpperCase(), ink: id === 'nova' ? '#14161f' : '#fff' }), bottom: id === 'nova' || id === 'momo' ? plainCloth(sh, { roughness: 0.6 }) : shorts(sh, trim), shoe: me ? '#fff1b8' : ['#ffffff', '#ffd9cc', '', '#dcfff0', '#ffffff', '#d5e9ff'][i], lite: !w.hi });
      fig.g.rotation.y = Math.PI; w.add(fig.g);
      return { me, i, name: me ? 'Toi' : f[0], k: me ? 1 : f[2], fig, z: 0, v: 0, ph: i, air: -1, y: 0, trip: 0, fin: null, cup: 0, next: 0 };
    });
    this.me = this.men[ME]; this.hurdles = []; this.results = []; this.cleanAll = 0;
    // portique d'arrivée : structure métallique, bandeau, chronomètre, ligne et ruban
    const g = new THREE.Group(); w.add(g); this.arch = g; const L = [], P = (geo, mat, o) => part(geo, mat, { parent: g, ...o });
    for (const x of [-5.3, 5.3]) { for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) L.push([cyl(0.035, 0.035, 5.4, 10), '#c3c8d0', [x + a, 2.7, b]]); for (let y = 0.3; y < 5.2; y += 0.5) for (const z of [-0.18, 0.18]) L.push([cyl(0.016, 0.016, 0.62, 6), '#aab0ba', [x, y, z], [0, 0, Math.round(y * 2) % 2 ? 0.75 : -0.75]]); L.push([box(0.8, 0.12, 0.8, 0.02), '#3a3f48', [x, 0.06, 0]]); }
    P(join(L), metal('#ffffff', 0.35, { vertexColors: true })); P(box(11.2, 1.15, 0.42, 0.04), paint('#A3131B', 0.4), { pos: [0, 5, 0] });
    const tx = canvasTex(1024, 104, (c, W, H) => { c.fillStyle = '#A3131B'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '900 82px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ARRIVÉE', W / 2, H / 2 + 4); for (const x of [30, W - 130]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(x + i * 20, 12 + j * 20, 20, 20); }), tm = paint('#fff', 0.5, { map: tx }); P(plane(10.6, 1.05), tm, { pos: [0, 5, 0.215], shadow: false });
    P(plane(LANE * 6, 0.09), paint('#ffffff', 0.7), { pos: [0, 0.014, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }); const chk = canvasTex(256, 32, (c) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#f2f2f2' : '#15171c'; c.fillRect(i * 8, j * 8, 8, 8); } }); P(plane(LANE * 6, 1.1), paint('#fff', 0.7, { map: chk }), { pos: [0, 0.012, -0.62], rot: [-Math.PI / 2, 0, 0], shadow: false });
    this.tape = P(box(LANE * 6, 0.07, 0.008, 0), paint('#ffffff', 0.6, { emissive: '#ffffff', emissiveIntensity: 0.12 }), { pos: [0, 1.15, 0] });
    this.race = -1; this.camX = 0; lighten(w); this.setup(0); this.move(0.016, false);
  }
  stadium() {
    const w = this.world, L = 330, mid = -L / 2 + 45, hi = w.hi, P = (g, m, o) => part(g, m, { parent: w.scene, ...o }), W2 = LANE * 6 + 2.4;
    P(plane(500, 700), pbr('leafy_grass', { x: 150, y: 210, color: bright('#b4d08c', 1.5), hi: false }), { pos: [0, -0.05, -120], rot: [-Math.PI / 2, 0, 0] }).castShadow = false;
    // piste synthétique, usée au milieu des couloirs ; tontes alternées de la pelouse
    P(plane(W2, L), pbr('rubberized_track', { x: W2 / 2.2, y: L / 2.2, color: bright('#ffb49c', 1.75), n: 1.2, hi }), { pos: [0, 0, mid], rot: [-Math.PI / 2, 0, 0] }).castShadow = false;
    const st = []; for (let i = 0; i < 16; i++) st.push(place(0, -0.035, 40 - i * 22)); const sm = instanced(new THREE.PlaneGeometry(60, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfffb0', transparent: true, opacity: 0.09, depthWrite: false }), st, { parent: w.scene, outline: false }); sm.material.userData.own = true;
    const white = paint('#f4f4f2', 0.75), flatR = { rot: [-Math.PI / 2, 0, 0], shadow: false }, ln = []; for (let i = 0; i <= 6; i++) ln.push(place((i - 3) * LANE, 0.012, mid)); instanced(new THREE.PlaneGeometry(0.05, L).rotateX(-Math.PI / 2), white, ln, { parent: w.scene, outline: false }); for (const s of [-1, 1]) P(box(0.12, 0.06, L, 0), paint('#d8dade', 0.6), { pos: [s * W2 / 2, 0.02, mid], shadow: false });
    // repères tous les 10 mètres : on voit défiler la vitesse
    const mk = [], tk = []; for (let i = 1; i < 22; i++) { for (const s of [-1, 1]) mk.push(place(s * (LANE * 3 + 0.75), 0.2, -i * 10)); for (let l = 0; l < 6; l++) tk.push(place(laneX(l), 0.013, -i * 10)); } instanced(new THREE.CylinderGeometry(0.03, 0.17, 0.4, 14), paint('#F0A01E', 0.55), mk, { parent: w.scene, outline: false }); instanced(new THREE.PlaneGeometry(0.34, 0.05).rotateX(-Math.PI / 2), white, tk, { parent: w.scene, outline: false });
    P(plane(LANE * 6, 0.08), white, { pos: [0, 0.014, 0.1], ...flatR }); const nums = canvasTex(1024, 140, (c, W, H) => { c.fillStyle = '#fff'; c.font = '900 112px "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 6; i++) c.fillText(String(i + 1), (i + 0.5) * W / 6, H / 2); }), nm = new THREE.MeshStandardMaterial({ map: nums, transparent: true, roughness: 0.8 }); nm.userData.own = true; P(plane(LANE * 6, 1.2), nm, { pos: [0, 0.013, 1.35], ...flatR });
    const bk = []; for (let l = 0; l < 6; l++) { const x = laneX(l) + 0.42; bk.push([box(0.05, 0.03, 0.7, 0.01), '#9aa0aa', [x, 0.03, 0.75]], [box(0.13, 0.13, 0.03, 0.01), '#1b1d22', [x - 0.08, 0.09, 0.66], [0.7, 0, 0]], [box(0.13, 0.13, 0.03, 0.01), '#1b1d22', [x + 0.08, 0.09, 0.94], [0.7, 0, 0]]); } P(join(bk), vpaint());
    // tribunes en béton, sièges, public, toit sur poteaux
    const conc = pbr('brushed_concrete', { x: 110, y: 0.6, color: '#c9ccd2', hi: false }), at = [], seats = [[], []]; for (const s of [-1, 1]) {
      P(box(0.35, 1.0, L, 0), conc, { pos: [s * 9.95, 0.5, mid], shadow: false });
      for (let r = 0; r < 8; r++) { const x = s * (11 + r * 1.15), y = 0.75 + r * 0.52; P(box(1.2, 0.6, L, 0), conc, { pos: [x, y - 0.3, mid], shadow: false }); for (let z = 34; z > -L + 70; z -= 0.98) { seats[(Math.floor(z / 22) + r + 40) % 7 < 3 ? 1 : 0].push(place(x + s * 0.28, y + 0.22, z, { ry: s < 0 ? Math.PI : 0 })); if (Math.random() < 0.72) at.push([x + s * 0.05, y - (r % 2) * 0.02, z + rnd(-0.15, 0.15)]); } }
      P(box(11.5, 0.22, L, 0), paint('#e9edf2', 0.5), { pos: [s * 17.2, 9.1, mid], rot: [0, 0, s * 0.09], shadow: false }); P(box(0.3, 9, L, 0), paint('#5f6b7c', 0.8), { pos: [s * 21, 4.6, mid], shadow: false }); const po = []; for (let z = 36; z > -L + 60; z -= 14) po.push(place(s * 19.8, 4.5, z)); instanced(new THREE.CylinderGeometry(0.13, 0.13, 9, 10), paint('#d7dce4', 0.4), po, { parent: w.scene, outline: false });
    }
    const sg = join([[new THREE.BoxGeometry(0.4, 0.06, 0.46), '#fff', [0, 0, 0]], [new THREE.BoxGeometry(0.06, 0.42, 0.46), '#fff', [0, 0.18, 0]]]); instanced(sg, paint('#1f4f9c', 0.6), seats[0], { parent: w.scene, outline: false }); instanced(sg.clone(), paint('#dfe3ea', 0.6), seats[1], { parent: w.scene, outline: false }); this.crowd = new Crowd(w, this.stage, at, { light: '#d9d6d2' });
    // panneaux publicitaires
    const ads = [['PLUS VITE !', '#123a86'], ['ALLEZ !', '#9c1620'], ['MEETING DE PRINTEMPS', '#0c6b5f'], ['SPRINT CLUB', '#1b1f2b'], ['ATHLÉ 2000', '#b8620c']].map(([t, b]) => { const m = paint(b, 0.45, { color: '#fff', map: canvasTex(1024, 80, (c, W, H) => { c.fillStyle = b; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '900 56px "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const x of [W * 0.25, W * 0.75]) c.fillText(t, x, H / 2 + 3); }) }); return m; }); for (const s of [-1, 1]) for (let i = 0; i < 13; i++) P(plane(18.6, 0.92), ads[(i * 2 + (s > 0 ? 1 : 0)) % 5], { pos: [s * 9.76, 0.5, 18 - i * 19], rot: [0, -s * Math.PI / 2, 0], shadow: false });
    // mâts d'éclairage et arbres au loin
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -10 - i * 75, q = []; q.push([cyl(0.16, 0.32, 24, 12), '#b9bfc9', [0, 12, 0]], [box(5, 3, 0.3, 0.05), '#6d7480', [0, 24, 0]]); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) q.push([cyl(0.36, 0.3, 0.3, 14), '#f3f5f8', [-1.9 + a * 0.95, 23.1 + b * 0.92, 0.3], [Math.PI / 2, 0, 0]]); P(join(q), vpaint(), { pos: [s * 25, 0, z], rot: [0, -s * 0.8, 0], shadow: false }); }
  }
  setup(i) {
    this.race = i; this.sprint = false; const R = this.R = RACES[i]; this.st = 'intro'; this.rt = 0; this.clock = 0; this.order = []; this.falseStart = false; this.clean = 0; this.hit = 0; this.setLen = rnd(1.1, 2.1); this.arch.position.z = -R.d; this.tape.visible = true;
    for (const h of this.hurdles) { this.world.scene.remove(h.g); h.g.traverse(o => o.geometry?.dispose()); } this.hurdles = [];
    if (R.hur) for (let k = 0; k < R.hur.n; k++) for (let l = 0; l < 6; l++) {
      const g = new THREE.Group(), z = -(R.hur.from + k * R.hur.gap), me = l === ME; g.position.set(laneX(l), 0, z); this.world.add(g); const f = new THREE.Group(); g.add(f);
      part(hurdleGeo(me), vpaint(), { parent: f });
      this.hurdles.push({ g, f, l, z, k, fall: 0, down: false });
      if (me) part(new THREE.PlaneGeometry(LANE * 0.9, 2.3), zone(), { parent: g, shadow: false, pos: [0, 0.02, 2.7], rot: [-Math.PI / 2, 0, 0] });   // zone d'appel
    }
    for (const m of this.men) { Object.assign(m, { z: 0.35, v: 0, air: -1, y: 0, trip: 0, fin: null, next: 0, held: 0, holdT: 0, form: rnd(0.965, 1.035), react: m.me ? 0 : rnd(0.12, 0.42), jumpAt: rnd(1.6, 2.6) }); m.fig.mood('ok'); }
  }
  begin() { this.setup(0); }
  idle(dt) { this.move(dt, false); }
  after(dt) { this.st = 'done'; this.move(dt, false); if (this.win && Math.random() < dt * 5) this.world.bits.burst(this.me.fig.g.position.clone().add(V(rnd(-2, 2), 3, rnd(-3, 0))), { n: 12, colors: [C.yellow, C.red, C.teal, C.white], speed: 4, g: 4, life: 1.6, size: 0.04 }); }
  step(dt) {
    const rig = this.rig; this.rt += dt;
    if (this.st === 'intro') { if (this.rt > 2.6) { this.st = 'ready'; this.rt = 0; this.say('À vos marques…', '#fff', 1.5); this.sfx.beep(false); } }
    else if (this.st === 'ready') { if (this.rt > 1.7) { this.st = 'set'; this.rt = 0; this.say('Prêts…', C.yellow, this.setLen); this.sfx.beep(false); this.steps = 0; } }
    else if (this.st === 'set') {
      if (rig.ev.step && this.rt > 0.35 && ++this.steps >= 3 && !this.falseStart) { this.falseStart = true; this.word('Trop tôt !', { x: this.app.W / 2, y: this.app.H * 0.45 }, { color: C.red, size: 0.08, life: 1.2 }); this.sfx.hurt(); }
      if (this.rt > this.setLen) { this.st = 'run'; this.rt = 0; this.go = 0; this.say('Partez !', C.green, 1); this.sfx.shot(); this.sfx.boom(); this.hype('ouais', { at: 0.3 }); if (this.falseStart) this.me.trip = 0.8; }
    } else if (this.st === 'run') {
      this.clock += dt; if (!this.sprint && this.me.fin == null && this.me.z < -this.R.d + 25) { this.sprint = true; this.hype('ouais'); }
      if (!this.go && rig.ev.step) { this.go = this.clock; if (this.clock < 0.5 && !this.falseStart) { this.points(50); this.me.v = 4; this.word('Super départ !', { x: this.app.W / 2, y: this.app.H * 0.4 }, { color: C.green }); this.sfx.good(); } }
      const foesIn = this.men.filter(m => !m.me && m.fin != null).length;
      if (foesIn === 5 && this.me.fin == null) { this.late = (this.late || 0) + dt; if (this.late > 5) this.finish(this.me); } else this.late = 0;
      if (this.me.fin != null && this.rt > this.me.fin + 2.2) this.endRace();
    } else if (this.st === 'table') { if (this.rt > 5) { if (this.race < RACES.length - 1) this.setup(this.race + 1); else this.finalResult(); } }
    if (this.st !== 'done') this.move(dt, true);
  }
  get cheerable() { return this.st === 'run' && this.me.fin == null; }
  finish(m) {
    m.fin = this.clock; this.order.push(m); const n = this.order.length; if (!m.me) { m.fig.mood(n <= 3 ? 'smile' : 'effort'); if (n === 1) this.tape.visible = false; return; }
    this.tape.visible = false; const p = PTS[n - 1], tb = this.late > 5 ? 0 : Math.max(0, Math.round((this.R.d / 5.2 - m.fin) * 18)); this.place = n; this.points(p + tb); this.word(n === 1 ? 'Premier !' : ord(n) + ' !', { x: this.app.W / 2, y: this.app.H * 0.38 }, { size: 0.13, color: n <= 3 ? C.yellow : '#fff', burst: n <= 3 ? C.red : null, life: 1.9 });
    n <= 3 ? this.sfx.win() : this.sfx.bell(1); this.hype(n <= 3 ? 'ovation' : 'bravo'); if (n <= 3) this.app.fx.confetti(this.app.W, this.app.H, 50);
    if (this.R.hur && !this.hit && this.late <= 5) { this.points(150); this.word('Sans faute +150', { x: this.app.W / 2, y: this.app.H * 0.56 }, { color: C.green, life: 1.8 }); }
  }
  endRace() {
    // les coureurs encore en course sont classés par position
    for (const m of this.men.filter(o => o.fin == null).sort((a, b) => a.z - b.z)) { m.fin = this.clock + (this.R.d + m.z) / 7; this.order.push(m); }
    this.order.forEach((m, i) => { m.cup += CUP[i]; m.last = i + 1; }); this.table = [...this.men].sort((a, b) => b.cup - a.cup || a.last - b.last); this.st = 'table'; this.rt = 0;
  }
  finalResult() {
    const r = this.table.indexOf(this.me) + 1; if (r <= 3) this.points([800, 500, 300][r - 1]);
    this.over(r <= 3, ['Médaille d’or !', 'Médaille d’argent !', 'Médaille de bronze !'][r - 1] || `${r}e du classement`, r <= 3 ? `${this.me.cup} points au classement des quatre courses` : 'Il faut finir dans les 3 premiers du classement.');
  }
  move(dt, live) {
    const R = this.R, run = live && (this.st === 'run' || this.st === 'table'), me = this.me, rig = this.rig;
    this.crowd.update(dt, this.st === 'run' ? 0.62 : this.st === 'table' ? 0.5 : 0.15);
    for (const m of this.men) {
      const x = laneX(m.i); m.trip = Math.max(0, m.trip - dt);
      if (run) {
        let want = 0;
        if (m.fin != null) want = 0;
        else if (m.me) {
          // pendant un saut, on ne peut pas faire de pas : la vitesse est gardée un instant
          m.holdT = Math.max(0, m.holdT - dt); m.held = m.holdT > 0 ? m.held : 0; want = Math.max(rig.run, m.held) * VMAX;
          if (rig.ev.jump && m.air < 0 && m.trip <= 0) { m.air = 0; m.held = Math.max(rig.run, m.v / VMAX * 0.95); m.holdT = 1.0; this.app.sound.boing?.(); }
        } else {
          const gap = me.z - m.z, rub = gap < -9 ? 1.05 : gap > 9 ? 0.93 : 1;   // gap < 0 : le joueur est devant
          want = this.clock < m.react ? 0 : R.pace * m.k * m.form * rub * (1 + 0.03 * Math.sin(this.clock * 0.9 + m.i * 2));
        }
        if (m.trip > 0) want *= 0.35;
        m.v = damp(m.v, want, m.fin != null ? 1.6 : m.trip > 0 ? 7 : m.me ? 3.4 : 2.2, dt); if (m.v < 0.05) m.v = 0; const z0 = m.z; m.z -= m.v * dt;
        // haies
        const h = R.hur && this.hurdles[m.next * 6 + m.i];
        if (h) {
          if (!m.me && m.air < 0 && m.z - h.z < m.jumpAt && m.v > 2) { m.air = 0; m.jumpAt = rnd(1.7, 2.7); m.miss = Math.random() < 0.07; }
          if (z0 > h.z && m.z <= h.z) {
            m.next++; const ok = m.air >= 0 && m.air > 0.03 && !m.miss;
            if (ok) { if (m.me) { this.clean++; const mid = Math.abs(m.air / AIR - 0.5) < 0.2; this.points(mid ? 40 : 20, V(x, 1.9, m.z)); if (mid) this.hype('he'); if (mid) this.word('Parfait !', V(x, 2.6, m.z), { color: C.green, size: 0.05 }); this.sfx.good(); } }
            else { h.down = true; m.trip = m.me ? 0.75 : 0.6; m.miss = false; if (m.me) { this.hit++; m.held = 0; this.word('Aïe !', V(x, 1.6, m.z), { color: '#fff', burst: C.red, size: 0.08 }); this.sfx.block(); this.sfx.hurt(); this.hype('oh'); this.world.shake(0.18); } }
          }
        }
        if (m.fin == null && m.z <= -R.d) this.finish(m);
      } else if (!live) m.v = damp(m.v, 0, 3, dt);
      if (m.air >= 0) { m.air += dt; const k = m.air / AIR; m.y = Math.max(0, Math.sin(Math.min(1, k) * Math.PI)) * 0.72; if (k >= 1) { m.air = -1; m.y = 0; } }
      this.animate(m, dt, x);
    }
    for (const h of this.hurdles) if (h.down && h.fall < 1) { h.fall = Math.min(1, h.fall + dt * 5); h.f.rotation.x = -h.fall * 1.45; }
    for (const h of this.hurdles) { const d = me.z - h.z; h.g.visible = d > -6 && d < 75; } if (!this.world.hi) for (const m of this.men) { const d = me.z - m.z; m.fig.far(d > 9 || d < -3.5 || this.phase === 'play' && this.st === 'run' && !m.me); m.fig.g.visible = d < 90 && d > -7 || this.st === 'table' || this.phase === 'end'; }
    // caméra : derrière le joueur, un peu décalée pour bien voir les haies
    const cam = this.world.camera, k = this.phase === 'count' ? clamp(1 - this.phaseT / 5, 0, 1) : 0, end = this.phase === 'end' || this.st === 'table' ? 1 : 0; this.cz = this.cz == null || Math.abs(this.cz - me.z) > 20 ? me.z : damp(this.cz, me.z, 12, dt); this.ce = damp(this.ce || 0, end, 2.5, dt);
    const px = laneX(ME), a = this.ce * 2.6 + k * 1.2, d = 4.7 + k * 5 - this.ce * 0.6; cam.position.set(px + 0.55 + Math.sin(a) * d, 2.5 + k * 3 - this.ce * 0.8, this.cz + Math.cos(a) * d); cam.lookAt(px + 0.2 * (1 - this.ce), 1.15 + this.ce * 0.15, this.cz - 3.2 * (1 - this.ce));
    cam.fov = damp(cam.fov, 54 + me.v * 1.3, 4, dt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.world.sunAt(V(0, 0, this.cz - 3));
  }
  // course : foulée proportionnelle à la vitesse ; départ : penché en avant. Les poses s'enchaînent sans à-coup.
  put(m, o, dt, rate = 16) {
    const f = m.fig, a = [...(o.hip || [0, 0.93, 0]), ...(o.tilt || [0, 0, 0]), ...o.hands.flat(), ...(o.feet || [[-0.14, 0.05, 0.04], [0.14, 0.05, 0.04]]).flat(), ...(o.elbows || [[-0.6, -0.6, -0.8], [0.6, -0.6, -0.8]]).flat(), ...(o.knees || [[-0.12, 0, 1], [0.12, 0, 1]]).flat(), ...(o.headTilt || [0, 0, 0])], q = m.ps ||= a.slice(), k = 1 - Math.exp(-rate * dt); for (let i = 0; i < a.length; i++) q[i] += (a[i] - q[i]) * k;
    const t = (i) => [q[i], q[i + 1], q[i + 2]]; f.pose({ dt, hip: t(0), tilt: t(3), hands: [t(6), t(9)], feet: [t(12), t(15)], elbows: [t(18), t(21)], knees: [t(24), t(27)], headTilt: t(30) });
  }
  animate(m, dt, x) {
    const f = m.fig, v = m.v, s = clamp(v / 8, 0, 1); m.ph += dt * (v > 0.2 ? 5 + v * 1.25 : 0); const p = m.ph;
    f.g.position.set(x, m.y, m.z); const cheer = this.phase === 'end' || m.fin != null && this.st !== 'run' ? (m.last || 9) <= 3 : m.me && m.fin != null && v < 3; if (m.fin == null) f.mood(m.trip > 0 ? 'hurt' : v > 3 ? 'effort' : 'ok'); else if (cheer) f.mood('smile');
    if (m.air >= 0) { const k = Math.sin(clamp(m.air / AIR, 0, 1) * Math.PI); this.put(m, { hip: [0, 0.97, 0], tilt: [0.3 + 0.28 * k, -0.12, 0], hands: [[-0.36, 1.2, 0.32], [0.3, 1.18, 0.5 * k + 0.1]], feet: [[-0.12, 0.5 + 0.16 * k, 0.72], [0.3, 0.42 + 0.14 * k, -0.42]], knees: [[-0.1, 0.5, 1], [1.1, 0.15, 0.35]], elbows: [[-0.7, -0.4, -0.8], [0.6, -0.7, -0.5]], headTilt: [-0.2, 0.1, 0] }, dt, 22); return; }
    if (m.trip > 0) { const w = Math.sin(m.trip * 22); this.put(m, { hip: [0, 0.82, 0], tilt: [0.7, w * 0.1, w * 0.15], hands: [[-0.55, 1.0 + w * 0.15, 0.5], [0.55, 1.0 - w * 0.15, 0.5]], feet: [[-0.13, 0.05 + Math.max(0, w) * 0.2, 0.3], [0.13, 0.05 + Math.max(0, -w) * 0.2, -0.35]], headTilt: [-0.4, 0, 0] }, dt, 18); return; }
    if (cheer && v < 1.5) { const j = Math.abs(Math.sin(this.t * 5 + m.i)); f.g.position.y = j * 0.1; this.put(m, { hip: [0, 0.91 + j * 0.03, 0], tilt: [-0.08, Math.sin(this.t * 2.5 + m.i) * 0.15, 0], hands: m.i % 2 ? [[-0.36, 1.86 + j * 0.06, 0.05], [0.36, 1.86 + j * 0.06, 0.05]] : [[-0.28, 1.02, 0.12], [0.3, 1.92 + j * 0.06, 0.1]], feet: [[-0.14, 0.05, 0.04], [0.14, 0.05, 0.02]], headTilt: [-0.15, 0, 0] }, dt, 10); return; }
    if (v < 0.3) {
      const crouch = this.st === 'set' ? 1 : this.st === 'ready' ? 0.8 : 0, tired = m.fin != null && !cheer ? 1 : 0, br = Math.sin(this.t * (tired ? 4.5 : 2.2) + m.i) * (tired ? 0.02 : 0.008), sh = Math.sin(this.t * 0.7 + m.i * 2) * 0.03 * (1 - crouch); m.cr = damp(m.cr || 0, crouch, 9, dt); const c = m.cr;
      if (tired) { this.put(m, { hip: [0, 0.82, -0.12], tilt: [0.8 + br * 2, 0, 0], hands: [[-0.2, 0.56, 0.2], [0.2, 0.56, 0.2]], feet: [[-0.2, 0.05, 0.05], [0.2, 0.05, 0.05]], headTilt: [-0.1, 0, 0] }, dt, 5); return; }
      this.put(m, { hip: [sh, 0.93 - c * 0.17, 0], tilt: [c * 0.62, 0, -sh], hands: [[-0.25 - c * 0.08, 0.9 - c * 0.08 + br, 0.05 + c * 0.5], [0.25 + c * 0.08, 0.9 + br, 0.05 - c * 0.42]], elbows: [[-0.5, -0.2, -1], [0.5, -0.2, -1]], feet: [[-0.12, 0.05, 0.04 + c * 0.24], [0.12, 0.05 + c * 0.05, 0.04 - c * 0.34]], headTilt: [-c * 0.3, sh * 4, 0] }, dt, 14); return;
    }
    m.cr = 0; // la jambe d'appui file vers l'arrière au sol, l'autre remonte talon-fesse puis genou haut
    const foot = (q) => { const c = Math.sin(q), l = Math.max(0, Math.cos(q)), back = Math.max(0, Math.sin(q - 2.2 + Math.PI)); return [(0.05 + (l * 0.34 + (c < 0 ? 0.26 * l : 0.1 * l) + back * 0.05) * s), c * 0.52 * s + (c < 0 ? 0.04 * s : 0.02)]; }, a = foot(p), b = foot(p + Math.PI), sw = Math.sin(p) * s, arm = (k) => [0.24 - Math.max(0, k) * 0.13, 1.06 + Math.max(0, k) * 0.34 - Math.max(0, -k) * 0.02, 0.14 + k * (k > 0 ? 0.26 : 0.36)];
    const L = arm(-sw), R = arm(sw); this.put(m, { hip: [0, 0.91 + Math.abs(Math.cos(p)) * 0.055 * s, 0], tilt: [0.08 + 0.13 * s, sw * 0.24, sw * 0.03], hands: [[-L[0], L[1], L[2]], [R[0], R[1], R[2]]], elbows: [[-0.35, -0.25, -1], [0.35, -0.25, -1]], feet: [[-0.08, a[0], a[1]], [0.08, b[0], b[1]]], headTilt: [-0.1 * s, -sw * 0.16, 0] }, dt, 34);
  }
  hud(c, W, H, u) {
    this.drawScore(c, W, u); const R = this.R, me = this.me;
    if (this.st === 'intro') { const w = Math.min(W * 0.7, H * 1.05), h = H * 0.2, y = H * 0.2; panel(c, (W - w) / 2, y, w, h, { fill: C.yellow, skew: 0.08 }); txt(c, `Course ${this.race + 1} sur ${RACES.length}`, W / 2, y + h * 0.27, H * 0.036, { color: INK, stroke: null, body: true }); txt(c, R.name, W / 2, y + h * 0.62, H * 0.075, { max: w * 0.9 }); if (R.hur) txt(c, 'Saute quand tu arrives sur le jaune', W / 2, y + h + H * 0.05, H * 0.04); }
    if (this.st === 'run' || this.st === 'set' || this.st === 'ready') {
      const pos = 1 + this.men.filter(m => m !== me && (m.fin != null ? me.fin == null || m.fin < me.fin : me.fin == null && m.z < me.z)).length;
      if (this.st === 'run') { txt(c, ord(pos), 16 + u * 1.8, 16 + u * 0.95, u * 1.7, { align: 'left', color: pos <= 3 ? C.yellow : '#fff' }); txt(c, (me.fin ?? this.clock).toFixed(1).replace('.', ',') + ' s', W / 2, 16 + u * 0.65, u * 1.1); }
      // bande de progression
      const bw = W * 0.4, bx = (W - bw) / 2, by = 16 + u * 1.65; c.fillStyle = INK; c.fillRect(bx - 5, by - 5, bw + 10, 16); c.fillStyle = '#fff'; c.fillRect(bx, by, bw, 6); if (R.hur) { c.fillStyle = C.red; for (let k = 0; k < R.hur.n; k++) c.fillRect(bx + bw * (R.hur.from + k * R.hur.gap) / R.d - 2, by, 4, 6); }
      for (const m of [...this.men.filter(o => o !== me), me]) { const x = bx + bw * clamp(-m.z / R.d, 0, 1); c.beginPath(); c.arc(x, by + 3, m === me ? 12 : 7, 0, 7); c.fillStyle = m === me ? C.red : FOES[m.i][1]; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
      // jauge de vitesse
      const gh = H * 0.36, gx = W - 24 - u * 0.6, gy = H * 0.52, k = clamp(me.v / VMAX, 0, 1); c.fillStyle = INK; c.fillRect(gx - 5, gy - 5, u * 0.6 + 10, gh + 10); c.fillStyle = '#5C5580'; c.fillRect(gx, gy, u * 0.6, gh); c.fillStyle = k > 0.8 ? C.red : k > 0.5 ? C.yellow : C.teal; c.fillRect(gx, gy + gh * (1 - k), u * 0.6, gh * k); drawEmoji(c, '👟', gx + u * 0.3, gy - u * 0.55, u * 0.8);
      const h = R.hur && this.hurdles[me.next * 6 + ME]; if (h && this.st === 'run' && me.fin == null && me.air < 0) { const d = me.z - h.z; if (d < Math.max(3.8, me.v * 0.5 + 1.3) && d > 0) txt(c, 'Saute !', W / 2, H * 0.36, H * 0.1, { color: C.yellow }); }
      else if (this.st === 'run' && me.fin == null && me.trip <= 0 && this.clock > 1 && me.v < 2.5) txt(c, this.rig.present ? 'Cours sur place, plus vite !' : 'Tape ← et → l’une après l’autre', W / 2, H * 0.36, H * 0.055, { color: C.yellow });
    }
    if (this.st === 'table') {
      const w = Math.min(W * 0.52, H * 0.86), rh = H * 0.075, h = rh * 6 + H * 0.12, x = (W - w) / 2, y = H * 0.16; panel(c, x, y, w, h, { skew: 0.03 }); txt(c, 'Classement général', W / 2, y + H * 0.05, H * 0.048, { color: C.red, max: w * 0.9 });
      this.table.forEach((m, i) => { const yy = y + H * 0.1 + rh * (i + 0.5); if (m === me) { c.fillStyle = C.yellow; c.fillRect(x + 12, yy - rh * 0.46, w - 28, rh * 0.92); } drawEmoji(c, ['🥇', '🥈', '🥉'][i] || '▫️', x + w * 0.1, yy, rh * 0.62); txt(c, m === me ? 'Toi' : m.name, x + w * 0.18, yy, rh * 0.5, { color: INK, stroke: null, align: 'left', body: true }); txt(c, `${m.fin.toFixed(1).replace('.', ',')} s`, x + w * 0.66, yy, rh * 0.4, { color: INK, stroke: null, align: 'right', body: true }); txt(c, `${m.cup} pt${m.cup > 1 ? 's' : ''}`, x + w * 0.93, yy, rh * 0.5, { color: INK, stroke: null, align: 'right', body: true }); });
      if (this.race < RACES.length - 1) txt(c, 'Souffle un peu… course suivante dans ' + Math.max(1, Math.ceil(5 - this.rt)), W / 2, y + h + H * 0.05, H * 0.036, { body: true });
    }
    if (!this.rig.present) txt(c, 'Sans caméra : ← et → pour courir, espace pour sauter', W / 2, H * 0.94, H * 0.028, { body: true }); else if (this.rig.stepBy !== 'p' && this.me.v < 2.5) txt(c, 'Recule un peu : on doit voir tes pieds', W / 2, H * 0.93, H * 0.036, { color: C.yellow });
  }
}
