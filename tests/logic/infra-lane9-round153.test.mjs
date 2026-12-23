/* Làn 9 vòng 153 (tình huống): closedForMs tràn.
 *   node --test tests/logic/infra-lane9-round153.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('closedForMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /closedForMs: netWatch\.closedSince \? Math\.max\(0, Date\.now\(\) - netWatch\.closedSince\) : 0,/);
});
