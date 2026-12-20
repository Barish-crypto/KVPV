/* Làn 15 vòng 5: quick-use failures Map phải có trần như sent Set,
 * không phình vô hạn theo số stack từng ném lỗi một lần.
 *   node --test tests/logic/economy-lane15-round5.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('quick-use failures map is capped', () => {
  const src = readFileSync(path.join(ROOT, 'esm/modules/21-quick-use.mjs'), 'utf8');
  assert.match(src, /S\.failures\.size>500/, 'failures capped at 500 like sent');
});
