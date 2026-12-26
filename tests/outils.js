// Aides de contrôle (console) : (await import('/tests/outils.js')).prep() puis S('athle', { until: g => g.time > 5 }), cost().
export async function prep() {
  document.documentElement.requestFullscreen = () => Promise.resolve(); app.store.volume = 0; app.sound.setVolume(0); app.voice.enabled = false; document.getElementById('go').click(); app.save = () => {}; await app.preloadTeens(); const B = window.B = await import('/tests/bot.js?' + Math.random());
  window.S = async (id, o, ms = 1000) => { const r = await B.play(id, o); app.stage.q = 1; app.stage.slow = 0; await new Promise(q => setTimeout(q, ms)); return r; };
  window.cost = (n = 30) => { const s = app.stage, w = app.scene.world, gl = s.r.getContext(), px = new Uint8Array(4), f = () => { s.r.render(w.scene, w.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; f(); const a = performance.now(); for (let i = 0; i < n; i++) f(); return [+((performance.now() - a) / n).toFixed(1), s.r.info.render.calls, s.r.info.render.triangles]; }; return 1;
}
