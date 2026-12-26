// Détection du corps à part, dans son propre fil : l'affichage des jeux ne l'attend jamais. Lancé par js/pose.js.
// Fil « classique » (et non module) : MediaPipe charge son moteur avec importScripts.
let lm = null;
const opts = (m, delegate) => ({ ...m.opts, baseOptions: { modelAssetPath: m.model, delegate } });
self.onmessage = async ({ data: m }) => {
  if (m.init) {
    try {
      const v = await import(`${m.cdn}/vision_bundle.mjs`), files = await v.FilesetResolver.forVisionTasks(`${m.cdn}/wasm`);
      const want = m.on || ['GPU', 'CPU']; let how = null, err = null;
      for (const d of want) { try { lm = await v.PoseLandmarker.createFromOptions(files, opts(m, d)); how = d; break; } catch (e) { err = e; } }
      if (!how) throw err;
      postMessage({ ready: how });
    } catch (e) { postMessage({ error: String(e) }); }
    return;
  }
  let r = null, error = null; const a = performance.now();
  try { r = lm.detectForVideo(m.img, m.t); } catch (e) { error = String(e); }
  m.img.close(); postMessage({ t: m.t, ms: performance.now() - a, pts: r?.landmarks?.[0] || null, world: r?.worldLandmarks?.[0] || null, bad: error });
};
