/* Lane 8 round 54 (2026-12-21): repeated over-long diagnoses
 * switch the preferred diagnosis to the short form.
 *   node --test tests/logic/farm-lane8-round54.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('diagnosisPreferred flips to short after 3 long rests', () => {
  assert.match(farm, /diagnosisPreferred:\(S\.farm\.longDiagnosisRests\|\|0\)>=3\?'short':'long',diagnosis:/);
});
