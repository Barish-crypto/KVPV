/* Làn 9 vòng 68 (tình huống): giờ nhảy lùi, waiter since ở tương lai → aging âm phạt job.
 *   node --test tests/logic/infra-lane9-round68.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('aging never negative', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /priority -= Math\.max\(0, Math\.min\(35,/);
});
