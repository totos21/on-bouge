import test from 'node:test'; import assert from 'node:assert/strict';
import { rack, throwBall, stepSim, settled, scoreCard, marks } from '../js/teens/bowlingCore.js';
const play = (o) => { const p = rack(), b = throwBall(o); for (let t = 0; t < 9 && !settled(b, p); t += 1 / 60) stepSim(b, p, 1 / 60); return p.filter(x => x.down).length; };
test('calcul des points', () => {
  assert.equal(scoreCard(Array(12).fill(10)).total, 300);
  assert.equal(scoreCard(Array(21).fill(5)).total, 150);
  assert.equal(scoreCard(Array(20).fill(4)).total, 80);
  assert.equal(scoreCard([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1]).total, 167);
  const c = scoreCard([10, 3]); assert.equal(c.frames[0].total, null); assert.equal(c.cur, 1); assert.equal(c.standing, 7);
  assert.equal(scoreCard([...Array(18).fill(0), 10]).standing, 10); assert.equal(scoreCard([...Array(18).fill(0), 10, 4]).standing, 6);
  assert.equal(scoreCard([...Array(18).fill(0), 4, 6]).over, false); assert.equal(scoreCard([...Array(18).fill(0), 4, 5]).over, true);
  assert.deepEqual(marks({ rolls: [10, 4, 6] }), ['X', '4', '/']); assert.deepEqual(marks({ rolls: [0, 10] }), ['–', '/']);
});
test('la physique donne des résultats crédibles', () => {
  const res = []; for (let x = -0.4; x <= 0.401; x += 0.04) res.push(play({ x, power: 0.7 }));
  console.log('quilles selon la position :', res.join(' '));
  assert.ok(res.includes(10), 'un strike doit être possible'); const avg = (a) => a.reduce((x, y) => x + y) / a.length; assert.ok(avg(res.slice(7, 14)) > avg([...res.slice(0, 5), ...res.slice(-5)]) + 1, 'viser le centre rapporte plus');
  assert.equal(play({ x: 0.4, dir: 1, power: 0.5 }), 0);
  assert.ok(res.reduce((a, b) => a + b) / res.length > 4);
});
