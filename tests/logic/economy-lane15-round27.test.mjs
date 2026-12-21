/* Làn 15 vòng 27: bag-type literal bot đọc = {0,5}; túi tạm type 9 chưa
 * ai đọc (ItemToBag vòng 26) — thêm type mới phải rà kinh tế.
 *   node --test tests/logic/economy-lane15-round27.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('literal bag types read are exactly 0 and 5', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8')
      .matchAll(/getItemsByBagType\((\d+)\)/g)) found.add(Number(m[1]));
  assert.deepEqual([...found].sort((a, b) => a - b), [0, 5]);
});
