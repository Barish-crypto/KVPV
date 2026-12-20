/* Lane 8 round 7 (2026-12-20): round 6 measured trainRatio/bestSpot,
 * round 7 acts on them and explains itself in one Vietnamese sentence.
 * Client check: modo.bin has autoFight x0 (no native common-scene farm),
 * so this policy is bot-owned; selectTar x341 is only target selection.
 *   node --test tests/logic/farm-lane8-round7.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('measured train ratio over 50% forces a long rest', () => {
  assert.match(farm, /const ratioOver=F\.trainMs>=360000&&\(F\.trainMs\+F\.restMs\)>0&&F\.trainMs\/\(F\.trainMs\+F\.restMs\)>0\.5;/);
  assert.match(farm, /const longRest=F\.rests%2===0\|\|ratioOver\|\|watchdogLong;/);
  assert.match(farm, /F\.restKind=watchdogLong\?'watchdog_long':ratioOver\?'ratio_long':longRest\?'long':'short';/);
});

test('bestSpot older than 30 minutes is forgotten', () => {
  assert.match(farm, /if\(A\.bestSpot&&now-A\.bestSpot\.at>1800000\)A\.bestSpot=null;/);
});

test('every farm state has a one-sentence Vietnamese diagnosis', () => {
  assert.match(farm, /function farmDiagnosis\(\)\{/);
  assert.match(farm, /beast_reward:'nhường Thần Thú Đảo còn quota thưởng'/);
  assert.match(farm, /daily:'nhường daily P1'/);
  assert.match(farm, /diagnosis:farmDiagnosis\(\),/);
});
