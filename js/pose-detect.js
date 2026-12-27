// Moteur de détection, commun au fil séparé (js/pose-worker.js) et au secours dans la page (js/pose.js).
// « suivi » : une seule personne, rapide. « tous » : jusqu'à 5 personnes, plus lent, seulement pour choisir ou retrouver le joueur.
const POSE = { minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 };
export class Detector {
  async init({ cdn, model, on }) {
    const v = await import(`${cdn}/vision_bundle.mjs`), files = await v.FilesetResolver.forVisionTasks(`${cdn}/wasm`), make = (d, o) => v.PoseLandmarker.createFromOptions(files, { ...POSE, ...o, baseOptions: { modelAssetPath: model, delegate: d } });
    let err = null; for (const d of on || ['GPU', 'CPU']) { try { this.lm = await make(d, { runningMode: 'VIDEO', numPoses: 1 }); this.how = d; break; } catch (e) { err = e; } }
    if (!this.how) throw err;
    this.all = await make(this.how, { runningMode: 'IMAGE', numPoses: 5 }).catch((e) => { console.warn('Recherche de plusieurs personnes impossible :', e); return null; });
    this.t = 0; try { const c = new OffscreenCanvas(960, 540); c.getContext('2d').fillRect(0, 0, 960, 540); this.all?.detect(c); this.lm.detectForVideo(c, this.tick(1)); } catch {}      // premier passage à vide : c'est le plus long
    return this.how;
  }
  tick(t) { return this.t = Math.max(this.t + 1, Math.round(t)); }      // les instants doivent toujours avancer
  square(img, W, H) { const c = this.sq ||= new OffscreenCanvas(H, H); if (c.height !== H) c.width = c.height = H; (this.sx ||= c.getContext('2d', { alpha: false })).drawImage(img, (W - H) / 2, 0, H, H, 0, 0, H, H); return c; }
  // o : { scan, wide, band, clear } (voir Suivi.plan). Renvoie { scan, list: [points], worlds: [points] }
  run(img, t, o = {}) {
    const W = img.videoWidth || img.width, H = img.videoHeight || img.height;
    if (o.scan && this.all) {
      const sq = !o.wide && W > H * 1.2, r = this.all.detect(sq ? this.square(img, W, H) : img), k = H / W; let list = r.landmarks || []; if (sq) list = list.map(P => P.map(p => ({ ...p, x: 0.5 + (p.x - 0.5) * k })));
      return { scan: true, list, worlds: r.worldLandmarks || [] };
    }
    const b = o.band; let src = img;
    if (b && (b[0] > 0.02 || b[1] < 0.98 || o.clear)) {
      const c = this.c ||= new OffscreenCanvas(W, H); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = this.x ||= c.getContext('2d', { alpha: false });
      x.fillStyle = '#777'; x.fillRect(0, 0, W, H); if (o.clear) this.lm.detectForVideo(c, this.tick(t - 1));      // image vide : le suivi oublie la personne précédente
      const l = Math.round(b[0] * W), w = Math.round(b[1] * W) - l; x.drawImage(img, l, 0, w, H, l, 0, w, H); src = c;
    }
    const r = this.lm.detectForVideo(src, this.tick(t)); return { scan: !!o.scan, list: r.landmarks || [], worlds: r.worldLandmarks || [] };
  }
}
