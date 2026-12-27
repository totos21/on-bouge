// Les bébés animaux de la savane (mêmes recettes que furry.js), et la composition des deux mondes.
import { SPECIES, e, c, disc, two, quad, tail, lastP, O, legs, face, muzzle, sm, mc, noise, rgb } from './furry.js';

const K = { gris: rgb('#A39A92'), gf: rgb('#6F6761'), rose: rgb('#D7A99B'), ongle: rgb('#D9CDBB'), girafe: rgb('#F2DDB0'), tache: rgb('#A8622A'), tf: rgb('#7A3F17'), noir: rgb('#1D1714'), hippo: rgb('#9B8488'), hf: rgb('#6E585E'), hr: rgb('#E0A79E'), rhino: rgb('#A8A098'), rf: rgb('#7C746D'), corne: rgb('#CBBFAE'), sur: rgb('#C9A878'), sf: rgb('#8F6E45'), vert: rgb('#A9A07C'), vf: rgb('#746D4F'), chair: rgb('#E8B79C'), gue: rgb('#E8C083'), mant: rgb('#D8D2C6'), aut: rgb('#C9A878'), af: rgb('#4E3A28') };
const skull = (o) => quad(o).slice(-6), h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// cellules (taches de girafe) : 0 au bord d'une tache, grand au milieu
const cells = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const p = X + i, q = Y + j, r = Z + k, d = Math.hypot(p + 0.15 + 0.7 * h3(p, q, r) - x, q + 0.15 + 0.7 * h3(q, r, p) - y, r + 0.15 + 0.7 * h3(r, p, q) - z); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
// petits pois irréguliers (guépard)
const dots = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const p = X + i, q = Y + j, r = Z + k; a = Math.min(a, Math.hypot(p + 0.2 + 0.6 * h3(p, q, r) - x, q + 0.2 + 0.6 * h3(q, r, p) - y, r + 0.2 + 0.6 * h3(r, p, q) - z)); } return a; };

const ele = { bw: 0.15, bh: 0.15, bl: 0.2, leg: 0.15, lw: 0.05, hr: 0.128, hy: 0.445, hz: 0.2, sn: 0.03, sw: 0.044, sd: -0.082, puff: 0.05, paw: 1.02 };
const gir = { bw: 0.1, bh: 0.11, bl: 0.17, leg: 0.27, lw: 0.025, hr: 0.076, hy: 0.8, hz: 0.27, sn: 0.055, sw: 0.034, sd: -0.026, puff: 0.028, paw: 0.9 };
const zeb = { bw: 0.098, bh: 0.108, bl: 0.18, leg: 0.215, lw: 0.024, hr: 0.09, hy: 0.49, hz: 0.24, sn: 0.066, sw: 0.038, sd: -0.034, puff: 0.034, paw: 0.85 };
const hip = { bw: 0.155, bh: 0.142, bl: 0.215, leg: 0.075, lw: 0.046, hr: 0.112, hy: 0.31, hz: 0.225, sn: 0.07, sw: 0.082, sd: -0.032, puff: 0.062, paw: 1 };
const rhi = { bw: 0.145, bh: 0.138, bl: 0.205, leg: 0.105, lw: 0.046, hr: 0.106, hy: 0.35, hz: 0.24, sn: 0.066, sw: 0.058, sd: -0.032, puff: 0.044, paw: 1 };
const sur = { hr: 0.071, hy: 0.45, hz: 0.045, sn: 0.036, sw: 0.021, sd: -0.018, puff: 0.026, bw: 0.06, leg: 0.3, bh: 0.05 };
const sin = { hr: 0.094, hy: 0.4, hz: 0.05, sn: 0.02, sw: 0.034, sd: -0.032, puff: 0.03, bw: 0.07, leg: 0.24, bh: 0.05 };
const gue = { bw: 0.102, bh: 0.108, leg: 0.185, lw: 0.035, hr: 0.112, hy: 0.42, hz: 0.2, sn: 0.03, sw: 0.04, sd: -0.036, puff: 0.044, paw: 1.15 };

