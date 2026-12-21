/* Lane 18 PvP round 306: Flush marry only.
 *   node --test tests/logic/pvp-lane18-round306.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('flush only in marry arena', () => {
  for (const f of ['71-kiem-khieu.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /FlushMarryArenaChallengeList/, f);
  }
});
