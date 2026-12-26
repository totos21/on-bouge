// Musiques des Petits : un air entraînant écrit pour chaque jeu, joué par des instruments synthétisés (aucun fichier).
// Une mesure = 8 cases. Lettre = note (do = c), « ' » octave du dessus, « # » dièse, « - » on tient la note, « . » silence.
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const CHORDS = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14], Am: [9, 12, 16], Dm: [2, 5, 9] };

export const TUNES = {
  // la carte : petite marche d'aventure
  map: { bpm: 116, key: 0, lead: 'flute', beat: 'marche', vol: 0.32,
    a: ['C F G C Am F G C', "g - e g c' - g - | a - f a c' - a - | b - g b d' - b a | g - - - e - g - | c' - c' b a - e - | a - a g f - a - | g a b c' d' - b - | c' - - - c' . . ."],
    b: ['F C G C F C G C', "c' - a c' f' - c' - | e' - c' g e - g - | d' - b g d' e' d' b | c' - g e g - - - | a - a c' c' - a - | g - g c' e' - c' - | d' e' d' c' b - g - | c' - g - c' - . ."] },
  // déguisements : polka de cirque
  costume: { bpm: 112, key: 5, lead: 'accordeon', beat: 'polka', vol: 0.6,
    a: ['C C G G G G C C', "e f e d# e - g - | c' - g - e - c - | d e d c# d - g - | b - g - f - d - | d e d c# d - g - | b - a - g - f - | e - g - c' - b a | g - e - c - . ."],
    b: ['F F C C G G C C', "a - a - c' - a - | f - a - c' - - - | g - g - c' - g - | e - g - c' - - - | b - b a g - f - | d' - c' b a - g - | c' - g - e - g - | c' - c' - c' . . ."] },
  // bulles : calypso
  bubbles: { bpm: 112, key: 2, lead: 'marimba', beat: 'calypso', vol: 0.5,
    a: ['C F G C C F G C', "e . g . . g e g | a . a . . g f a | g . b . . b a b | c' . g . e . g . | e . g . . g c' g | a . c' . . c' a f | d' . b . g . a b | c' . . c' c' . . ."],
    b: ['Am F C G Am F G C', "c' . . c' . b a . | a . . a . g f . | g . . g . f e . | d . e . f . g . | c' . . c' . d' e' . | f' . e' . d' . c' . | b . d' . . b g b | c' . g . c' . . ."] },
  // verger : danse de village
  orchard: { bpm: 124, key: 7, down: true, lead: 'banjo', beat: 'village', vol: 0.65,
    a: ['C C F C C C G C', "c e g e c e g e | a g e g c' - g - | f a c' a f a c' a | g e c e g - - - | c e g e c e g e | a g e g c' - e' - | d' c' b a g a b g | c' - c' - c' . . ."],
    b: ['F C G C F C G C', "f' - f' e' d' c' a c' | e' - e' d' c' g e g | d' - d' c' b g b d' | e' - c' - g - - - | f' - f' e' d' c' a c' | e' - e' d' c' g e g | d' b g b d' e' d' b | c' - g - c' . . ."] },
  // fête de la forêt : disco
  statue: { bpm: 122, key: 0, lead: 'synthe', beat: 'disco', vol: 0.55,
    a: ['Am F C G Am F C G', "a . a c' . a . c' | c' . c' a . f . a | g . g e . g . c' | d' . b . g . b . | e' . e' c' . a . c' | f' . e' . c' . a . | g . c' . e' . c' . | d' . d' . b . g ."],
    b: ['F G C Am F G C C', "a - c' - f' - e' c' | d' - b - g - b d' | e' - - d' c' - g - | a - c' - e' - - - | f' - e' - d' - c' - | b - c' - d' - g' - | e' - c' - g - c' - | c' . c' . c' . . ."] },
  // skate : rock de plage
  skate: { bpm: 138, key: 2, lead: 'guitare', beat: 'rock', vol: 0.45,
    a: ['C C F F G F C G', "c' - c' g - g e g | c' - d' e' - - - . | f' - e' c' - a f a | c' - a f - - - . | d' - d' b - g b d' | c' - a f - a c' f' | e' - d' c' - g e g | d' - b - g - a b"],
    b: ['Am F C G Am F G C', "e' e' - c' a - c' - | f' f' - c' a - c' - | e' e' - c' g - c' - | d' d' - b g - b - | e' - g' - e' - c' - | f' - e' - d' - c' - | b c' d' e' d' - b - | c' - g - c' . . ."] },
  // ballons : fanfare de carnaval
  balls: { bpm: 118, key: 5, lead: 'trompette', beat: 'samba', vol: 0.45,
    a: ['C C F G C C G C', "g . g . c' . c' . | e' . c' . g - - . | a . a . c' . c' . | d' . b . g - - . | g . g . c' . c' . | e' . g' . e' - c' . | d' . d' e' d' . b . | c' . c' c' c' . . ."],
    b: ['F C G C F C G C', "f' - - c' a - c' - | e' - - c' g - c' - | d' - - b g - b - | c' - e' - c' - . . | f' - - c' a - c' - | e' - - c' g - e' - | d' . d' . e' . d' . | c' . g . c' . . ."] },
  // bébés animaux : boîte à musique, plus douce
  pets: { bpm: 96, key: 0, swing: 0.16, lead: 'boite', beat: 'doux', vol: 0.42,
    a: ['C Am F G C Am G C', "e - g - c' - g - | a - - g e - - - | f - a - c' - a - | g - - - d - - - | e - g - c' - d' - | e' - - d' c' - a - | b - a - g - b - | c' - - - - - . ."],
    b: ['F C Dm G F C G C', "a - c' - a - f - | g - c' - g - e - | f - a - f - d - | g - - - b - - - | a - c' - f' - c' - | e' - - d' c' - g - | b - d' - b - g - | c' - - - - - . ."] },
};

