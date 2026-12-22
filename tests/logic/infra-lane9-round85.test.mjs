/* Làn 9 vòng 85 (tình huống): 10000 job dồn vào planNext làm treo tab khi sort/map.
 *   node --test tests/logic/infra-lane9-round85.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planNext input bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /\(Array\.isArray\(jobs\) \? jobs\.slice\(0, 512\) : \[\]\)/);
});