Object.assign(SPECIES, {
  elephanteau: {
    P: lastP(ele), voice: 'barri', gait: 'walk', eye: ['#4A2E18', 0.75, 0.0185, 0.079, 0.012], whisk: 0, tongue: 0, scale: 1.02, skin: 1, layers: 9, flap: 1, nomouth: 1,
    box: [[-0.36, -0.03, -0.42], [0.36, 0.68, 0.5]], piv: { ear: [0.1, 0.46, 0.165], head: [0, 0.38, 0.12] }, mouth: ['tr3', [0, 0.115, 0.425]],
    more: [['tr1', [0, 0.41, 0.31], 'head'], ['tr2', [0, 0.29, 0.365], 'tr1'], ['tr3', [0, 0.195, 0.385], 'tr2']],
    bl: (h) => [...quad(ele), e('head', [0, h.hy + 0.055, h.hz - 0.015], [0.103, 0.088, 0.095], [0, 0, 0], 0.05), c('tr1', [0, h.hy - 0.035, h.hz + 0.1], [0, 0.29, 0.365], 0.05, 0.037, 0.04), c('tr2', [0, 0.29, 0.365], [0, 0.195, 0.385], 0.037, 0.029, 0.02), c('tr3', [0, 0.195, 0.385], [0, 0.125, 0.42], 0.029, 0.023, 0.02),
      ...two((s, n) => disc('ear' + n, [s * 0.196, h.hy - 0.015, h.hz - 0.055], [0.098, 0.108], 0.0125, [0.05, s * 0.42, s * 0.12])), ...tail([[0, 0.27, -0.25], [0, 0.2, -0.285], [0, 0.13, -0.29]], [0.016, 0.011, 0.012])],
    len: (p, b, h) => (b === 'head' ? 0.026 * sm(h.hy + 0.1, h.hy + 0.155, p[1]) : b === 'tail2' && p[1] < 0.15 ? 0.03 : 0),
    col: (p, n, b, h) => { const w = noise(p[0] * 12, p[1] * 12, p[2] * 12), q = noise(p[0] * 46, p[1] * 46, p[2] * 46); if (p[1] < 0.03 && n[2] > 0.35 && Math.abs(Math.sin(Math.atan2(p[0], 0.06) * 14)) > 0.25) return K.ongle; let k = mc(K.gris, K.gf, w * 0.6 + (b === 'body' ? sm(0.2, -0.6, n[1]) * 0.25 : 0)); if (b.startsWith('ear')) k = mc(k, K.rose, sm(0.3, 0.8, n[2]) * 0.55 * (0.5 + q)); if (b.startsWith('tr')) k = mc(k, K.gf, sm(0.2, 0.7, Math.sin(p[1] * 230)) * 0.3); return b === 'head' ? mc(k, O.od, 0.4 * sm(h.hy + 0.1, h.hy + 0.155, p[1])) : k; },
  },
  girafon: {
    P: lastP(gir), voice: 'meu', gait: 'walk', eye: ['#2A1608', 0.9, 0.0185, 0.05, 0.008], nose: ['#5B4334', 0.013, 0.6], whisk: 0, tongue: 0, scale: 0.98, by: 0.36,
    box: [[-0.24, -0.03, -0.42], [0.24, 1.02, 0.46]], piv: { head: [0, 0.4, 0.11], ear: [0.06, 0.83, 0.25], tail: [0, 0.38, -0.22], tail2: [0, 0.28, -0.26] },
    bl: (h) => [...quad(gir), c('head', [0, 0.4, 0.035], [0, h.hy - 0.02, h.hz - 0.072], 0.022, 0.017, 0.02), ...two((s) => c('head', [s * 0.026, h.hy + 0.055, h.hz - 0.012], [s * 0.032, h.hy + 0.125, h.hz - 0.03], 0.0125, 0.0135, 0.015)), ...two((s, n) => e('ear' + n, [s * 0.102, h.hy + 0.03, h.hz - 0.035], [0.052, 0.023, 0.012], [0.1, 0, s * 0.25], 0.02)), ...tail([[0, 0.37, -0.22], [0, 0.28, -0.26], [0, 0.18, -0.265]], [0.014, 0.01, 0.017])],
    len: (p, b, h) => { const cr = b === 'head' && p[1] < h.hy + 0.03 && Math.abs(p[0]) < 0.018 && p[2] < 0.03 + (p[1] - 0.4) * 0.41; return cr ? 0.03 : b === 'head' && p[1] > h.hy + 0.1 ? 0.024 : b === 'tail2' && p[1] < 0.24 ? 0.045 : 0.009; },
    col: (p, n, b, h) => { if (p[1] < 0.03) return O.hoof; if (b === 'head' && p[1] > h.hy + 0.095) return K.noir; if (b.startsWith('ear')) return n[2] > 0.3 ? O.cream : K.girafe; if (b === 'tail2' && p[1] < 0.24) return K.noir; if (b === 'head' && Math.abs(p[0]) < 0.02 && p[2] < 0.028 + (p[1] - 0.4) * 0.41 && p[1] < h.hy + 0.03) return K.tf;
      const w = noise(p[0] * 9, p[1] * 9, p[2] * 9), f = face(p, h), l = legs(b) ? sm(0.1, 0.24, p[1]) : 1, z = b === 'head' && p[1] > h.hy - 0.07 ? 25 : 17.5, d = cells(p[0] * z + 3, p[1] * z, p[2] * z); let k = mc(K.girafe, mc(K.tache, K.tf, w * 0.6), sm(0.1, 0.24, d) * l * (b === 'head' ? sm(0.75, 0.2, f[2]) : 1)); return mc(k, O.cream, Math.max(muzzle(p, h) * 0.55, sm(-0.3, -0.9, n[1]) * (b === 'body' ? 0.8 : 0.3))); },
  },
  zebreau: {
    P: lastP(zeb), voice: 'hii', gait: 'walk', eye: ['#24120A', 0.9, 0.0195, 0.052, 0.012], nose: ['#17110F', 0.016, 0.6], whisk: 0, tongue: 0, by: 0.31, piv: { tail: [0, 0.32, -0.22], tail2: [0, 0.23, -0.27] },
    bl: (h) => [...quad(zeb), c('head', [0, 0.35, 0.04], [0, h.hy + 0.075, h.hz - 0.055], 0.024, 0.024, 0.02), ...two((s, n) => e('ear' + n, [s * 0.062, h.hy + 0.115, h.hz - 0.03], [0.021, 0.056, 0.014], [0, 0, -s * 0.28], 0.015)), ...tail([[0, 0.32, -0.23], [0, 0.23, -0.27], [0, 0.13, -0.275]], [0.016, 0.012, 0.02])],
    len: (p, b, h) => (b === 'head' && Math.abs(p[0]) < 0.022 && (p[1] - 0.35) * 0.72 > p[2] - 0.035 ? 0.042 : b === 'tail2' ? 0.045 : b.startsWith('ear') ? 0.01 : 0.012),
    col: (p, n, b, h) => {
      if (p[1] < 0.03) return O.bk; const w = noise(p[0] * 10, p[1] * 10, p[2] * 10) * 1.6, f = face(p, h); if (b === 'tail2') return mc(O.white, O.bk, sm(0.2, 0.15, p[1])); if (b.startsWith('ear')) return n[2] > 0.3 ? O.cream : mc(O.white, O.bk, sm(h.hy + 0.13, h.hy + 0.15, p[1]));
      const cou = b === 'head' && f[1] < -0.75 && f[2] < 0.55, s = legs(b) && p[1] < 0.2 ? Math.sin(p[1] * 150 + w) : b === 'head' && !cou ? Math.sin(Math.hypot(f[0] * 1.5, f[1] + 0.9) * 13 + w) : cou ? Math.sin((p[1] + p[2] * 0.75) * 120 + w) : n[2] > 0.72 ? Math.sin((p[1] + 0.12) * 120 + w) : Math.sin(p[2] * 118 + (p[2] < -0.1 ? (p[1] - 0.3) * 95 : 0) + w);
      let k = mc(O.white, K.noir, sm(-0.05, 0.4, s)); k = mc(k, O.white, sm(-0.55, -0.95, n[1]) * (b === 'body' ? 1 : 0)); return mc(k, K.noir, sm(1.25, 0.8, Math.hypot(p[0] / (h.sw * 1.5), (p[1] - h.hy - h.sd + 0.01) / (h.sw * 1.3))) * sm(0.8, 1.05, (p[2] - h.hz) / h.hr) * 0.92); },
  },
  hippo: {
    P: lastP(hip), voice: 'gron', pitch: 0.7, gait: 'walk', eye: ['#3A2014', 0.8, 0.018, 0.06, 0.056], whisk: 0, tongue: 0, skin: 0.6, layers: 1, holes: [[0.034, 0.312, 0.0085]], scale: 1.04, box: [[-0.26, -0.03, -0.4], [0.26, 0.6, 0.48]],
    bl: (h) => [...quad(hip), e('head', [0, h.hy - 0.025, h.hz + 0.115], [0.094, 0.062, 0.062], [0, 0, 0], 0.05), ...two((s) => e('head', [s * 0.036, h.hy - 0.002, h.hz + 0.15], [0.024, 0.02, 0.024], [0, 0, 0], 0.03)), ...two((s) => e('head', [s * 0.062, h.hy + 0.062, h.hz + 0.045], [0.032, 0.03, 0.032], [0, 0, 0], 0.03)), ...two((s, n) => e('ear' + n, [s * 0.082, h.hy + 0.112, h.hz - 0.03], [0.024, 0.026, 0.012], [0, 0, -s * 0.4], 0.015)), e('tail1', [0, 0.2, -0.275], [0.014, 0.034, 0.014], [0.3, 0, 0])],
    len: () => 0,
    col: (p, n, b, h) => { const w = noise(p[0] * 9, p[1] * 9, p[2] * 9), f = face(p, h); if (p[1] < 0.022 && n[2] > 0.4) return K.ongle; let k = mc(K.hippo, K.hf, w * 0.55 + sm(0.1, 0.9, n[1]) * 0.35); if (b.startsWith('ear')) return mc(k, K.hr, sm(0.3, 0.8, n[2]) * 0.8); return mc(k, K.hr, Math.max(sm(0, -0.8, n[1]) * 0.85, muzzle(p, h) * 0.35 * sm(0.1, -0.5, f[1]), b === 'head' ? sm(0.4, 0.2, Math.hypot(Math.abs(f[0]) - 0.62, f[1] - 0.45)) * 0.35 : 0, b === 'body' ? sm(0.6, 1, n[2]) * 0.5 : 0)); },
  },
  rhino: {
    P: lastP(rhi), voice: 'couic', gait: 'walk', eye: ['#2E1A10', 0.8, 0.0165, 0.068, 0.012], whisk: 0, tongue: 0, skin: 0.9, layers: 7, holes: [[0.026, 0.325, 0.0075]], box: [[-0.25, -0.03, -0.4], [0.25, 0.64, 0.48]],
    bl: (h) => [...quad(rhi), e('head', [0, h.hy - 0.03, h.hz + 0.1], [0.064, 0.056, 0.066], [0, 0, 0], 0.04), c('head', [0, h.hy + 0.008, h.hz + 0.138], [0, h.hy + 0.072, h.hz + 0.158], 0.028, 0.01, 0.016), e('head', [0, h.hy + 0.055, h.hz + 0.088], [0.02, 0.022, 0.02], [0, 0, 0], 0.015), ...two((s, n) => c('ear' + n, [s * 0.066, h.hy + 0.075, h.hz - 0.03], [s * 0.095, h.hy + 0.15, h.hz - 0.035], 0.026, 0.01, 0.015)), e('body', [0, 0.24, 0.07], [0.142, 0.135, 0.04], [0, 0, 0], 0.02), e('body', [0, 0.225, -0.12], [0.147, 0.138, 0.05], [0, 0, 0], 0.02), ...tail([[0, 0.24, -0.26], [0, 0.18, -0.285], [0, 0.13, -0.285]], [0.014, 0.01, 0.011])],
    len: (p, b, h) => (b.startsWith('ear') && p[1] > h.hy + 0.125 ? 0.02 : 0),
    col: (p, n, b, h) => { const w = noise(p[0] * 10, p[1] * 10, p[2] * 10); if (p[1] < 0.024 && n[2] > 0.4) return K.ongle; if (b === 'head' && p[2] > h.hz + 0.11 && p[1] > h.hy + 0.022) return mc(K.corne, K.rf, sm(h.hy + 0.05, h.hy + 0.02, p[1]) * 0.5); let k = mc(K.rhino, K.rf, w * 0.7 + sm(0.3, -0.6, n[1]) * 0.25); if (b.startsWith('ear')) return mc(k, K.rose, sm(0.4, 0.85, n[2]) * 0.6); return mc(k, K.rose, muzzle(p, h) * 0.22); },
  },
  suricate: {
    P: lastP(sur), voice: 'tchik', pitch: 0.8, gait: 'hop', eye: ['#2E1808', 0.85, 0.0145, 0.029, 0.012], nose: ['#17110F', 0.0105, 0.75], whisk: 1, tongue: 0, scale: 1.16, by: 0.2, piv: { head: [0, 0.385, 0.02], ear: [0.055, 0.46, 0.02], f: [0.056, 0.32, 0.035], b: [0.05, 0.1, 0.0], tail: [0, 0.07, -0.06], tail2: [0, 0.03, -0.18] },
    bl: (h) => [e('body', [0, 0.15, -0.01], [0.082, 0.1, 0.075]), e('body', [0, 0.265, 0.0], [0.064, 0.115, 0.056], [0, 0, 0], 0.05), c('head', [0, 0.33, 0.005], [0, h.hy - 0.02, h.hz - 0.015], 0.05, 0.05, 0.04), ...skull(sur), ...two((s, n) => e('ear' + n, [s * 0.066, h.hy + 0.012, h.hz - 0.03], [0.015, 0.021, 0.016], [0, 0, 0], 0.012)),
      ...two((s, n) => c('f' + n, [s * 0.056, 0.315, 0.03], [s * 0.05, 0.235, 0.07], 0.021, 0.016, 0.02)), ...two((s, n) => c('f' + n, [s * 0.05, 0.235, 0.07], [s * 0.02, 0.215, 0.098], 0.015, 0.013, 0.015)), ...two((s, n) => e('b' + n, [s * 0.06, 0.085, 0.01], [0.042, 0.066, 0.056])), ...two((s, n) => e('b' + n, [s * 0.058, 0.018, 0.045], [0.02, 0.018, 0.05], [0, s * 0.2, 0], 0.02)), ...tail([[0, 0.075, -0.07], [0, 0.035, -0.17], [0, 0.026, -0.27], [0, 0.03, -0.35]], [0.022, 0.016, 0.013, 0.01])],
    len: (p, b) => (b.startsWith('ear') ? 0.008 : b === 'head' ? 0.012 : legs(b) ? 0.012 : 0.022),
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 13, p[1] * 13, p[2] * 13); let k = mc(K.sur, K.sf, w * 0.5 + (n[2] < -0.2 && b === 'body' ? sm(0.1, 0.6, Math.sin(p[1] * 130)) * 0.6 : 0)); if (b.startsWith('ear')) return O.bk; if (b === 'tail2') k = mc(k, O.bk, sm(-0.3, -0.33, p[2])); if (b === 'head') k = mc(k, O.bk, sm(0.4, 0.26, Math.hypot(Math.abs(f[0]) - 0.42, (f[1] - 0.15) * 0.95)) * 0.92 * sm(0.1, 0.4, f[2])); return mc(k, O.cream, Math.max(b === 'body' ? sm(0.2, 0.8, n[2]) * 0.75 : 0, b === 'head' ? sm(0.15, -0.5, f[1]) * sm(0.2, 0.7, f[2]) * 0.8 : 0)); },
  },
  singe: {
    P: lastP(sin), voice: 'ouh', gait: 'hop', eye: ['#6A3A16', 0.72, 0.0195, 0.036, 0.004], nose: ['#5A3A30', 0.0095, 0.5], whisk: 0, tongue: 0, scale: 1.08, by: 0.18, piv: { head: [0, 0.33, 0.02], ear: [0.085, 0.4, 0.035], f: [0.07, 0.28, 0.03], b: [0.06, 0.1, 0.0], tail: [0, 0.08, -0.07], tail2: [0, 0.16, -0.24] },
    bl: (h) => [e('body', [0, 0.14, -0.01], [0.092, 0.1, 0.082]), e('body', [0, 0.235, 0.0], [0.074, 0.1, 0.062], [0, 0, 0], 0.05), c('head', [0, 0.28, 0.01], [0, h.hy - 0.03, h.hz - 0.015], 0.056, 0.06, 0.04), ...skull(sin), ...two((s, n) => e('ear' + n, [s * 0.108, h.hy - 0.004, h.hz - 0.015], [0.032, 0.036, 0.011], [0, -s * 0.35, 0], 0.012)),
      ...two((s, n) => c('f' + n, [s * 0.075, 0.28, 0.02], [s * 0.1, 0.17, 0.055], 0.027, 0.02, 0.02)), ...two((s, n) => c('f' + n, [s * 0.1, 0.17, 0.055], [s * 0.066, 0.085, 0.115], 0.019, 0.017, 0.015)), ...two((s, n) => e('b' + n, [s * 0.078, 0.082, 0.035], [0.042, 0.06, 0.07], [0.3, 0, 0])), ...two((s, n) => e('b' + n, [s * 0.075, 0.019, 0.09], [0.021, 0.018, 0.055], [0, s * 0.25, 0], 0.02)), ...tail([[0, 0.08, -0.07], [0, 0.05, -0.17], [0, 0.12, -0.26], [0, 0.25, -0.28], [0, 0.34, -0.23]], [0.019, 0.016, 0.014, 0.013, 0.012])],
    len: (p, b, h) => { const f = face(p, h), mask = b === 'head' && f[2] > 0.35 && Math.hypot(f[0] * 1.15, f[1] + 0.22) < 0.68; return b.startsWith('ear') ? 0.004 : mask ? 0.003 : b === 'head' ? 0.026 : p[1] < 0.045 ? 0.004 : 0.026; },
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 13, p[1] * 13, p[2] * 13), d = Math.hypot(f[0] * 1.15, f[1] + 0.22); let k = mc(K.vert, K.vf, w * 0.7); if (b.startsWith('ear')) return K.chair; if (p[1] < 0.04) return mc(K.chair, K.noir, 0.35); if (b === 'head' && f[2] > 0.25) { k = mc(k, O.cream, sm(1.02, 0.82, d) * 0.9); k = mc(k, K.chair, sm(0.7, 0.6, d)); return k; } return mc(k, O.cream, b === 'body' ? sm(0.35, 0.85, n[2]) * 0.85 : 0); },
  },
  guepard: {
    P: lastP(gue), voice: 'cui', gait: 'walk', eye: ['#C07A22', 0.55, 0.0215, 0.047, 0.012], nose: ['#1F1512', 0.0135, 0.75], whisk: 1, tongue: 0,
    bl: (h) => [...quad(gue), ...two((s, n) => e('ear' + n, [s * 0.084, h.hy + 0.088, h.hz - 0.025], [0.036, 0.035, 0.02], [0, 0, 0], 0.02)), ...tail([[0, 0.27, -0.23], [0, 0.24, -0.33], [0, 0.29, -0.42], [0, 0.38, -0.46]], [0.022, 0.019, 0.019, 0.017])],
    len: (p, b, h) => { const f = face(p, h); return b.startsWith('ear') ? 0.014 : b === 'head' ? (f[1] > 0.45 && f[2] < 0.35 ? 0.05 : f[2] < 0 ? 0.045 : 0.016) : b === 'body' ? 0.02 + 0.045 * sm(0.24, 0.33, p[1]) : 0.018; },
    col: (p, n, b, h) => { const f = face(p, h), w = noise(p[0] * 12, p[1] * 12, p[2] * 12); if (b.startsWith('ear')) return n[2] > 0.3 ? O.cream : K.noir; let k = mc(K.gue, O.gd, w * 0.35); const m = b === 'body' ? sm(0.27, 0.34, p[1]) : b === 'head' ? Math.max(sm(0.5, 0.85, f[1]) * sm(0.5, 0.1, f[2]), sm(0.1, -0.35, f[2])) : 0; k = mc(k, O.cream, Math.max(sm(0, -0.75, n[1]) * 0.9, muzzle(p, h) * 0.9, b === 'body' ? sm(0.6, 0.95, n[2]) * 0.6 : 0)); const z = b === 'head' ? 44 : 27; if (!muzzle(p, h)) k = mc(k, K.noir, sm(0.34, 0.24, dots(p[0] * z, p[1] * z, p[2] * z)) * 0.92 * (b.startsWith('tail') ? 0.7 : 1)); k = mc(k, K.mant, m * 0.8); if (b === 'tail2') k = mc(k, K.noir, sm(0.3, 0.7, Math.sin(p[1] * 80)));
      // les « larmes » noires du guépard, de l'œil à la bouche
      if (b === 'head' && f[2] > 0.4) { const x = Math.abs(f[0]) - (0.3 + 0.1 * sm(-0.5, 0.1, f[1])); k = mc(k, K.noir, sm(0.085, 0.04, Math.abs(x)) * sm(0.12, 0.02, f[1]) * sm(-0.62, -0.5, f[1])); } return k; },
  },
  autruchon: {
    P: { hr: 0.064, hy: 0.6, hz: 0.1, sn: 0.03, sw: 0.03, sd: -0.014 }, voice: 'piou', pitch: 0.6, gait: 'walk', eye: ['#3A2010', 0.85, 0.0175, 0.041, 0.012], beak: '#C99A78', bill: 1, legH: 0.21, scale: 1.02, by: 0.3, piv: { head: [0, 0.36, 0.05], ear: [0.11, 0.33, 0.02], f: [0.045, 0.24, 0.0] },
    bl: () => [e('body', [0, 0.3, -0.03], [0.125, 0.115, 0.15]), c('head', [0, 0.35, 0.05], [0, 0.57, 0.09], 0.04, 0.029, 0.05), e('head', [0, 0.6, 0.1], [0.064, 0.058, 0.066], [0, 0, 0], 0.03), ...two((s, n) => e('ear' + n, [s * 0.12, 0.31, -0.04], [0.022, 0.058, 0.09], [0.4, 0, 0], 0.02)), ...two((s, n) => c('f' + n, [s * 0.05, 0.24, 0], [s * 0.046, 0.18, 0.01], 0.034, 0.018, 0.03)), e('tail1', [0, 0.34, -0.17], [0.04, 0.035, 0.045], [0.5, 0, 0])],
    len: (p, b) => (b === 'head' ? (p[1] > 0.5 ? 0.014 : 0.016) : legs(b) ? 0.012 : 0.05),
    col: (p, n, b) => { const w = noise(p[0] * 34, p[1] * 34, p[2] * 34), v = noise(p[0] * 11, p[1] * 11, p[2] * 11); if (b === 'head') return mc(mc(O.cream, K.aut, 0.4 + v * 0.3), K.af, sm(0.35, -0.3, n[2]) * sm(0.4, 0.7, Math.sin(p[1] * 120) * 0.5 + 0.5) * 0.75); return mc(mc(K.aut, K.af, sm(0.42, 0.62, w) * 0.9), O.cream, Math.max(sm(0, -0.8, n[1]) * 0.8, b === 'body' ? sm(0.5, 0.95, n[2]) * 0.6 : 0)); },
  },
});

// Les deux mondes. boue : les animaux qui adorent s'y rouler. Le panda et le manchot ne vivent dans aucun des deux : ce sont
// les invités surprises, un par partie.
export const MONDES = {
  europe: { animaux: ['chaton', 'chiot', 'lapin', 'renardeau', 'poussin', 'ourson', 'faon', 'agneau', 'porcelet', 'ecureuil', 'caneton', 'herisson'], envies: ['manger', 'bain', 'balle'], mud: [0.075, 0.036, 0.014] },
  safari: { animaux: ['elephanteau', 'lionceau', 'girafon', 'zebreau', 'hippo', 'rhino', 'suricate', 'singe', 'guepard', 'autruchon'], envies: ['manger', 'boue', 'douche', 'mouches'], mud: [0.16, 0.062, 0.022] },
};
export const BOUE = ['elephanteau', 'hippo', 'rhino'], INVITES = ['panda', 'manchot'];