// « g - e » -> [{ n: 67, len: 2 }, null, { n: 64, len: 1 }]
function read([ch, mel]) {
  const cells = mel.replaceAll('|', ' ').trim().split(/\s+/), out = cells.map(() => null);
  cells.forEach((c, i) => {
    if (c === '-' || c === '.') return;
    let len = 1; while (cells[i + len] === '-') len++;
    out[i] = { n: 72 + SEMI[c[0]] + (c.includes('#') ? 1 : 0) + (c.includes("'") ? 12 : 0), len };
  });
  return { ch: ch.split(' ').map(c => CHORDS[c]), mel: out };
}
const parsed = {};
export function parse(id) { const T = TUNES[id]; return parsed[id] ||= { a: read(T.a), b: read(T.b) }; }

// note tenue : attaque, tenue, fin douce. waves = [forme, multiple de fréquence, volume, désaccord]
function hold(s, d, t, f, dur, vol, waves, { cut = 6000, env = 0, vib = 0, att = 0.015, rel = 0.06 } = {}) {
  const c = s.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
  lp.frequency.setValueAtTime(cut + env, t); if (env) lp.frequency.exponentialRampToValueAtTime(cut, t + 0.12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att, dur - rel)); g.gain.linearRampToValueAtTime(0, t + Math.max(att, dur - rel) + rel);
  let l = null; if (vib && dur > 0.3) { l = c.createOscillator(); const lg = c.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + 0.3); l.connect(lg); l.start(t); l.stop(t + dur + 0.1); l = lg; }
  for (const [type, k, v, det = 0] of waves) { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = f * k; o.detune.value = det; og.gain.value = v; l?.connect(o.detune); o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
  lp.connect(g); g.connect(d);
}
const LEADS = {
  flute: (s, d, t, f, l) => hold(s, d, t, f, l * 0.94, 0.2, [['sine', 1, 1], ['triangle', 2, 0.16]], { vib: 18, att: 0.03 }),
  accordeon: (s, d, t, f, l) => hold(s, d, t, f, l * 0.8, 0.085, [['sawtooth', 1, 0.6, -7], ['sawtooth', 1, 0.6, 7], ['square', 0.5, 0.25]], { cut: 2600 }),
  marimba: (s, d, t, f) => { s.tone({ f0: f, dur: 0.38, vol: 0.3, when: t, dest: d }); s.tone({ f0: f * 4, dur: 0.07, vol: 0.09, when: t, dest: d }); },
  banjo: (s, d, t, f) => { s.tone({ type: 'sawtooth', f0: f, dur: 0.24, vol: 0.17, when: t, dest: d, attack: 0.002, filter: { type: 'lowpass', freq: 3200, q: 2 } }); s.tone({ type: 'triangle', f0: f * 2, dur: 0.1, vol: 0.06, when: t, dest: d, attack: 0.002 }); },
  synthe: (s, d, t, f, l) => hold(s, d, t, f, Math.max(0.12, l * 0.8), 0.09, [['square', 1, 0.6], ['sawtooth', 1, 0.6, 9]], { cut: 2200, env: 2200 }),
  guitare: (s, d, t, f, l) => hold(s, d, t, f, Math.max(0.14, l * 0.9), 0.085, [['sawtooth', 1, 0.7, -4], ['triangle', 1, 0.8, 4]], { cut: 2400, env: 2600, vib: 14, att: 0.004 }),
  trompette: (s, d, t, f, l) => hold(s, d, t, f, Math.max(0.13, l * 0.82), 0.1, [['sawtooth', 1, 0.8, -3], ['sawtooth', 1, 0.5, 6]], { cut: 2500, env: 700, vib: 12, att: 0.025 }),
  boite: (s, d, t, f) => { s.tone({ f0: f, dur: 1.1, vol: 0.2, when: t, dest: d, attack: 0.002 }); s.tone({ f0: f * 3, dur: 0.35, vol: 0.045, when: t, dest: d, attack: 0.002 }); },
};
const kick = (s, d, t, v = 0.5) => s.tone({ f0: 140, f1: 45, dur: 0.17, vol: v, when: t, dest: d });
const snare = (s, d, t, v = 0.16) => { s.noise({ dur: 0.11, vol: v, f0: 1900, q: 0.8, when: t, dest: d }); s.tone({ type: 'triangle', f0: 210, f1: 150, dur: 0.07, vol: v * 0.7, when: t, dest: d }); };
const hat = (s, d, t, v = 0.06, dur = 0.035) => s.noise({ dur, vol: v, type: 'highpass', f0: 7500, when: t, dest: d });
const clap = (s, d, t, v = 0.2) => { for (const k of [0, 0.012, 0.024]) s.noise({ dur: k ? 0.09 : 0.02, vol: v, f0: 1300, q: 1.2, when: t + k, dest: d }); };
const wood = (s, d, t, f = 900, v = 0.13) => s.tone({ f0: f, f1: f * 0.85, dur: 0.05, vol: v, when: t, dest: d, attack: 0.001 });
const bass = (s, d, t, m, dur = 0.24, v = 0.34) => { s.tone({ type: 'triangle', f0: mf(m), dur, vol: v, when: t, dest: d }); s.tone({ type: 'sawtooth', f0: mf(m), dur: dur * 0.7, vol: v * 0.3, when: t, dest: d, filter: { type: 'lowpass', freq: 480 } }); };
const chord = (s, d, t, ch, k, v = 0.035, dur = 0.14, type = 'triangle') => ch.forEach(n => s.tone({ type, f0: mf(60 + k + n - (n > 11 ? 12 : 0)), dur, vol: v, when: t, dest: d, filter: { type: 'lowpass', freq: 2600 } }));

