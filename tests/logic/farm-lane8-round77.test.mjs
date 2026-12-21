/* Lane 8 round 77 (2026-12-22) scenario: target disappears or
 * HP stalls mid-fight. summary.progressAgeMs exposes how long
 * since real progress, null when never progressed.
 *   node --test tests/logic/farm-lane8-round77.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('progressAgeMs in summary', () => {
  assert.match(farm, /progressAgeMs:S\.farm\.progressAt\?Date\.now\(\)-S\.farm\.progressAt:null,/);
});
