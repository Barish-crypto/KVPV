/* Làn 9 vòng 47: delegate bỏ sort khi ≤1 eligible.
 *   node --test tests/logic/infra-lane9-round47.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('delegate skips trivial sort', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(eligible\.length > 1\) eligible\.sort/);
});
