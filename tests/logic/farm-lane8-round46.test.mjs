/* Lane 8 round 46 (2026-12-21): verdict transitions counted at
 * rest decisions; verdict named in the rest diagnosis.
 *   node --test tests/logic/farm-lane8-round46.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('verdict changes are counted and exposed', () => {
  assert.match(farm, /if\(F\.verdictPrev&&F\.verdictPrev!==verdictNow\)F\.verdictChanges=/);
  assert.match(farm, /verdictChanges:S\.farm\.verdictChanges\|\|0,verdictUnstable:\(S\.farm\.verdictChanges\|\|0\)>=5,verdictPrev:/);
  assert.match(farm, /verdictUnstable:\(S\.farm\.verdictChanges\|\|0\)>=5,verdictPrev:S\.farm\.verdictPrev\|\|null,verdict:/); // summary order: verdictUnstable before verdict/diagnosisShort
});

test('rest diagnosis names the verdict', () => {
  assert.match(farm, /kết luận làn: '\+F\.verdictPrev/);
});
