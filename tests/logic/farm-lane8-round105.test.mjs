/* Lane 8 round 105: summary.tqBusy combined TQ state.
 *   node --test tests/logic/farm-lane8-round105.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has tqBusy', () => {
  assert.match(farm, /tqBusy:Date\.now\(\)<Number\(W\.__KVPV_TQ_ENTRY_PENDING_UNTIL\|\|0\)\|\|Date\.now\(\)<Number\(W\.__KVPV_TQ_HOLD_UNTIL\|\|0\)\|\|W\.KVPV_FAR_SCOPE\?\.status\?\.\(\)\?\.inside===true,stallRisk:/);
});
