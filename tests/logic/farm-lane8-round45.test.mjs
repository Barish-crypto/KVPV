/* Lane 8 round 45 (2026-12-21): one-word verdict in summary;
 * rest diagnosis explains the shrunken slice cap.
 *   node --test tests/logic/farm-lane8-round45.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary verdict is one word by priority', () => {
  assert.match(farm, /verdict:lane8Health\(\)<50\?'critical':\(S\.farm\.volatileEpisodes\|\|0\)>=3\?'volatile':/);
  assert.match(farm, /\?'resting':lane8Health\(\)>=90\?'excellent':'ok',diagnosisShort:/); // verdictUnstable moved before verdict in summary
});

test('rest diagnosis explains the shrunken cap', () => {
  assert.match(farm, /nghỉ dài chiếm đa số nên trần lát đã giảm còn 1/);
});
