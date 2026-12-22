/* Làn 9 vòng 105 (tình huống): leaseGeneration tràn fencing hỏng.
 *   node --test tests/logic/infra-lane9-round105.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('leaseGeneration wraps', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /\+\+leaseGeneration/);
  assert.match(src, /leaseGeneration = leaseGeneration >= 1e9 \? 1 : leaseGeneration \+ 1/);
});
