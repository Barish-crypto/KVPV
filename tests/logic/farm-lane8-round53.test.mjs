/* Lane 8 round 53 (2026-12-21): count over-long diagnoses at
 * rest decisions; summary exposes the count.
 *   node --test tests/logic/farm-lane8-round53.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('rest decision counts over-long diagnosis', () => {
  assert.match(farm, /if\(farmDiagnosis\(\)\.length>240\)F\.longDiagnosisRests=\(F\.longDiagnosisRests\|\|0\)\+1;/);
});

test('summary exposes longDiagnosisRests', () => {
  assert.match(farm, /longDiagnosisRests:S\.farm\.longDiagnosisRests\|\|0,diagnosisPreferred:/);
});
