/* Làn 9 vòng 150 (tình huống): beatAgeMs tràn; tổng kết 150 vòng.
 *   node --test tests/logic/infra-lane9-round150.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('beatAgeMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /beatAgeMs: Math\.max\(0, now - entry\.lastBeatAt\),/);
});
