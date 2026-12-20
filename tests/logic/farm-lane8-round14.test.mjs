/* Lane 8 round 14 (2026-12-20): diagnosis names next boss ETA; watchdog
 * history decays when EXP flows; phu-van joins lane8 view.
 *   node --test tests/logic/farm-lane8-round14.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('train diagnosis names minutes to next boss', () => {
  assert.match(farm, /boss kế tiếp còn '\+Math\.ceil\(eta\/60000\)\+' phút/);
});

test('watchdog rests decay when EXP flows again', () => {
  assert.match(farm, /if\(gained>0&&F\.watchdogRests>0\)F\.watchdogRests--;/);
});

test('phu-van diagnosis joins the lane8 view', () => {
  assert.match(farm, /phuvan:W\.KVPV_PHUVAN_DIAGNOSIS\|\|null,bossAlignedRests:/);
});
