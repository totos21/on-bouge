// Base des jeux 3D des Petits : l'enfant se voit à l'écran (vidéo en fond), et les objets 3D sont dessinés par-dessus.
// Le reste (soleil du temps, score, pause, bravo) vient du même squelette que les autres jeux des Petits.
import { GameScene } from '../scenes/base.js';
import { World } from '../teens/engine.js';

export class KidScene3D extends GameScene {
  constructor(app, meta) { super(app, meta); this.three = true; this.kid = true; this.ar = true; this.stage = app.stage; }
  enter(params) { this.world?.dispose(); this.world = null; super.enter(params); }
  exit() { super.exit(); this.world?.dispose(); this.world = null; }
  newWorld(o) { const w = this.world = new World(o); w.scene.background.dispose(); w.scene.background = null; w.camera.updateMatrixWorld(); return w; }
  drawBackground() {}                                   // la vidéo est derrière la 3D (css : body.ar #cam)
  at(x, y, d) { return this.stage.unproject(this.world, x, y, d); }     // pixels -> point 3D à la distance d
  px(p) { return this.stage.project(this.world, p); }
  // taille en pixels d'une longueur (en mètres) à la distance d
  size(m, d) { return m / d / Math.tan(this.world.camera.fov * Math.PI / 360) * this.app.H / 2; }
  // vrai à l'instant où l'enfant saute (ou appuie sur Espace)
  jumped() {
    const b = this.app.body, sm = b.shoulderMid(), req = this._jumpReq; this._jumpReq = false;
    if (!b.present || !sm) { this.jbase = null; return !!req; }
    if (this.jbase == null) { this.jbase = sm.y; this.jarm = true; this.jt = this.t; }
    const up = this.jbase - sm.y;
    if (Math.abs(up) < b.sw * 0.25) this.jbase = this.jbase + (sm.y - this.jbase) * 0.02; else this.jbase += (sm.y - this.jbase) * 0.006;
    if (up < b.sw * 0.12) this.jarm = true;
    if (this.jarm && up > b.sw * 0.32 && this.t - this.jt > 1) { this.jarm = false; return true; }
    return !!req;
  }
  onKey(k) { if (k === 'space') this._jumpReq = true; }
}
