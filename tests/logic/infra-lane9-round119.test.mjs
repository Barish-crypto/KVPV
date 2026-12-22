/* Làn 9 vòng 119 (tình huống): burst counters tràn.
 *   node --test tests/logic/infra-lane9-round119.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('burst counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /active\.burst\.(casts\+\+|matchedDamage\+=amount)/);
});
