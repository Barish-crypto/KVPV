/* Lane 8 round 27 (2026-12-20): low health average forces long rest;
 * samples exposed; average in rest diagnosis.
 *   node --test tests/logic/farm-lane8-round27.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('health average under 70 over 5 samples forces long rest', () => {
  assert.match(farm, /\(\(F\.healthSamples\|\|0\)>=5&&F\.healthSum\/F\.healthSamples<70\)/);
});

test('health samples are exposed', () => {
  assert.match(farm, /healthSamples:S\.farm\.healthSamples\|\|0,/);
});

test('rest diagnosis names the health average', () => {
  assert.match(farm, /trung bình '\+Math\.round\(F\.healthSum\/F\.healthSamples\)/);
});
