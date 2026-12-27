// Aides de contrôle (console) : (await import('/tests/outils.js')).prep() puis S('athle', { until: g => g.time > 5 }), cost().
export async function prep() {
  document.documentElement.requestFullscreen = () => Promise.resolve(); app.store.volume = 0; app.sound.setVolume(0); app.voice.enabled = false; document.getElementById('go').click(); app.save = () => {}; await app.preloadTeens(); const B = window.B = await import('/tests/bot.js?' + Math.random());
  window.S = async (id, o, ms = 1000) => { const r = await B.play(id, o); app.stage.q = 1; app.stage.slow = 0; await new Promise(q => setTimeout(q, ms)); return r; };
  window.cost = (n = 30) => { const s = app.stage, w = app.scene.world, gl = s.r.getContext(), px = new Uint8Array(4), f = () => { s.r.render(w.scene, w.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; f(); const a = performance.now(); for (let i = 0; i < n; i++) f(); return [+((performance.now() - a) / n).toFixed(1), s.r.info.render.calls, s.r.info.render.triangles]; }; return 1;
}
// planche d'images du jeu en cours : await planche('boxing', { params }, g => condition de départ, nombre, une image sur…)
export async function planche(id, o, from, n = 12, every = 3) {
  document.getElementById('planche')?.remove(); const app = window.app, k = document.createElement('canvas'), x = k.getContext('2d'), w = innerWidth / 4, h = w * app.H / app.W; k.id = 'planche'; k.width = w * 4; k.height = h * Math.ceil(n / 4); k.style.cssText = `position:fixed;left:0;top:0;width:${w * 4}px;z-index:99999`; let c = -1, i = 0;
  const r = await window.B.play(id, { ...o, until: (g, t) => { if (c < 0 && !from(g, t)) return false; c++; if (c % every) return false; app.stage.render(g.world, app.W, app.H, 1 / 60); app.ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0); app.ctx.clearRect(0, 0, app.W, app.H); g.draw(app.ctx); for (const q of [app.stage.canvas, app.canvas]) x.drawImage(q, (i % 4) * w, Math.floor(i / 4) * h, w, h); return ++i >= n; } });
  document.body.append(k); return r;
}
// plusieurs images de la même partie, à des moments choisis (secondes) : await instants('equi', { params }, [5, 20, 40])
export async function instants(id, o, at, cols = 2) {
  document.getElementById('planche')?.remove(); const app = window.app, k = document.createElement('canvas'), x = k.getContext('2d'), w = innerWidth / cols, h = w * app.H / app.W; k.id = 'planche'; k.width = w * cols; k.height = h * Math.ceil(at.length / cols); k.style.cssText = `position:fixed;left:0;top:0;width:${w * cols}px;z-index:99999`; let i = 0;
  const r = await window.B.play(id, { ...o, until: (g) => { if (g.time < at[i]) return false; app.stage.render(g.world, app.W, app.H, 1 / 60); app.ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0); app.ctx.clearRect(0, 0, app.W, app.H); g.draw(app.ctx); for (const q of [app.stage.canvas, app.canvas]) x.drawImage(q, (i % cols) * w, Math.floor(i / cols) * h, w, h); return ++i >= at.length; } });
  document.body.append(k); return r;
}
// jeux 3D des Petits : une image à chaque moment décrit par une fonction. await momentsKid('pets', [g => g.food?.st === 'held', ...])
export async function momentsKid(id, when, cols = 3, mode = 'joue', o = {}) {
  document.getElementById('planche')?.remove(); const app = window.app, k = document.createElement('canvas'), x = k.getContext('2d'), w = innerWidth / cols, h = w * app.H / app.W; k.id = 'planche'; k.width = w * cols * 1.5; k.height = h * Math.ceil(when.length / cols) * 1.5; x.scale(1.5, 1.5); k.style.cssText = `position:fixed;left:0;top:0;width:${w * cols}px;z-index:99999`; const left = when.map((f, i) => [f, i]);
  const r = await window.B.playKid(id, { mode, ...o, until: (g) => { const j = left.findIndex(([f]) => f(g)); if (j < 0) return false; const i = left.splice(j, 1)[0][1]; app.ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0); app.ctx.clearRect(0, 0, app.W, app.H); g.draw(app.ctx); x.save(); x.beginPath(); x.rect((i % cols) * w, Math.floor(i / cols) * h, w, h); x.clip(); x.save(); x.translate((i % cols) * w, Math.floor(i / cols) * h); x.scale(w / app.W, h / app.H); fond(x, app); x.restore(); app.stage.render(g.world, app.W, app.H, 1 / 60); for (const q of [app.stage.canvas, app.canvas]) x.drawImage(q, (i % cols) * w, Math.floor(i / cols) * h, w, h); x.restore(); return !left.length; } });
  delete app.scene.update; app.body.camOk = app.body.modelOk = false; app.body.pts = null; document.body.append(k); return { ...r, reste: left.map(q => q[1]) };
}
// à la place de la webcam : un ciel et la silhouette du joueur simulé
function fond(x, app) {
  const { W, H } = app, g = x.createLinearGradient(0, 0, 0, H), P = app.body.pts; g.addColorStop(0, '#8fd3ff'); g.addColorStop(1, '#c9f2c7'); x.fillStyle = g; x.fillRect(0, 0, W, H); if (!P) return; const s = Math.abs(P[11].x - P[12].x), L = (l, k) => { x.lineWidth = s * k; x.beginPath(); l.forEach(i => x.lineTo(P[i].x, P[i].y)); x.stroke(); }; x.strokeStyle = x.fillStyle = '#4a5d8f'; x.lineCap = x.lineJoin = 'round';
  L([11, 13, 15], 0.2); L([12, 14, 16], 0.2); L([23, 25, 27], 0.28); L([24, 26, 28], 0.28); x.lineWidth = s * 0.24; x.beginPath(); for (const i of [11, 12, 24, 23]) x.lineTo(P[i].x, P[i].y); x.closePath(); x.fill(); x.stroke(); const cx = (P[11].x + P[12].x) / 2, y = P[11].y; x.fillRect(cx - s * 0.11, y - s * 0.4, s * 0.22, s * 0.45); x.beginPath(); x.ellipse(cx, y - s * 0.62, s * 0.24, s * 0.3, 0, 0, 7); x.fill();
}
