/* Lane 8 round 52 (2026-12-21): flag when the long diagnosis
 * exceeds 240 chars — evidence for trimming it (buong xa).
 *   node --test tests/logic/farm-lane8-round52.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary flags an over-long diagnosis', () => {
  assert.match(farm, /diagnosisLongTooLong:farmDiagnosis\(\)\.length>240,longDiagnosisRests:/);
});
