// Musique des Grands : une boucle basse / batterie / mélodie générée, différente pour chaque jeu.
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const TRACKS = {
  menu: { bpm: 104, root: 45, prog: [0, 0, 5, 3], lead: 'triangle' },
  boxing: { bpm: 126, root: 40, prog: [0, 0, 3, 5], lead: 'square', hard: true },
  bowling: { bpm: 112, root: 48, prog: [0, 5, 7, 5], lead: 'triangle' },
  fitness: { bpm: 128, root: 45, prog: [0, 5, 3, 7], lead: 'square', hard: true },
  drive: { bpm: 140, root: 43, prog: [0, 3, 5, 3], lead: 'sawtooth', hard: true },
  rail: { bpm: 132, root: 38, prog: [0, 0, 1, 3], lead: 'square', hard: true },
  saber: { bpm: 120, root: 41, prog: [0, 3, 0, 5], lead: 'triangle' },
  athle: { bpm: 138, root: 45, prog: [0, 3, 5, 7], lead: 'square', hard: true },
  ski: { bpm: 130, root: 47, prog: [0, 5, 3, 7], lead: 'triangle', hard: true },
  equi: { bpm: 126, root: 43, prog: [0, 5, 7, 5], lead: 'triangle' },
};
const SCALE = [0, 3, 5, 7, 10, 12, 15];
export function startBeat(sound, id) {
  if (!sound.ctx) return;
  sound.stopMusic();
  const T = TRACKS[id] || TRACKS.menu, c = sound.ctx, g = c.createGain();
  g.gain.value = 0.42; g.connect(sound.master); sound.musicGain = g; sound.musicVol = 0.42;
  let step = 0, next = c.currentTime + 0.08, mel = [];
  const one = (n, t) => {
    const s = n % 16, bar = Math.floor(n / 16) % 4, r = T.root + T.prog[bar];
    if (n % 128 === 0) mel = Array.from({ length: 16 }, (_, i) => (i % 4 === 0 || Math.random() < 0.35 ? SCALE[Math.floor(Math.random() * SCALE.length)] : null));
    if (s % 4 === 0) sound.tone({ f0: 150, f1: 42, dur: 0.2, vol: 0.6, when: t, dest: g });
    if (s === 4 || s === 12) sound.noise({ dur: 0.13, vol: 0.25, f0: 1700, when: t, dest: g });
    if (s % 2 === 0) sound.noise({ dur: 0.035, vol: s % 4 === 2 ? 0.12 : 0.05, type: 'highpass', f0: 8000, when: t, dest: g });
    if (T.hard ? s % 2 === 0 : [0, 3, 6, 10, 14].includes(s)) sound.tone({ type: 'sawtooth', f0: mf(r - (s % 8 === 6 ? 0 : 12)), dur: 0.14, vol: 0.3, when: t, dest: g, filter: { type: 'lowpass', freq: 520, q: 4 } });
    if (Math.floor(n / 64) % 2 && mel[s] != null) sound.tone({ type: T.lead, f0: mf(r + 24 + mel[s]), dur: 0.16, vol: 0.09, when: t, dest: g, filter: { type: 'lowpass', freq: 2400 } });
  };
  sound.mTimer = setInterval(() => {
    if (next < c.currentTime - 0.5) next = c.currentTime + 0.05;   // onglet resté en arrière-plan
    while (next < c.currentTime + 0.15) { one(step++, next); next += 60 / T.bpm / 4; }
  }, 25);
}
// ---- bruitages des Grands ----
export const sfx = (s) => ({
  // coup porté : claquement du cuir puis choc sourd, jamais deux fois pareil ; low : au ventre, plus mat
  punch: (p = 1, low = false, strong = false) => {
    const k = 0.88 + Math.random() * 0.26; if (!low) s.noise({ dur: 0.035, vol: 0.5 * p, type: 'highpass', f0: 2300 * k }); s.noise({ dur: strong ? 0.17 : 0.11, vol: 0.62 * p, type: 'lowpass', f0: (low ? 700 : 1600) * k, f1: 180 });
    s.tone({ f0: (low ? 135 : 190) * k, f1: 45, dur: strong ? 0.22 : 0.14, vol: 0.62 * p }); if (strong) s.tone({ f0: 82 * k, f1: 34, dur: 0.26, vol: 0.4 * p });
  },
  guard: () => { const k = 0.9 + Math.random() * 0.2; s.noise({ dur: 0.06, vol: 0.32, type: 'lowpass', f0: 1000 * k, f1: 300 }); s.tone({ f0: 240 * k, f1: 130, dur: 0.07, vol: 0.2 }); },
  block: () => { s.tone({ type: 'square', f0: 420, f1: 300, dur: 0.08, vol: 0.12 }); s.noise({ dur: 0.07, vol: 0.3, f0: 900 }); },
  hurt: () => { s.tone({ type: 'sawtooth', f0: 220, f1: 60, dur: 0.3, vol: 0.35, filter: { type: 'lowpass', freq: 900 } }); s.noise({ dur: 0.2, vol: 0.4, type: 'lowpass', f0: 700 }); },
  bell: (n = 1) => { for (let i = 0; i < n; i++) for (const f of [1180, 1770, 2360]) s.tone({ type: 'triangle', f0: f, dur: 0.7, vol: 0.14, at: i * 0.25 }); },
  warn: () => s.tone({ type: 'square', f0: 880, f1: 1200, dur: 0.12, vol: 0.1, filter: { type: 'lowpass', freq: 2500 } }),
  boom: () => { s.noise({ dur: 0.6, vol: 0.7, type: 'lowpass', f0: 900, f1: 60 }); s.tone({ f0: 110, f1: 28, dur: 0.5, vol: 0.6 }); },
  shot: () => { s.tone({ type: 'square', f0: 1300, f1: 180, dur: 0.12, vol: 0.16 }); s.noise({ dur: 0.07, vol: 0.3, type: 'highpass', f0: 1500 }); },
  empty: () => s.tone({ type: 'square', f0: 240, dur: 0.05, vol: 0.12 }),
  reload: () => { s.noise({ dur: 0.05, vol: 0.3, f0: 2200 }); s.noise({ dur: 0.06, vol: 0.35, f0: 1300, at: 0.12 }); },
  laser: () => s.tone({ type: 'sawtooth', f0: 900, f1: 220, dur: 0.22, vol: 0.14, filter: { type: 'lowpass', freq: 2600 } }),
  pins: (n) => { for (let i = 0; i < Math.min(14, 2 + n * 1.4); i++) s.noise({ dur: 0.06, vol: 0.4, f0: 900 + Math.random() * 1300, q: 5, at: Math.random() * 0.06 * n * 0.6 }); },
  roll: () => s.noise({ dur: 1.5, vol: 0.22, type: 'lowpass', f0: 220, f1: 320 }),
  beep: (hi) => s.tone({ type: 'square', f0: hi ? 1040 : 520, dur: hi ? 0.45 : 0.14, vol: 0.13, filter: { type: 'lowpass', freq: 3000 } }),
  // cheval : sabots, appel du saut, barres qui tombent, hennissement
  hoof: (p = 1, at = 0) => { const k = 0.85 + Math.random() * 0.3; s.tone({ f0: 125 * k, f1: 48, dur: 0.09, vol: 0.42 * p, at }); s.noise({ dur: 0.045, vol: 0.2 * p, type: 'lowpass', f0: 900 * k, f1: 250, at }); },
  leap: () => { s.noise({ dur: 0.4, vol: 0.2, type: 'bandpass', f0: 380, f1: 1100 }); s.tone({ f0: 100, f1: 46, dur: 0.14, vol: 0.5 }); },
  crash: () => { for (let i = 0; i < 6; i++) { const t = i * 0.07 + Math.random() * 0.05; s.tone({ type: 'triangle', f0: 340 + Math.random() * 380, f1: 180, dur: 0.09, vol: 0.3, at: t }); s.noise({ dur: 0.06, vol: 0.32, f0: 700 + Math.random() * 900, q: 3, at: t }); } },
  neigh: () => { for (let i = 0; i < 17; i++) { const f = 1150 - i * 38 + (i % 2 ? 130 : -60); s.tone({ type: 'sawtooth', f0: f, f1: f * 0.92, dur: 0.075, vol: 0.13 * (1 - i / 22), at: i * 0.052, filter: { type: 'bandpass', freq: 1500 - i * 30, q: 1.6 } }); } s.noise({ dur: 0.3, vol: 0.14, type: 'lowpass', f0: 1100, f1: 300, at: 0.92 }); },
  good: () => s.coin(), win: () => s.fanfare(),
  lose: () => [392, 349, 311, 233].forEach((f, i) => s.tone({ type: 'triangle', f0: f, dur: 0.35, vol: 0.25, at: i * 0.22 })),
});
