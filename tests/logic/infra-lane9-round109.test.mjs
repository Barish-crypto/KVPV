/* Làn 9 vòng 109 (tình huống): visual counters tràn.
 *   node --test tests/logic/infra-lane9-round109.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('visual counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /visual\.(applied|actorApplied|unavailable)\+\+/);
});
