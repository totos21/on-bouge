import { Body } from './pose.js';
import { Sound, Voice } from './audio.js';
import { FX } from './fx.js';
import { drawEmoji } from './draw.js';
import { PHRASES } from './phrases.js';
import { MapScene } from './scenes/map.js';
import { RewardScene } from './scenes/reward.js';
import { CostumeScene } from './scenes/costume.js';
import { BubblesScene } from './scenes/bubbles.js';
import { OrchardScene } from './scenes/orchard.js';
import { StatueScene } from './scenes/statue.js';
import { SkateScene } from './scenes/skate.js';
import { HomeScene } from './scenes/home.js';

const STORE_KEY = 'grande-aventure-v1';

class App {
  constructor() {
    this.canvas = document.getElementById('screen');
    this.ctx = this.canvas.getContext('2d');
    this.video = document.getElementById('cam');
    this.body = new Body(this.video);
    this.sound = new Sound();
    this.voice = new Voice(this.sound, PHRASES.speakers);
    this.fx = new FX();
    this.store = this._load();
    this.scene = null;
    this.time = 0;
    this.scenes = {
      home: new HomeScene(this), map: new MapScene(this), reward: new RewardScene(this),
      costume: new CostumeScene(this), bubbles: new BubblesScene(this), orchard: new OrchardScene(this),
      statue: new StatueScene(this), skate: new SkateScene(this),
    };
    this._resize();
    addEventListener('resize', () => this._resize());
    this._input();
    this._overlay();
    this._playerDialog();
    this._camera();
    this.body.start((msg, err) => this._status(msg, err), this.store.cameraId).then(() => this._fillCameras());
    this._last = performance.now();
    requestAnimationFrame(t => this._loop(t));
  }

