/* Lane 8 round 50 (2026-12-21): experiment per Abigail's
 * no-dogma principle — short diagnosis next to the long one,
 * with the long one's length measured for comparison.
 *   node --test tests/logic/farm-lane8-round50.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary carries a short diagnosis experiment', () => {
  assert.match(farm, /diagnosisShort:diagnosisShortText\(\),/);
});

test('long diagnosis length is measured', () => {
  assert.match(farm, /diagnosisLongChars:farmDiagnosis\(\)\.length,diagnosisLongTooLong:/);
});
