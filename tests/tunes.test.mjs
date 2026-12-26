import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNES, parse } from '../js/tunes.js';
import { GAMES } from '../js/games.js';
import { PHRASES } from '../js/phrases.js';

test('musiques : un air par jeu des Petits, 8 mesures de 8 cases', () => {
  for (const id of ['map', ...GAMES.map(g => g.id)]) {
    assert.ok(TUNES[id], id);
    for (const p of ['a', 'b']) {
      const bars = TUNES[id][p][1].split('|').map(b => b.trim().split(/\s+/));
      assert.equal(bars.length, 8, id + p); for (const b of bars) assert.equal(b.length, 8, `${id} ${p} : ${b.join(' ')}`);
      const q = parse(id)[p]; assert.equal(q.ch.filter(Boolean).length, 8); assert.ok(q.mel.filter(Boolean).every(m => m.n >= 72 && m.n < 96 && m.len > 0));
    }
  }
});
test('phrases neutres : ni prénom ni féminin', () => {
  const all = Object.values(PHRASES.lines).flatMap(e => e.lines).join('\n');
  assert.doesNotMatch(all, /\{name\}|championne|princesse|exploratrice|géniale|\btu es (forte|passée|douce)|trop forte/i);
});
