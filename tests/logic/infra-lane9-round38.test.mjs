/* Làn 9 vòng 38: delegate một lượt registry, không 2 filter-alloc.
 *   node --test tests/logic/infra-lane9-round38.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('delegate single registry pass', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /\[\.\.\.registry\.values\(\)\]\.filter/);
  assert.match(src, /let candidateCount=0;const eligible=\[\];/);
});
