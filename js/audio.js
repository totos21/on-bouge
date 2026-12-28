// Sons synthétisés (aucun fichier audio) + voix des personnages.
export class Sound {
  constructor() { this.ctx = null; this.volume = 0.8; this.musicGain = null; this.mTimer = null; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }

  tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.2, vol = 0.3, at = 0, when = null, attack = 0.005, dest = null, vibrato = 0, vibratoRate = 0, filter = null }) {
    if (!this.ctx) return;
    const c = this.ctx, t = when ?? c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (vibrato) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = vibratoRate; lg.gain.value = vibrato;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = o;
    if (filter) {
      const f = c.createBiquadFilter(); f.type = filter.type; f.frequency.value = filter.freq; f.Q.value = filter.q ?? 1;
      o.connect(f); last = f;
    }
    last.connect(g); g.connect(dest || this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.3, type = 'bandpass', f0 = 1000, f1 = null, q = 1, at = 0, when = null, dest = null }) {
    if (!this.ctx) return;
    const c = this.ctx, t = when ?? c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  // ---- Effets ----
  pop(p = 1) {
    this.tone({ type: 'sine', f0: 900 * p, f1: 260 * p, dur: 0.13, vol: 0.4 });
    this.noise({ dur: 0.04, vol: 0.25, type: 'highpass', f0: 2500 });
  }
  splat() {
    this.noise({ dur: 0.28, vol: 0.55, type: 'lowpass', f0: 1600, f1: 250 });
    this.tone({ type: 'sine', f0: 220, f1: 60, dur: 0.18, vol: 0.35 });
  }
  whoosh() { this.noise({ dur: 0.25, vol: 0.22, type: 'bandpass', f0: 500, f1: 3000, q: 2 }); }
  boing() { this.tone({ type: 'triangle', f0: 160, f1: 620, dur: 0.35, vol: 0.4, vibrato: 25, vibratoRate: 14 }); }
  prout() {
    this.tone({ type: 'sawtooth', f0: 130, f1: 65, dur: 0.6, vol: 0.45, vibrato: 22, vibratoRate: 26, filter: { type: 'lowpass', freq: 650, q: 4 } });
    this.noise({ dur: 0.5, vol: 0.12, type: 'lowpass', f0: 400 });
  }
  sparkle() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 0.25, vol: 0.18, at: i * 0.06 })); }
  star() { this.tone({ type: 'triangle', f0: 1568, f1: 2349, dur: 0.3, vol: 0.28 }); this.tone({ type: 'sine', f0: 3136, dur: 0.4, vol: 0.08, at: 0.05 }); }
  fanfare() {
    [523, 659, 784].forEach((f, i) => this.tone({ type: 'square', f0: f, dur: 0.16, vol: 0.08, at: i * 0.13, filter: { type: 'lowpass', freq: 2500 } }));
    [523, 659, 784, 1047].forEach(f => this.tone({ type: 'triangle', f0: f, dur: 0.7, vol: 0.12, at: 0.4 }));
  }
  tick(p = 1) { this.tone({ type: 'sine', f0: 700 * p, dur: 0.05, vol: 0.18 }); }
  freeze() {
    this.tone({ type: 'sine', f0: 1400, f1: 300, dur: 0.35, vol: 0.3 });
    this.tone({ type: 'triangle', f0: 2093, dur: 0.7, vol: 0.15, at: 0.3 });
    this.tone({ type: 'triangle', f0: 2637, dur: 0.7, vol: 0.1, at: 0.38 });
  }
  giggle() { [760, 880, 760, 940, 800].forEach((f, i) => this.tone({ type: 'triangle', f0: f, f1: f * 0.85, dur: 0.09, vol: 0.25, at: i * 0.1, vibrato: 30, vibratoRate: 30 })); }
  zap(p = 1) {
    this.tone({ type: 'triangle', f0: 900 * p, f1: 2400 * p, dur: 0.18, vol: 0.25 });
    this.tone({ type: 'sine', f0: 1800 * p, f1: 3200 * p, dur: 0.25, vol: 0.1, at: 0.05 });
  }
  saber() {
    this.tone({ type: 'sawtooth', f0: 85, f1: 150, dur: 0.28, vol: 0.18, filter: { type: 'lowpass', freq: 700, q: 3 } });
    this.noise({ dur: 0.22, vol: 0.12, type: 'bandpass', f0: 300, f1: 1500, q: 3 });
  }
  coin() {
    this.tone({ type: 'square', f0: 988, dur: 0.08, vol: 0.1, filter: { type: 'lowpass', freq: 3000 } });
    this.tone({ type: 'square', f0: 1319, dur: 0.22, vol: 0.1, at: 0.08, filter: { type: 'lowpass', freq: 3000 } });
  }
  pouf() {
    this.noise({ dur: 0.3, vol: 0.4, type: 'lowpass', f0: 900, f1: 200 });
    this.tone({ type: 'sine', f0: 300, f1: 120, dur: 0.2, vol: 0.25 });
  }
  croak() { this.tone({ type: 'sawtooth', f0: 110, f1: 90, dur: 0.25, vol: 0.3, vibrato: 30, vibratoRate: 40, filter: { type: 'lowpass', freq: 900, q: 6 } }); }

  // ---- Musique : lancée par js/tunes.js (Petits) et js/teens/beat.js (Grands) ----
  // baisse la musique pendant qu'un personnage parle
  duck(dur) {
    const g = this.musicGain;
    if (!g) return;
    const t = this.ctx.currentTime, v = this.musicVol || 0.5;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(v * 0.35, t + 0.15); g.gain.setValueAtTime(v * 0.35, t + dur); g.gain.linearRampToValueAtTime(v, t + dur + 0.4);
  }
  stopMusic() {
    if (this.mTimer) { clearInterval(this.mTimer); this.mTimer = null; }
    if (this.musicGain) {
      const g = this.musicGain, t = this.ctx.currentTime;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.04);
      setTimeout(() => g.disconnect(), 400);
      this.musicGain = null;
    }
  }
}

