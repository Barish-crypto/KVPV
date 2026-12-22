/* Làn 9 vòng 117 (tình huống): damage accumulator tràn.
 *   node --test tests/logic/infra-lane9-round117.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('damage accumulators bounded', () => {
  for (const f of ['00-skill-async-observer.mjs', '00-skill-pacing.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(src, /\.damage\+=(amount|value);/, f);
  }
});
