/* Làn 9 vòng 50: planNext dùng giờ server svrTime khi không truyền now.
 *   node --test tests/logic/infra-lane9-round50.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planNext defaults to server time', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /function plannerNowMs\(\)/);
  assert.match(src, /W\._Sa\?\.svrTime/);
  assert.match(src, /function planNext\(jobs, now = plannerNowMs\(\)\)/);
});
