/* Lane 18 PvP round 153: 71 handoff attempts, 86 handoff day/
 * entry state, 74 handoff queue/claim state.
 *   node --test tests/logic/pvp-lane18-round153.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
test('handoff state complete', () => {
  assert.match(read('71-kiem-khieu.mjs'), /attempts:\{\.\.\.attempts\}/);
  assert.match(read('86-tien-duyen-dai-chien.mjs'),
    /doneDay:S\.doneDay,wasInBoss:S\.wasInBoss/);
  assert.match(read('74-tien-ton-native-auto.mjs'),
    /queueBackoffUntil:S\.queueBackoffUntil/);
});
