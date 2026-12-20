/* Lane 8 round 12 (2026-12-20): team ETA pre-yields farm; watchdog rests
 * counted; beast diagnosis cached into lane8 view.
 *   node --test tests/logic/farm-lane8-round12.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('strongest-team ETA under 60s pre-yields farm', () => {
  assert.match(farm, /if\(t\?\.enabled!==false&&t\?\.reEnterEtaMs>0&&t\.reEnterEtaMs<=60000\)return 'team_eta';/);
});

test('watchdog long rests are counted', () => {
  assert.match(farm, /if\(watchdogLong\)F\.watchdogRests=\(F\.watchdogRests\|\|0\)\+1;/);
  assert.match(farm, /watchdogRests:S\.farm\.watchdogRests\|\|0,/);
});

test('beast diagnosis is cached into the lane8 view', () => {
  assert.match(farm, /F\.beastDiagnosis=b\?\.diagnosis\|\|null;/);
  assert.match(farm, /beast:S\.farm\.beastDiagnosis\|\|null,phuvan:/);
});
