/* Làn 9 vòng 127 (tình huống): timeMs/attackWindow tràn.
 *   node --test tests/logic/infra-lane9-round127.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('time accumulators bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /active\.attackWindowMs\+=delta;/);
});
