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
