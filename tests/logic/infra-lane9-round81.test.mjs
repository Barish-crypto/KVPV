/* Làn 9 vòng 81 (tình huống): planner trả toàn id lạ, ordered rỗng vẫn tính plannerUsed.
 *   node --test tests/logic/infra-lane9-round81.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('all-unknown planner ids fall back', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(!seen\.size\) ordered = null;/);
});
