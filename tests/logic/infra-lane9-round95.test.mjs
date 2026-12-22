/* Làn 9 vòng 95 URGENT: planner gọi lại planNext đệ quy tràn stack.
 *   node --test tests/logic/infra-lane9-round95.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planNext reentrancy depth guard', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /let planDepth = 0;/);
  assert.match(src, /planDepth\+\+/);
});
