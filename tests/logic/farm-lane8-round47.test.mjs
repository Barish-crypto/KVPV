/* Lane 8 round 47 (2026-12-21): verdict in train diagnosis;
 * five verdict changes warn and expose verdictUnstable.
 *   node --test tests/logic/farm-lane8-round47.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('train diagnosis names verdict and instability', () => {
  assert.match(farm, /kết luận làn: '\+F\.verdictPrev/);
  assert.match(farm, /cảnh báo kết luận đổi '\+F\.verdictChanges\+' lần/);
});

test('verdictUnstable is exposed at five changes', () => {
  assert.match(farm, /verdictUnstable:\(S\.farm\.verdictChanges\|\|0\)>=5,/);
});