  // ---------- données sauvegardées ----------
  _load() {
    const d = { stickers: {}, voice: true, volume: 0.8 };
    try { Object.assign(d, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch {}
    delete d.name;      // les anciennes versions gardaient le prénom de l'enfant
    return d;
  }
  save() { localStorage.setItem(STORE_KEY, JSON.stringify(this.store)); }

  // id = une entrée de js/phrases.js (une des phrases au hasard, dite par son personnage) ; sinon du texte direct.
  // Renvoie vrai si la phrase est dite.
  say(id, o = {}) {
    const e = PHRASES.lines[id];
    let text = id, who = o.who;
    if (e) {
      text = e.lines[Math.floor(Math.random() * e.lines.length)];
      if (!who) {
        const ws = Array.isArray(e.who) ? e.who : [e.who];
        const here = ws.filter(w => this.scene?.buddies?.some(b => b.kind === w));
        const pool = here.length ? here : ws;
        who = pool[Math.floor(Math.random() * pool.length)];
      }
    }
    who = who || this.scene?.host || 'chiot';
    const ok = this.voice.say(text, { ...o, who });
    // le personnage qui parle s'anime, pour que l'enfant sache qui lui parle
    const b = ok && this.scene?.buddies?.find(b => b.kind === who);
    if (b && !b.frozen && b.until <= 0) b.do('wave', 1.1);
    return ok;
  }

  go(name, params = {}) {
    this.scene?.exit?.(); this.since = this.time;
    this.fx.clear();
    this.scene = this.scenes[name];
    this.scene.enter(params);
    this.stage?.show(!!this.scene.three);
    document.body.classList.toggle('ar', !!this.scene.ar);      // jeux 3D des Petits : la vidéo passe derrière la 3D
  }

  // ---------- côté Grands (3D) : chargé seulement quand on en a besoin ----------
  preloadTeens() {
    this._teens ||= import('./teens/index.js').then(m => m.setupTeens(this)).catch(e => { this._teens = null; throw e; });
    this._teens.catch(() => {});
    return this._teens;
  }
  async goTeens() {
    const from = this.scene;
    this.loadingTeens = true;
    try { await this.preloadTeens(); if (this.scene === from) this.go('arcade'); }
    catch (e) { console.error(e); this.toast('Impossible de charger les jeux des Grands. Vérifiez la connexion Internet, puis réessayez.', 6); }
    this.loadingTeens = false;
  }
  // un jeu des Petits ; ceux en 3D attendent que le moteur soit chargé
  async goKid(id) {
    if (this.scenes[id]) { this.go(id); return; }
    const from = this.scene; this.toast('Le jeu arrive…', 20);
    try { await this.preloadTeens(); this.toastMsg = null; if (this.scene === from) this.go(id); }
    catch (e) { console.error(e); this.toast('Impossible de charger ce jeu. Vérifiez la connexion Internet, puis réessayez.', 6); }
  }
  askPlayer() {
    const dlg = document.getElementById('player'), inp = document.getElementById('playerName');
    inp.value = ''; dlg.showModal(); inp.focus();
  }
  _playerDialog() {
    const dlg = document.getElementById('player'), inp = document.getElementById('playerName');
    document.getElementById('playerCancel').addEventListener('click', () => dlg.close());
    document.getElementById('playerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = inp.value.trim(), t = this.store.teens;
      if (n && t) {
        const i = t.players.findIndex(p => p.toLowerCase() === n.toLowerCase());
        // le premier nom remplace « Joueur 1 » tant que ce joueur n'a aucun score
        if (i >= 0) t.current = i;
        else if (t.players.length === 1 && t.players[0] === 'Joueur 1' && !t.best['Joueur 1']) t.players[0] = n;
        else { t.players.push(n); t.current = t.players.length - 1; }
        this.save();
      }
      dlg.close();
    });
  }

  // ---------- écran de démarrage ----------
  _overlay() {
    const ov = document.getElementById('start');
    this.voice.enabled = this.store.voice;
    this.sound.setVolume(this.store.volume);
    // un clic (ou une touche) est obligatoire : sans lui, le navigateur refuse le son et le plein écran
    document.getElementById('go').addEventListener('click', () => {
      this.sound.unlock();
      ov.classList.add('hidden');
      document.documentElement.requestFullscreen?.().catch(() => {});
      this.go('home');
    });
    this._settings();
  }
  // ---------- roue crantée : caméra, volume, voix ----------
  _settings() {
    const dlg = this.settings = document.getElementById('settings'), vol = document.getElementById('vol'), voiceOn = document.getElementById('voiceOn'), out = document.getElementById('volN');
    const show = () => { out.textContent = Math.round(vol.value * 100) + ' %'; };
    vol.value = this.store.volume; voiceOn.checked = this.store.voice; show();
    vol.addEventListener('input', () => { this.store.volume = parseFloat(vol.value); this.sound.setVolume(this.store.volume); show(); });
    vol.addEventListener('change', () => { this.save(); this.sound.coin(); });      // petit son témoin
    voiceOn.addEventListener('change', () => { this.store.voice = this.voice.enabled = voiceOn.checked; if (!voiceOn.checked) this.voice.stop(); this.save(); });
    document.getElementById('settingsOk').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });      // clic à côté de la fenêtre
    this.showSettings = () => { this._fillCameras(); dlg.showModal(); document.getElementById('camPreview').play().catch(() => {}); };
  }
  // ---------- choix de la caméra ----------
  _camera() {
    const preview = document.getElementById('camPreview');
    const sel = document.getElementById('camSel');
    this.body.onStream = (stream) => {
      preview.srcObject = stream;
      preview.play().catch(() => {});
      const track = stream.getVideoTracks()[0];
      if (track) track.onended = () => this.switchCamera(null, 'Caméra débranchée : retour à la caméra par défaut');
    };
    sel.addEventListener('change', () => this.switchCamera(sel.value));
    navigator.mediaDevices?.addEventListener?.('devicechange', () => this._fillCameras());
  }
  async _fillCameras() {
    const sel = document.getElementById('camSel');
    const cams = await this.body.listCameras();
    this.cameras = cams;
    sel.innerHTML = '';
    if (!cams.length) { sel.add(new Option('Aucune caméra trouvée', '')); sel.disabled = true; return; }
    sel.disabled = false;
    for (const c of cams) sel.add(new Option(c.label, c.id, false, c.id === this.body.deviceId));
  }
  async switchCamera(id, why = null) {
    this._status('Changement de caméra…');
    const ok = await this.body.useCamera(id);
    if (ok) {
      this.store.cameraId = this.body.deviceId; this.save();
      this._status(this.body.tracking ? 'Tout est prêt ✔' : 'Caméra OK');
      this.toast(why || '📷 ' + (this.body.cameraLabel || 'Caméra'));
    } else {
      this._status(this.body.error, true);
      this.toast('📷 ' + this.body.error);
    }
    await this._fillCameras();
  }
  async nextCamera() {
    const cams = await this.body.listCameras();
    if (cams.length < 2) { this.toast('📷 Une seule caméra est branchée'); return; }
    const i = cams.findIndex(c => c.id === this.body.deviceId);
    await this.switchCamera(cams[(i + 1) % cams.length].id);
  }
  toast(text, dur = 3) { this.toastMsg = { text, t: dur }; }
  _drawToast(ctx, dt) {
    const m = this.toastMsg;
    if (!m) return;
    m.t -= dt;
    if (m.t <= 0) { this.toastMsg = null; return; }
    const size = Math.max(18, this.H * 0.03);
    ctx.save();
    ctx.globalAlpha = Math.min(1, m.t * 2);
    ctx.font = `700 ${size}px "Segoe UI","Segoe UI Emoji",sans-serif`;
    const w = Math.min(this.W - 40, ctx.measureText(m.text).width + size * 1.6), h = size * 2;
    const x = (this.W - w) / 2, y = this.H - h - 30;
    ctx.fillStyle = 'rgba(30,15,70,.85)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(m.text, this.W / 2, y + h / 2, w - size);
    ctx.restore();
  }

  _status(msg, err) {
    for (const el of document.querySelectorAll('.status')) { el.textContent = msg; el.classList.toggle('err', !!err); }
  }

  // ---------- entrées ----------
  _input() {
    let hideTimer = null;
    const pos = e => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.canvas.addEventListener('mousemove', e => {
      const p = pos(e);
      this.body.mouse.x = p.x; this.body.mouse.y = p.y; this.body.mouse.last = performance.now();
      this.canvas.classList.remove('nocursor');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => this.canvas.classList.add('nocursor'), 2500);
    });
    this.canvas.addEventListener('mousedown', e => {
      const p = pos(e);
      this.body.mouse.x = p.x; this.body.mouse.y = p.y; this.body.mouse.last = performance.now();
      this.scene?.onClick?.(p.x, p.y);
    });
    addEventListener('keydown', e => {
      if ((e.key === 'c' || e.key === 'C') && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLSelectElement)) { this.nextCamera(); return; }
      if (!this.scene || document.getElementById('player').open || this.settings.open) return;
      if (this.scene.three && this.rig) { if (!e.repeat) this.rig.key(e); if (e.key !== 'F13') this.rig.keys.add(e.key); if (e.key.startsWith('Arrow')) e.preventDefault(); }
      // Échap remonte d'un cran : jeu -> menu -> choix Petits / Grands
      if (e.key === 'Escape') { const s = this.scene, S = this.scenes; if (s !== S.home) this.go(s === S.map || s === S.arcade ? 'home' : s.three && !s.kid ? 'arcade' : 'map'); }
      else if (e.key === ' ') { e.preventDefault(); this.scene.onKey?.('space'); }
    });
    addEventListener('keyup', e => this.rig?.keys.delete(e.key));
    addEventListener('blur', () => this.rig?.keys.clear());
  }

  _resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.W = innerWidth; this.H = innerHeight;
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
  }

  _loop(now) {
    // la boucle se relance d'abord : une erreur dans un jeu ne doit jamais figer l'écran
    requestAnimationFrame(t => this._loop(t));
    const real = Math.max(0, (now - this._last) / 1000), dt = Math.min(0.05, real);
    this._last = Math.max(this._last, now); this.time += dt;
    const ctx = this.ctx;
    try {
      // menus, décompte et début de jeu : la personne la mieux placée devient le joueur. Ensuite on ne suit plus qu'elle.
      const sc = this.scene, S = this.scenes; this.body.suivi.free = !sc || sc === S.home || sc === S.map || sc === S.arcade || sc === S.reward || ['pick', 'count', 'end'].includes(sc.phase) || this.time - this.since < 5;
      this.body.update(now, dt, this.W, this.H);
      if (this.scene && !this.settings.open) this.scene.update(dt);      // réglages ouverts : le menu attend
      this.fx.update(dt);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.W, this.H);
      if (this.scene?.three && this.scene.world) this.stage.render(this.scene.world, this.W, this.H, dt, real);
      if (this.scene) this.scene.draw(ctx);
      this._drawToast(ctx, dt);
    } catch (e) {
      console.error(e);
      ctx.reset?.();
    }
  }

  // ---------- dessins partagés ----------
  drawCamera(ctx) {
    const { W, H } = this;
    if (this.body.camOk && this.video.readyState >= 2) {
      const r = this.body.coverRect(W, H);
      ctx.save();
      ctx.translate(W, 0); ctx.scale(-1, 1);
      ctx.drawImage(this.video, r.x, r.y, r.w, r.h);
      ctx.restore();
      // léger voile coloré pour que les objets ressortent
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(80,40,160,0.45)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#8fd3ff'); g.addColorStop(1, '#c9f2c7');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }

  drawHands(ctx, { feet = false } = {}) {
    for (const h of this.body.hitters) {
      if (h.kind === 'head' || (h.kind === 'foot' && !feet)) continue;
      const col = h.side === 'l' ? '255,120,200' : h.side === 'r' ? '90,210,255' : '255,210,80';
      const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r);
      g.addColorStop(0, `rgba(${col},0.55)`); g.addColorStop(0.7, `rgba(${col},0.25)`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,0.85)`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawPaws(ctx) {
    for (const h of this.body.hands()) drawEmoji(ctx, '🐾', h.x, h.y, 70, h.side === 'l' ? -0.3 : 0.3);
  }
}

window.app = new App();
