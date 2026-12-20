/* Làn 9 vòng 16: health watchdog tự enroll module ngoài 00-* (context-brain,
 * event-priority): enabled mà progress đứng >stale thì restart, tắt tay thì không.
 *   node --test tests/logic/infra-lane9-round16.test.mjs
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

test('watchdog auto-enrolls external modules and restarts only stuck-enabled', async () => {
  let restarts = 0, checks = 0, enabled = true;
  globalThis.KVPV_HONG_MAP_READY = {
    status: () => ({ enabled, checks }),
    stop() {}, start() { restarts++; checks++; },
  };
  delete globalThis.KVPV_BOT_MANAGER;
  const mod = await load('00-bot-manager.mjs', '?lane9r16=1');
  mod.initialize();
  const bm = globalThis.KVPV_BOT_MANAGER;
  bm.healthSweep(now);
  const enrolled = bm.healthStatus().map(h => h.file);
  assert.ok(enrolled.includes('79-honghoang-map-ready.js'), `enrolled: ${enrolled}`);
  // progress advancing: no restart even after stale window
  for (let i = 0; i < 10; i++) { now += 10000; checks++; bm.healthSweep(now); }
  assert.equal(restarts, 0, 'advancing progress never restarted');
  // progress frozen while enabled: restart after stale+backoff window
  now += 120000; bm.healthSweep(now);
  assert.equal(restarts, 1, 'stuck enabled module restarted once');
  // manual off: never restarted
  enabled = false;
  now += 300000; bm.healthSweep(now);
  assert.equal(restarts, 1, 'desired-off not restarted');
});
