/* Lane 8 round 63 (2026-12-21): rest diagnosis explains the
 * short-diagnosis switch after repeated budget overruns.
 *   node --test tests/logic/farm-lane8-round63.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('rest diagnosis mentions over-budget short switch', () => {
  assert.match(farm, /\(F\.diagnosisOverBudget\|\|0\)>=3\?', chẩn đoán dài vượt ngân sách nên dùng bản ngắn':''/);
});
