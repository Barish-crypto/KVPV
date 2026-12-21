/* Làn 9 vòng 61 (tình huống): outcome thiếu id làm bẩn map học với khoá "undefined".
 *   node --test tests/logic/infra-lane9-round61.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('plannerOutcome rejects missing id', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /function plannerOutcome\(id, ok, durationMs\) \{\n  if \(id == null\) return;/);
});
