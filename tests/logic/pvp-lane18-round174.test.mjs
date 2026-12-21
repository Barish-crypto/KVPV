/* Lane 18 PvP round 174: VN timezone formatter h23.
 *   node --test tests/logic/pvp-lane18-round174.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('vn timezone', () => {
  for (const f of ['74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs']) {
    assert.match(fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /timeZone:'Asia\/Ho_Chi_Minh',hourCycle:'h23'/, f);
  }
});
