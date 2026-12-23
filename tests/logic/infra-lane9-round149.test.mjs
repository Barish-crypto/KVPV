/* Làn 9 vòng 149 (tình huống): insideAgeMs âm.
 *   node --test tests/logic/infra-lane9-round149.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('insideAgeMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-thienquan-scope.mjs'), 'utf8');
  assert.doesNotMatch(src, /insideAgeMs:insideMap\?stamp-insideAt:null,/);
});
