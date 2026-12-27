// Détection du corps à part, dans son propre fil : l'affichage des jeux ne l'attend jamais. Lancé par js/pose.js.
// Fil « classique » (et non module) : MediaPipe charge son moteur avec importScripts.
let det = null;
self.onmessage = async ({ data: m }) => {
  if (m.init) {
    try { const { Detector } = await import(m.code), d = new Detector(), how = await d.init(m); det = d; postMessage({ ready: how }); } catch (e) { postMessage({ error: String(e) }); }
    return;
  }
  let r = null, bad = null; const a = performance.now();
  try { r = det.run(m.img, m.t, m.plan); } catch (e) { bad = String(e); }
  m.img.close(); postMessage({ t: m.t, asp: m.asp, ms: performance.now() - a, scan: r?.scan, list: r?.list || [], worlds: r?.worlds || [], bad });
};
