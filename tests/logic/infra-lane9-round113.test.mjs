/* Làn 9 vòng 113 (tình huống): server/rotation counters tràn.
 *   node --test tests/logic/infra-lane9-round113.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('server rotation counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /(verify\.server|rotation)\.\w+\+\+/);
});
