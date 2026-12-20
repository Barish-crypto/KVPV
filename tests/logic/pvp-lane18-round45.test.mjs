/* Lane 18 PvP round 45: event clocks are pinned to
 * Asia/Ho_Chi_Minh in both 74 and 86, so windows fire at Vietnam
 * time regardless of tab/machine timezone.
 *   node --test tests/logic/pvp-lane18-round45.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('74/86 clocks fixed to Asia/Ho_Chi_Minh', () => {
  for (const f of ['74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, /timeZone:'Asia\/Ho_Chi_Minh'/, f);
    assert.doesNotMatch(s, /getTimezoneOffset/, f + ' no local-tz math');
  }
});
