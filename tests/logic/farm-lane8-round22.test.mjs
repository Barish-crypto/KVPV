/* Lane 8 round 22 (2026-12-20): low health forces long rest; health
 * trend tracked across rest decisions.
 *   node --test tests/logic/farm-lane8-round22.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('health under 70 forces the watchdog long rest', () => {
  assert.match(farm, /const watchdogLong=F\.expZeroSlices>=4\|\|\(S\.area\.moveFails\|\|0\)>=3\|\|lane8Health\(\)<70\|\|\(\(F\.healthSamples\|\|0\)>=5&&F\.healthSum\/F\.healthSamples<70\)\|\|\(F\.volatileEpisodes\|\|0\)>=3;/);
});

test('health trend compares against previous rest decision', () => {
  assert.match(farm, /F\.healthTrend=F\.healthPrev===undefined\?'flat':healthNow>F\.healthPrev\?'up':healthNow<F\.healthPrev\?'down':'flat';/);
  assert.match(farm, /healthTrend:S\.farm\.healthTrend\|\|'flat',/);
});
