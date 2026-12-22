/* Làn 9 vòng 83 (tình huống): fallback planner vẫn xếp dung luyện rank 7 theo file rank 35.
 *   node --test tests/logic/infra-lane9-round83.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('fallback respects explicit job rank', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /rankOfJob\(a\) - rankOfJob\(b\) \|\|\n      effectivePriority/);
});
