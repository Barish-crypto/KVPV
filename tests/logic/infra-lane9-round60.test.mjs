/* Làn 9 vòng 60 (tình huống): tab ngủ 8h, outcome duration khổng lồ đầu độc EWMA.
 *   node --test tests/logic/infra-lane9-round60.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('outcome duration clamped to 2h', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /const ms = Math\.min\(Number\(durationMs\), 7200000\);/);
});
