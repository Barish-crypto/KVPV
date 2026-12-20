/* Lane 8 round 18 (2026-12-20): repeated move fails force long rest;
 * move success rate; topYield in lane8 view.
 *   node --test tests/logic/farm-lane8-round18.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('three failed spot moves force the watchdog long rest', () => {
  assert.match(farm, /const watchdogLong=F\.expZeroSlices>=4\|\|\(S\.area\.moveFails\|\|0\)>=3\|\|lane8Health\(\)<70\|\|\(\(F\.healthSamples\|\|0\)>=5&&F\.healthSum\/F\.healthSamples<70\)\|\|\(F\.volatileEpisodes\|\|0\)>=3;/);
});

test('spot-move success rate is measured', () => {
  assert.match(farm, /moveSuccessPct:\(\(S\.area\.expMoves\|\|0\)\+\(S\.area\.moveFails\|\|0\)\)>0\?/);
});

test('topYield joins the lane8 view', () => {
  assert.match(farm, /topYield:\(\(\)=>\{const e=Object\.entries\(S\.farm\.yieldCounts\|\|\{\}\)/);
});
