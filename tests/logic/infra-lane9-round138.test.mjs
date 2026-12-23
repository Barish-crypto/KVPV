/* Làn 9 vòng 138 (tình huống): rolling map tràn.
 *   node --test tests/logic/infra-lane9-round138.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('rolling map bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /rolling\.set\(e\.id,\(rolling\.get\(e\.id\)\|\|0\)\+e\.damage\);/);
});
