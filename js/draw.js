// Outils de dessin : emojis, textes, étoiles, et les trois copains (Pistache, Caramel, Lila).
export const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
export const TITLE_FONT = '"Segoe UI Black","Arial Rounded MT Bold","Trebuchet MS",sans-serif';

const spriteCache = new Map();
export function emojiSprite(ch, size) {
  const s = size <= 48 ? 48 : size <= 96 ? 96 : size <= 192 ? 192 : 320;
  const key = ch + '|' + s;
  let c = spriteCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = Math.ceil(s * 1.3);
    c.s = s;
    const g = c.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${s}px ${EMOJI_FONT}`;
    g.fillText(ch, c.width / 2, c.height / 2 + s * 0.06);
    spriteCache.set(key, c);
  }
  return c;
}

export function drawEmoji(ctx, ch, x, y, size, rot = 0, alpha = 1, sx = 1, sy = 1) {
  const c = emojiSprite(ch, size);
  const w = c.width * size / c.s;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  ctx.drawImage(c, -w / 2, -w / 2, w, w);
  ctx.restore();
}

// Emoji avec une ombre portée : plus il est gros (proche), plus l'ombre est décalée -> relief
export function drawEmojiDepth(ctx, ch, x, y, size, rot = 0, alpha = 1) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,40,.45)';
  ctx.shadowBlur = size * 0.18;
  ctx.shadowOffsetX = size * 0.06;
  ctx.shadowOffsetY = size * 0.14;
  drawEmoji(ctx, ch, x, y, size, rot, alpha);
  ctx.restore();
}

export function label(ctx, text, x, y, size, { color = '#fff', stroke = '#3a2a5a', align = 'center', base = 'middle', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `900 ${size}px ${TITLE_FONT}`;
  ctx.textAlign = align; ctx.textBaseline = base;
  ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size * 0.2; ctx.strokeText(text, x, y); }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
  ctx.restore();
}

export function starPath(ctx, x, y, r, rot = 0, inner = 0.5) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

export function drawStar(ctx, x, y, r, { fill = '#FFD23F', stroke = '#E08E00', rot = 0, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  starPath(ctx, x, y, r, rot);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = r * 0.12; ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}

export function bubble(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

// Bulle de dialogue au-dessus d'un personnage
export function speech(ctx, text, x, y, size) {
  ctx.save();
  ctx.font = `900 ${size}px ${TITLE_FONT}`;
  const w = ctx.measureText(text).width + size * 1.2, h = size * 1.7;
  const bx = Math.max(10, Math.min(ctx.canvas.clientWidth - w - 10, x - w / 2)), by = y - h - size * 0.6;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3a2a5a'; ctx.lineWidth = size * 0.12;
  ctx.beginPath(); ctx.roundRect(bx, by, w, h, h / 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - size * 0.4, by + h - 2); ctx.lineTo(x, by + h + size * 0.6); ctx.lineTo(x + size * 0.4, by + h - 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a2a5a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + h / 2 + 1);
  ctx.restore();
}

// ---------- Les copains ----------
export const BUDDY_NAMES = { chiot: 'Pistache', ourson: 'Caramel', lapine: 'Lila' };
const PAL = {
  chiot: { body: '#EDBE7E', dark: '#8C5A2B', belly: '#FFF1D6', scarf: '#6CC36C', ear: 'floppy', nose: '#3a2418' },
  ourson: { body: '#B8743C', dark: '#7A4520', belly: '#F2D3A8', scarf: '#FFC93C', ear: 'round', nose: '#3a2418' },
  lapine: { body: '#FBF6F9', dark: '#E2D2DD', belly: '#FFFFFF', scarf: '#B98AF0', ear: 'long', nose: '#FF8FB1', inner: '#FFB8CF' },
};

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// x,y = point entre les pieds ; s = hauteur totale
export function drawCharacter(ctx, kind, x, y, s, t, action = 'idle', flip = false) {
  const p = PAL[kind];
  let yOff = Math.sin(t * 2.4) * 0.008 * s, lean = 0, legH = 0.17 * s, squat = 0, mouthOpen = false, squint = false;
  let aL = 0.35 + Math.sin(t * 2) * 0.05, aR = 0.35 - Math.sin(t * 2) * 0.05;
  switch (action) {
    case 'wave': aR = 2.5 + Math.sin(t * 10) * 0.35; mouthOpen = true; break;
    case 'jump': case 'cheer': {
      const k = action === 'jump' ? 0.22 : 0.12;
      yOff = -Math.abs(Math.sin(t * 6)) * k * s; aL = aR = 2.6 + Math.sin(t * 12) * 0.2; mouthOpen = true; break;
    }
    case 'squat': squat = 0.07 * s; legH = 0.1 * s; aL = aR = 1.3; mouthOpen = true; break;
    case 'armsUp': aL = aR = 2.95; mouthOpen = true; break;
    case 'wide': aL = aR = 1.6 + Math.sin(t * 12) * 0.3; mouthOpen = true; break;
    case 'clap': { const c = Math.abs(Math.sin(t * 7)); aL = aR = 1.2 + c * 0.6; mouthOpen = true; break; }
    case 'dance': lean = Math.sin(t * 4) * 0.14; yOff = -Math.abs(Math.sin(t * 8)) * 0.04 * s; aL = 1.6 + Math.sin(t * 8) * 1.0; aR = 1.6 - Math.sin(t * 8) * 1.0; mouthOpen = true; break;
    case 'holdNose': aR = 2.7; squint = true; break;
    case 'freeze': aL = 2.3; aR = 1.1; yOff = 0; break;
  }
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(lean);
  ctx.translate(0, yOff);

  const hipY = -legH, bodyCY = hipY - 0.15 * s + squat * 0.3, shY = bodyCY - 0.12 * s;
  const headY = bodyCY - 0.37 * s, hr = 0.21 * s;

  // ombre
  ctx.save(); ctx.translate(0, -yOff); ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(0, 0, 0.17 * s, 0.035 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // jambes
  const lw = 0.09 * s;
  limb(ctx, -0.07 * s, hipY, -0.09 * s - squat * 0.8, -0.02 * s, lw, p.body);
  limb(ctx, 0.07 * s, hipY, 0.09 * s + squat * 0.8, -0.02 * s, lw, p.body);
  ctx.fillStyle = p.dark;
  ctx.beginPath(); ctx.ellipse(-0.1 * s - squat * 0.8, -0.01 * s, 0.065 * s, 0.035 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0.1 * s + squat * 0.8, -0.01 * s, 0.065 * s, 0.035 * s, 0, 0, Math.PI * 2); ctx.fill();

  // corps
  ctx.fillStyle = p.body;
  ctx.beginPath(); ctx.ellipse(0, bodyCY, 0.17 * s, 0.19 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.belly;
  ctx.beginPath(); ctx.ellipse(0, bodyCY + 0.03 * s, 0.11 * s, 0.13 * s, 0, 0, Math.PI * 2); ctx.fill();

  // bras
  const armLen = 0.17 * s, aw = 0.075 * s;
  const arm = (side, a) => {
    const sx = side * 0.13 * s, sy = shY + 0.03 * s;
    const ex = sx + side * Math.sin(a) * armLen, ey = sy + Math.cos(a) * armLen;
    limb(ctx, sx, sy, ex, ey, aw, p.body);
    ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(ex, ey, 0.045 * s, 0, Math.PI * 2); ctx.fill();
  };
  arm(-1, aL);

  // foulard
  if (kind !== 'lapine') {
    ctx.fillStyle = p.scarf;
    ctx.beginPath(); ctx.roundRect(-0.14 * s, shY - 0.045 * s, 0.28 * s, 0.07 * s, 0.035 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.04 * s, shY); ctx.lineTo(0.13 * s, shY + 0.1 * s); ctx.lineTo(0.02 * s, shY + 0.08 * s); ctx.closePath(); ctx.fill();
  }

  // oreilles derrière la tête
  if (p.ear === 'round') {
    for (const sd of [-1, 1]) {
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(sd * 0.15 * s, headY - 0.15 * s, 0.075 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.belly; ctx.beginPath(); ctx.arc(sd * 0.15 * s, headY - 0.15 * s, 0.04 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (p.ear === 'long') {
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(sd * 0.08 * s, headY - 0.17 * s);
      ctx.rotate(sd * (0.15 + Math.sin(t * 3 + sd) * 0.08));
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(0, -0.14 * s, 0.055 * s, 0.17 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.inner; ctx.beginPath(); ctx.ellipse(0, -0.13 * s, 0.028 * s, 0.13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // tête
  ctx.fillStyle = p.body;
  ctx.beginPath(); ctx.arc(0, headY, hr, 0, Math.PI * 2); ctx.fill();
  if (kind === 'lapine') { ctx.strokeStyle = p.dark; ctx.lineWidth = 0.01 * s; ctx.stroke(); }

  // museau
  if (kind !== 'lapine') {
    ctx.fillStyle = p.belly;
    ctx.beginPath(); ctx.ellipse(0, headY + 0.075 * s, 0.095 * s, 0.07 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // yeux
  ctx.fillStyle = '#2a1a12';
  for (const sd of [-1, 1]) {
    const ex = sd * 0.075 * s, ey = headY - 0.015 * s;
    if (squint) {
      ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 0.014 * s; ctx.lineCap = 'round';
      const k = -sd; // ">" à gauche, "<" à droite
      ctx.beginPath();
      ctx.moveTo(ex - k * 0.025 * s, ey - 0.018 * s);
      ctx.lineTo(ex + k * 0.02 * s, ey);
      ctx.lineTo(ex - k * 0.025 * s, ey + 0.018 * s);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(ex, ey, 0.028 * s, 0.036 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.009 * s, ey - 0.012 * s, 0.01 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1a12';
    }
  }
  // joues
  ctx.fillStyle = 'rgba(255,120,150,.45)';
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 0.135 * s, headY + 0.06 * s, 0.03 * s, 0, Math.PI * 2); ctx.fill(); }
  // nez
  ctx.fillStyle = p.nose;
  ctx.beginPath(); ctx.ellipse(0, headY + 0.045 * s, kind === 'lapine' ? 0.022 * s : 0.036 * s, kind === 'lapine' ? 0.016 * s : 0.026 * s, 0, 0, Math.PI * 2); ctx.fill();
  // bouche
  const my = headY + 0.09 * s;
  if (mouthOpen) {
    ctx.fillStyle = '#6b2d2d';
    ctx.beginPath(); ctx.ellipse(0, my + 0.01 * s, 0.035 * s, 0.03 * s, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.ellipse(0, my + 0.028 * s, 0.02 * s, 0.012 * s, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 0.012 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-0.02 * s, my - 0.005 * s, 0.02 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(0.02 * s, my - 0.005 * s, 0.02 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  // moustaches de la lapine
  if (kind === 'lapine') {
    ctx.strokeStyle = '#c9b6c4'; ctx.lineWidth = 0.006 * s;
    for (const sd of [-1, 1]) for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 0.04 * s, headY + 0.05 * s); ctx.lineTo(sd * 0.16 * s, headY + 0.05 * s + k * 0.025 * s); ctx.stroke();
    }
    // nœud
    ctx.fillStyle = p.scarf;
    const bx = 0.12 * s, by = headY - 0.17 * s;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 0.07 * s, by - 0.04 * s); ctx.lineTo(bx - 0.06 * s, by + 0.05 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 0.07 * s, by - 0.05 * s); ctx.lineTo(bx + 0.07 * s, by + 0.04 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 0.022 * s, 0, Math.PI * 2); ctx.fill();
  }
  // oreilles tombantes du chiot (devant)
  if (p.ear === 'floppy') {
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(sd * 0.17 * s, headY - 0.1 * s);
      ctx.rotate(sd * (0.25 + Math.sin(t * 3) * 0.06));
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(0, 0.08 * s, 0.065 * s, 0.13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  arm(1, aR);
  ctx.restore();
}

export class Buddy {
  constructor(kind, x, y, size, flip = false) {
    this.kind = kind; this.x = x; this.y = y; this.size = size; this.flip = flip;
    this.t = Math.random() * 10; this.base = 'idle'; this.action = 'idle'; this.until = 0;
    this.say = null; this.sayUntil = 0; this.frozen = false;
  }
  do(action, dur = 1.2) { this.action = action; this.until = dur; }
  setBase(a) { this.base = a; if (this.until <= 0) this.action = a; }
  talk(text, dur = 1.8) { this.say = text; this.sayUntil = dur; }
  update(dt) {
    if (!this.frozen) this.t += dt;
    if (this.until > 0) { this.until -= dt; if (this.until <= 0) this.action = this.base; }
    if (this.sayUntil > 0) { this.sayUntil -= dt; if (this.sayUntil <= 0) this.say = null; }
  }
  draw(ctx) {
    drawCharacter(ctx, this.kind, this.x, this.y, this.size, this.t, this.action, this.flip);
    if (this.say) speech(ctx, this.say, this.x, this.y - this.size * 1.02, Math.max(18, this.size * 0.11));
  }
}
