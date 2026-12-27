// Caméra + détection du corps (MediaPipe Pose Landmarker), tout se passe dans le navigateur.
import { Suivi } from './joueur.js';

const VER = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const LM = {
  nose: 0, lEye: 2, rEye: 5, lEar: 7, rEar: 8,
  lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lIdx: 19, rIdx: 20,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnk: 27, rAnk: 28, lFoot: 31, rFoot: 32,
};
const SEND_W = 960;      // largeur des images envoyées à la détection : le modèle travaille de toute façon en plus petit
const MOTION_IDS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26];

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Body {
  constructor(video) {
    this.video = video;
    this.suivi = new Suivi();   // choisit le joueur et ignore les autres personnes
    this.det = null;
    this.camOk = false;
    this.modelOk = false;
    this.error = '';
    this.pts = null;            // 33 points lissés, en pixels écran (image miroir)
    this.prevPts = null;
    this.present = false;
    this.lastSeen = -1e9;
    this.sw = 140;              // largeur d'épaules en pixels (échelle du corps)
    this.motion = 0;            // quantité de mouvement (largeurs d'épaules par seconde)
    this.hitters = [];          // mains / pieds / tête / souris, pour les collisions
    this._prevHit = new Map();
    this._lastVideoTime = -1;
    this._lastIngest = 0;
    this.mouse = { x: 0, y: 0, last: -1e9 };
    this.W = 1; this.H = 1; this.now = 0;
  }

  get tracking() { return this.camOk && this.modelOk; }

  async start(onStatus = () => {}, deviceId = null) {
    onStatus('Démarrage de la caméra…');
    const cam = this.useCamera(deviceId);
    const model = this._loadModel();
    await cam;
    if (this.camOk) onStatus('Caméra OK. Chargement de la détection du corps…');
    else onStatus(this.error, true);
    await model;
    if (this.tracking) onStatus('Tout est prêt ✔');
    else onStatus(this.error || 'Problème inconnu', true);
  }

  // Liste des caméras branchées (les noms n'apparaissent qu'une fois la caméra autorisée)
  async listCameras() {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const all = await navigator.mediaDevices.enumerateDevices();
    return all.filter(d => d.kind === 'videoinput')
      .map((d, i) => ({ id: d.deviceId, label: d.label || `Caméra ${i + 1}` }));
  }

  // Ouvre une caméra précise (ou celle par défaut) et remplace la précédente, même en cours de jeu
  async useCamera(deviceId = null) {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error = 'Ce navigateur ne permet pas d’utiliser la caméra. Utilisez Chrome ou Edge.';
      return false;
    }
    const want = (id) => ({
      video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
      audio: false,
    });
    let stream = null;
    try {
      this.stream?.getTracks().forEach(t => t.stop());
      try { stream = await navigator.mediaDevices.getUserMedia(want(deviceId)); }
      catch (e) {
        if (!deviceId || e.name === 'NotAllowedError') throw e;
        stream = await navigator.mediaDevices.getUserMedia(want(null)); // caméra débranchée : on reprend celle par défaut
      }
      this.stream = stream;
      this.video.srcObject = stream;
      this.video.muted = true;
      await this.video.play();
      const track = stream.getVideoTracks()[0];
      this.deviceId = track?.getSettings().deviceId || deviceId;
      this.cameraLabel = track?.label || '';
      this.camOk = true;
      this.error = '';
      this._lastVideoTime = -1; this._res = null; this.suivi.reset(); this.pts = null; this.prevPts = null; this.lastSeen = -1e9;
      this.onStream?.(stream);
      return true;
    } catch (e) {
      this.camOk = false;
      this.error =
        e.name === 'NotAllowedError' ? "La caméra a été refusée. Cliquez sur l'icône caméra dans la barre d'adresse pour l'autoriser, puis rechargez la page." :
        e.name === 'NotFoundError' ? 'Aucune caméra trouvée. Branchez la webcam puis rechargez la page.' :
        e.name === 'NotReadableError' ? 'Cette caméra est déjà utilisée par une autre application (Teams, Zoom…). Fermez-la ou choisissez-en une autre.' :
        'Caméra indisponible : ' + e.message;
      return false;
    }
  }

  // La détection tourne dans un fil séparé (js/pose-worker.js) pour que l'image des jeux reste fluide.
  // Si le navigateur ne le permet pas, elle tourne comme avant, dans la page.
  async _loadModel() {
    if (await this._startWorker()) { this.modelOk = true; return; }
    await this._loadHere();
  }
  _startWorker() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return false;
    return new Promise((done) => {
      let w; try { w = new Worker(new URL('./pose-worker.js', import.meta.url)); } catch { done(false); return; }
      const fail = (why) => { console.warn('Détection en fil séparé impossible :', why); w.terminate(); if (this.worker === w) { this.worker = null; this.modelOk = false; this._loadHere(); } else done(false); };
      w.onerror = (e) => fail(e.message);
      w.onmessage = ({ data: m }) => {
        if (m.error) return fail(m.error);
        if (m.ready) { this.worker = w; this.engine = 'fil séparé, ' + m.ready; this._busy = 0; this._bad = 0; done(true); return; }
        this._busy = 0; this.detectMs = m.ms;
        if (m.bad) { if (++this._bad > 20) fail(m.bad); return; }
        this._bad = 0; this._got(m);
        const v = this.video; if (this.camOk && v.readyState >= 2 && v.currentTime !== this._lastVideoTime && document.visibilityState === 'visible') { this._lastVideoTime = v.currentTime; this._send(v, performance.now()); }      // la suivante part tout de suite
      };
      w.postMessage({ init: true, cdn: CDN, model: MODEL_URL, code: new URL('./pose-detect.js', import.meta.url).href, on: this.prefer });
      this._workerFail = fail;
    });
  }
  async _loadHere() {
    try {
      const { Detector } = await import('./pose-detect.js'), d = new Detector(); await d.init({ cdn: CDN, model: MODEL_URL }); this.det = d;
      this.modelOk = true; this.engine = 'page';
    } catch (e) {
      console.error(e);
      if (!this.error) this.error = 'Impossible de charger la détection du corps. Vérifiez la connexion Internet puis rechargez.';
    }
  }
  // une image part vers le fil de détection ; une seule à la fois, toujours la plus récente
  _send(v, now) {
    const asp = v.videoWidth / v.videoHeight, plan = this.suivi.plan(now, asp); if (plan.skip) { this._busy = 0; return; }
    this._busy = now;
    const w = Math.min(SEND_W, v.videoWidth), h = Math.round(w / asp), wk = this.worker;
    createImageBitmap(v, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' }).then((img) => { if (this.worker === wk) wk.postMessage({ t: now, img, plan, asp }, [img]); else img.close(); }).catch(() => { this._busy = 0; });
  }
  // réponse de la détection : on ne garde que le joueur
  _got({ t, asp, scan, list, worlds }) {
    const s = this.suivi, i = scan ? s.many(list, t, asp) : s.one(list[0], t, asp) ? 0 : -1; this.seen = scan ? list.length : this.seen;
    if (i >= 0) this._res = { pts: list[i], world: worlds[i], t, who: s.who };
  }
  _take({ pts, world, t, who }, W, H) {
    if (who !== this.who) { this.who = who; this.pts = this.prevPts = this.world = null; }      // nouveau joueur : on ne mélange pas les deux corps
    this.frameDt = Math.min(0.25, (t - this._lastIngest) / 1000);
    this._ingest(pts, t, W, H); this._ingestWorld(world); this.lastSeen = this.now;
    this.frame = (this.frame || 0) + 1;      // numéro d'image : js/teens/rig.js ne traite chaque image qu'une fois
  }

  // Rectangle où la vidéo est dessinée (mode "cover", plein écran)
  coverRect(W, H) {
    const vw = this.video.videoWidth || 1280, vh = this.video.videoHeight || 720;
    const s = Math.max(W / vw, H / vh);
    const w = vw * s, h = vh * s;
    return { x: (W - w) / 2, y: (H - h) / 2, w, h };
  }

  update(now, dt, W, H) {
    this.now = now; this.W = W; this.H = H;
    const v = this.video;
    if (this._res) { const m = this._res; this._res = null; if (m.t >= this._lastIngest + 1) this._take(m, W, H); }
    if (this.tracking && v.readyState >= 2 && v.currentTime !== this._lastVideoTime) {
      if (this.worker) {
        if (!this._busy) { this._lastVideoTime = v.currentTime; this._send(v, now); }
        else if (now - this._busy > 12000) this._workerFail('plus de réponse');
      } else if (this.det) {
        this._lastVideoTime = v.currentTime; const asp = v.videoWidth / v.videoHeight, plan = this.suivi.plan(now, asp);
        if (!plan.skip) { this._res = null; try { this._got({ t: now, asp, ...this.det.run(v, now, plan) }); } catch (e) { console.warn(e); } if (this._res) { const m = this._res; this._res = null; this._take(m, W, H); } }
      }
    }
    if (now - this.lastSeen > 600) {
      this.pts = null; this.prevPts = null; this.world = null; this.raw = null;
      this.motion *= Math.exp(-dt * 4);
    }
    this.present = !!this.pts;
    this._computeHitters();
  }

  _ingest(raw, now, W, H) {
    const r = this.coverRect(W, H);
    const fresh = raw.map(p => ({ x: W - (r.x + p.x * r.w), y: r.y + p.y * r.h, v: p.visibility ?? 1 }));
    this.raw = { pts: fresh.map(p => ({ ...p })), world: null };      // positions du moment, sans lissage : pour les gestes très rapides
    if (!this.pts) {
      this.pts = fresh;
      this.prevPts = null;
    } else {
      this.prevPts = this.pts.map(p => ({ ...p }));
      const a = 0.6;
      for (let i = 0; i < fresh.length; i++) {
        const p = this.pts[i], f = fresh[i];
        p.x += (f.x - p.x) * a; p.y += (f.y - p.y) * a; p.v = f.v;
      }
    }
    const ls = this.pts[LM.lSh], rs = this.pts[LM.rSh];
    if (ls.v > 0.4 && rs.v > 0.4) this.sw += (Math.max(40, dist(ls, rs)) - this.sw) * 0.2;

    if (this.prevPts) {
      const dtI = Math.max(0.016, (now - this._lastIngest) / 1000);
      let sum = 0, n = 0;
      for (const id of MOTION_IDS) {
        if (this.pts[id].v > 0.5) { sum += dist(this.pts[id], this.prevPts[id]); n++; }
      }
      if (n) {
        const m = (sum / n) / this.sw / dtI;
        this.motion += (m - this.motion) * 0.3;
      }
    }
    this._lastIngest = now;
  }

  // cadre du joueur suivi, en 0..1 dans l'image de la caméra : dessiné dans les vignettes pour savoir qui la caméra regarde
  frameBox() {
    const m = this.present && this.suivi.me; if (!m) return null; const asp = (this.video.videoWidth || 16) / (this.video.videoHeight || 9);
    return { x: (m.c.x - 1.15 * m.S) / asp, y: m.c.y - 1.75 * m.S, w: 2.3 * m.S / asp, h: 3.3 * m.S };
  }

  // Points en mètres (z négatif = vers la caméra), lissés : servent aux gestes des jeux des Grands
  _ingestWorld(w) {
    if (!w) { this.world = null; return; }
    if (this.raw) this.raw.world = w;
    if (!this.world) { this.world = w.map(p => ({ x: p.x, y: p.y, z: p.z })); return; }
    for (let i = 0; i < w.length; i++) { const p = this.world[i], a = 0.65; p.x += (w[i].x - p.x) * a; p.y += (w[i].y - p.y) * a; p.z += (w[i].z - p.z) * a; }
  }

  P(name, minV = 0.45) {
    const p = this.pts?.[LM[name]];
    return p && p.v >= minV ? p : null;
  }

  shoulderMid() {
    const l = this.P('lSh', 0.4), r = this.P('rSh', 0.4);
    return l && r ? { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 } : null;
  }

  // Géométrie de la tête : centre, largeur, inclinaison
  head() {
    const n = this.P('nose', 0.5);
    if (!n) return null;
    const le = this.P('lEar', 0.3), re = this.P('rEar', 0.3);
    const ley = this.P('lEye', 0.4), rey = this.P('rEye', 0.4);
    let w, ang, cx, cy;
    if (le && re) {
      w = dist(le, re) * 1.3; ang = Math.atan2(re.y - le.y, re.x - le.x);
      cx = (le.x + re.x) / 2; cy = (le.y + re.y) / 2;
    } else if (ley && rey) {
      w = dist(ley, rey) * 3.2; ang = Math.atan2(rey.y - ley.y, rey.x - ley.x);
      cx = (ley.x + rey.x) / 2; cy = (ley.y + rey.y) / 2;
    } else {
      w = this.sw * 0.7; ang = 0; cx = n.x; cy = n.y - this.sw * 0.1;
    }
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    w = Math.max(w, this.sw * 0.45);
    return { x: cx, y: cy, w, angle: ang, nose: n };
  }

  isHere() { return this.present || (this.now - this.mouse.last < 3000); }

  _computeHitters() {
    const list = [];
    const sw = this.sw;
    if (this.pts) {
      const handR = Math.max(34, sw * 0.42);
      for (const side of ['l', 'r']) {
        const wr = this.P(side + 'Wr', 0.3), idx = this.P(side + 'Idx', 0.3);
        if (wr) {
          const x = idx ? wr.x + (idx.x - wr.x) * 1.1 : wr.x;
          const y = idx ? wr.y + (idx.y - wr.y) * 1.1 : wr.y;
          const el = this.P(side + 'El', 0.3);
          list.push({ key: 'hand' + side, kind: 'hand', side, x, y, r: handR, ex: el?.x, ey: el?.y });
        }
        const ft = this.P(side + 'Foot', 0.5) || this.P(side + 'Ank', 0.5);
        if (ft && ft.y < this.H + 20) list.push({ key: 'foot' + side, kind: 'foot', side, x: ft.x, y: ft.y, r: Math.max(30, sw * 0.38) });
      }
      const n = this.P('nose', 0.5);
      if (n) list.push({ key: 'head', kind: 'head', x: n.x, y: n.y - sw * 0.15, r: Math.max(40, sw * 0.55) });
    }
    if (this.now - this.mouse.last < 3000) {
      list.push({ key: 'mouse', kind: 'hand', side: 'm', x: this.mouse.x, y: this.mouse.y, r: 42, mouse: true });
    }
    const next = new Map();
    for (const h of list) {
      const prev = this._prevHit.get(h.key);
      if (prev && this.now - prev.t < 250) {
        const d = Math.max(0.001, (this.now - prev.t) / 1000);
        const ivx = (h.x - prev.x) / d, ivy = (h.y - prev.y) / d;
        h.vx = prev.vx + (ivx - prev.vx) * 0.5;
        h.vy = prev.vy + (ivy - prev.vy) * 0.5;
        h.px = prev.x; h.py = prev.y;
      } else {
        h.vx = 0; h.vy = 0; h.px = h.x; h.py = h.y;
      }
      h.speed = Math.hypot(h.vx, h.vy);
      next.set(h.key, { x: h.x, y: h.y, t: this.now, vx: h.vx, vy: h.vy });
    }
    this._prevHit = next;
    this.hitters = list;
  }

  hands() { return this.hitters.filter(h => h.kind === 'hand'); }
}
