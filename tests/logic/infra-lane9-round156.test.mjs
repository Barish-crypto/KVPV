/* Làn 9 vòng 156 (tình huống): estimatedRemainingMs tràn.
 *   node --test tests/logic/infra-lane9-round156.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('estimatedRemainingMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /estimatedRemainingMs:Number\.isFinite\(readyAt\)\?Math\.max\(0,readyAt-Date\.now\(\)\):null/);
});
