/* Lane 18 PvP round 106: *Hurt sweep — PvnHurtAward is Kiếm
 * Khiếu damage reward, 71 claims via reqHurtReward once-key.
 *   node --test tests/logic/pvp-lane18-round106.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('hurt sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /reqHurtReward\(row\[0\]\)/);
});
