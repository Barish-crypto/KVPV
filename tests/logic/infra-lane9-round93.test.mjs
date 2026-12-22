/* Làn 9 vòng 93 (tình huống): delegate error message khổng lồ trong history.
 *   node --test tests/logic/infra-lane9-round93.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('delegate error bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /error: String\(error\?\.message \?\? error\)\.slice\(0, 256\)/);
});
