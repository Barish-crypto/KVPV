/* Lane 8 round 15 (2026-12-20): rest aligns to next boss ETA; yields
 * counted by source; tower diagnosis cached like beast.
 *   node --test tests/logic/farm-lane8-round15.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('rest never oversleeps the next boss window', () => {
  assert.match(farm, /F\.restUntil=now\+\(Number\.isFinite\(bossEta\)&&bossEta<restMs\?Math\.max\(60000,bossEta\):restMs\);/);
});

test('yields are counted by source', () => {
  assert.match(farm, /F\.yieldCounts\[F\.signal\]=\(F\.yieldCounts\[F\.signal\]\|\|0\)\+1;/);
  assert.match(farm, /yieldCounts:S\.farm\.yieldCounts\|\|\{\},/);
});

test('tower diagnosis is cached, not called per status', () => {
  assert.match(farm, /F\.towerDiagnosis=W\.KVPV_TQ_AUTO_CONTROL\?\.status\?\.\(\)\?\.diagnosis\|\|null;/);
  assert.match(farm, /tower:S\.farm\.towerDiagnosis\|\|null,/);
});
