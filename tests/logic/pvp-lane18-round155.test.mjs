/* Lane 18 PvP round 155: actor guard owned()/waiting_actor.
 *   node --test tests/logic/pvp-lane18-round155.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('actor guard', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  assert.match(all, /waiting_actor/);
  assert.match(all, /owned\(\)/);
  assert.doesNotMatch(all, /__KVPV_OWN_ACTOR_ID='|__KVPV_OWN_ACTOR_ID="/);
});
