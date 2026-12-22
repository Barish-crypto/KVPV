/* Làn 9 vòng 115 (tình huống): dropped counters tràn.
 *   node --test tests/logic/infra-lane9-round115.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('dropped counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-boss-session.mjs'), 'utf8');
  assert.doesNotMatch(src, /dropped(Events|Samples)\+=append/);
});
