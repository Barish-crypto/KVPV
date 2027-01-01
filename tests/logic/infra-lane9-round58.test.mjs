/* Làn 9 vòng 58 (tình huống): sự kiện lớn + thí luyện tranh scene với farm.
 * Rank: 62-event-priority -2 (Abigail 2026-12-31, event lên đầu) <
 * big timed executors 5 < thí luyện 6 (2026-12-21) < dung luyện 7.
 *   node --test tests/logic/infra-lane9-round58.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('rank bands 5 and 6 present', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /\['62-event-priority\.js', -2\]/);
  assert.match(src, /\['20-daily-trial\.js', 6\]/);
});
