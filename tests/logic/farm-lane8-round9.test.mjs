/* Lane 8 round 9 (2026-12-20): yield latency now drives check cadence;
 * tower/beast get one-sentence diagnosis; beast exposes next boss ETA.
 *   node --test tests/logic/farm-lane8-round9.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const tower = read('esm/modules/11-auto-tianquan.mjs');
const farm = read('esm/modules/12-basic-outside.mjs');
const beast = read('esm/modules/23-beast-island.mjs');

test('slow yield shortens signal check from 1000ms to 250ms', () => {
  assert.match(farm, /const checkMs=F\.yieldLatencyMaxMs>2000\?250:FARM_CHECK_MS;/);
  assert.match(farm, /if\(sliceExpired\|\|now-F\.checkedAt>=checkMs\)/);
});

test('tower and beast status explain themselves in one sentence', () => {
  assert.match(tower, /diagnosis:autoVuot\.loop\.entryBackoffUntil>Date\.now\(\)\?'đang chờ hết backoff vào ải/);
  assert.match(beast, /diagnosis:S\.manualInside\?'map thủ công, không tự thoát':/);
});

test('beast exposes next boss ETA as the nearest respawn wait', () => {
  assert.match(beast, /nextBossEtaMs:\(\(\)=>\{const etas=\[bossRespawnWindow\(\)\.remainingMs,longPhachWindow\(\)\.remainingMs\]\.filter\(v=>v>0\);return etas\.length\?Math\.min\(\.\.\.etas\):0;\}\)\(\),/);
});
