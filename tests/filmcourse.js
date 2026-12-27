// Fabrique tests/films-course.json : un personnage 3D court sur place devant la vraie détection (console : JSON.stringify(await (await import('/tests/filmcourse.js')).films())).
import { wait } from './salon.js';
export const POINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const VUES = { loin: { dist: 3.4, look: 0.95 }, moyen: { dist: 2.4, look: 1 }, pres: { dist: 1.75, look: 1.15, high: 1.25 }, haut: { dist: 2.5, high: 1.7, look: 0.85 }, enfant: { dist: 2.1, look: 0.75, size: 0.65 } };
export async function films(vues = Object.keys(VUES), secs = 6) {
  const CB = window.CB, out = [];
  const L = [['talons', 3], ['genoux', 3], ['pas', 3.2], ['talons', 4.2], ['pas', 2.2], ['attend', 0], ['jambes', 3]];
  for (const v of vues) for (const [style, hz] of L) {
    const { size = 1, ...o } = VUES[v], ph = 1, pose = style === 'attend' ? CB.pose0.attend : t => (t < ph ? CB.pose0.attend(t) : t > secs - 1 ? CB.pose0.debout() : CB.jog(t - ph, { hz, style: style === 'jambes' ? 'talons' : style, arms: style === 'jambes' ? 0 : 1 }));
    const f = await CB.filmRoom([{ who: 'leo', size, pose }], { secs, fps: 24, ...o }); let last = null;
    out.push({ vue: v, style, hz, de: ph, a: secs - 1, frames: f.frames.map(q => { last = q.pts || last; return last ? POINTS.flatMap(i => last[i].map(n => Math.round(n * 1000))) : null; }) }); await wait(0);
  }
  return out;
}
