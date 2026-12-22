/* Làn 9 vòng 89 (tình huống): duration key không cap, lệch okKey.
 *   node --test tests/logic/infra-lane9-round89.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('duration key reuses bounded okKey', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /const key = okKey;/);
});
