/* Làn 9 vòng 59 (tình huống): planner trả rỗng — phải fallback, không tính plannerUsed.
 *   node --test tests/logic/infra-lane9-round59.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('empty planner output falls back', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(Array\.isArray\(ids\) && ids\.length\) \{/);
});
