/* Lane 8 round 98: summary.tqHold from 11 hold window.
 *   node --test tests/logic/farm-lane8-round98.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('summary has tqHold', () => {
  assert.match(farm, /tqHold:Date\.now\(\)<Number\(W\.__KVPV_TQ_HOLD_UNTIL\|\|0\),stallRisk:/);
  assert.match(tq, /W\.__KVPV_TQ_HOLD_UNTIL=Number\(autoVuot\.lastLiveAt\|\|0\)\+20000;/);
});
