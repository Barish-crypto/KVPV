/* Làn 9 vòng 63 (tình huống): planner ném lỗi mọi lần — circuit breaker sau 3 lần.
 *   node --test tests/logic/infra-lane9-round63.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner error circuit breaker', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /let plannerErrors = 0;/);
  assert.match(src, /if \(\+\+plannerErrors >= 3\) plannerReady = false;/);
});
