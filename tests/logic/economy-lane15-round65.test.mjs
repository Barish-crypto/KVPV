/* Làn 15 vòng 65: plannerHints cho planner làn 21 + họ Coin.
 *   node --test tests/logic/economy-lane15-round65.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('status exposes planner economy constraints', () => {
  const src = fs.readFileSync(path.join(ROOT,
    'esm/modules/00-spending-policy.mjs'), 'utf8');
  assert.match(src, /plannerHints=\{allowKNB:false,trialSweepKNB:true,freeClaimOnly:true/);
  assert.match(src, /dayResetHour:5/);
});
