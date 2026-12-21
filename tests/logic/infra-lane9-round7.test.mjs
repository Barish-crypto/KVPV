/* Làn 9 vòng 7 (đào client): game chạy Laya.timer (currTimer/scale/
 * stage.isVisibility), bot tick không chứng minh game sống. Watch đồng hồ
 * game trong health sweep (đo-only) + status lộ waiter queue.
 *   node --test tests/logic/infra-lane9-round7.test.mjs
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
after(() => { Date.now = realNow; delete globalThis.Laya; delete globalThis._v; });

delete globalThis.KVPV_BOT_MANAGER;
const bmMod = await load('00-bot-manager.mjs', '?lane9r7=1');
bmMod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('game clock watch: currTimer stall while visible is measured, not blocked', () => {
  globalThis.Laya = { timer: { currTimer: 100000, scale: 1 }, stage: { isVisibility: true } };
  globalThis._v = { ins: { readyState: 1, reconnect() {} } };
  bm.healthSweep(now);
  assert.equal(bm.status().gameClock.stalledForMs, 0);
  now += 20000;
  bm.healthSweep(now);
  assert.ok(bm.status().gameClock.stalledForMs >= 20000, 'frozen currTimer reported');
  assert.equal(bm.status().gameClock.visible, true);
  globalThis.Laya.timer.currTimer += 5000;
  now += 5000;
  bm.healthSweep(now);
  assert.equal(bm.status().gameClock.stalledForMs, 0, 'clock moving again clears stall');
  const kinds = bm.attribution.recent(30).map(e => e.kind);
  assert.ok(kinds.includes('gameclock.stall'), 'stall episode attributed once');
});

test('status exposes waiter queue for starvation diagnosis', () => {
  bm.stop();
  now += 5000;
  assert.equal(bm.acquire('scene', '62-event-priority.js', 60000).ok, true);
  assert.equal(bm.acquire('scene', '01-red-dot-module.js', 60000).ok, false);
  now += 50000; // inside 60s lease cap (lane11 round56)
  bm.canRun('01-red-dot-module.js', 'scene');
  const waiters = bm.status().waiters;
  assert.ok(Array.isArray(waiters));
  const w = waiters.find(x => x.file === '01-red-dot-module.js');
  assert.ok(w, 'waiter visible in status');
  assert.equal(w.resource, 'scene');
  assert.ok(w.waitMs >= 50000, 'wait duration reported');
  bm.release('scene', '62-event-priority.js');
});
