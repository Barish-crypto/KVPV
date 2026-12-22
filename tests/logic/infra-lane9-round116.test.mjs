/* Làn 9 vòng 116 (tình huống): damage khổng lồ làm DPS Infinity.
 *   node --test tests/logic/infra-lane9-round116.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('burst damage capped', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /matchedDamage\+=damage;/);
});