// Voix : on joue les vraies voix enregistrées (dossier voix/, créées par « Créer les voix.bat » avec VoiceStudio).
// Une phrase sans enregistrement est lue par la voix de l'ordinateur, réglée selon le personnage.
export class Voice {
  constructor(sound, speakers = {}) {
    this.sound = sound; this.speakers = speakers;
    this.enabled = true; this.voice = null; this.last = {};
    this.index = {}; this.cache = new Map(); this.src = null; this.token = 0; this.busyUntil = 0;
    fetch('voix/index.json', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : {})).then(j => { this.index = j || {}; this.preload(); }).catch(() => {});
    if ('speechSynthesis' in window) {
      this._pick();
      speechSynthesis.onvoiceschanged = () => this._pick();
    }
  }
  get recorded() { return Object.keys(this.index).length; }
  _pick() {
    const fr = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('fr'));
    // On préfère une voix installée sur le PC (le texte ne part pas sur Internet)
    const local = fr.filter(v => v.localService);
    const pool = local.length ? local : fr;
    const pref = ['Denise', 'Julie', 'Hortense', 'Eloise', 'Amelie', 'Amélie'];
    this.voice = pool.find(v => pref.some(p => v.name.includes(p))) || pool.find(v => v.lang.toLowerCase() === 'fr-fr') || pool[0] || null;
  }
  _buffer(file) {
    if (!this.cache.has(file)) {
      const p = fetch('voix/' + file).then(r => { if (!r.ok) throw new Error(file); return r.arrayBuffer(); })
        .then(b => this.sound.ctx.decodeAudioData(b));
      p.catch(() => this.cache.delete(file));
      this.cache.set(file, p);
    }
    return this.cache.get(file);
  }
  // décode tous les enregistrements à l'avance (dès que le son est débloqué) pour qu'ils partent sans délai
  preload() {
    if (!this.sound.ctx || this._preloading || !this.recorded) return;
    this._preloading = true;
    const files = [...new Set(Object.values(this.index))];
    const next = () => { const f = files.shift(); if (f) this._buffer(f).catch(() => {}).finally(next); };
    for (let i = 0; i < 4; i++) next();
  }
  isBusy() { return performance.now() / 1000 < this.busyUntil; }

  // who : chiot / ourson / lapine
  say(text, { who = 'chiot', interrupt = true, key = null, gap = 0 } = {}) {
    if (!this.enabled) return false;
    const now = performance.now() / 1000;
    if (!interrupt && now < this.busyUntil) return false;
    if (key) {
      if (this.last[key] && now - this.last[key] < gap) return false;
      this.last[key] = now;
    }
    this.stop();
    this.preload();
    const k = (t) => (who + '|' + t).normalize('NFC').toLowerCase().trim();   // même règle que creer_voix.py
    const file = this.index[k(text)];
    if (file && this.sound.ctx) {
      const tok = this.token, asked = now;
      this.busyUntil = now + 2;
      this._buffer(file).then(buf => {
        const t = performance.now() / 1000;
        if (tok !== this.token || t - asked > 1.5) return;      // une autre phrase est passée devant
        const c = this.sound.ctx, src = c.createBufferSource(), g = c.createGain();
        src.buffer = buf; g.gain.value = 1.25;
        src.connect(g); g.connect(this.sound.master); src.start();
        this.src = src; this.busyUntil = t + buf.duration;
        this.sound.duck(buf.duration);
      }).catch(() => { if (tok === this.token) this._robot(text, who); });
      return true;
    }
    this._robot(text, who);
    return true;
  }
  _robot(text, who) {
    if (!('speechSynthesis' in window)) return;
    const sp = this.speakers[who] || {};
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    if (this.voice) u.voice = this.voice;
    u.rate = 0.95 * (sp.rate || 1); u.pitch = Math.min(2, sp.pitch || 1.15);
    speechSynthesis.speak(u);
    const dur = 0.6 + text.length * 0.07; this.busyUntil = performance.now() / 1000 + dur; if (this.sound.ctx) this.sound.duck(dur);
  }
  stop() {
    this.token++;
    if (this.src) { try { this.src.stop(); } catch {} this.src = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.busyUntil = 0;
  }
}
