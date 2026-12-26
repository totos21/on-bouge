// Jeu 4 : La fête de la forêt — danser quand la musique joue, faire la statue quand elle s'arrête.
import { GameScene } from './base.js';
import { gameById } from '../games.js';
import { drawEmoji, drawEmojiDepth, label } from '../draw.js';
import { rand, pick } from '../fx.js';
import { startTune } from '../tunes.js';

const ROUNDS = 6;

export class StatueScene extends GameScene {
  constructor(app) { super(app, gameById('statue')); this.host = 'lapine'; this.coach = false; this.ownMusic = true; }

  start() {
    this.round = 0; this.phase = 'intro'; this.pt = 0; this.phaseLen = 5.5;
    this.noteCool = 0; this.moved = 0; this.caught = false; this.lights = Array.from({ length: 6 }, (_, i) => ({ a: i, c: ['#FF5F6D', '#FFC93C', '#6CC36C', '#4CC9F0', '#B98AF0', '#FF9A3D'][i] }));
    this.buddies[1].kind = 'lapine';
    this.app.say('statue_intro');
  }
  exit() { super.exit(); }
  onPause() { if (this.phase === 'dance') this.app.sound.stopMusic(); }
  onResume() { if (this.phase === 'dance') startTune(this.app.sound, 'statue'); }

  progress() { return Math.min(1, this.round / ROUNDS); }
  isDone() { return this.round >= ROUNDS; }

  motion() {
    const b = this.app.body;
    if (b.present) return b.motion;
    const m = b.hitters.find(h => h.mouse);
    return m ? m.speed / 250 : 0;
  }

  setPhase(p, len) { this.phase = p; this.pt = 0; this.phaseLen = len; }

  step(dt) {
    const app = this.app;
    this.pt += dt;
    const m = this.motion();
    if (this.phase === 'intro') {
      if (this.pt > this.phaseLen) { this.setPhase('dance', rand(6, 10)); startTune(app.sound, 'statue'); app.say('statue_dance'); this.buddies.forEach(b => { b.frozen = false; b.setBase('dance'); }); }
    } else if (this.phase === 'dance') {
      this.noteCool -= dt;
      if (m > 0.8 && this.noteCool <= 0) {
        this.noteCool = 0.18;
        for (const h of app.body.hands()) app.fx.burst(h.x, h.y, { n: 1, emoji: ['🎵', '🎶', '✨'], speed: 120, gravity: -150, size: 12, life: 1.4, grow: 2.2 });
      }
      if (this.pt > 3 && Math.random() < dt * 0.15) app.say(Math.random() < 0.35 ? 'hype_' + this.buddies[Math.floor(Math.random() * this.buddies.length)].kind : 'statue_dancing', { key: 'dance', gap: 4, interrupt: false });
      if (this.pt > this.phaseLen) {
        this.setPhase('freeze', 3.8);
        app.sound.stopMusic(); app.sound.freeze();
        app.say('statue_freeze');
        this.moved = 0; this.caught = false;
        this.buddies.forEach(b => { b.setBase('freeze'); b.action = 'freeze'; b.frozen = true; });
      }
    } else if (this.phase === 'freeze') {
      if (this.pt > 0.9 && !this.caught) {
        this.moved = m > 1.1 ? this.moved + dt : Math.max(0, this.moved - dt * 0.5);
        if (this.moved > 0.35) {
          this.caught = true;
          app.sound.giggle();
          app.say('statue_caught');
          const b = this.buddy('lapine'); b.frozen = false; b.do('cheer', 1.5); b.talk("Je t'ai vu !", 2);
        }
      }
      if (this.pt > this.phaseLen) {
        this.round++;
        if (!this.caught) {
          this.score++;
          app.sound.fanfare();
          app.say('statue_held');
          app.fx.confetti(app.W, app.H, 60);
        }
        this.buddies.forEach(b => { b.frozen = false; b.setBase('idle'); b.do('jump', 1.2); });
        this.setPhase('pause', 2.2);
      }
    } else if (this.phase === 'pause') {
      if (this.pt > this.phaseLen && this.round < ROUNDS) {
        this.setPhase('dance', rand(6, 10)); startTune(app.sound, 'statue'); app.say('statue_again');
        this.buddies.forEach(b => b.setBase('dance'));
      }
    }
  }

  render(ctx) {
    const { W, H } = this.app;
    if (this.phase === 'dance') {
      // projecteurs de fête
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const l of this.lights) {
        const a = this.t * 0.9 + l.a, x = W / 2 + Math.cos(a) * W * 0.35, y = H * 0.45 + Math.sin(a * 1.3) * H * 0.25;
        const g = ctx.createRadialGradient(x, y, 0, x, y, H * 0.3);
        g.addColorStop(0, l.c + '55'); g.addColorStop(1, l.c + '00');
        ctx.fillStyle = g; ctx.fillRect(x - H * 0.3, y - H * 0.3, H * 0.6, H * 0.6);
      }
      ctx.restore();
    }
  }

  renderTop(ctx) {
    const { W, H } = this.app;
    if (this.phase === 'freeze') {
      ctx.fillStyle = 'rgba(180,230,255,.22)'; ctx.fillRect(0, 0, W, H);
      // flocons en 2 couches : petits et lents au loin, gros et rapides tout près
      for (let i = 0; i < 12; i++) {
        const x = (i / 12) * W + 30, y = ((this.t * 25 + i * 97) % (H + 60)) - 30;
        drawEmoji(ctx, '❄️', x, y, H * 0.03, this.t + i, 0.6);
      }
      for (let i = 0; i < 5; i++) {
        const x = (i / 5) * W + 80 + Math.sin(this.t + i) * 30, y = ((this.t * 110 + i * 211) % (H + 160)) - 80;
        drawEmojiDepth(ctx, '❄️', x, y, H * 0.1, this.t * 0.7 + i, 0.85);
      }
      const k = Math.min(1, this.pt / 0.3);
      label(ctx, this.caught ? 'Hi hi !' : 'STATUE !', W / 2, H * 0.22, H * 0.13 * (0.6 + 0.4 * k), { color: this.caught ? '#FF8FB1' : '#fff', stroke: '#2a6fb0' });
    } else if (this.phase === 'dance') {
      label(ctx, 'Danse !', W / 2, H * 0.22, H * 0.1 * (1 + Math.sin(this.t * 8) * 0.05), { color: '#FFD23F' });
      // jauge d'énergie
      const m = Math.min(1, this.motion() / 2.5), x = W * 0.35, w = W * 0.3, y = H * 0.3;
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
      ctx.fillStyle = '#FF5F6D'; ctx.beginPath(); ctx.roundRect(x, y, Math.max(18, w * m), 18, 9); ctx.fill();
    } else if (this.phase === 'pause' && !this.caught) {
      drawEmoji(ctx, '🗿', W / 2, H * 0.25, H * 0.15, Math.sin(this.t * 4) * 0.1);
    }
  }
}
