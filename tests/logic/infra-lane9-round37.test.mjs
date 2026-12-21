/* Làn 9 vòng 37: verifyStatus đếm pending không filter-alloc.
 *   node --test tests/logic/infra-lane9-round37.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('verifyStatus counts pending in place', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /pending:verify\.pending\.filter/);
  assert.match(src, /let pendingCount=0;/);
});
