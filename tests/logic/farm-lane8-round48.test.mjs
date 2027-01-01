/* Lane 8 round 48 (2026-12-21): unstable verdict shrinks the
 * slice cap; verdictUnstable inside the summary.
 *   node --test tests/logic/farm-lane8-round48.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('unstable verdict shrinks the slice cap', () => {
  assert.match(farm, /\|\|\(F\.verdictChanges\|\|0\)>=5\)&&\(F\.upStreak/);
  assert.match(farm, /\|\|\(S\.farm\.verdictChanges\|\|0\)>=5\)&&\(S\.farm\.upStreak/);
});

test('summary carries verdictUnstable', () => {
  assert.match(farm, /summary:\{[^}]*verdictUnstable:\(S\.farm\.verdictChanges\|\|0\)>=5,verdictPrev:/); // verdictUnstable inside summary, before verdict
});
