// Volet caché ou fenêtre réduite : remplace l'horloge d'affichage (bridée) par une minuterie à 60 images/s et attend la carte graphique, pour des mesures honnêtes.
export function horloge() {
  const app = window.app; let nx = performance.now(), q = [], run = false; const mc = new MessageChannel(), again = () => mc.port2.postMessage(0);
  mc.port1.onmessage = () => { const now = performance.now(); if (q.length && now >= nx) { nx = Math.max(nx + 16.667, now - 8); const L = q; q = []; for (const c of L) c(now); } if (q.length) performance.now() < nx - 6 ? setTimeout(again, 1) : again(); else run = false; };
  window.requestAnimationFrame = (c) => { q.push(c); if (!run) { run = true; again(); } return 1; };
  const s = app.stage, R = s.render.bind(s), gl = s.r.getContext(), px = new Uint8Array(4); s.render = (...a) => { R(...a); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
}
