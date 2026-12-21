/* Lane 8 round 57 (2026-12-21): one diagnosisShortText helper
 * replaces the four repeated short-diagnosis expressions.
 *   node --test tests/logic/farm-lane8-round57.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('diagnosisShortText helper exists once', () => {
  assert.equal((farm.match(/function diagnosisShortText\(\)/g) || []).length, 1);
});

test('short expression no longer repeated inline', () => {
  assert.equal((farm.match(/gradeLabel\(lane8Health\(\)\)\+' '\+lane8Health\(\)/g) || []).length, 1);
  assert.match(farm, /diagnosisShort:diagnosisShortText\(\),/);
});
