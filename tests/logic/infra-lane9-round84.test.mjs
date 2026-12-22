/* Làn 9 vòng 84 (tình huống): job rank null/rỗng thành safety rank 0 qua Number().
 *   node --test tests/logic/infra-lane9-round84.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('only numeric rank is explicit', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /typeof job\?\.rank === 'number'/);
});
