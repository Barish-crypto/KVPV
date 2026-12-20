/* Làn 9 vòng 17: EXTERNAL_HEALTH chỉ enroll owner có progress marker thật
 * đã xác minh trong source (79 checks, 43 heartbeat.totalSamples,
 * 31 observer.count); 62-event-priority không marker thật -> không enroll
 * (idle đóng băng hợp lệ, tránh restart oan).
 *   node --test tests/logic/infra-lane9-round17.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
after(() => { Date.now = realNow; });

test('verified-marker owners enroll, markerless event-priority does not', async () => {
  let hongRestarts = 0, checks = 0;
  globalThis.KVPV_HONG_MAP_READY = {
    status: () => ({ enabled: true, checks }),
    stop() {}, start() { hongRestarts++; checks++; },
  };
  let brainRestarts = 0, samples = 0;
  globalThis.KVPV_CONTEXT_BRAIN = {
    heartbeat: { status: () => ({ enabled: true, contextEnabled: true, totalSamples: samples }) },
    stopAutoPve() {}, startAutoPve() { brainRestarts++; samples++; },
  };
  globalThis.KVPV_EVENT_PRIORITY = {
    status: () => ({ enabled: true, reason: 'idle' }), stop() {}, start() {},
  };
  delete globalThis.KVPV_BOT_MANAGER;
  const mod = await load('00-bot-manager.mjs', '?lane9r17=1');
  mod.initialize();
  const bm = globalThis.KVPV_BOT_MANAGER;
  bm.healthSweep(now);
  const files = bm.healthStatus().map(h => h.file);
  assert.ok(files.includes('79-honghoang-map-ready.js'), files.join(','));
  assert.ok(files.includes('43-context-brain.js'), files.join(','));
  assert.ok(!files.includes('62-event-priority.js'), 'no true marker: not enrolled');
  for (let i = 0; i < 10; i++) { now += 10000; checks++; samples++; bm.healthSweep(now); }
  assert.equal(hongRestarts + brainRestarts, 0, 'advancing markers: no restart');
  now += 180000; bm.healthSweep(now);
  assert.equal(hongRestarts, 1, 'frozen checks restarted');
  assert.equal(brainRestarts, 1, 'frozen heartbeat samples restarted');
});