// accompagnement : q = croche dans la mesure (0 à 7), r = basse de l'accord, five = sa quinte
const BEATS = {
  marche(s, d, t, q, ch, k, r, five) { if (q % 4 === 0) { kick(s, d, t, 0.4); bass(s, d, t, q ? five : r); } if (q % 4 === 2) { snare(s, d, t, 0.13); chord(s, d, t, ch, k, 0.06); } if (q === 7) snare(s, d, t, 0.06); hat(s, d, t, q % 2 ? 0.03 : 0.05); },
  polka(s, d, t, q, ch, k, r, five) { if (q % 4 === 0) { kick(s, d, t, 0.38); bass(s, d, t, q ? five : r, 0.2, 0.38); } if (q % 4 === 2) { chord(s, d, t, ch, k, 0.05, 0.11, 'sawtooth'); hat(s, d, t, 0.1, 0.05); clap(s, d, t, 0.08); } },
  calypso(s, d, t, q, ch, k, r, five) { if (q === 0 || q === 4) kick(s, d, t, 0.38); if (q === 0 || q === 3 || q === 6) bass(s, d, t, q === 3 ? five : q === 6 ? r + 12 : r, 0.22); if (q === 2 || q === 5 || q === 7) chord(s, d, t, ch, k, 0.05, 0.1); if ([0, 3, 6].includes(q)) wood(s, d, t, 1150); if (q === 2 || q === 4) wood(s, d, t, 860, 0.1); hat(s, d, t, q % 2 ? 0.07 : 0.03, 0.05); },
  village(s, d, t, q, ch, k, r, five) { if (q % 4 === 0) { kick(s, d, t, 0.45); bass(s, d, t, q ? five : r); } if (q % 4 === 2) { clap(s, d, t, 0.17); chord(s, d, t, ch, k, 0.05, 0.12, 'sawtooth'); } if (q % 2) wood(s, d, t, 700, 0.05); },
  disco(s, d, t, q, ch, k, r) { if (q % 2 === 0) kick(s, d, t, 0.5); else hat(s, d, t, 0.12, 0.07); if (q % 4 === 2) clap(s, d, t, 0.2); bass(s, d, t, q % 2 ? r + 12 : r, 0.15, 0.32); if (q === 1 || q === 3 || q === 6) chord(s, d, t, ch, k, 0.05, 0.12, 'sawtooth'); },
  rock(s, d, t, q, ch, k, r, five) { if (q === 0 || q === 3 || q === 4) kick(s, d, t, 0.48); if (q % 4 === 2) snare(s, d, t, 0.22); hat(s, d, t, 0.07); bass(s, d, t, q === 6 ? five : q === 7 ? five + 2 : r, 0.16, 0.32); if (q % 2) chord(s, d, t, ch, k, 0.04, 0.09, 'sawtooth'); },
  samba(s, d, t, q, ch, k, r, five) { if (q % 4 === 0) kick(s, d, t, 0.36); if (q % 4 === 3) kick(s, d, t, 0.26); if (q % 4 === 2) { kick(s, d, t, 0.55); snare(s, d, t, 0.1); } hat(s, d, t, q % 2 ? 0.09 : 0.05, 0.05); if (q === 0 || q === 3 || q === 4 || q === 7) bass(s, d, t, q > 2 && q < 7 ? five : r, 0.18); if (q === 1 || q === 3 || q === 6) { chord(s, d, t, ch, k, 0.05, 0.1); wood(s, d, t, q === 3 ? 640 : 960, 0.14); } },
  doux(s, d, t, q, ch, k, r, five) { if (q % 4 === 0) bass(s, d, t, q ? five : r, 0.4, 0.26); if (q % 2 === 0) wood(s, d, t, q % 4 ? 1000 : 760, 0.05); s.tone({ f0: mf(60 + k + ch[[0, 1, 2, 1][q % 4]]), dur: 0.3, vol: 0.055, when: t, dest: d }); if (q % 4 === 2) hat(s, d, t, 0.03); },
};

