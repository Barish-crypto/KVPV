/* Làn 9 vòng 107 (tình huống): spec counters tràn.
 *   node --test tests/logic/infra-lane9-round107.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('spec counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /(spec|chosen)\.(done|failed|rejected|active)\+\+/);
});
