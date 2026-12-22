/* Làn 9 vòng 136 (tình huống): groupTotals tràn.
 *   node --test tests/logic/infra-lane9-round136.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('groupTotals bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /t\.matchedDamage\+=r\.matchedDamage;/);
});
