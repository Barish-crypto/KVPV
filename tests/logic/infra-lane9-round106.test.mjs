/* Làn 9 vòng 106 (tình huống): taskId seq tràn.
 *   node --test tests/logic/infra-lane9-round106.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('task seq wraps', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /const taskId = \+\+seq;/);
  assert.match(src, /seq = seq >= 1e9 \? 1 : seq \+ 1/);
});
