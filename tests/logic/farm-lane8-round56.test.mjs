/* Lane 8 round 56 (2026-12-21): summary.diagnosis carries the
 * preferred text itself, not just the preference flag.
 *   node --test tests/logic/farm-lane8-round56.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary.diagnosis is the preferred text', () => {
  assert.match(farm, /diagnosis:diagnosisPreferredText\(\),diagnosisShortChars:/);
});
