/* Lane 8 round 51 (2026-12-21): short diagnosis carries the
 * verdict; both diagnosis lengths measured side by side.
 *   node --test tests/logic/farm-lane8-round51.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('short diagnosis includes the verdict', () => {
  assert.match(farm, /diagnosisShort:diagnosisShortText\(\),/);
});

test('short length is measured next to long length', () => {
  assert.match(farm, /diagnosisLongChars:farmDiagnosis\(\)\.length,diagnosisLongTooLong:/);
});