// Lance l'air d'un jeu. Rappelé avec le même air (jeu de la statue), il reprend à la mesure où il s'était arrêté.
export function startTune(sound, id, { delay = 0.06 } = {}) {
  if (!sound.ctx) return;
  sound.stopMusic();
  const T = TUNES[id] || TUNES.map, P = parse(TUNES[id] ? id : 'map'), c = sound.ctx, g = c.createGain();
  g.gain.value = T.vol; g.connect(sound.master); sound.musicGain = g; sound.musicVol = T.vol;
  const same = sound.tune?.id === id && delay < 0.5, st = sound.tune = { id, step: same ? Math.floor(sound.tune.step / 8) * 8 : 0 }, spb = 30 / T.bpm;
  let next = c.currentTime + delay;
  const one = (n, t) => {
    // A A B A ; un tour sur deux est joué un ton plus haut, avec une deuxième voix
    const sec = Math.floor(n / 64), form = 'aaba'[sec % 4], lap = Math.floor(sec / 4) % 2, p = P[form], i = n % 64, q = i % 8, k = (T.down ? T.key - 12 : T.key) + lap * 2, ch = p.ch[Math.floor(i / 8)];
    let r = 36 + ((ch[0] + T.key + lap * 2) % 12); if (r < 40) r += 12;
    BEATS[T.beat](sound, g, t, q, ch, (T.key + lap * 2) % 12 - (T.key > 6 ? 12 : 0), r, r + 7);
    const m = p.mel[i]; if (!m) return;
    LEADS[T.lead](sound, g, t, mf(m.n + k), m.len * spb);
    if ((sec % 4 === 1 || sec % 4 === 3) && m.len > 1) { const lo = ch.map(x => 60 + x).flatMap(x => [x, x + 12]).filter(x => x < m.n - 2).pop(); if (lo) sound.tone({ type: 'triangle', f0: mf(lo + k), dur: Math.min(0.5, m.len * spb), vol: 0.07, when: t, dest: g }); }
    if (form === 'b' && T.lead !== 'boite') sound.tone({ f0: mf(m.n + k + 12), dur: 0.18, vol: 0.035, when: t, dest: g });
  };
  sound.mTimer = setInterval(() => {
    if (next < c.currentTime - 0.5) next = c.currentTime + 0.05;   // onglet resté en arrière-plan
    while (next < c.currentTime + 0.15) { one(st.step, next + (T.swing && st.step % 2 ? spb * T.swing : 0)); st.step++; next += spb; }
  }, 25);
}
