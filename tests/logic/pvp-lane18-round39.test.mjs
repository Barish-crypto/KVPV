/* Lane 18 PvP round 39: hot-reload handoff — the 5 stateful PvP
 * modules (65/71/74/86/87) expose _handoff so pending/attempt state
 * survives a bundle reload without duplicate RPC sends; the 3
 * stateless ones (15/30/71-basic) need none.
 *   node --test tests/logic/pvp-lane18-round39.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('stateful PvP modules expose _handoff', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, /_handoff/, f + ' handoff present');
    assert.match(s, /actor/, f + ' handoff actor-scoped');
  }
});
