/* Làn 9 vòng 114 (tình huống): combat-metrics counters tràn.
 *   node --test tests/logic/infra-lane9-round114.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('combat metrics counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /(row|r|brow|active)\.[a-zA-Z]+\+\+/);
});
