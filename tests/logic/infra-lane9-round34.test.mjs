/* Làn 9 vòng 34: observeCast không filter-alloc mỗi 1039.
 *   node --test tests/logic/infra-lane9-round34.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('observeCast counts matches without allocating', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.equal((src.match(/const matches=verify\.pending\.filter/g) ?? []).length, 0);
  assert.match(src, /let matchCount=0;/);
  assert.match(src, /if\(matchCount>1\)verify\.ambiguous = Math\.min\(verify\.ambiguous \+ 1, 1e9\);/);
});
