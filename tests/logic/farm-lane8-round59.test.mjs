/* Lane 8 round 59 (2026-12-21): anti-recursion pin for the
 * diagnosis helpers (round 58 trap) + preferred length exposed.
 *   node --test tests/logic/farm-lane8-round59.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('helpers never call themselves', () => {
  assert.doesNotMatch(farm, /function diagnosisPreferredText\(\)\{return diagnosisPreferredText\(\);\}/);
  assert.doesNotMatch(farm, /function diagnosisShortText\(\)\{return diagnosisShortText\(\);\}/);
  assert.match(farm, /function diagnosisPreferredText\(\)\{return \(S\.farm\.longDiagnosisRests\|\|0\)>=3\?diagnosisShortText\(\):farmDiagnosis\(\);\}/);
});

test('summary exposes preferred diagnosis length', () => {
  assert.match(farm, /diagnosisChars:diagnosisPreferredText\(\)\.length,diagnosisWithinBudget:/);
});
