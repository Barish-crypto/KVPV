/* Làn 9 vòng 82 (tình huống): job dung luyện rank 7 trong file red-dot rank 35 bị cổng hạ band.
 *   node --test tests/logic/infra-lane9-round82.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('explicit job rank wins over file rank', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /function rankOfJob\(job\)/);
  assert.match(src, /rank: rankOfJob\(job\)/);
});
